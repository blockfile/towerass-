import { DIFFICULTY_IDS, ENEMIES, MINIBOSS_SCALE, PATTERNS, Rng, bossOf, foeStats, packPoint, patrolPoint, rollRareTraits } from '@ascension/shared';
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
  81:1.22, 82:.83, 83:.75, 84:1.04, 85:.94, 86:1.34, 87:.67, 88:.80, 89:.89, 90:.54,
  91:.91, 92:.61, 93:.92, 94:.89, 95:.88, 96:1.30, 97:.73, 98:1, 99:1.11,
};
// A few chambers have disproportionately long fights with the larger
// creature. Keep the late-floor approach budget without shortening the boss.
const chiefEndurance = { 85:.82, 86:.72, 98:.63, 99:.78 };
const radius = 7.5;
const near = (p, q, r) => dist(p, q) <= r;
const allDone = a => a.slain >= a.need && a.camps.every(c => c.done || c.optional);

function roadPacks(f) {
  const { main, lanes } = f.lab.atlas;
  const rng = new Rng(f.rng.state ^ 0x4b1d8c21);
  const packs = lanes.map(({x,z}, lane) => {
    const i = rng.int(0, f.kinds.length - 1);
    const extra = Number(f.floorId > 10) + Number(f.heroes.length >= 5);
    return { x, z, lane, r:4, main:lane < main.length - 1, active:false, done:false,
      count:rng.int(2, 3) + extra, enemyId:f.kinds[i], other:f.kinds[(i + 1) % f.kinds.length] };
  });
  const trail = packs.filter(p => p.main);
  const side = packs.filter(p => !p.main);
  rng.pick(trail).rare = true;
  if (f.floorId >= 6 && side.length) rng.pick(side).rare = true;
  if (f.floorId >= 76) rng.pick(packs.filter(p => !p.rare)).rare = true;
  for (const p of packs) if (p.rare) p.traits = rollRareTraits(f.floorId, f.rareDice);
  // Any route contributes. Even on a map with shortcuts the main road alone
  // always has enough enemies, and strays on a branch never block the stair.
  const need = Math.ceil(.7 * trail.reduce((n, p) => n + p.count, 0));
  return { packs, need, slain:0 };
}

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
    const count = chief ? 1 : Math.min(6, 2 + Math.floor(Math.max(f.partyFor, f.heroes.length) / 2) + i % 2);
    const members = Array.from({length:count}, (_, j) => f.kinds[(i+j) % f.kinds.length]);
    return { ...point, node, index: i, yaw, chief, job, members, optional: chief && f.floorId <= 10,
      name: chief ? map.foe : title + ' ' + (i + 1), enemyId: f.kinds[i % f.kinds.length],
      active: false, done: false };
  });
  const boss = foeStats(f.floor.boss, f.floorId, f.difficultyId, f.heroes.length, f.scale);
  const miniSite = nodes[mini];
  const theme = threats[f.floor.region];
  const traps = [...map.traps, { x: miniSite.x + 3.2, z: miniSite.z, yaw: 0 }].map((p, i) => {
    const type = pilots[f.floorId] ?? theme[(f.floorId + i) % theme.length];
    return { ...p, id: 'trap' + i, type, r: Math.min(p.r ?? 3.6, type === 'eclipse' ? 3.6 : 2.7), coolAt: 0, strike: null };
  });
  const detours = map.paths.slice(1).flat().filter(i => !main.includes(i) && i !== mini);
  const cache = (detours.length ? detours : main.slice(1, -1).filter(i => !fields.includes(i)))
    .sort((a,b) => dist(nodes[b], miniSite) - dist(nodes[a], miniSite))[0];
  const draw = drawDiscovery(f.floorId, true, new Rng(f.rng.state ^ 0x2a72a9df));
  f.atlas = { ...roadPacks(f), camps, traps, bossHP: boss.hp, checkpoint: null, spent: false, unlocked: false,
    cache: cache == null ? null : { ...nodes[cache], node: cache, draw }, nextView: 0 };
}

function beginSkirmish(f) {
  if (f.stage === 'wave') return;
  f.wait = f.votes = f.regroupAt = null;
  f.emit('gate', { room: null });
  f.setStage('wave');
  f.killed = f.waveSize = 0;
}

function wakePack(f, c, living) {
  if (!living.some(h => near(h, c, 12))) return;
  const positions = Array.from({length:c.count}, (_,i) => packPoint(f.lab.atlas,c.lane,i,f.now));
  if (!living.some(h => near(h,c,12) && positions.some(p => {
    const d = dist(h, p);
    return d < .1 || (d <= radius && f.ground.edge(h.x,h.z,(p.x-h.x)/d,(p.z-h.z)/d) >= d);
  }))) return;
  engagePack(f, c, positions);
}

