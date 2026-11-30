(()=>{
 const root=document.getElementById('one-family')
 const get=(selector)=>root.querySelector(selector)
 const data=JSON.parse(get('#one-map-data').textContent)
 const people=new Map(data.people.map(p=>[p.id,p]))
 const incident=new Map(data.people.map(p=>[p.id,[]]))
 for(const e of data.edges){
   incident.get(e.a).push({id:e.b,kind:e.kind})
   incident.get(e.b).push({id:e.a,kind:e.kind})
 }
 const query=get('#ot-query')
 const renderCard=window.createAtlasPersonCard(get('#ot-person'),data,id=>personLink(id,'link'))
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
   get('#ot-found').textContent=matches.size?'Найдено '+matches.size:'Совпадений нет'
   for(const id of matches){
     const li=mk('li');li.append(personLink(id,'search'))
     if(people.get(id).sameName)li.append(mk('span',' · '+people.get(id).disambiguator,'text-small ot-dim'))
     options.append(li)
   }
 }
 function choose(id,recenter,scroll){
   if(!people.has(id))return
   if(selected!==id && location.hash!==personUrl(id))history.pushState(null,'',personUrl(id))
   selected=id;renderCard(people.get(selected));signal(recenter)
   if(scroll==='card'||scroll==='top-card'){
     const head=get('#ot-name');head.scrollIntoView({block:'nearest',behavior:'instant'})
   }
 }
 query.addEventListener('input',()=>{filter();signal(false)})
 query.addEventListener('keydown',e=>{if(e.key==='Enter'&&matches?.size===1){e.preventDefault();const id=[...matches][0];query.value='';filter();choose(id,true,'card')}if(e.key==='Escape'){query.value='';filter();signal(false)}})
 root.addEventListener('one-person',e=>choose(e.detail?.id,false,'card'))
 const ru=new Intl.PluralRules('ru')
 const countText=(n,forms)=>n+' '+forms[ru.select(n)]
 get('#ot-tally').textContent=countText(data.people.length,{one:'человек',few:'человека',many:'человек'})
 selected=selectedFromUrl();renderCard(people.get(selected));signal(false)
 window.addEventListener('hashchange',()=>{
    const id=selectedFromUrl()
    if(id===selected)return
    selected=id;query.value='';filter();renderCard(people.get(selected));signal(true)
 })
})()
