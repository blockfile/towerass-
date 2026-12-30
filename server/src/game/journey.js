import { DIFFICULTY_IDS, PATTERNS, Rng, bossOf, foeStats } from '@ascension/shared';
import { drawDiscovery } from './discoveries.js';
import { dist, formationX, r2 } from './measure.js';

// The party stays on one walkable graph. A camp owns its monsters, not the
// party. Scouts can wake two patrols, retreat or return to help each other.
const threats = {
  entrance: ['spike', 'press', 'tide'], forest: ['web', 'spike', 'web'],
  wastes: ['fire', 'press', 'spike'], abyss: ['tide', 'arc', 'tide'],
  frost: ['frost', 'spike', 'frost'], celestial: ['arc', 'fire', 'eclipse'],
  kings: ['press', 'spike', 'fire'], unknown: ['eclipse', 'arc', 'frost'],
};
const pilots = { 6: 'web', 55: 'press', 91: 'eclipse' };
const names = { web: 'Silk snare', press: 'Stamping press', tide: 'Blowhole', frost: 'Ice burst',
  spike: 'Spike plate', fire: 'Flame vent', eclipse: 'Eclipse', arc: 'Arc coil' };
// Relative encounter HP budget. The named enemies, ground and boss lengths
// vary considerably. Spend less of the run on patrols ahead of a long boss.
// Calibrate with server/scripts/journey.mjs, keeping the boss itself unchanged.
const approach = {
  81:1.22, 82:.83, 83:.84, 84:1.04, 85:.94, 86:1.34, 87:.67, 88:.80, 89:.89, 90:.54,
  91:.91, 92:.61, 93:.92, 94:.89, 95:.88, 96:1.30, 97:.73, 98:1, 99:1.11,
};
const radius = 7.5;
const near = (p, q, r) => dist(p, q) <= r;
const allDone = a => a.camps.every(c => c.done || c.optional);

export function startJourney(f) {
  const map = f.lab.atlas;
  const { nodes, main, fields, mini } = map;
  const camps = [...fields, mini].map((node, i) => {
    const chief = node === mini;
    const point = nodes[node];
    const path = map.paths.find(p => p.includes(node));
    const next = nodes[path[path.indexOf(node) + 1] ?? path[path.indexOf(node) - 1]];
    const yaw = Math.atan2(next.x - point.x, next.z - point.z);
    const job = chief || f.floorId < 6 ? 'patrol' : ['vanguard','ambush','patrol','guard'][(f.floorId + i) % 4];
    const title = { vanguard:'Vanguard', ambush:'Ambush', patrol:'Patrol', guard:'Honor guard' }[job];
    return { ...point, node, index: i, yaw, chief, job, optional: chief && f.floorId <= 10,
      name: chief ? map.foe : title + ' ' + (i + 1), enemyId: f.kinds[i % f.kinds.length],
      active: false, done: false };
  });
  const boss = foeStats(f.floor.boss, f.floorId, f.difficultyId, f.heroes.length, f.scale);
  const miniSite = nodes[mini];
  const theme = threats[f.floor.region];
  const traps = [...map.traps, { x: miniSite.x + 3.2, z: miniSite.z, yaw: 0 }].map((p, i) => {
    const type = pilots[f.floorId] ?? theme[(f.floorId + i) % theme.length];
    return { ...p, id: 'trap' + i, type, r: type === 'eclipse' ? 3.6 : 2.7, coolAt: 0, strike: null };
  });
  const detours = map.paths.slice(1).flat().filter(i => !main.includes(i) && i !== mini);
  const cache = (detours.length ? detours : main.slice(1, -1).filter(i => !fields.includes(i)))
    .sort((a,b) => dist(nodes[b], miniSite) - dist(nodes[a], miniSite))[0];
  const draw = drawDiscovery(f.floorId, true, new Rng(f.rng.state ^ 0x2a72a9df));
  f.atlas = { camps, traps, bossHP: boss.hp, checkpoint: null, spent: false, unlocked: false,
    cache: cache == null ? null : { ...nodes[cache], node: cache, draw }, nextView: 0 };
}