function engagePack(f, c, positions) {
  beginSkirmish(f);
  c.active = true;
  f.atlas.nextView = 0;
  const hp = f.atlas.bossHP * (approach[f.floorId] ?? 1) * (f.floorId <= 5 ? .006 : .011);
  for (const [i, p] of positions.entries()) {
    const rare = !!c.rare && !i;
    // Budget a 30% defense against one half of a mixed party's damage.
    // The other half gets a quicker kill by exploiting the open defense.
    const endurance = rare && (c.traits.includes('armored') || c.traits.includes('arcaneShield')) ? .85 : 1;
    const foe = f.spawn(i % 2 ? c.other : c.enemyId, p.x, p.z, .5 + i * .12, rare, {
      patrol:'pack' + c.lane + ':' + i,
      traits:rare ? c.traits : undefined,
      hpScale:rare ? .65 * endurance : .28, minHp:Math.round(hp * (rare ? 3 * endurance : 1)),
      atkScale:rare ? .85 : .56, speedScale:rare ? 1.16 : 1,
    });
    foe.home = c;
    foe.cardEligible = true;
    if (rare) c.foeId = foe.id;
  }
  f.waveSize += c.count;
}

// Patrols outside aggro range follow the same paths on both sides. Resolve
// the first contact against those bodies, then use the normal strike code
// on the live group. A non-piercing projectile wakes only its first target.
export function contactPatrols(f, origin, reach, intersects, along, limit = Infinity) {
  if (!f.atlas || f.puzzle || f.shut || (f.stage !== 'way' && f.stage !== 'wave')) return;
  let first;
  function check(positions, enemyAt, engageGroup) {
    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      const radius = ENEMIES[enemyAt(i)].radius;
      if (!intersects(p, radius)) continue;
      if (!along) return engageGroup();
      const d = along(p, radius);
      if (d < limit) {
        limit = d;
        first = engageGroup;
      }
    }
  }
  // Allow for the full patrol stride, formation and body radius.
  for (const p of f.atlas.packs) {
    if (p.active || p.done || !near(p,origin,reach + 9)) continue;
    const points = Array.from({length:p.count}, (_,i) => packPoint(f.lab.atlas,p.lane,i,f.now));
    check(points, i => i % 2 ? p.other : p.enemyId, () => engagePack(f,p,points));
  }
  for (const c of f.atlas.camps) {
    if (c.active || c.done || c.chief || !near(c,origin,reach + 7)) continue;
    const points = c.members.map((_,i) => patrolPoint(c,f.now,i));
    check(points, i => c.members[i], () => engage(f,c,points[0]));
  }
  first?.();
}

