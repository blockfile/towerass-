export function articles({g,esc,link,url,table,fig,h,art,page,add,game,svg}) {
const {MAX_LEVEL,JOB_MAX,JOB_BASE,FIRST_JOB}=g;
const list=(rows,ordered=false)=>{const tag=ordered?'ol':'ul';return `<${tag}>${rows.map(x=>`<li>${x}</li>`).join('')}</${tag}>`};
const p=(...xs)=>xs.map(x=>`<p>${x}</p>`).join('');
const note=(title,text)=>`<div class="note"><strong>${title}</strong> ${text}</div>`;
const section=(id,title,...paragraphs)=>h(id,title)+p(...paragraphs);
const btn=(url,text)=>`<a class="action" href="${url}">${text} <span>↗</span></a>`;
const floor=n=>link('floors/'+n,'Floor '+n);
const arrival=label=>link('town',label,'#arrival');
const jobCount=g.CLASS_IDS.reduce((n,id)=>n+g.jobsOf(id).length,0);
add('Lastlight arrival cinematic','/town/#arrival','Watch the Tower flight over the water to the town square. Skip or replay the entry scene.','Getting started');
add('Mobile sprint and jump','/controls/#movement','Use the joystick ring to sprint in town and on dungeon roads.','Controls');
add('FPS and graphics settings','/controls/#performance','Frame limits, adaptive graphics and the ping display.','Controls');
add('Buff auras','/combat/#auras','Recognize active buffs on your hero and teammates.','Combat');
add('Monk · Asura Strike','/updates/#asura','A stronger single-target punch that carries you through your enemy.','The project');
add('Champion · Zen','/updates/#zen','Zen fills five Spirit Spheres on a shorter cooldown.','The project');
add('Archer and Sharpshooter','/updates/#archer','Long draw becomes Improve Concentration. Siege arrow becomes Wind Walker. Beyond the horizon can finish wounded enemies.','The project');
add('Monk and the skill update','/updates/#skills','December patch notes for all eight classes and their advanced jobs.','The project');
page('','Project overview','The Ascension is a real-time browser RPG. Explore the project, read the development log and look up the heroes, equipment and 100 floors of the Tower.',`
<div class="mast"><div class="eyebrow">Project documentation</div><h1>The Ascension</h1>
<p>A co-op RPG in your browser. Choose a hero, gather your party in Lastlight and climb a tower with a different boss on every floor.</p>
<div class="actions">${btn('/start/','Start your climb')}<a href="/updates/">Latest patch notes →</a></div></div>
<div class="facts">${[[g.ATLAS.length,'Tower floors','floors'],[g.CLASS_IDS.length,'Hero classes','classes'],[jobCount,'Advanced jobs','progression'],['1–8','Players','party']].map(([num,label,path])=>`<a href="/${path}/"><b>${num}</b><span>${label}</span></a>`).join('')}</div>
<div class="sectiontitle"><h2>Explore the project</h2><span></span></div>
<div class="features">${[
  ['classes','hall','Heroes & skills','Compare classes, jobs and skill ranks.'],
  ['floors','road91','Floor atlas','Scout routes, boss weaknesses and loot.'],
  ['forge','forge','The Forge','Plan upgrades, sockets and monster cards.'],
].map(([key,image,title,text])=>`<a href="/${key}/"><img src="/media/${image}.${image==='road91'?'jpg':'webp'}" alt=""><div><b>${title} <span>→</span></b>${text}</div></a>`).join('')}</div>
<div class="sectiontitle"><h2>What’s new</h2><span></span></div>
<div class="featureStory"><img src="/media/lastlight-bay.jpg" alt="A sailboat crossing the bay below the Tower."><div><div class="eyebrow">31 December 2026</div><h3>Flying into Lastlight</h3><p>Follow the camera from the Tower’s crown to the bay and into the square. Meet the Monk and see what changed for your class.</p>${arrival('Watch the arrival →')} · ${link('updates','Patch notes →')}</div></div>
${section('vision','What kind of game is this?','Each run starts in Lastlight. Walk to the smith, visit the Market, meet other heroes at the fountain or head straight to the gate. On a run you can read enemy windups, dodge a crossing attack and decide whether to stop for a teammate or push ahead.','A solo hero can enter the Tower. Later encounters favor a group that can split duties between damage, protection and recovery. There are no required class slots. Your build also carries into the separate PvP arena.')}
<div class="indexlinks">${[['technology','Under the hood','How movement, combat and rewards stay in sync'],['devlog','From the first prototype','See how the original four classes evolved'],['testing','Help test the game','Try a run and send a reproducible report'],['account','Before you sign in','Email, wallets and character progress']].map(([k,t,s])=>`<a href="/${k}/"><b>${t} →</b>${s}</a>`).join('')}</div>`,{wide:true});

page('world','Lastlight and the eight regions','A lantern-lit town sits below a tower that holds a forest, a desert, a drowned court and the remains of the sky.',
  section('lastlight','The town below the gate','From the fountain you can see the stairs to the gate. The shops behind you are where a party prepares for a climb and where it returns to spend what it found. Follow the main road to the Tower or stop in the square to meet other heroes.')+
  fig('town-square','The fountain, trees and market stalls in the center of Lastlight.','The road past the fountain leads to the Tower gate.')+
  section('climb','The first hundred floors',`The first floor opens with a warning. “${esc(g.floorOf(1).lore)}” Each region has its own places and guardians. Read the short lines beneath the floor names for a glimpse of what happened before your party arrived.`)+
  g.ATLAS.map((_,i)=>g.regionOf(i+1)).filter((r,i)=>r.floors[0]===i+1).map(r=>{
    const {id}=r;
    const [first,last]=r.floors;
    return h('region-'+id,r.name)+p(esc(r.summary),`${floor(first)} · ${esc(g.floorOf(first).name)} → ${floor(last)} · ${esc(g.floorOf(last).name)}`);
  }).join(''),{related:['town','explore','floors']});

page('devlog','Devlog #1 · The first climb','A look back at the expedition release, when the original four classes had grown to seven and parties of eight could climb together.',
section('start','The first version','The earliest build already had the idea that held everything together. You could scroll up the outside of the Tower, see the floors go by and choose who you wanted to be when you went inside. You could bring four friends. There was no town to meet them in yet.')+
`<div class="pair">${fig('xfirst','Original title screen with a sunset view of the Tower.','The first saved build')}${fig('xnow','Title screen with the gold crest and Lastlight gate.','The entrance in the expeditions update')}</div>`+
section('party','From four heroes to seven','The Warrior, Assassin, Mage and Cleric were the original four. A Bard brought music into the party. The Archer gave players a reason to care about sight lines and arrow types. The Necromancer turned the creatures you just defeated into an army you could take up the stairs.')+
`<div class="pair">${fig('xfirstClasses','Warrior, Assassin, Mage and Cleric in the original selection screen.','The original four')}${fig('xnowClasses','Seven playable heroes with Warrior selected.','The roster before the Monk')}</div>`+
section('town','Somewhere to meet','Lastlight gave the party a place to gather between runs. You can now walk through a shop door, speak to a merchant and leave through the same door. The Hero panel opens over the scene, so changing a skill doesn’t send you back through town.')+
fig('gemHometown','Two Warriors facing the fountain of Lastlight.','Lastlight before the coastal rebuild')+
note('Since Devlog #1',`The ${link('classes/monk','Monk')} joined as the eighth class. You can now ${arrival('watch the flight into the rebuilt town')}.`)+
section('road','The problem with the next room','A different boss on each floor helped, but getting to the fight still felt familiar. Choose a doorway. Clear the room. Do it again. The new routes let scouts get ahead of the group and pull a patrol while someone else checks a cache.','That freedom exposed a problem on Floor 88. The Cistern Giant dashed across a gap and stranded itself on a different path. In a simulated run the party spent the rest of an hour-long test staring at it. We changed charges to stop at the edge. The same test then cleared the floor in 17 minutes and 7 seconds.')+
fig('road91','A hero on a purple stone causeway between floating platforms.','The new approach on Floor 91')+
section('next','What we want to learn next','When you finish your first climb, which detour would you take again? Which room made you wish you had a friend with you? Those answers are more useful than a perfect run.')+
btn(game,'Play The Ascension'),{related:['testing','updates','technology']});

page('updates','Patch notes','Changes to the live game, grouped by what players will notice. Dates follow the project’s release history.',
h('skill-motion','3 January 2027 · Skill animations')+
p('Watch an Archer draw for a high volley, an Assassin throw a fan of knives or a Monk plant a foot for Asura Strike. Skill animations now follow the hands and weapons through windup, contact and recovery. Channeled skills move with the first hit and each pulse that follows.')+
p('Open Hero → Skills and select a skill to watch its preview. Passive bonuses show their effect or the action that triggers them. These visual changes leave skill costs, timings and damage unchanged.')+
`<figure><video controls playsinline preload="none" poster="/media/skill-motion.jpg" width="1280" height="720" aria-label="Skill animations from all eight classes" aria-describedby="skills-caption" src="/media/skill-motion.mp4"></video>
<figcaption id="skills-caption">Ten skills in 29 seconds, from Quick Arrow to Asura Strike. <a href="/media/skill-motion.mp4">Watch the silent preview</a></figcaption></figure>`+
h('tower-remaster','3 January 2027 · A new view of the Tower')+
p('All 100 floors now have an isometric camera alongside Follow and Overhead. Press B to cycle views. On phones, open the three dots and tap the camera button. You can switch while exploring or fighting a boss.')+
p('Look for each guardian’s seal in the floor of its hall. The light, braziers and stonework change as you climb. Watch how the bosses draw back before a strike. All eight hero classes also have new details, from the Archer’s quiver to the crests stitched into the long cloaks.')+
h('draught-timers','3 January 2027 · Independent draught timers')+
p('You can drink a health draught and a mana draught back-to-back. Both mana bottles share one cooldown. On every floor, wide screens show your HP and MP in the two globes beside the skills. The upper bars return whenever the globes are hidden.')+
h('threshold-light','3 January 2027 · The Threshold by firelight')+
p('Floor 1 has a new twilight causeway, worn stonework and a candlelit hall for the Gatekeeper. Watch for the blue glass breaking at the tip of his strike. The timing, damage and rewards are unchanged.')+
p('Press B or tap the camera button to cycle through Follow, Overhead and Isometric on Floor 1. On phones, tap the three dots to show the camera button. On larger screens, the red and blue globes beside the skill bar show current HP and mana.')+
h('boss-art','1 January 2027 · All 100 guardians')+
p('Every floor now has a boss entrance and an arena dressed for its guardian. Look for stained glass behind the Lampkeeper, coral around the Tidewarden and twin suns at the summit. The gems on the boss health bar echo the guardian’s element. The patterns in the stone are decoration. Follow the moving attack warnings to dodge or parry.')+
p('Move to leave the close-up early, or enable reduced motion to skip it. The camera pulls back before the first attack. Boss health, attack timing and rewards are unchanged.')+
h('threshold','1 January 2027 · The Threshold')+
p('On Floor 1, the Gatekeeper now descends in front of a stained-glass dial. Move to pull the camera back early. The wide view returns before the first attack, and reduced motion skips the close-up. Watch the key sword for the windup and the ground for the attack path. Gold still means you can parry. Dodge red attacks.')+
h('full-mp','31 December 2026 · Full MP draught')+
p(`Ysolt at the Still now sells a purple ${link('combat','Full MP draught','#draughts')}. A bottle starts at 90 gold and restores 100% of maximum MP. Press G or tap the purple bottle. A full mana bar keeps the bottle in your bag.`)+
h('auras','31 December 2026 · Buff auras')+
p(`All eight classes now show ${link('combat','buff auras','#auras')} during combat and in skill previews. Teammates’ auras appear fainter to keep enemy attacks visible.`)+
h('asura','31 December 2026 · Asura Strike')+
p(`${link('classes/monk','Asura Strike','#skill-asuraStrike')} drives you through one enemy. You land on the far side when there is room. A wall or gap keeps you in front. An interrupted cast or a dodged blow won’t move you.`)+
p('In the Tower, every 160 mana spent adds another full hit’s worth of damage to that single punch. It ignores armor. Wards, resistances and boss phase limits still apply. Natural and basic-hit mana recovery stop for 20 seconds. Mana draughts and ally support still work.')+
p('In the arena, the punch uses the previous damage curve, respects armor and leaves you exhausted for 10 seconds.')+
h('zen','31 December 2026 · Champion')+
p(`${link('classes/monk','Zen','#skill-zen')} fills all five Spirit Spheres and no longer grants a shield. Its base cooldown drops from 6 seconds at rank 1 to 4 seconds at rank 5 and 2 seconds at rank 10. DEX and cooldown bonuses from gear shorten it further.`)+
h('archer','31 December 2026 · Archer and Sharpshooter')+
p('Your ranks and saved keys carry over. Both new buffs work without a target and spend mana without using arrows.')+
list([
 `Long draw becomes ${link('classes/archer','Improve Concentration','#skill-longDraw')}. At rank 10, you gain 14 DEX and 14 AGI for 9 seconds.`,
 `Siege arrow becomes ${link('classes/archer','Wind Walker','#skill-lanceBolt')}. At rank 5, you and your active teammates gain 20% movement speed and 5 percentage points of evasion for about 8.6 seconds. Boss attacks ignore evasion. If Swift is active, the stronger speed boost applies.`,
 `${link('classes/archer','Beyond the horizon','#skill-horizonShot')} keeps its charged, piercing shot and takes over Siege arrow’s finishing role. Each enemy below 25% HP takes 25% more damage from the shot. Its base cooldown is now 24 seconds.`,
 'Bodkin point and Steady breath now work with Pinning shot and Beyond the horizon. Arrow rhythm shortens the wait for Improve Concentration and Beyond the horizon.'
])+
h('lastlight','31 December 2026 · Lastlight and the Tower')+
fig('lastlight-bay','A sailboat off the coast of Lastlight, with the Tower above the palms.')+
p(`The flight into Lastlight starts at the crown of the Tower again. It drops between the clouds, passes the sailboats and ends behind your hero at the fountain. ${arrival('Watch the arrival or see how to skip it')}.`)+
list([
 'Each of the 100 floors now has scenery tied to its boss and element. The eight regions still group the floors in the atlas. Traps animate when they spring.',
 'In town and on the road, hold a direction to bring the camera around behind your hero. On a phone, push the stick past the upper ring to sprint and tap the jumping figure with your right thumb.',
 `Choose a frame limit in ${link('controls','Settings → Display','#performance')}. On phones, the compact battle HUD leaves more room to see enemies. Party messages fade after five seconds and remain in chat.`,
 `Choose Male or Female when you create a hero. This affects appearance only. In Hero → Equipment, open View hero to rotate your character and preview skills.`,
 `To bring back a fallen teammate in combat, you need a ${link('party','resurrection skill','#split')}. A hero wearing The Last Usher card can put Call back on a skill key.`
])+
h('skills','31 December 2026 · Monk and class skills')+
p(`The ${link('classes/monk','Monk')} fights with paired knuckles. Every third successful basic hit and each perfect defense grant a Spirit Sphere. At Job ${g.placeOfSkill('asuraStrike').opens}, you can learn ${link('classes/monk','Asura Strike','#skill-asuraStrike')} once Fury and Throw Spirit Sphere both reach rank 3. The strike spends your remaining mana and all five spheres.`,
`At Base ${JOB_BASE} and Job ${FIRST_JOB}, a Monk can choose ${link('classes/monk','Champion','#champion')} for damage or ${link('classes/monk','Ironheart','#ironheart')} to tank. Each hero spends one shared pool of skill points across both jobs.`,
'Some attacks now work as passives. If a key is empty, check Hero → Skills. Learned ranks carry over and a passive works without a key. Each example below shows rank 1. Select a passive to compare ranks and see its requirements.')+
`<div class="roster">${['anchorDrop','inkCut','rainNeedle','riverStone','brassBand','webBolt','cryptFrost','watchfulEye'].map(id=>{
  const {classId,job}=g.placeOfSkill(id);
  const hero=g.CLASSES[classId];
  return `<a href="${url('classes/'+classId)}#skill-${id}">${art(hero.basic)}<div><small>${esc(hero.name)} · ${esc(g.SUPERIOR[job].name)}</small><b>${esc(g.SKILLS[id].name)}</b><p>${esc(g.skillWords(id,1))}</p></div></a>`;
}).join('')}</div>`+
h('expeditions','30 December 2026 · Connected expeditions')+list([
 'Floors 1–99 each have 12–30 roaming packs. Every stretch of road on Explore has a pack and a trap. Minibosses stay in their chambers. Floor 100 keeps the memorial walk.',
 'Meet the shared road kill target and clear the required encounters to open the stairs. Gold stars mark rare packs. Each one cleared grants an extra ember if you win.',
 'Starred pack leaders now have a 0.15% personal card chance on victory, five times the usual 0.03%.',
 'Rare leaders and named variants can carry up to three traits. Hover over their icons or hold them on a touchscreen to check their effects and elemental matchups.',
 'Miniboss chambers now have a boss entrance, health and Break bars, elemental attack warnings and battle music. Watch for the roar at half health.',
 'Use M to choose a destination or join a distant fight. A single rally can bring the party back after a wipe on the approach.',
 'The Farm route opens once everyone has cleared the floor. Changing the party route clears ready checks.',
 'Charges stop at gaps. A displaced miniboss returns with its remaining health. A decoy can now be the target of a blink without stopping the run.',
 'Party text and opt-in voice work in the lobby and during the climb. The Forge shows the arrow shop to every hero. Forging materials come from Tower clears and player trade.'
])+h('benchmark','How long does a run take?')+
p('We simulated a geared party of eight on every floor from 81 through 99. The party sprinted, visited the full set of objectives on Explore and skipped the repeat stair puzzle. The times below cover wins. They exclude loading and player discussion.')+
table(['Route','Difficulty','Wins','Time range'],[['Explore','Normal','19 / 19','15:06–17:44'],['Explore','Legendary','18 / 19','17:02–21:43'],['Farm','Normal','19 / 19','4:56–6:48'],['Farm','Legendary','19 / 19','6:20–8:49']])+
p('There was one simulated attempt per floor, difficulty and route. On Legendary Explore the party fell before the boss on Floor 85 and spent over 20 minutes on five other floors. Your results depend on the rare traits you encounter, aim, equipment, teamwork and route choice.')+
h('arena','29–30 December 2026 · Parties and encounters')+list([
 'The Necromancer can raise fallen enemies and promote to Lich or Harbinger. Holdfast can redirect damage from multiple teammates.',
 'A cooperative stair seal precedes each boss. Late-fight rage, elemental attacks and ailments add new reasons to change equipment.',
 'Natural recovery starts after five seconds without HP loss. Each hero can now bring up to 15 draughts of each type.',
 'The Arena hosts Golem Guard and Free-for-all. Party fights now have compact controls, equipment sets and a separate quick bar.'
])+h('growth','26–28 December 2026 · The roster grows')+list([
 'Lastlight, the Bard and then the Archer joined the original build. Parties grew from five heroes to eight.',
 'Both job trees now share points. The fight bar has eight active skill slots. Items gained distinct physical and magic attack traits.',
 'Base and Job progression have separate experience bars. First jobs now cap at Job 40.'
]),{related:['explore','devlog','testing']});

page('technology','How the project works','A look at what the browser renders, what the game server decides, and how a party shares one climb.',
section('client','The world in your browser','React draws menus and the HUD. Three.js and React Three Fiber render the 3D town, equipment, creatures and attack effects. A shared library defines the floors, character growth, skills and equipment used by both the interface and the server.')+
`<div class="flow"><b>Browser<small>Input & 3D scene</small></b><span>⇄</span><b>Game server<small>Combat & party state</small></b><span>⇄</span><b>MongoDB<small>Heroes & rewards</small></b></div>`+
section('authority','Who decides whether a hit lands?','The client sends movement, aim and skill choices through a WebSocket. Each encounter advances on the server at 30 steps per second. It checks movement distance, cooldowns, mana, targets, damage and recovery. The browser can start showing movement before the next update arrives.','Boss attacks announce their shapes and impact times. A short allowance for network delay helps a timely dodge reach the server. The server returns the resulting positions, HP and events to everyone in the room.')+
section('maps','One map for everyone','Each exploration floor has an authored road plan. Client and server turn that plan into the same junctions, battle clearings and paths. The floor and day determine hazard placements. Live updates describe which patrols have woken up, which traps have fired and who is at the stair.','A returning player receives a snapshot of the encounter in progress. During testing, automated navigation checks walk the routes using the same collision rules as the game.')+
section('data','What persists','The Node.js and Express service handles accounts, hero changes, trading and run records. MongoDB holds saved characters, inventory and progression. A run reserves supplies at entry and settles each participant’s rewards separately. A repeat request cannot award the same hero the same result twice.','Checkpoints last only for the current run. The documentation is a separate static site, so searching the atlas never touches your character.')+
section('updates','Keeping the reference current','When these pages are built, the reference reads the same game definitions as the client and server. A skill page shows base values at a selected rank. Your in-game tooltip also includes the effects of your equipment and build.'),{related:['updates','account','testing']});

page('testing','Playtesting & feedback','You can help with a ten-minute first impression or a full party climb. Use your normal browser and tell us where you hesitated.',
h('try','Three useful tests')+list([
 'Create a hero and find the first boss without instructions. Write down the first button or map marker that confused you.',
 'Invite a friend. Split up at a junction, use party chat and try Join fight. Did both of you understand what the other player was doing?',
 'After a clear, compare Explore with Farm on the same floor. Record the difficulty, party size and how long each took.'
],true)+section('report','What to send','Reply to the project’s devlog on <a href="https://x.com/kur0ro99">X</a>. A short clip or screenshot helps when something is out of place. Crop personal details and private chat before sharing.')+
`<div class="report"><pre id="template">Floor and difficulty
Class, job and level
Party size and route
Device and browser
What I did
What I expected
What happened instead
Can I repeat it?</pre><button id="copy">Copy template</button></div>`+
section('help','If something goes wrong','If a hero stops following a route, try manual movement, reopen M and select the destination again. For a locked Farm route, check every member’s clear on that floor. A grey skill can mean insufficient mana, a missing target or an unequipped skill.','If your browser reloads mid-run, return promptly with the same hero. A long absence may forfeit the run. Include any error message you see in the report.'),{related:['controls','explore','party']});
page('start','Your first climb','From a fresh account to the first boss, with a quick checklist for the return trip.',
section('hero','1. Choose a hero',`Open <a href="${game}">The Ascension</a> and select Begin the climb. Create an email account or sign in with a supported wallet. Choose a class and select Male or Female. Drag the preview to see your hero from every angle. Gender affects appearance only. Name your hero to enter Lastlight. You can keep up to ${g.CHARACTER_LIMIT} characters on an account.`,
`Warrior is a forgiving starting point if you like to fight up close. Archer gives you space to watch attack warnings. Cleric is a good choice if you like keeping friends alive. ${link('classes','Compare classes and skills')}.`)+
fig('choose-monk','Choose your class with Monk selected. Tempest fist and Still mountain appear beside the hero.')+
section('town','2. Find the gate',`Your ${arrival('first flight into Lastlight')} ends beside the fountain. Walk past it toward the glowing arch, or open the map and choose the gate. At the gate, choose The Threshold on Normal. Check the boss, suggested power and your draughts. Enter alone or start a party.`)+
fig('fountain','A Monk facing the fountain with the glowing Tower gate straight ahead.')+
section('floor','3. Reach the stair',`Open M, choose a patrol and follow the path. Move out of red warnings and keep attacking between enemy swings. The first miniboss is optional. Defeat enough roaming enemies to fill Road kills, clear the patrol and gather on the stair to start the seal. Follow the instructions beside the puzzle. ${link('floors/1','Preview The Threshold')}.`)+
section('boss','4. Face the Gatekeeper','Keep moving until you see where the next hit will land. If you have room, step clear and save your dodge. If you stay close, watch for the parry flash. You can retry from the stair when that option appears after a loss.')+
section('back','5. Spend your rewards','Read the results and compare drops with your worn equipment. Open Hero to equip upgrades, spend stat points and assign skills. Check that the bag has a free space before you climb again.')+btn(game,'Enter Lastlight'),{related:['controls','classes','floors/1']});

page('controls','Controls','Default keyboard, mouse and touch controls. Your current in-game key labels take priority if you rearrange skills.',
h('travel','In town and on the road')+
p(`To skip the ${arrival('entry cinematic')}, tap the screen or press any key.`)+
p('On a phone, choose Full screen in Settings or tap the four corners at the top right during a fight. The game requests landscape when it enters full screen. If your browser keeps the screen upright, enable auto-rotate and turn your phone sideways.')+
h('performance','Frame rate and graphics')+
p('In town or at the Tower, open Settings → Display. Choose 30 FPS for battery life, 60 for everyday play, or 90 or 120 on a high refresh screen. No cap follows your browser. The game starts at 60 on touch devices and No cap on desktop. Your choice stays in this browser.')+
p('In combat, tap the three dots on mobile, then the speedometer. Change the limit or enable Show FPS and ping to see how many frames the game draws each second and how long a round trip to the server takes in milliseconds. Your device, screen and browser determine the actual frame rate.')+
p('Graphics starts on Auto. Choose Saver for fewer effects, Balanced for softer lighting or High for full glow and sharper shadows. Adaptive graphics adjusts 3D resolution, distant scenery and decorative particles under load while keeping the HUD sharp. Boss fights with six to eight heroes start with fewer particles when this setting is on.')+
h('interface','HUD and hero previews')+
p('In Hero → Equipment, select View hero to rotate the model, zoom in with Portrait, see it sprint or preview three skills.')+
p('Phones start with a smaller HUD. Tap the three dots in a fight to show the full map preview, objectives, EXP, sound and exit controls. Tap the up arrow to return to the smaller view. The map icon opens the full dungeon map in either view. For town and the Tower, choose a HUD style in Settings → Sound &amp; HUD.')+
h('movement','Movement and camera')+
p('Sprint and Jump work on dungeon roads, even while your party fights a roaming pack or enters a room ahead of you. Inside an active combat room they pause and Space dodges. On the road use Left Shift to dodge.')+table(['Action','Desktop','Touch'],[
 ['Move','WASD or arrow keys','Left stick'],['Walk to a place in town','Click the ground or use the map','Tap the ground or map'],['Look around town','Drag','Drag'],['Look around a dungeon','Drag with the middle mouse button or hold Alt and drag. Scroll to zoom.','Swipe open space on the right.'],['Switch camera','B or the camera icon','Open the … menu and tap the camera icon.'],['Map','M','Map button'],['Sprint while travelling','Hold Tab','Drag up past the ring toward the double chevron. Teal means sprinting. Steer while extended, pull back inside to walk or lift to stop.'],['Jump while travelling','Space','Tap the round button with the leaping figure on the right. You can jump while sprinting.'],['Talk or enter','E near a door or NPC','Interaction prompt'],['Chat','Enter','Chat button']
])+h('combat','In battle')+table(['Action','Default controls'],[
 ['Move and aim','WASD or arrows to move, mouse to aim'],['Basic attack','Left mouse or J'],['Parry','Right mouse, F or K'],['Dodge','Left Shift at any time during play, or Space in combat. Space jumps while travelling.'],['Eight skill keys','1 · 2 · 3 · 4 · Q · R · C · V'],['Arrow and equipment presets','5 · 6 · 7 · 8 · 9 · 0'],['Health and mana','Z for health, X for mana, G for full MP']
])+p('The camera faces the first path when you enter a floor. On desktop, it sits higher in town and looks down the road as you travel through a dungeon. In the close view, hold forward on a road to round bends. At a fork, turn the camera toward the path you want. In town and on the trail, tap left or right to sidestep. Hold left, right or a forward diagonal and the camera swings behind you as you keep walking straight. Press forward to continue along the new heading. Backpedalling keeps your view steady. Turning the camera yourself temporarily pauses the steering assist. The camera pulls back as enemies approach. Boss chambers start in the overhead view so you can see the attack warnings. Switch views at any time during combat.')+
p('On touch screens use the left stick to move and the buttons on the right to fight. For skill details, hover a skill on desktop or select it on the Hero panel. Hover an ailment to read its effect.')+
section('route','Following the map','Open the map and select an objective. Steering manually cancels navigation. During a fight, Join fight guides a distant teammate along the road. You still have to respond to hazards.'),{related:['combat','explore']});

page('town','Lastlight & shops','Lastlight is the shared town at the base of the Tower. Use the map to find a building or follow the signs from the fountain.',
h('arrival','Arriving in Lastlight')+
`<figure><video controls playsinline preload="none" poster="/media/tower-crown.jpg" width="1280" height="720" aria-label="Flight from the Tower to Lastlight" aria-describedby="flight-caption" src="/media/lastlight-arrival.mp4"></video>
<figcaption id="flight-caption">The camera descends from the Tower, skims the water beside two sailboats and settles behind your hero at the fountain. <a href="/media/lastlight-arrival.mp4">Open the silent clip</a></figcaption></figure>`+
p('The 8.4-second flight plays on your first arrival in a fresh tab. Press any key or tap the screen to skip straight to your hero. With reduced motion enabled, you start in the square.',
'Returning from a shop or reloading the same tab keeps you in control. Use the player above to replay the scene at any time.')+
section('gate','From the fountain to the gate','Face the fountain and look for the glowing arch beyond it. Follow the road around the water to reach the Tower. If you lose your bearings, open the map with M or tap the map icon and choose the gate.')+
fig('fountain','The starting view from the town square, facing the fountain and the Tower gate.')+
section('visit','Walk inside','Approach a door, enter and move close to the shopkeeper. Choose an action in the dialogue. Goodbye closes the conversation. Walk back to the door to leave. Opening Hero lets you check your gear without leaving the scene.')+
h('places','Who to look for')+table(['Place','Resident','Reason to visit'],[
 ['Gate','Warden Isolde',link('floors','Choose a floor and difficulty')],['Forge','Brannoc',link('forge','Enhance gear, enchant weapons or manage sockets')],['Market','Odile',link('market','Trade with other players')],['Still','Ysolt','Buy health, mana and Full MP draughts'],['Hall','Teodric',link('party','Organize a party')],['Vault','Maren','Visit the Vault counter'],['Arena','PvP entrance',link('arena','Queue for Golem Guard or join Free-for-all')]
])+section('social','Between runs','Use Enter for town chat. Select another hero for social actions, including invitations. Look for seating at benches and along the fountain rim. In a party, check the party channel before sharing a plan intended just for teammates.'),{related:['party','gear','market']});

page('account','Accounts & wallets','A wallet is optional. Email and password are enough to make a hero and climb the Tower.',
section('methods','Choose a sign-in method','On the sign-in screen choose Create an account to register with email. A supported Solana wallet can also sign a login message. If you already play by email, sign into that account first and use Connect wallet to link it.','The game’s Market uses in-game gold. Signing in with a wallet does not give a hero more power. There is no token purchase step in the climb.')+
section('heroes','Finding your characters','Your roster belongs to the account you used to create it. If the roster looks empty, check which account and sign-in method you used before creating another hero. Equipment and progression belong to the selected character. Check the active name before buying or changing a build.')+
section('privacy','What to keep private','Use a public hero name you’re comfortable sharing. Do not put passwords, wallet recovery phrases or private keys in a chat or bug report. When sharing a screenshot, check the nameplate, wallet label and chat history.'),{related:['start','technology','market']});

page('progression','Jobs & stats','Base EXP trains the hero. Job EXP opens skills, promotions and bonuses. Each has its own level and progress bar.',
section('levels','Two progress bars',`Base level caps at ${MAX_LEVEL}. Your first job pauses at ${FIRST_JOB}. Reach Base ${JOB_BASE} and Job ${FIRST_JOB} to promote under Hero → Job & stats. Extra Job EXP is saved. Promotion grants the next job level and then applies the banked EXP, up to Job ${JOB_MAX}.`,
'Job EXP normally starts at half the Base EXP reward. Winning on floors ending in 3 or 8 uses a higher multiplier of 1.5 before other bonuses. The two bars require different amounts of EXP per level.')+
section('promote','Choose a promotion','Each class has two advanced jobs. The first promotion is free. A later change costs 100 gold per Base level. Review the role and bonuses before confirming. For a Warrior who wants to take hits for allies, Holdfast favors VIT and DEX. Reaver favors STR and AGI.')+
h('attributes','The six attributes')+table(['Stat','What changes'],[
 ['STR · Strength','Melee physical damage, Break damage and a small HP increase.'],
 ['AGI · Agility','Basic attack speed, movement, dodge recharge and passive evasion.'],
 ['VIT · Vitality','Maximum health and defense.'],
 ['INT · Intelligence','Magic damage, mana and healing power.'],
 ['DEX · Dexterity','Physical ranged damage, accuracy, shorter casts and cooldowns.'],
 ['LUK · Luck','Critical chance, critical damage and extra time to land a manual Perfect Dodge.']
])+p(`Each Base level gives three points through level 45 and six after that. Every tenth level from 40 through 100 adds four more. Training caps at ${g.ATTR_MAX} per stat. The price per rank increases every 25 ranks. At Base 100 a hero has ${g.statPoints(100)} training points. Job bonuses are separate. Preview the totals before applying changes.`)+
section('skills','Where your points go','Job levels 2 through 69 each award one point. Level 70 awards two. Both trees draw from the same pool. You can spend 70 points before guardian bonuses. Clearing each guardian floor for the first time adds two more.',
 `Guardian floors are ${g.GUARDIAN_FLOORS.map(floor).join(', ')}. Across all eight that is 16 extra points. Your basic attack and starter come with rank one. The first rank of the promotion skill and the first rank in a chosen specialization are also free.`,
 `At Job ${g.WAY_LEVEL}, you can choose one of two specializations in your advanced job once the required skill reaches rank 5. Borrowed skills open at Job ${g.LOAN_LEVELS.join(' and ')}. A borrowed skill costs ${g.LOAN_PRICE} points. Open Hero → Skills to see the options for your current build.`),{related:['classes','combat','gear']});

page('combat','Combat & recovery','Read the attack before you spend a dodge. Keep an eye on mana, cast time and the next opening.',
fig('j6fight','An Archer fighting a patrol on Floor 6 with a red warning beneath the hero.')+
section('read','Reading an attack','The warning on the ground shows where a strike will land. Step outside its boundary, dodge through the impact or parry a marked attack at its flash. An early parry can miss the window. Moving rings and projectiles require movement or a dodge.','Parries and attacks build Break. When the enemy’s stance breaks, take advantage of the interruption. Bosses can resist effects that would stop lesser monsters. Watch for their late-fight rage and changing patterns.')+
section('damage','Damage and accuracy',`ATK drives physical attacks and M.ATK drives spells. Both can score critical hits. Damage over time does not crit. Physical accuracy depends on DEX and enemy evasion. At ${g.SURE_HIT_DEX} DEX the evasion miss roll disappears. Spells bypass that roll. A projectile can still miss its target in space.`,
`Basic attack speed tops out at about ${g.MAX_ATTACK_RATE.toFixed(2)} attacks per second. Archer’s Twin shot follows the weapon’s attack cycle and spends mana for each pair. Holding the key can empty your mana bar quickly.`)+
section('cast','Skills and interrupted casts','Learn a skill, then assign it to one of eight active slots. On skills that support it, select a lower learned rank for a faster cast. DEX and equipment shorten casting. Compare the cast time on your equipped skill with the base rank in the reference.','Dodging before release cancels the cast. A direct hit that costs HP can also interrupt vulnerable spells. A cancelled windup can refund mana and reset the cooldown. A channel delivers its effects over time, so moving out of danger can mean giving up remaining pulses.')+
section('auras','Reading buff auras','Flames rise around a Monk in Fury. Golden wings mark Archer focus, shields circle a guarded Warrior, and violet blades follow an Assassin. A Mage wears orbiting stars, a Cleric can grant a halo, a Bard sends up notes, and wisps follow a Necromancer.',
 'Open Skills and select a buff to see it in motion. In combat, the aura follows the hero receiving the buff. Several buffs can be active at once. Your hero displays one main aura and a second color near your feet when different effects overlap. Check the status icons for exact effects and time remaining.')+
section('support','Healing and recovery','Select a teammate in the party list or aim at them before a direct heal or buff. Choose Self to target yourself. Songs and fields can cover multiple teammates. Healing power starts at 15 plus 5 per point of the caster’s INT, before the skill’s coefficient and bonuses.',
`Natural HP recovery starts ${g.HP_REGEN.delay} seconds after the last HP loss. Recover ${g.HP_REGEN.combat*100}% per second in combat and ${g.HP_REGEN.between*100}% between encounters.`)+
h('draughts','Draughts')+
p(`Visit Ysolt at the Still in Lastlight. Prices rise with your highest cleared floor. Bring up to ${g.POTIONS_PER_RUN} of each kind per run. Unused bottles return to your bag. HP and MP have independent ${g.POTION_GAP}-second cooldowns before modifiers. Regular mana and Full MP draughts share the MP timer.`)+
table(['Draught','Key','Recovery','Starting price'],[
 ['Health','Z','40% HP',g.draughtPrice('health')+' gold'],
 ['Mana','X','60% MP',g.draughtPrice('mana')+' gold'],
 ['Full MP','G','100% MP',g.draughtPrice('fullMana')+' gold']
])+
p('On phones, tap the purple bottle when you have one. It costs five times the regular mana price and stays in your bag if your MP is already full. Small sips divides the refill across three uses. Draughts still work during the recovery period after Asura Strike.'),{related:['elements','party','classes']});

for (const trait of Object.values(g.RARE_TRAITS)) add(trait.name,url('explore')+'#rare-traits',trait.desc,'Rare monster traits');
page('explore','Dungeon routes','Each expedition from Floor 1 through 99 has a connected layout. The Summit keeps its memorial walk. Each floor has its own terrain, roads and landmarks inspired by its boss.',
h('routes','Explore or Farm')+table(['Route','When available','What to expect'],[
 ['Explore','First visit or repeat','Roaming packs, rare leaders, traps, patrols, a cache, a miniboss, a stair seal and a boss.'],
 ['Farm','Everyone has a recorded clear on this floor','A shorter route through guard rooms to the same boss.'],
 ['Boss retry','After an eligible loss at the boss','Go directly to the boss without route bonuses.']
])+fig('j6map','Floor 6 map showing the shared road kill target, two gold stars and the optional Brood Widow.')+
section('scout','Pick a route','Red dots mark roaming packs and gold stars mark rare packs. Diamonds mark camps and a crown marks the miniboss. Select a destination to follow the trail. Auto-walk stops when a pack engages. Move manually to take over.',
'Some leaders shield their followers. Others draw protection from their escort. Read the map hint and watch for reinforcements. Watch the ground for trap mechanisms. They spring without a countdown or map marker. Lure enemies across them, then jump or move clear. A trap alone cannot take your last HP.')+
section('packs','Clear the roads','Every walkway has a trap and a pack of two to five enemies. The Road kills counter is shared by your whole party. The target is 70% of the number of roaming enemies on the main path, rounded up. Side paths count too. Clear active fights and the required camps before taking the stairs.',
'You can fire, cast spells and buff allies while travelling. Aim ahead of a moving patrol or place a damaging field in its path. The first hit alerts the group. If you fire into empty space, you still spend mana and any elemental arrows you use. Enter the miniboss chamber to challenge its guardian.',
'Each floor has a rare pack on the main path. From Floor 6, a second one guards a side path. From Floor 76, look for a third. Kill the entire pack for one extra ember per hero on victory. Trap placements change daily.')+
section('rare-traits','Rare monster traits',
'Look for a gold star beside the leader’s name. Each colored icon matches a light orbiting the monster. Hover over the badge or press and hold it to see the full effects. You can also inspect a rare pack’s icons on the expanded map before approaching.',
'On victory, each eligible hero gets one roll for the defeated leader’s usual monster card at '+(g.RARE_LEADER_CARD_RATE * 100)+'%. Each escort has its own 0.03% chance. Named rare variants have a separate '+(g.VARIANT_CARD_RATE * 100)+'% chance to drop their unique card.',
'Starred pack leaders and named rare variants roll one trait on Floors 1–30, two on 31–70 and three on 71–99. Everyone in the party sees the same roll, even after reconnecting. Escorts, minibosses and floor bosses keep their usual abilities.',
'The elemental percentages already include Flameborn and Frostbound. A monster that normally takes 150% from Fire will take 90% with Flameborn. Armored and Arcane Shield apply separately. A Fire arrow still counts as a physical attack.')+
table(['Trait','Effect'],Object.values(g.RARE_TRAITS).map(t=>[esc(t.name),esc(t.desc)]))+
note('Limits','A rare can have either Armored or Arcane Shield. Vampiric and Regenerating also exclude each other. A monster can recover up to '+(g.RARE_HEAL_CAP * 100)+'% of its maximum HP in total from its trait.')+
fig('roadfight','An Archer faces a three-enemy pack beside a silk snare on the first bridge of Floor 6.')+
section('miniboss','Read the miniboss','Inside the chamber, watch the bar below the miniboss’s name. It shows health, Break progress and the next attack. Read the element and the parry or dodge cue before the strike lands. When the miniboss reaches half health, it roars, glows and attacks faster. Its HP stays where it is.','If your party splits up, the boss camera and music follow the heroes in the room. Open the map to join them. Defeating the miniboss returns you to the expedition.')+
fig('miniboss','The enraged Brood Widow on Floor 6 warns of a Poison attack called Crushing leap. The Dodge prompt appears below the Break bar.')+
section('rewards','Minibosses and caches','The miniboss is optional through Floor 10 and required on Floors 11–99. Defeating it shuts down traps, weakens the boss by 4% and awards 25% extra embers on victory. Return to its clearing outside combat for a shortcut to the furthest cleared patrol on the main road.','A cache can bring treasure and recovery or wake another enemy. Clearing all required encounters unlocks the stairs and gives 15% extra gold on victory.')+
section('recover','Checkpoints and the stair','After a patrol or miniboss falls, a full party wipe in an approach fight can rally the team at the latest checkpoint once. Kills stay credited, living enemies keep their remaining health and used supplies stay spent. The rally does not apply inside the boss arena.',
'Gather at the stair. If everyone arrives, the seal starts immediately. A strict majority can start a countdown to gather stragglers. Follow the shared puzzle instructions. A group of returning players can vote to skip a repeat seal.')+
note('Planning a session?','See the '+link('updates','timing tests','#benchmark')+' for measured full and repeat runs with eight heroes.'),{related:['floors','party','updates']});

page('party','Party & voice','Climb with up to eight heroes. Use a public listing, share a party code or invite someone you meet in Lastlight.',
section('lobby','Form a group','Open Party, choose a floor and difficulty and decide whether to list your group. The leader chooses the route. Share the code with friends and have everyone check their gear before marking Ready. A floor or route change resets readiness.','Each hero must meet the level requirement and have a free bag space. A leader can bring a hero to a floor they have not personally unlocked. That visit alone may not advance the guest’s own clear record.')+
section('scale','What scales','Lower-level heroes keep their own stats. Enemy levels follow party level with a floor minimum. In mixed groups the strongest hero also sets a lower bound on enemy durability and damage. Bringing more heroes increases resistance and health. Rewards are rolled separately and participation matters.')+
section('chat','Speaking during a run','Each message appears above the chat button for five seconds during a dungeon run. Press Enter or tap Party chat to type, read longer messages or scroll through earlier ones. Sending returns you to the fight. Only your party sees these messages.',
'Use Join voice to listen, then unmute and allow microphone access to speak. If access is denied you can still listen. Mute the mic or leave voice when you finish.')+
section('split','Splitting up',`Scouts can start different fights on the same map. Use Join fight to reach a teammate. During battle, select a fallen teammate and cast the Cleric’s Call back, the Wellkeeper’s High water or the Bard’s rank 10 Anthem of the climb. Any class can equip The Last Usher card and assign Call back to one of its eight skill slots. Ordinary heals cannot revive a fallen hero. If nobody can cast a resurrection skill, survivors can finish the encounter to bring fallen teammates back with ${Math.round(g.ROOM_REVIVE_HP*100)}% HP.`),{related:['explore','combat','arena']});

page('arena','PvP arena','Your hero enters with their current stats, equipped gear and learned skills. The Arena is separate from the Tower climb.',
h('modes','Choose a mode')+table(['Room','Players','Goal'],[
 ['Golem Guard','4 vs 4','Protect your golem and defeat the opposing golem.'],['Golem Guard','8 vs 8','Split across the approaches and coordinate a push.'],['Free-for-all',`Up to ${g.PVP.free.capacity}`,'Join an open room and fight for as long as you like.']
])+section('golems','Golem Guard',`Queues start when both teams are full. Scout the three routes across the Shattered Span and watch for incoming boulders. Enter the enemy golem’s five-metre ring to strike. Destroy it or lead on golem HP after ${g.GUARD_TIME/60} minutes.`)+
section('respawn','Respawns and rewards',`Return to the fight after a ${g.RESPAWN_TIME}-second respawn. In Free-for-all your score lasts until you leave. Arena play does not award Tower EXP or loot. Draughts and arrows are kept after the fight.`),{related:['combat','gear']});
page('gear','Equipment & arrows','Which gear can you use, and how do you change it in a fight?',
section('bag','Your bag and equipped gear',`Open Hero → Equipment. Choose a slot to inspect what you’re wearing, then choose a bag item to compare it. Every hero has eight slots for a weapon, helmet, armor, gloves, boots, ring, necklace and artifact. Unequipped gear takes up bag space, including pieces listed for sale. The bag holds 80 pieces.`,
`You can find another class’s weapon and sell it. Only a hero of the matching class can equip it. The ${link('items','item catalogue')} shows the stats attached to each design. Compare actual values in your bag because level, rarity, cards and upgrades all matter.`)+
h('arrows','Where to buy and equip arrows')+list([
'Play an Archer, Sharpshooter or Ranger. In Lastlight, enter the Forge and speak to Brannoc. Choose the arrow shop.',
'Buy a bundle of 500 elemental arrows for 15 gold. Ordinary arrows are unlimited. Check the boss’s weakness in the '+link('floors','floor atlas')+' before buying.',
'Open Hero → Equipment → Battle loadouts. A new arrow type can fill an empty shortcut. If the bar is full, choose a key and assign the arrows yourself.',
'Use the shortcut in battle to switch quivers. On a phone, tap the arrow icon to see your stock and choose an element or return to Normal.'
],true)+p(`Available elements include ${g.IMBUEMENTS.map(e=>g.ELEMENTS[e].name).join(', ')}.`)+
section('sets','Switching gear in combat','Use Battle loadouts to save a full outfit, including armor and accessories, to one of the six keys from 5 through 0. These keys are shared with quivers. On a phone, the small gear or arrow button appears when you have an outfit to switch to or elemental arrows in stock. Tap it to choose a set. Tap the active set again to return to your starting gear.',
'Swapping equipment has a three-second cooldown. Switching arrows takes half a second. Your eight skill keys stay separate, and Z, X and G use draughts.'),
{related:['items','elements','forge']});
page('forge','Forging & sockets','Brannoc at the Forge handles upgrades, weapon enchantments and monster cards.',
h('materials','Where materials drop')+table(['Material','Use','Source'],Object.values(g.MATERIALS).map(m=>[art(m.id,'things')+esc(m.name),m.desc,m.source]))+
p(`Materials come from the Tower. You can also buy another player’s spare materials on the ${link('market','Market')}. NPCs don’t sell them.`)+
section('enhance','Enhancement risk','Choose Enhance gear, select the piece and review the preview before spending. The first four levels are safe. Beyond +4, a failed attempt on intact gear costs a level and leaves a crack. A cracked piece can break on a later attempt. A successful upgrade does not repair the crack.',
'Each row shows the next attempt on a cracked piece. For an intact item, combine the last two columns to see the chance of a setback.')+
table(['Attempt','Success','Step back','Break'],Array.from({length:15},(_,n)=>{const o=g.enhanceOdds({enhance:n,flaw:'cracked'});return [`+${n} → +${n+1}`,o.up+'%',o.back+'%',o.break+'%']}))+
section('sockets','Open a weapon socket','Inspect the small socket symbols on the item. A plus marks an open slot. A padlock marks room for another socket. In Equipment choose Add socket, or use Card sockets at the Forge and select the weapon. The price uses the item’s level.')+
table(['Sockets','Gold','Materials'],[['1 → 2','250 + 10 per level','12 Ember shards'],['2 → 3','750 + 25 per level','8 Echo resin and 2 Guardian cores']])+
section('cards','Fit or remove a card',`Choose an open socket and a ${link('cards','card')} for that slot. A weapon holds up to three cards and can have at most two copies of the same card. Helmets, armor, gloves, boots and rings can take one card apiece.`,
'Removing a card costs one Guardian core and 50 gold plus 5 gold per item level. Remove all cards before listing equipment for sale.')+
section('usher','How to equip Call back from a card',
'The Last Usher, the Floor 61 boss, drops the only card that grants a resurrection spell. Socket it in a weapon and equip the weapon or put it in a battle loadout. Open Hero → Skills → Loadout, choose Call back and assign one of your eight slots. It costs no skill points.',
'Wield the card weapon, select a fallen ally and use Call back. Rank 1 costs 50 mana and has a base cooldown of 75 seconds. Swapping away disables the slot. Switching back keeps the remaining cooldown.',
'A second copy increases the mana returned on a successful revival from 8% to 16%. It leaves the spell at rank 1. Clerics who have learned Call back keep their chosen cast rank and can cast it with any weapon.')+
section('enchant','Weapon enchantments',`Use Enchant weapon at the Forge. Compare the target’s ${link('elements','elemental rates')} with the new property before spending. A high rate on one floor may be a resistance on the next.`),
{related:['cards','gear','market']});
page('market','Trading','The Market is a player exchange. Clear Floor 1 to start trading.',
section('buy','Buying','Visit the Market in Lastlight. Check the slot, required class and level before buying equipment. Compare the listing price and quantity when buying stacks of materials, draughts or cards.')+
section('sell','Listing items','Take off the gear and remove any fitted cards. Bound items cannot be listed. You can also list spare monster cards, materials and draughts. Set a price in in-game gold. You can have up to 20 listings at once and each lasts seven days.',
'The fee on a sale is 2.5% rounded up, with a minimum of one gold. A 100-gold sale leaves you 97 gold. Listed equipment still counts toward your bag limit.')+
note('Need bag space?', 'Check what you have listed before a long climb. An NPC sale can free space immediately. Compare the offer with the price another player might pay.'),
{related:['gear','forge','account']});
}
