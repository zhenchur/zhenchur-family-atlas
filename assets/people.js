(()=>{
 const root=document.getElementById('one-family')
 const get=(selector)=>root.querySelector(selector)
 const data=JSON.parse(get('#one-map-data').textContent)
 const people=new Map(data.people.map(p=>[p.id,p])),places=new Map(data.places.map(s=>[s.id,s.name]))
 const records=data.records, incident=new Map(data.people.map(p=>[p.id,[]]))
 for(const e of data.edges){
   incident.get(e.a).push({id:e.b,label:e.forA,kind:e.kind,ref:e.ref})
   incident.get(e.b).push({id:e.a,label:e.forB,kind:e.kind,ref:e.ref})
 }
 const status={family:'Родство по рассказу семьи',possible:'Проверяемое совпадение с семьёй',separate:'Связь с семьёй Константина не установлена',namesake:'Тёзка или однофамилец'}
 const kinds={family:'По рассказу семьи',fact:'По источнику',hyp:'Предположение',record:'Совместное упоминание или совпадение',excluded:'Версия не подтвердилась'}
 const query=get('#ot-query'),card=get('#ot-person'),list=get('#ot-links')
 let selected='f-konstantin', matches=null
 const mk=(tag,value,cls)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;if(cls)e.className=cls;return e}
 const norm=value=>String(value||'').toLowerCase().replaceAll('ё','е').replaceAll('ł','l').normalize('NFD').replace(/\p{M}+/gu,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
 const index=new Map(data.people.map(p=>[p.id,norm([p.name,p.displayFamily,p.form.given,p.form.familyName,p.form.patronymic,...(p.form.patronymicVariants||[]),...p.aliases].filter(Boolean).join(' '))]))
 function selectedFromUrl(){
   const id=new URLSearchParams(location.hash.slice(1)).get('person')
   const canonical=data.personRedirects?.[id]||id
   if(!people.has(canonical))return 'f-konstantin'
   if(canonical!==id)history.replaceState(null,'',personUrl(canonical))
   return canonical
 }
 function personUrl(id){return '#person='+encodeURIComponent(id)}
 function signal(recenter){
   root.dispatchEvent(new CustomEvent('one-highlight',{detail:{id:selected,neighbours:incident.get(selected).map(n=>({id:n.id,kind:n.kind})),matches:matches?[...matches]:null,recenter:!!recenter}}))
 }
 function sourceLink(s){
   const a=mk('a',s.label);a.href=s.url;a.target='_blank';a.rel='noopener noreferrer';return a
 }
 function personLink(id,origin){
   const p=people.get(id),a=mk('a',p.name,'ot-person-link')
   a.href=personUrl(id);a.dataset.target=id
   a.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.altKey)return;ev.preventDefault();if(origin==='search'){query.value='';filter()}
     choose(id,true,origin==='search'?'card':'top-card')})
   return a
 }
 function filter(){
   const words=norm(query.value).split(' ').filter(Boolean)
   matches=words.length?new Set([...people.keys()].filter(id=>words.every(w=>index.get(id).includes(w)))):null
   const wrap=get('#ot-results'), options=get('#ot-options')
   options.replaceChildren();wrap.hidden=!matches
   if(!matches)return
   get('#ot-found').textContent=matches.size?'Совпадений по ФИО: '+matches.size:'Совпадений по этому написанию нет.'
   for(const id of matches){
     const li=mk('li');li.append(personLink(id,'search'))
     if(people.get(id).sameName)li.append(mk('span',' · '+people.get(id).disambiguator,'text-small ot-dim'))
     options.append(li)
   }
 }
 function docBlock(p,id){
   const rec=records[id],item=mk('article'), heading=mk('p',rec.title,'ot-cross')
   const own=p.status==='family'
   const label=own?(rec.familyLabel||'Записи для сопоставления с семейным рассказом'):rec.status
   item.append(heading,mk('p',label,'text-small ot-dim'))
   const sources=p.sourceLists?.[id]||rec.sources
   if(!sources.length){
     item.append(mk('p',rec.basis),mk('p',rec.limit,'text-small ot-dim'))
     return item
   }
   const links=mk('ul')
   for(const s of sources){const li=mk('li');li.append(sourceLink(s));links.append(li)}
   item.append(links)
   const details=mk('details')
   details.append(mk('summary','Что следует из этих записей'),mk('p',rec.basis),mk('p',rec.limit,'text-small ot-dim'))
   item.append(details)
   return item
 }
 function display(){
   const p=people.get(selected),links=incident.get(selected)
   get('#ot-name').textContent=p.name
   const tag=get('#ot-tag');tag.dataset.evidence=p.status;tag.querySelector('span').textContent=status[p.status]
   const nameNote=get('#ot-name-note')
   nameNote.textContent=p.form.note||'';nameNote.hidden=!nameNote.textContent
   if(p.form.languageSource)nameNote.append(document.createTextNode(' '),sourceLink(p.form.languageSource))
   const alias=get('#ot-alias')
   const variants=p.aliases.filter(x=>x!==p.name && !p.name.includes('('+x+')'))
   alias.textContent=variants.length?'Другие написания и семейные формы: '+variants.join(' · '):'';alias.hidden=!variants.length
   get('#ot-why').textContent=p.why
   get('#ot-bio').textContent=[p.qual,p.bio].filter(Boolean).join(' ')
   const loc=get('#ot-locations');loc.replaceChildren()
   for(const visit of p.places){
     const li=mk('li');li.append(mk('span',places.get(visit.id)||'Место неизвестно','ot-cross'),mk('span',visit.note,'text-small ot-dim'));loc.append(li)
   }
   list.replaceChildren()
   const order={family:0,fact:1,hyp:2,record:3,excluded:4}
   const ordered=[...links].sort((a,b)=>order[a.kind]-order[b.kind]||people.get(a.id).name.localeCompare(people.get(b.id).name,'ru'))
   for(const n of ordered){
     const li=mk('li'),who=mk('div')
     who.append(personLink(n.id,'link'),document.createTextNode(' — '+n.label))
     const ref=n.ref==='family'?'Женчур Константин Дмитриевич о семье':records[n.ref]?.short||records[n.ref]?.title||''
     li.append(who,mk('span',kinds[n.kind]+(ref?' · '+ref:''),'text-small ot-dim'));list.append(li)
   }
   const noLinks=get('#ot-no-links');noLinks.hidden=!!links.length
   noLinks.textContent=links.length?'':'В найденных материалах не названа связь с другим человеком на этой карте.'
   const docs=get('#ot-docs');docs.replaceChildren()
   if(p.status==='family')docs.append(mk('p','Первичный источник — ваш рассказ о семье.'))
   const cited=new Set(p.refs.flatMap(id=>(p.sourceLists?.[id]||records[id]?.sources||[]).map(s=>s.url)))
   const nameSources=p.extraSources.filter(s=>!cited.has(s.url))
   if(nameSources.length){
     const item=mk('article'),ul=mk('ul');item.append(mk('p','Источник написания имени','ot-cross'))
     for(const s of nameSources){const li=mk('li');li.append(sourceLink(s));ul.append(li)}item.append(ul);docs.append(item)
   }
   for(const id of p.refs)if(records[id])docs.append(docBlock(p,id))
   if(!p.refs.length&&!p.extraSources.length&&p.status==='family')docs.append(mk('p','Отдельный архивный документ для этой карточки пока не найден.','text-small ot-dim'))
 }
 function choose(id,recenter,scroll){
   if(!people.has(id))return
   if(selected!==id && location.hash!==personUrl(id))history.pushState(null,'',personUrl(id))
   selected=id;display();signal(recenter)
   if(scroll==='card'||scroll==='top-card'){
     const head=get('#ot-name');head.scrollIntoView({block:'nearest',behavior:'instant'})
   }
 }
 query.addEventListener('input',()=>{filter();signal(false)})
 query.addEventListener('keydown',e=>{if(e.key==='Enter'&&matches?.size===1){e.preventDefault();const id=[...matches][0];query.value='';filter();choose(id,true,'card')}if(e.key==='Escape'){query.value='';filter();signal(false)}})
 root.addEventListener('one-person',e=>choose(e.detail?.id,false,'card'))
 const ru=new Intl.PluralRules('ru')
 const countText=(n,forms)=>n+' '+forms[ru.select(n)]
 get('#ot-tally').textContent=countText(data.people.length,{one:'именная запись',few:'именные записи',many:'именных записей'})+' · '+countText(Object.keys(records).length,{one:'группа источников',few:'группы источников',many:'групп источников'})
 selected=selectedFromUrl();display();signal(false)
 window.addEventListener('hashchange',()=>{
    const id=selectedFromUrl()
    if(id===selected)return
    selected=id;query.value='';filter();display();signal(true)
 })
})()
