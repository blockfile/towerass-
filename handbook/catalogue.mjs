export function catalogue({g,esc,link,url,table,h,art,page,add}) {
const floorNos=Array.from({length:g.ATLAS.length},(_,i)=>i+1);
const classes=Object.entries(g.CLASSES), cards=Object.values(g.CARD_DEFS);
const cap=s=>s[0].toUpperCase()+s.slice(1);
const slotName=key=>g.SLOTS[key].name;
const author=weapon=>classes.find(([,c])=>c.weapon===weapon)?.[1].name;
const skillLink=(id,k)=>link('classes/'+k,g.SKILLS[id].name,'#skill-'+id);
const find=(label,groups,rows)=>`<div data-catalog><div class="filters"><input type="search" data-filter aria-label="${label}" placeholder="${label}…">
${groups.map(([key,name,choices])=>`<select data-key="${key}" aria-label="${name}"><option value="">${name}</option>${choices.map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select>`).join('')}
<button data-clear>Reset</button></div><div class="count" role="status">${rows.length} entries</div>${rows.join('')}</div>`;
const profile={
 warrior:'Stay close enough to parry. A defensive Warrior can draw attacks away from the party, while a damage build capitalizes on a broken enemy.',
 assassin:'Watch for an opening, close the distance and leave space for an escape. Poison rewards keeping pressure on one target.',
 mage:'Pick an element after checking the boss. Use lower ranks when there is little time between enemy attacks, and save long casts for safer windows.',
 cleric:'Watch the party list as closely as the boss. Pick a teammate before casting a direct heal, and keep enough mana to recover from a heavy hit.',
 bard:'Move with the group so allies can stay inside your songs. Position yourself before starting an area effect.',
 archer:'Keep space between you and the target. Check the active quiver when a boss resists an element, and watch mana when repeating shots.',
 monk:'Fight up close with paired knuckles. Spirit Spheres build on every third basic hit and each perfect defense. Fury costs five spheres. Asura Strike requires active Fury, five fresh spheres and mana. Its single neutral punch draws on ATK, STR, INT and all remaining mana. You land behind your target if there is room. The punch bypasses Tower armor and stops natural and basic-hit mana recovery for 20 seconds. In the arena, armor applies and exhaustion lasts 10 seconds. Champion specializes in burst damage. Ironheart protects the party.',
 necromancer:'Look for a fallen enemy before using a skill that raises the dead. Summons can keep pressure on enemies while you reposition.'
};
page('classes','Classes & skills',`Compare ${classes.length} starting classes. Pick a hero to inspect individual ranks, skill requirements and both advanced jobs.`,
`<div class="roster">${classes.map(([id,c])=>`<a href="/classes/${id}/">${art(c.basic)}<div><b>${c.name}</b><small>${c.role} · ${cap(c.weapon)}</small><p>${esc(c.summary)}</p>${g.jobsOf(id).map(j=>j.name).join(' · ')}</div></a>`).join('')}</div>`,
{wide:true,related:['progression','combat']});
for(const [id,c] of classes){
  const key='classes/'+id, seen=new Set();
  function skill(sid){
    const s=g.SKILLS[sid], loc=g.placeOfSkill(sid);
    if(s.kind==='chain'||seen.has(sid))return '';
    seen.add(sid);
    const passive=s.kind==='passive', basic=sid===c.basic;
    const kind=basic?'Basic attack':passive?'Passive':'Active';
    const level=loc?.opens?'Job '+loc.opens:'';
    const max=s.max||1;
    const ranks=Array.from({length:max},(_,i)=>i+1);
    const requirements=[loc?.needs,loc?.also].filter(Boolean);
    add(s.name,url(key)+'#skill-'+sid,`${c.name} · ${kind} ${level} · ${g.skillWords(sid,1)}`,'Skills');
    return `<details id="skill-${sid}"><summary>${art(sid)}<b>${esc(s.name)}</b><span>${kind} ${level?'· '+level:''}</span></summary><div class="skillbody">
    ${requirements.map(need=>`<small>Requires ${skillLink(need.id,id)} at rank ${need.level}.</small>`).join(' ')}
    ${max>1?`<label>Rank <select data-rank>${ranks.map(r=>`<option>${r}</option>`).join('')}</select></label>`:''}
    ${ranks.map(r=>{
      const a=g.skillAt(sid,r);
      const cost=passive?'':`<div class="metrics">${sid==='asuraStrike'?'All remaining':a.mana||0} mana · ${a.attackPaced||basic?'Attack speed':a.cd?a.cd+' s cooldown':'No cooldown'}${a.wind?' · '+a.wind+' s windup':''}</div>`;
      return `<div data-level="${r}" ${r>1?'hidden':''}><p>${esc(g.skillWords(sid,r))}</p>${cost}</div>`;
    }).join('')}</div></details>`;
  }
  page(key,c.name,`${c.role} · ${cap(c.weapon)}. ${profile[id]}`,
    `<div class="note">${art(c.basic)}<strong>${esc(c.passive.name)}</strong> ${esc(c.passive.desc)}</div>`+
    `<p>Open a skill and switch ranks to see base values before gear, stats or temporary effects. Your ${link('progression','skill points')} are shared between jobs.</p>`+
    h('basic','Basic attack')+skill(c.basic)+
    c.paths.map(path=>h(path.id,path.name)+`<p>${path.role} · ${esc(path.desc)}</p>`+path.skills.map(skill).join('')).join('')+
    g.jobsOf(id).map(j=>h(j.id,j.name)+`<p>Advanced job · ${j.role} · Bonuses to ${j.stats.join(' and ').toUpperCase()}</p>`+g.jobSkills(j.id).map(skill).join('')).join(''),
    {related:['classes','progression','gear']});
}
const best=b=>g.bestElements(b).map(id=>g.ELEMENTS[id].name+' '+g.propertyRate(b,id)+'%').join(', ')||'No bonus weakness';
const elemRates=b=>Object.entries(g.ELEMENTS).map(([key,e])=>[e.name,g.propertyRate(b,key)]).sort((a,b)=>b[1]-a[1]);
page('elements','Elements & ailments','Read the percentage next to an attack element to see how effective it is against this enemy.',
h('rates','Reading a weakness')+`<p>A rate of 125% means an otherwise identical 100 damage hit becomes 125. At 75% it becomes 75. The boss’s property describes its defenses. Look for the highest incoming damage rate when choosing a spell, ${link('gear','arrow')} or enchantment.</p>
<p>For example, the Mother of Threads on ${link('floors/6','Floor 6')} has ${g.propertyLabel(g.bossOf(6))}. Her best matchup for the attacker is ${best(g.bossOf(6))}. Other enemies on the same floor can have different defenses.</p>`+
[true,false].map(bad=>h(bad?'ailments':'buffs',bad?'Harmful effects':'Beneficial effects')+
g.STATUS_ORDER.filter(k=>!!g.STATUSES[k].bad===bad).map(k=>{
  const s=g.STATUSES[k];
  add(s.name,url('elements')+'#effect-'+k,s.desc,'Status effects');
  return `<div class="record" id="effect-${k}"><b>${esc(s.name)}</b><span>${esc(s.desc)}</span></div>`;
}).join('')).join(''),{related:['floors','combat']});
const region=n=>g.regionOf(n).name;
const regionList=[...new Set(floorNos.map(region))].map(name=>[name,name]);
const floorLink=n=>link('floors/'+n,'Floor '+n);
const gearLink=i=>link('items',i.name,'#item-'+i.id);
const cardLink=c=>link('cards',c.name,'#card-'+c.id);
function route(n){
  if(n===100)return '<p>Eight memorials mark the last ascent. There is no miniboss on this floor.</p>';
  const {nodes,edges,main,mini}=g.atlasLab(n,0).atlas;
  const xs=nodes.map(p=>p.x), ys=nodes.map(p=>p.z);
  const box=arr=>[Math.min(...arr)-9,Math.max(...arr)-Math.min(...arr)+18];
  const [x,w]=box(xs),[y,height]=box(ys);
  const pos=i=>xs[i]+','+ys[i];
  return `<figure class="map"><svg role="img" aria-label="Route through ${esc(g.ATLAS[n-1].site)} from the entrance to the stairs" viewBox="${x} ${y} ${w} ${height}">
  ${edges.map(([i,j])=>`<path d="M${pos(i)}L${pos(j)}"/>`).join('')}
  <polyline points="${main.map(pos).join(' ')}"/>
  ${nodes.map((_,i)=>`<circle cx="${xs[i]}" cy="${ys[i]}" r="${i===mini||i===main[0]||i===main.at(-1)?4:1.6}" fill="${i===mini?'#f59277':i===main[0]?'#4cdaca':i===main.at(-1)?'#ffcc69':'#e7effc'}"/>`).join('')}</svg>
  <figcaption><b>Entrance</b> · <b>Miniboss</b> · <b>Stairs</b> · The gold line marks the main route. Each of the ${edges.length} walkways has a pack and a trap. Gold stars in the game mark rare packs.</figcaption></figure>`;
}
const sources=new Map();
for(const n of floorNos){
  const b=g.bossOf(n),f=g.floorOf(n), a=g.ATLAS[n-1];
  const pool=[...new Map([...g.WEAPON_KINDS.flatMap(w=>g.lootOf(n,w)),g.relicOf(b.id)].filter(Boolean).map(i=>[i.id,i])).values()];
  for(const i of pool){
    if(!sources.has(i.id))sources.set(i.id,[]);
    sources.get(i.id).push(n);
  }
  const drops=cards.filter(c=>c.floor===n);
  const effects=Object.entries(b.ailments||{}).map(([atk,v])=>`${cap(atk)} · ${link('elements',g.STATUSES[v.id].name,'#effect-'+v.id)} ${v.time}s`);
  const key='floors/'+n;
  add(b.name,url(key)+'#boss',`Floor ${n} · ${f.name} · ${best(b)}`,'Bosses');
  add(a.site,url(key)+'#route',`Floor ${n} · ${a.foe}`,'Routes');
  page(key,`Floor ${n} · ${f.name}`,`${region(n)} · ${f.lore}`,
    `<div class="pager">${n>1?link('floors/'+(n-1),'← Floor '+(n-1)):''}${link('floors','All floors')}${n<100?link('floors/'+(n+1),'Floor '+(n+1)+' →'):''}</div>`+
    h('boss',b.name)+`<div class="note"><strong>${g.propertyLabel(b)} · ${cap(b.race)} · ${cap(b.size)}</strong><p>${esc(b.desc)}</p><b>${best(b)}</b>${effects.length?`<p>${effects.join(' · ')}</p>`:''}</div>`+
    `<p>${link('elements','Incoming damage')} by attack type</p><div class="rates">${elemRates(b).map(([name,value])=>`<span class="${value>100?'good':value<100?'bad':''}">${name} <b>${value}%</b></span>`).join('')}</div>`+
    h('route',a.site)+`<p>${n<100?'Miniboss · '+esc(a.foe)+'<br>':''}Stair seal · ${esc(g.stairSeal(n).name)}</p>`+route(n)+
    (f.minions.length?`<p>Watch for ${f.minions.map(m=>g.ENEMIES[m].name).join(' and ')}.</p>`:'')+
    h('difficulty','Difficulty')+`<p>Recommended party size · ${g.recommendedParty(n)}. ${link('party','Party size and level')} can change the enemies you face.</p>`+
    table(['Mode','Entry level','Suggested power'],g.DIFFICULTY_IDS.map(d=>[cap(d),g.levelFor(n,d),g.recommendedPower(n,d).toLocaleString('en-US')]))+
    h('loot','Possible drops')+`<p>Loot rolls are individual. A party member may find a different item.</p>`+
    table(['Gear','Slot'],pool.map(i=>[art(i.id,'items')+gearLink(i),i.weapon?author(i.weapon)+' weapon':slotName(i.slot)]))+
    table(['Monster card','Slot','Effect'],drops.map(c=>[cardLink(c),slotName(c.slot),esc(g.cardText(c.id))])),
    {related:['explore','floors','cards']});
}
page('floors','Floor atlas','Find a floor by name, number, region, miniboss or boss. Open a floor for the route, elemental matchups, entry requirements and drops.',
find('Search floors',[['region','All regions',regionList]],floorNos.map(n=>{
 const f=g.floorOf(n),b=g.bossOf(n),a=g.ATLAS[n-1];
 return `<a class="floor" data-row data-region="${esc(region(n))}" href="/floors/${n}/"><strong>${String(n).padStart(2,'0')}</strong><div><b>${esc(f.name)}</b><small>${esc(region(n))} · ${esc(a.site)} · ${esc(a.foe)}</small></div><div>${esc(b.name)}<small>${best(b)}</small></div><span>→</span></a>`;
})),{wide:true,related:['explore','elements']});
const statName=s=>g.STATS[s]?.name||s.toUpperCase();
const slots=items=>[...new Set(items.map(i=>i.slot))].map(s=>[s,slotName(s)]);
const items=Object.values(g.ITEM_TEMPLATES).sort((a,b)=>a.floor-b.floor);
page('items','Item catalogue',`Browse ${items.length} designs. The reference shows stat types at Rare quality. Level, rarity, enhancements and cards change the final numbers.`,
find('Search gear or stats',[['slot','All slots',slots(items)],['region','All regions',regionList]],items.map(i=>{
 const src=sources.get(i.id)||[];
 const cls=i.weapon?author(i.weapon):'All classes';
 const profile=g.itemProfile(i,'rare');
 const stats=[...new Set([...Object.keys(profile.weights),...profile.subs])].map(statName).join(', ');
 const detail=`${slotName(i.slot)} · ${cls} · ${stats}`;
 const anchor='item-'+i.id;
 add(i.name,url('items')+'#'+anchor,detail,'Gear');
 return `<div class="record" id="${anchor}" data-row data-slot="${i.slot}" data-region="${esc(region(i.floor))}">${art(i.id,'items')}<div><b>${esc(i.name)}</b><small>${esc(detail)}</small>
 ${i.power?`<div>${esc(g.powerWords(i.power))}</div>`:''}${i.bound?`<div>Above Rare · ${esc(g.BOUND[i.bound].name)}</div>`:''}</div><span>${src.length?src.map(floorLink).join(', '):'Special gear'}</span></div>`;
})),{wide:true,related:['gear','forge']});
page('cards','Monster cards',`Look up ${cards.length} cards by monster, effect or slot. Rates below are for Normal difficulty per eligible roll. On Explore, starred pack leaders have a ${g.RARE_LEADER_CARD_RATE * 100}% chance to drop their usual monster card. Each escort has the listed rate. Special hunts require the named monster to appear.`,
find('Search cards or effects',[['slot','All slots',slots(cards)],['region','All regions',regionList]],cards.map(c=>{
 const anchor='card-'+c.id, desc=g.cardText(c.id);
 add(c.name+' card',url('cards')+'#'+anchor,`${slotName(c.slot)} · ${desc}`,'Cards');
 return `<div class="record" data-row id="${anchor}" data-slot="${c.slot}" data-region="${esc(region(c.floor))}"><div><b>${esc(c.name)}</b><small>${c.rank} · ${slotName(c.slot)} · ${c.family}</small>${esc(desc)}</div><span>${floorLink(c.floor)}<small>${Number((g.cardChance(c.id,'normal')*100).toFixed(4))}%</small></span></div>`;
})),{wide:true,related:['forge','floors']});
}