function patrolPoint(c, t) {
  const offset = Math.sin(t * .52 + c.index * 2) * 4.2;
  return { x: c.x + Math.sin(c.yaw) * offset, z: c.z + Math.cos(c.yaw) * offset };
}

function beginSkirmish(f) {
  if (f.stage === 'wave') return;
  f.wait = f.votes = f.regroupAt = null;
  f.emit('gate', { room: null });
  f.setStage('wave');
  f.killed = f.waveSize = 0;
}

function engage(f, c, pos) {
  beginSkirmish(f);
  c.active = true;
  f.atlas.nextView = 0;
  const heads = Math.max(f.partyFor, f.heroes.length);
  const count = c.chief ? 1 : Math.min(6, 2 + Math.floor(heads / 2) + c.index % 2);
  const late = Math.max(0, Math.min(1, (f.floorId - 10) / 70));
  // Taper the extra endurance where the difficulty already multiplies HP.
  const deep = Math.max(0, Math.min(1, (f.floorId - 55) / 26));
  const endurance = (approach[f.floorId] ?? 1) * (1 + deep * (.64 - .10 * DIFFICULTY_IDS.indexOf(f.difficultyId)));
  const ratio = endurance * (c.chief ? .24 + late * .22 : (.075 + .10 * late) / Math.sqrt(count));
  const elite = c.chief || c.job === 'guard' || c.job === 'vanguard';
  for (let i = 0; i < count; i++) {
    const theta = i * 2.4 + c.yaw;
    const x = i ? c.x + Math.sin(theta) * 4 : pos.x;
    const z = i ? c.z + Math.cos(theta) * 4 : pos.z;
    const enemy = f.kinds[(i + c.index) % f.kinds.length];
    const crowned = elite && i === 0;
    const hp = f.atlas.bossHP * ratio * (crowned && !c.chief ? 1.4 : 1);
    const fighter = f.spawn(enemy, x, z, .65 + i * .18, crowned, {
      minHp: Math.round(hp), atkScale: c.chief ? 1.03 : .82, speedScale: c.chief ? 1.05 : 1,
    });
    fighter.home = c;
    if (c.job === 'guard' && !i) fighter.ward = .60;
    if (c.job === 'vanguard' && i) fighter.ward = .48;
    if (c.job === 'ambush' && !i) c.reinforcementHP = Math.round(hp * .75);
    fighter.cardEligible = true;
    if (crowned) {
      const skills = bossOf(f.floorId).patterns.filter(p => PATTERNS[p].steps.every(s => !s.summon));
      fighter.def = { ...fighter.def, patterns: [...new Set([...fighter.def.patterns, ...skills.slice(0, 2)])] };
      fighter.poiseMax *= c.chief ? 4 + heads : 2;
      c.foeId = fighter.id;
    }
  }
  f.waveSize += count;
}

function tactics(f, c, pack) {
  if (c.job === 'guard' && pack.length === 1) pack[0].ward = 0;
  if (c.job === 'vanguard' && !pack.some(e => e.id === c.foeId)) {
    for (const foe of pack) foe.ward = 0;
  }
  if (c.job !== 'ambush' || c.backup || !pack.some(e => e.hp < e.maxHp * .7)) return;
  c.backup = true;
  f.emit('journey', {message:'Ambush! Reinforcements behind you'});
  const count = Math.min(4, 1 + Math.floor(f.heroes.length / 2));
  for (let i = 0; i < count; i++) {
    const angle = c.yaw + Math.PI + (i - (count - 1) / 2) * .5;
    const enemy = f.kinds[(i + 1) % f.kinds.length];
    const foe = f.spawn(enemy, c.x + Math.sin(angle)*7, c.z + Math.cos(angle)*7, 1.5 + i * .18, false,
      { minHp:c.reinforcementHP, atkScale:.78 });
    foe.home = c;
    f.waveSize++;
  }
}