function engage(f, c, pos) {
  beginSkirmish(f);
  c.active = true;
  f.atlas.nextView = 0;
  f.atlas.roomRelief = true;
  const heads = Math.max(f.partyFor, f.heroes.length);
  const count = c.members.length;
  const late = Math.max(0, Math.min(1, (f.floorId - 10) / 70));
  // Taper the extra endurance where the difficulty already multiplies HP.
  const deep = Math.max(0, Math.min(1, (f.floorId - 55) / 26));
  const endurance = (approach[f.floorId] ?? 1) * (1 + deep * (.64 - .10 * DIFFICULTY_IDS.indexOf(f.difficultyId)));
  const ratio = endurance * (c.chief ? (.24 + late * .22) * (chiefEndurance[f.floorId] ?? 1)
    : (.075 + .10 * late) * .66 / Math.sqrt(count));
  const elite = c.chief || c.job === 'guard' || c.job === 'vanguard';
  for (let i = 0; i < count; i++) {
    const { x, z } = i ? patrolPoint(c, f.now, i) : pos;
    const enemy = c.members[i];
    const crowned = elite && i === 0;
    const hp = f.atlas.bossHP * ratio * (crowned && !c.chief ? 1.4 : 1);
    const fighter = f.spawn(enemy, x, z, c.chief ? 1.8 : .65 + i * .18, crowned, {
      ...(!c.chief && {patrol:'camp' + c.index + (i ? ':' + i : '')}),
      ...(c.chief && { miniboss:{name:c.name, x:c.x, z:c.z, r:c.r}, scale:MINIBOSS_SCALE }),
      minHp: Math.round(hp), atkScale: c.chief ? 1.03 : .82, speedScale: c.chief ? 1.05 : 1,
    });
    fighter.home = c;
    if (c.job === 'guard' && !i) fighter.ward = .60;
    if (c.job === 'vanguard' && i) fighter.ward = .48;
    if (c.job === 'ambush' && !i) c.reinforcementHP = Math.round(hp * .75);
    fighter.cardEligible = true;
    if (crowned) {
      // Arena-wide safe spots and grids assume the final boss arena's origin.
      const skills = bossOf(f.floorId).patterns.filter(p => PATTERNS[p].steps.every(s =>
        !s.summon && (!c.chief || (s.from !== 'grid' && s.shape?.k !== 'safe'))));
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
  if (c.lane == null) a.checkpoint = c;
  if (c.rare) f.findBonus('rarePack' + c.lane, 'Rare pack cleared · +1 ember on victory');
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
    const m = { kind: c.chief ? 'atlasMini' : 'atlasCamp', id: c.chief ? 'mini' : 'camp' + c.index,
      node:c.node, x:r2(c.x), z:r2(c.z), r:radius, label:c.name, active:c.active, done:c.done,
      optional:c.optional, enemyId:c.enemyId };
    if (!c.done && !c.active) Object.assign(m, { index:c.index, yaw:c.yaw, members:c.members, elite:c.job === 'guard' || c.job === 'vanguard' });
    if (c.active && c.chief) {
      const foe = f.foes.find(enemy => enemy.id === c.foeId);
      m.hp = Math.ceil(100 * foe.hp / foe.maxHp);
      m.target = foe.id;
    }
    return m;
  });
  for (const p of a.packs) if (!p.done) {
    const { lane, count, enemyId, other, active } = p;
    const rare = !!p.rare;
    markers.push({ kind:'atlasPack', id:'pack' + lane, x:r2(p.x), z:r2(p.z), lane, count, enemyId, other,
      rare, traits:p.traits, active, optional:a.slain >= a.need || !p.main, label:rare ? 'Rare pack' : 'Roaming pack',
      target:active && rare ? p.foeId : undefined });
  }
  if (a.cache) {
    const { x,z,node } = a.cache;
    markers.push({kind:'atlasCache', id:'cache', x,z,node, r:2.4, label:'Search cache'});
  }
  if (a.unlocked) markers.push({kind:'atlasExit', id:'exit', label:'Boss stair',
    x:f.lab.stair.ax, z:f.lab.stair.az, r:4, node:f.lab.atlas.main.at(-1)});
  // Every lane is trapped. Only broadcast nearby plates and warnings.
  const scouts = f.standing().filter(h => h.online);
  for (const t of a.traps) if (!t.disabled && (t.strike || scouts.some(h => near(h,t,28)))) {
    const { id, type, x,z,yaw,r } = t;
    markers.push({kind:'atlasTrap', id, type, x:r2(x), z:r2(z), yaw:r2(yaw), r:r2(r), label:names[type],
      fill: t.strike == null ? 0 : Math.max(.01,r2(1-(t.strike-now)/1.6)),
      hot:t.coolAt > now + 5.65, cool:t.coolAt > now});
  }
  const chief = a.camps.at(-1);
  const fields = a.camps.slice(0,-1);
  const n = fields.filter(c => c.done).length;
  const roadsLeft = a.slain < a.need;
  const progress = a.unlocked ? 'Boss stair open' : n < fields.length ? n + ' / ' + fields.length + ' patrols cleared'
    : roadsLeft ? 'Clear the roads' : 'Hunt ' + chief.name;
  const warnings = {
    vanguard:'Target the crowned leader to break the patrol’s shield.',
    guard:'The crowned guard is shielded while its escort lives.',
    ambush:'Watch your back for reinforcements.',
  };
  const warning = a.camps.filter(c => c.active).map(c => warnings[c.job]).find(Boolean);
  const fighting = a.packs.some(p => p.active);
  const hint = warning || (fighting ? (chief.done ? 'Finish the pack to keep moving.' : 'Lure the pack onto a trap, then dodge clear.') : a.unlocked ? 'Gather at the stair to face the boss.' : roadsLeft ?
    'Any path counts. Stars mark rare packs.' : chief.done ?
    'Traps disabled. Clear the remaining patrols.' : 'Lure enemies into traps. Defeat ' + chief.name + ' to disable them.');
  return {atlas:true, title:f.lab.atlas.site, hint, progress, roadKills:a.slain, roadGoal:a.need, checkpoint:!!a.checkpoint && !a.spent,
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
        // A visual transformation with the existing pace boost. Keep the
        // final boss's healing, immunity and ultimate exclusive to the stair.
        foe.miniRageAt = f.now;
        f.emit('miniRage', {id:foe.id, at:f.now});
      }
    }
    for (const p of a.packs) if (p.active && !alive.some(e => e.home === p)) complete(f,p);
    if (!alive.length) {
      f.roomWon();
      a.roomRelief = false;
    }
  }
  for (const c of a.camps) if (!c.active && !c.done) {
    const p = patrolPoint(c, f.now);
    if (living.some(h => near(h,p,radius) && near(h,c,c.r))) engage(f,c,p);
  }
  // Do not pull a neighbouring pack while in the landing or a battle room.
  const { main, nodes } = f.lab.atlas;
  const walkers = living.filter(h => !near(h, nodes[main[0]], 6) && !near(h, nodes[main.at(-1)], 6)
    && !a.camps.some(c => near(h,c,c.r)));
  if (walkers.length) for (const p of a.packs) if (!p.done && !p.active) wakePack(f,p,walkers);
  if (a.cache && living.some(h => near(h,a.cache,2.4))) discover(f,a.cache);
  if (f.now >= a.nextView) {
    a.nextView = f.now + (a.traps.some(t=>t.strike) ? .1 : .25);
    a.view = journeyView(f);
  }
}
