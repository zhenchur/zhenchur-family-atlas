/* Shared by the public map and the maps displayed in the conversation. */
window.createAtlasPersonCard = function createAtlasPersonCard(host, data, personLink) {
  const people = new Map(data.people.map(p => [p.id, p]))
  const places = new Map(data.places.map(p => [p.id, p.name]))
  const neighbours = new Map(data.people.map(p => [p.id, []]))
  for (const edge of data.edges) {
    neighbours.get(edge.a).push({id: edge.b, label: edge.forA, kind: edge.kind, ref: edge.ref})
    neighbours.get(edge.b).push({id: edge.a, label: edge.forB, kind: edge.kind, ref: edge.ref})
  }
  const statuses = {
    family: 'Из семьи Константина',
    possible: 'Возможная связь с семьёй Константина',
    separate: 'Родство с Константином не установлено',
    namesake: 'Тёзка или однофамилец'
  }
  const relationGroups = {
    family: 'По семейным сведениям', fact: 'По документам', hyp: 'Предположения',
    record: 'Совместные упоминания', excluded: 'Исключённые совпадения'
  }
  const testimony = {title: 'Семейный рассказ Константина', sources: []}
  const node = (tag, text, cls) => {
    const el = document.createElement(tag)
    if (text) el.textContent = text
    if (cls) el.className = cls
    return el
  }
  const externalLink = source => {
    const a = node('a', source.label)
    a.href = source.url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    return a
  }
  const element = id => host.querySelector('#' + id)
  host.classList.add('atlas-person-card')
  host.innerHTML = `
    <header class="ot-card-head" aria-live="polite">
      <h2 id="ot-name"></h2>
      <p id="ot-tag" class="ot-tag text-small"><i aria-hidden="true"></i><span></span></p>
      <p id="ot-why"></p>
      <div id="ot-alias" class="ot-alias text-small"></div>
      <p id="ot-name-note" class="text-small ot-dim"></p>
    </header>
    <section class="ot-group" id="ot-life"><h3>О человеке</h3><p id="ot-bio"></p></section>
    <section class="ot-group" id="ot-kin"><h3>Связи</h3><div id="ot-links"></div></section>
    <section class="ot-group" id="ot-geography"><h3>Места</h3><ul id="ot-locations" class="ot-entries"></ul></section>
    <section class="ot-group" id="ot-evidence"><h3>Источники</h3><div class="ot-docs" id="ot-docs"></div></section>`
  host.setAttribute('aria-labelledby', 'ot-name')

  function writeText(id, text) {
    const el = element(id)
    el.textContent = text || ''
    el.hidden = !text
  }

  function showNames(p) {
    element('ot-name').textContent = p.name
    const tag = element('ot-tag')
    tag.dataset.evidence = p.status
    tag.querySelector('span').textContent = p.id === 'f-konstantin' ? 'Автор семейного рассказа' : statuses[p.status]
    writeText('ot-why', p.why)
    const variants = element('ot-alias')
    variants.replaceChildren()
    for (const {label, value} of p.form.variants || []) {
      const line = node('p')
      line.append(node('span', label + ' — ', 'ot-dim'), document.createTextNode(value))
      variants.append(line)
    }
    variants.hidden = !variants.childElementCount
    writeText('ot-name-note', p.form.note)
    if (p.form.languageSource) {
      const note = element('ot-name-note')
      note.hidden = false
      note.append(document.createTextNode(' '), externalLink(p.form.languageSource))
    }
  }

  function showPlaces(p) {
    const list = element('ot-locations')
    list.replaceChildren()
    for (const place of p.places) {
      if (place.inBiography || (place.id === 'unknown' && !place.note)) continue
      const row = node('li')
      row.append(node('span', places.get(place.id) || 'Место неизвестно', 'ot-cross'))
      if (place.note) row.append(node('span', place.note, 'text-small ot-dim'))
      list.append(row)
    }
    element('ot-geography').hidden = !list.childElementCount
  }

  function sourceGroups(p, edges) {
    const refs = [...new Set([...p.refs, ...edges.map(edge => edge.ref)])]
    if (p.status === 'family' && !refs.includes('family')) refs.push('family')
    const groups = refs.map(id => {
      const record = id === 'family' ? testimony : data.records[id]
      return {id, record, sources: p.sourceLists?.[id] || record.sources}
    })
    const cited = new Set(groups.flatMap(g => g.sources.map(s => s.url)))
    const extras = p.extraSources.filter(s => !cited.has(s.url))
    if (extras.length) groups.push({id: 'name-evidence', record: {title: 'Написание имени'}, sources: extras})
    return groups
  }

  function showSources(groups) {
    const docs = element('ot-docs')
    docs.replaceChildren()
    const refs = new Map()
    const firstUse = new Map()
    for (const [i, {id, record, sources}] of groups.entries()) {
      const item = node('div', '', 'ot-record')
      const detail = node('details')
      const title = node('summary')
      const refNumber = i + 1
      title.append(node('span', String(refNumber) + '.', 'ot-ref-number'), document.createTextNode(record.title))
      detail.append(title)
      const paragraphs = [record.basis, record.limit].filter(Boolean)
      for (const [index, paragraph] of paragraphs.entries()) {
        detail.append(node('p', paragraph, index ? 'text-small ot-dim' : ''))
      }
      const list = node('ul')
      const shared = new Set()
      for (const s of sources) {
        if (firstUse.has(s.url)) {
          const original = firstUse.get(s.url)
          if (original !== refNumber) shared.add(original)
          continue
        }
        firstUse.set(s.url, refNumber)
        const li = node('li')
        li.append(externalLink(s))
        list.append(li)
      }
      if (list.childElementCount) detail.append(list)
      if (shared.size) {
        const line = node('p', 'См. также ', 'text-small ot-dim')
        for (const [j, number] of [...shared].entries()) {
          if (j) line.append(document.createTextNode(', '))
          line.append(jumpLink(refs.get(groups[number - 1].id), 'источник ' + number))
        }
        detail.append(line)
      }
      const expandable = detail.children.length > 1
      if (expandable) item.append(detail)
      else {
        const simple = node('p')
        simple.append(...title.childNodes)
        item.append(simple)
      }
      refs.set(id, {number: refNumber, title: record.title, item, detail: expandable ? detail : null})
      docs.append(item)
    }
    element('ot-evidence').hidden = !groups.length
    return refs
  }

  function jumpLink(ref, text) {
    const link = node('a', text, 'ot-citation')
    link.href = '#ot-evidence'
    link.setAttribute('aria-label', ref.title)
    link.addEventListener('click', event => {
      event.preventDefault()
      if (ref.detail) {
        ref.detail.open = true
        ref.detail.firstElementChild.focus({preventScroll: true})
      }
      ref.item.scrollIntoView({block: 'nearest'})
    })
    return link
  }

  function showRelations(edges, refs) {
    const container = element('ot-links')
    container.replaceChildren()
    for (const [kind, label] of Object.entries(relationGroups)) {
      const rows = edges.filter(e => e.kind === kind)
        .sort((a,b) => people.get(a.id).name.localeCompare(people.get(b.id).name, 'ru'))
      if (!rows.length) continue
      const group = node('div', '', 'ot-rel-group')
      group.append(node('h4', label, 'text-small ot-dim'))
      const list = node('ul', '', 'ot-entries')
      for (const e of rows) {
        const row = node('li')
        const person = people.get(e.id)
        const role = node('span', e.label + ' — ')
        row.append(role, personLink(e.id))
        const ref = refs.get(e.ref)
        if (ref && e.ref !== 'family') row.append(document.createTextNode(' '), jumpLink(ref, '[' + ref.number + ']'))
        if (person.sameName) row.append(node('small', person.disambiguator, 'ot-person-context ot-dim'))
        list.append(row)
      }
      group.append(list)
      container.append(group)
    }
    element('ot-kin').hidden = !container.childElementCount
  }

  return function show(p) {
    const edges = neighbours.get(p.id)
    showNames(p)
    const biography = [p.qual, p.bio].filter(Boolean).join(' ')
    writeText('ot-bio', biography)
    element('ot-life').hidden = !biography
    showPlaces(p)
    const refs = showSources(sourceGroups(p, edges))
    showRelations(edges, refs)
  }
}