function discover(f, cache) {
  f.atlas.cache = null;
  f.atlas.nextView = 0;
  if (['variant', 'hidden', 'hunter', 'mimic'].includes(cache.draw)) {
    beginSkirmish(f);
    f.discovery = { kind: cache.draw, pending: true, accepted: true };
    f.spawnDiscovery(cache);
    f.foes.at(-1).home = cache;
    f.waveSize++;
  } else {
    f.findBonus('treasure', 'Expedition cache · +20% gold on victory');
    for (const h of f.standing()) {
      f.heal(h, h.stats.hp * .25, null, true);
      f.fillMana(h, .25);
    }
  }
}

// Traps deal nonlethal damage, respect shields and dodge, and can be turned
// against the patrol. Each warning is server-timed and hits at most once.
function tickTrap(f, t, living) {
  const now = f.now;
  if (t.strike == null) {
    if (now >= t.coolAt && living.some(h => near(h, t, t.r + 3))) {
      t.strike = now + 1.6;
      f.atlas.nextView = 0;
    }
    return;
  }
  if (now < t.strike) return;
  t.strike = null;
  t.coolAt = now + 6;
  f.atlas.nextView = 0;
  for (const h of f.standing()) {
    if (!near(h,t,t.r) || h.landAt > now || h.mercyUntil > now || f.safeAt(h, now)) continue;
    const fraction = f.floorId < 6 ? .08 : t.type === 'press' ? .22 : .16;
    f.lose(h, Math.round(h.stats.hp * fraction * (1 - f.value(h,'guard'))), 0, { type: 'area' });
    if (t.type === 'web' || t.type === 'frost') {
      f.inflict(h, {id:'slow', value:.35, time:2}, { id:0, atk:0, level:f.scale.level });
    } else if (t.type === 'arc' || t.type === 'eclipse') {
      h.mana = Math.max(0, h.mana - Math.ceil(h.stats.mana * .08));
    }
  }
  for (const foe of f.foes) {
    if (foe.dead || !near(t, foe, t.r + .35) || now < foe.inertUntil) continue;
    const n = Math.max(1, Math.round(foe.maxHp * (foe.crowned ? .025 : .13)));
    foe.hp -= n;
    f.emit('dmg', { id: foe.id, by: 0, n });
    if (foe.hp <= 0) f.kill(foe);
    else f.addPoise(foe, foe.poiseMax * .6);
  }
}

function complete(f,c) {
  c.done = true;
  c.active = false;
  const a = f.atlas;
  a.nextView = 0;
  a.checkpoint = c;
  if (c.chief) {
    f.findBonus('salvage', c.name + ' defeated · Shortcut open · +25% embers on victory');
    for (const t of a.traps) t.disabled = true;
    f.sealsBroken += 2;
  }
  if (!a.unlocked && allDone(a)) {
    a.unlocked = true;
    f.findBonus('resonance', 'Path to the boss open · +15% gold on victory');
  }
}

function shortcut(f) {
  return f.atlas.camps.filter(c => !c.chief && c.done).at(-1) ?? f.lab.atlas.nodes[f.lab.atlas.main[0]];
}
export function returnFromHunt(f,h) {
  if (!f.atlas || f.stage !== 'way' || f.shut || f.puzzle || h.down || !h.online) return;
  const chief = f.atlas.camps.at(-1);
  if (!chief.done || !near(h, chief, 5)) return;
  const {x,z} = shortcut(f);
  f.jump(h, x,z);
  f.emit('pull', { id: h.id, x, z });
}

// One rally per journey. No duplicate spawns, card rolls, potions or clears.
export function rally(f) {
  const a = f.atlas;
  if (!a?.checkpoint || a.spent || f.stage !== 'wave' || !f.heroes.some(h => !h.gone && h.online)) return false;
  a.spent = true;
  a.nextView = 0;
  f.shots = [];
  f.rings = [];
  f.blows = [];
  for (const foe of f.foes) if (!foe.dead) {
    f.interrupt(foe);
    foe.restUntil = f.now + 3;
  }
  const {x,z} = a.checkpoint;
  f.heroes.forEach((h,i) => {
    if (h.gone) return;
    f.raise(h, { hp:.65, mercy:4 });
    f.fillMana(h,.5);
    f.jump(h, x + formationX(i,f.heroes.length), z);
    f.emit('pull', { id:h.id, x:h.x, z:h.z });
  });
  f.emit('journey', { message:'Party rallied at the checkpoint · Last chance' });
  return true;
}

