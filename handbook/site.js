const $=selector=>document.querySelector(selector);
const all=selector=>[...document.querySelectorAll(selector)];
const nav=$('#nav'),menu=$('.menu'),veil=$('.veil');
function showMenu(open){
  nav.classList.toggle('open',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.setAttribute('aria-label',open?'Close navigation':'Open navigation');
  veil.hidden=!open;
  if(open)nav.querySelector('[aria-current]')?.focus();
}
menu.onclick=()=>showMenu(veil.hidden);
veil.onclick=()=>showMenu(false);
window.matchMedia('(max-width:920px)').onchange=()=>showMenu(false);
const active=nav.querySelector('[aria-current]');
if(active&&active.offsetTop>nav.clientHeight-45)nav.scrollTop=active.offsetTop-nav.clientHeight/2;
const search=$('#finder'),field=$('#finder input'),hits=$('#hits');
let data,selected=-1;
const lower=s=>s.toLowerCase().replaceAll('’',"'");
function matches(){
  if(!data)return;
  const query=lower(field.value.trim()),terms=query.split(/\s+/);
  const score=entry=>entry.name===query?0:entry.name.startsWith(query)?1:entry.name.includes(query)?2:3;
  const found=data.filter(r=>terms.every(t=>r.text.includes(t))).sort((a,b)=>score(a)-score(b)).slice(0,35);
  hits.replaceChildren();
  selected=-1;
  if(!found.length)hits.textContent='No results. Try a boss, skill or item name.';
  for(const {row:[title,path,detail,group]} of found){
    const a=document.createElement('a');
    a.href=path;
    for(const [tag,text] of [['span',group],['b',title],['small',detail]]){
      const el=document.createElement(tag);
      el.textContent=text;
      a.append(el);
    }
    a.onclick=()=>search.close();
    hits.append(a);
  }
  hits.scrollTop=0;
}
async function openSearch(){
  showMenu(false);
  search.showModal();
  field.value='';
  field.focus();
  if(!data){
    hits.textContent='Searching…';
    try{
      const rows=await (await fetch('/search.json')).json();
      data=rows.map(row=>({row,name:lower(row[0]),text:lower([row[0],row[2],row[3]].join(' '))}));
    }catch{
      hits.textContent='Search could not load. Reopen it to try again.';
    }
  }
  matches();
}
$('.search').onclick=openSearch;
$('.findbar button').onclick=()=>search.close();
field.oninput=matches;
field.onkeydown=e=>{
  const results=hits.children;
  if(!results.length)return;
  if(e.key==='Enter')results[Math.max(0,selected)].click();
  if(['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();
    results[selected]?.classList.remove('active');
    selected=Math.max(0,Math.min(results.length-1,selected+(e.key==='ArrowDown'?1:-1)));
    results[selected].classList.add('active');
    results[selected].scrollIntoView({block:'nearest'});
  }
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!veil.hidden){showMenu(false);menu.focus()}
  if(search.open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(e.key==='/'||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){
    e.preventDefault();
    openSearch();
  }
});
const records=all('[data-row]').map(el=>[el,lower(el.textContent)]);
const filter=$('[data-filter]'),choices=all('[data-key]');
function refine(){
  const terms=lower(filter.value.trim()).split(/\s+/);
  let count=0;
  for(const [row,text] of records){
    row.hidden=!terms.every(t=>text.includes(t))||choices.some(c=>c.value&&row.dataset[c.dataset.key]!==c.value);
    if(!row.hidden)count++;
  }
  $('.count').textContent=count?`${count} of ${records.length} entries`:'No matching entries. Try a different filter.';
}
function reset(){
  for(const el of [filter,...choices])el.value='';
  refine();
}
if(filter){
  filter.oninput=refine;
  for(const choice of choices)choice.onchange=refine;
  $('[data-clear]').onclick=reset;
}
for(const rank of all('[data-rank]')){
  rank.onchange=()=>{
    for(const el of rank.closest('details').querySelectorAll('[data-level]'))el.hidden=el.dataset.level!==rank.value;
  };
}
function reveal(){
  const el=document.getElementById(location.hash.slice(1));
  if(!el)return;
  if(el.hidden&&filter)reset();
  if(el.tagName==='DETAILS')el.open=true;
  requestAnimationFrame(()=>el.scrollIntoView({block:'start'}));
}
addEventListener('hashchange',reveal);
addEventListener('load',reveal);
document.addEventListener('click',e=>{
  const href=e.target.closest('a')?.href;
  if(href===location.href&&location.hash)reveal();
});
const toc=all('aside a');
if(toc.length){
  const sync=()=>{
    const current=toc.findLast(a=>document.getElementById(a.hash.slice(1)).getBoundingClientRect().top<=120);
    for(const a of toc){
      if(a===current)a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
    }
  };
  sync();
  addEventListener('scroll',sync,{passive:true});
}
const copy=$('#copy');
if(copy)copy.onclick=async()=>{
  try{await navigator.clipboard.writeText($('#template').textContent);copy.textContent='Copied'}
  catch{copy.textContent='Select the text above to copy it'}
};
