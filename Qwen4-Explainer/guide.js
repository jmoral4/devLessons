const get=id=>document.getElementById(id), modal=document.querySelector('dialog'),query=get('query')
function renderResults(){
 const words=query.value.trim().toLowerCase().split(/\s+/),results=get('results')
 results.replaceChildren()
 const rank=entry=>words.reduce((score,w)=>score+(entry[2].toLowerCase().includes(w)?2:0)+(entry[1].toLowerCase().includes(w)?1:0),0)
 const sorted=query.value.trim()?[...entries].sort((a,b)=>rank(b)-rank(a)):entries
 for(const [url,chapter,title,body] of sorted){
 if(!query.value.trim()&&url.includes('#'))continue
 if(!words.every(w=>(chapter+' '+title+' '+body).toLowerCase().includes(w)))continue
 const a=document.createElement('a'),s=document.createElement('small')
 a.href=url;s.textContent=chapter;a.append(s,title);a.onclick=()=>modal.close();results.append(a)
 }
 if(!results.childElementCount)results.textContent='No matches. Try “router”, “cache” or “RoPE”.'
}
get('search').onclick=()=>{query.value='';renderResults();modal.showModal();query.focus()}
query.oninput=renderResults
modal.querySelector('form').onsubmit=e=>{if(e.submitter===null){e.preventDefault();get('results').firstElementChild?.click()}}
query.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();get('results').firstElementChild?.click()}}
const menu=get('menu'),nav=document.querySelector('nav')
menu.onclick=()=>menu.setAttribute('aria-expanded',nav.classList.toggle('open'))
document.addEventListener('click',e=>{if(nav.classList.contains('open')&&!nav.contains(e.target)&&e.target!==menu)menu.click();if(e.target===modal)modal.close()})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&nav.classList.contains('open'))menu.click()
 if((e.key==='/'||((e.ctrlKey||e.metaKey)&&e.key==='k'))&&!modal.open&&!e.target.matches('input,textarea,select')){e.preventDefault();get('search').click()}
})
for(const table of document.querySelectorAll('main table')){
 const wrap=document.createElement('div');wrap.className='wide';table.before(wrap);wrap.append(table)
}
for(const svg of document.querySelectorAll('.lesson figure>svg')){
 const wrap=document.createElement('div');wrap.className='plot';svg.before(wrap);wrap.append(svg)
 const zoom=document.createElement('button')
 zoom.className='zoom'
 zoom.textContent='Enlarge diagram'
 zoom.onclick=()=>{const large=wrap.classList.toggle('large');zoom.textContent=large?'Fit diagram':'Enlarge diagram';wrap.scrollLeft=0}
 wrap.after(zoom)
}


// Anchors from search and other chapters can land inside technical sections.
function revealSection(){
 const target=document.getElementById(location.hash.slice(1))
 if(!target)return
 let changed=false
 for(let el=target.parentElement;el;el=el.parentElement){
  if(el.matches('details:not([open])')){el.open=true;changed=true}
 }
 if(changed)target.scrollIntoView()
}
window.addEventListener('hashchange',revealSection)
revealSection()