function journeyView(f) {
  const a = f.atlas;
  const { now } = f;
  const markers = a.camps.map(c => {
    const p = patrolPoint(c, now);
    const m = { kind: c.chief ? 'atlasMini' : 'atlasCamp', id: c.chief ? 'mini' : 'camp' + c.index,
      node:c.node, x:r2(c.x), z:r2(c.z), r:radius, label:c.name, active:c.active, done:c.done,
      optional:c.optional, enemyId:c.enemyId };
    if (!c.done && !c.active) Object.assign(m, { px:r2(p.x), pz:r2(p.z) });
    if (c.active && c.chief) {
      const foe = f.foes.find(enemy => enemy.id === c.foeId);
      m.hp = Math.ceil(100 * foe.hp / foe.maxHp);
      m.target = foe.id;
    }
    return m;
  });
  if (a.cache) {
    const { x,z,node } = a.cache;
    markers.push({kind:'atlasCache', id:'cache', x,z,node, r:2.4, label:'Search cache'});
  }
  if (a.unlocked) markers.push({kind:'atlasExit', id:'exit', label:'Boss stair',
    x:f.lab.stair.ax, z:f.lab.stair.az, r:4, node:f.lab.atlas.main.at(-1)});
  for (const t of a.traps) if (!t.disabled) {
    const { id, type, x,z,yaw,r } = t;
    markers.push({kind:'atlasTrap', id, type, x,z,yaw,r, label:names[type],
      fill: t.strike == null ? 0 : Math.max(.01,r2(1-(t.strike-now)/1.6)),
      hot:t.coolAt > now + 5.65, cool:t.coolAt > now});
  }
  const chief = a.camps.at(-1);
  const fields = a.camps.slice(0,-1);
  const n = fields.filter(c => c.done).length;
  const progress = a.unlocked ? 'Boss stair open' : n === fields.length ? 'Hunt ' + chief.name :
    n + ' / ' + fields.length + ' patrols cleared';
  const warnings = {
    vanguard:'Target the crowned leader to break the patrol’s shield.',
    guard:'The crowned guard is shielded while its escort lives.',
    ambush:'Watch your back for reinforcements.',
  };
  const warning = a.camps.filter(c => c.active).map(c => warnings[c.job]).find(Boolean);
  const hint = warning || (a.unlocked ? 'Gather at the stair to face the boss.' : chief.done ?
    'Traps disabled. Clear the remaining patrols.' : 'Lure enemies into traps. Defeat ' + chief.name + ' to disable them.');
  return {atlas:true, title:f.lab.atlas.site, hint, progress, checkpoint:!!a.checkpoint && !a.spent,
    shortcut:chief.done ? {x:chief.x, z:chief.z} : null, markers};
}

export function tickJourney(f) {
  const a = f.atlas;
  if (f.shut || f.puzzle) {
    a.view = null;
    return;
  }
  const living = f.standing().filter(h => h.online);
  for (const t of a.traps) if (!t.disabled) tickTrap(f,t,living);
  if (f.stage === 'wave') {
    const alive = f.foes.filter(e => !e.dead);
    for (const c of a.camps) if (c.active) {
      const pack = alive.filter(e => e.home === c);
      const foe = pack[0];
      if (foe && !c.chief) tactics(f,c,pack);
      if (!foe) complete(f,c);
      else if (c.chief && !c.enraged && foe.hp <= foe.maxHp / 2) {
        c.enraged = true;
        foe.tempo = 1.25;
        foe.speed *= 1.15;
        f.emit('journey', {message:c.name + ' enrages!'});
      }
    }
    if (!alive.length) f.roomWon();
  }
  for (const c of a.camps) if (!c.active && !c.done) {
    const p = patrolPoint(c, f.now);
    if (living.some(h => near(h,p,radius))) engage(f,c,p);
  }
  if (a.cache && living.some(h => near(h,a.cache,2.4))) discover(f,a.cache);
  if (f.now >= a.nextView) {
    a.nextView = f.now + (a.traps.some(t=>t.strike) ? .1 : .25);
    a.view = journeyView(f);
  }
}
