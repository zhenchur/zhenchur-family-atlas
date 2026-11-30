import { readFileSync } from 'node:fs'

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
const block = page.match(/<script id="one-map-data" type="application\/json">([\s\S]*?)<\/script>/)
if (!block) throw new Error('В index.html отсутствуют данные атласа.')
const {people, records, edges, places, personRedirects = {}} = JSON.parse(block[1])
const issues = []
const report = (id, message) => issues.push(id + ' — ' + message)
const personIds = new Set(people.map(p => p.id))
const placeIds = new Set(places.map(p => p.id))
const names = new Map()

if (personIds.size !== people.length) report('Люди', 'повторяющийся идентификатор')
for (const p of people) {
  const f = p.form
  const given = f.given || f.givenVariants?.join(' / ') || f.initials
  const label = [f.familyName, given, f.patronymic].filter(Boolean).join(' ')
  if (!label || p.name !== label) report(p.id, 'ФИО должно совпадать с известными частями имени: ' + label)
  if (f.given && (f.givenVariants?.length || f.initials)) report(p.id, 'уточните, какая форма имени основная')
  const variants = f.variants || []
  if (new Set(variants.map(v => v.value)).size !== variants.length) report(p.id, 'повтор варианта имени')
  for (const v of variants) {
    if (!v.label || !v.value || v.value === p.name) report(p.id, 'пустой или избыточный вариант имени')
    if (!p.aliases.includes(v.value)) report(p.id, 'показываемый вариант отсутствует в поиске: ' + v.value)
  }
  for (const ref of p.refs) if (!Object.hasOwn(records, ref)) report(p.id, 'неизвестный источник ' + ref)
  for (const loc of p.places) {
    if (!placeIds.has(loc.id)) report(p.id, 'неизвестное место ' + loc.id)
    if (loc.inBiography && !p.bio && !p.qual) report(p.id, 'место отнесено к пустой биографии')
  }
  if (!names.has(label)) names.set(label, [])
  names.get(label).push(p)
}
for (const group of names.values()) {
  for (const p of group) {
    if (p.sameName !== (group.length > 1)) report(p.id, 'пометка тёзок не соответствует списку людей')
  }
  if (group.length > 1) {
    const hints = group.map(p => p.disambiguator?.trim())
    if (hints.some(h => !h) || new Set(hints).size !== hints.length)
      report(group.map(p => p.id).join(', '), 'для тёзок нужны разные краткие пояснения')
  }
}
for (const e of edges) {
  if (!personIds.has(e.a) || !personIds.has(e.b) || e.a === e.b) report(e.a, 'неверный участник связи ' + e.b)
  if (!e.forA || !e.forB || !['family','fact','hyp','record','excluded'].includes(e.kind))
    report(e.a, 'проверьте направление и основание связи с ' + e.b)
  if (e.ref !== 'family' && !Object.hasOwn(records, e.ref)) report(e.a, 'неизвестное основание ' + e.ref)
}
for (const [oldId, newId] of Object.entries(personRedirects)) {
  if (personIds.has(oldId) || !personIds.has(newId)) report(oldId, 'неверная ссылка на объединённую карточку')
}
for (const [id, record] of Object.entries(records)) {
  if (!record.title.trim()) report(id, 'пустой заголовок источника')
  for (const source of record.sources) {
    if (!source.label.trim() || !/^https?:\/\//u.test(source.url)) report(id, 'проверьте подпись и адрес источника')
  }
}
if (issues.length) {
  console.error(issues.join('\n'))
  process.exitCode = 1
} else {
  console.log(`Проверка пройдена. Карточки — ${people.length}, связи — ${edges.length}, группы источников — ${Object.keys(records).length}.`)
}
