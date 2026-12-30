/** Raid mechanics live on the same clock as the boss. Only raidView crosses
 * the wire. The private state can hold actors, skills and interrupted casts. */
import { RAGE_THRESHOLD, GRACE, yawTo } from '@ascension/shared';
import { dist, r2, r3 } from './measure.js';

const participants = f => f.standing().filter(h => h.online);
const marker = (f, kind, x, z, r, seconds, label) => ({
  id: f.nextId++, kind, x: r2(x), z: r2(z), r, label, start: r3(f.now), until: r3(f.now + seconds),
});
const wait = (f, seconds) => {
  f.raidView = null;
  f.raidState.next = f.now + seconds;
};

// A pulse is settled once per hero, with the same lag allowance, shields,
// control recovery, protection links and dodge immunity as a normal hit.
function pulse(f, at, insideDanger, power) {
  for (const h of f.standing()) {
    if (f.result) return;
    if (insideDanger(f.posAt(h, at)) && !f.safeAt(h, at)) {
      f.hurt(h, power, f.boss, at, null, 'area');
    }
  }
}

/** Grandmother Dark. A solo hero can reach both flames in either order. */
function darkness(f, s) {
  if (!f.raidView) {
    const a = s.turn++ * Math.PI / 4;
    const markers = [-1, 1].map(sign => marker(f, 'brazier', sign * 6 * Math.cos(a), sign * 6 * Math.sin(a), 2.2, 8, 'Light'));
    f.raidView = { title: 'Grandmother’s night', hint: 'Light both fires or shelter by a lit one.', darkness: true, markers };
  }
  const { markers } = f.raidView;
  const at = markers[0].until;
  for (const m of markers) {
    if (m.kind === 'brazier' && f.now <= at && participants(f).some(h => dist(h, m) <= m.r)) {
      Object.assign(m, { kind: 'flame', label: 'Shelter' });
    }
  }
  const lit = markers.filter(m => m.kind === 'flame');
  f.raidView.progress = lit.length + ' / 2 lit';
  if (lit.length === 2) return wait(f, 23);
  if (f.now < at + GRACE) return;
  pulse(f, at, p => !lit.some(m => dist(m, p) <= m.r), .64);
  wait(f, 23);
}

/** Echo the rank's geometry and delivery through enemy warnings. Cap projectile
 * speed, counts and damage independently of hero gear and proc multipliers. */
function echoStep(skill) {
  const dmg = Math.min(.94, .36 + .12 * skill.power);
  const wind = Math.max(.75, Math.min(2.5, skill.wind));
  const step = { hold: [wind, wind], dmg, clip: 'cast' };
  if (skill.kind === 'shot') {
    const waves = skill.bolts ? Math.min(5, skill.hits) : 1;
    step.shots = {
      n: Math.min(12, skill.n), spread: skill.spread, speed: Math.min(10, skill.speed),
      r: Math.min(.55, skill.size), waves, every: .2,
    };
    step.dmg = Math.min(.55, dmg);
    step.track = true;
  } else if (skill.kind === 'line' || skill.kind === 'dash') {
    step.shape = { k: 'line', len: Math.min(18, skill.range), w: skill.w };
    step.move = skill.kind === 'dash' ? 'dash' : undefined;
    step.track = true;
    step.parry = true;
  } else if (skill.kind === 'cone') {
    step.shape = { k: 'cone', r: skill.r, arc: skill.arc };
    step.track = step.parry = true;
  } else {
    step.shape = { k: 'circle', r: Math.min(4.5, skill.r ?? 2.6) };
    if (['zone', 'field', 'leap'].includes(skill.kind)) {
      step.from = 'target';
      if (skill.kind === 'leap') step.move = 'leap';
      else step.sky = true;
    } else if (skill.kind === 'blink') step.move = 'blink';
  }
  return step;
}

function ascender(f, s) {
  const b = f.boss;
  if (f.raidView) return wait(f, 10);
  if (!s.echo || b.plan || b.motion || b.brokenUntil > f.now || b.restUntil > f.now || b.statuses.has('silenced')) return;
  const { hero, skill } = s.echo;
  const target = f.marks(b).includes(hero) ? hero : f.pickTarget(b);
  if (!target) return;
  s.echo = null;
  const step = echoStep(skill);
  // Use the regular plan scheduler so breaks cancel the echo and late dodges
  // are credited. A copy never launches a player skill or its support effects.
  b.target = target;
  b.want = null;
  b.last = step.shots ? 'volley' : step.move ? 'charge' : 'halo';
  b.yaw = yawTo(b.x, b.z, target.x, target.z);
  b.plan = { beats: [[step]], beat: -1, queue: [], clear: f.now, gridYaw: b.yaw };
  f.runPlan(b, 0);
  f.raidView = { title: 'Stolen skill', hint: hero.name + ' · ' + skill.name, markers: [] };
  s.next = f.now + step.hold[0] + b.lead + 1;
}

// Only the true corner shelters the party when the other four fold in.
function corners(f, s) {
  if (!f.raidView) {
    const rotation = (s.turn++ * 2.4) % (2 * Math.PI);
    const markers = Array.from({ length: 5 }, (_, i) => {
      const a = rotation + i * 2 * Math.PI / 5;
      return marker(f, i ? 'rift' : 'safe', 7 * Math.cos(a), 7 * Math.sin(a), 3, 4.8, i ? '' : 'Shelter');
    });
    f.raidView = { title: 'The fifth corner', hint: 'Gather inside the teal ring before the corners close.', markers };
  }
  const [safe] = f.raidView.markers;
  if (f.now < safe.until + GRACE) return;
  pulse(f, safe.until, p => dist(p, safe) > safe.r, .72);
  wait(f, 17);
}

// Progress on one lock persists. Two allies can split up, and a lone hero
// can run the distance before the twelve-second ward expires.
function locks(f, s, dt) {
  if (!f.raidView) {
    const a = s.turn++ * Math.PI / 4;
    const markers = [-1, 1].map(d => marker(f, 'star', 7 * d * Math.cos(a), 7 * d * Math.sin(a), 2, 12, 'Unlock'));
    f.raidView = { title: 'The double lock', hint: 'Stand at each lock to remove the ward.', markers };
  }
  const view = f.raidView;
  const here = participants(f);
  for (const m of view.markers) {
    if (here.some(h => dist(h, m) <= m.r)) {
      m.fill = Math.min(1, (m.fill || 0) + dt / 1.5);
      m.label = Math.round(m.fill * 100) + '%';
    }
  }
  view.markers = view.markers.filter(m => m.fill !== 1 && f.now < m.until);
  f.boss.ward = .3 * view.markers.length;
  if (!f.boss.ward) return wait(f, 20);
  view.progress = Math.round(f.boss.ward * 100) + '% damage blocked';
}

/** A marked hero can carry the sentence away from others or have Weaken
 * cleansed. Once the seal closes, any defender in it can parry for the group. */
function verdict(f, s) {
  if (!f.raidView) {
    const here = participants(f);
    if (!here.length || f.boss.brokenUntil > f.now) return;
    const h = s.judged = here[s.turn++ % here.length];
    f.inflict(h, { id: 'weaken', time: 6, value: .12 }, f.boss);
    const m = marker(f, 'judgment', h.x, h.z, 3.3, 5, 'Verdict');
    m.target = h.id;
    f.raidView = { title: 'Marked · ' + h.name, hint: 'Cleanse Weaken or move away from allies.', markers: [m] };
  }
  const m = f.raidView.markers[0];
  const h = s.judged;
  if (!s.blow) {
    if (h.down || h.gone || !h.statuses.has('weaken') || f.boss.brokenUntil > f.now) return wait(f, 15);
    if (f.now < m.until - 1.6) return;
    // Until this lock the client follows the marked hero's movement snapshots.
    m.x = r2(h.x);
    m.z = r2(h.z);
    const blow = s.blow = {
      id: f.nextId++, foe: f.boss, target: h, t0: f.now, flash: m.until - f.boss.lead, hit: m.until,
      step: { dmg: 1.15, clip: 'castBig', sky: true }, shape: { k: 'circle', x: m.x, z: m.z, r: m.r },
      parry: true, track: false, locked: true, parried: false, released: false, answered: new Set(), flinched: new Set(),
    };
    f.blows.push(blow);
    f.emit('warn', f.blowView(blow));
    f.raidView.hint = 'Leave the circle or parry for everyone.';
    delete m.target;
  }
  if (!f.blows.includes(s.blow) || s.blow.parried || f.now >= m.until + GRACE) {
    s.blow = null;
    wait(f, 15);
  }
}

function choir(f, s) {
  if (!f.raidView) {
    const count = participants(f).length < 3 ? 1 : 2;
    const angle = s.turn++ * Math.PI / 3;
    s.singers = Array.from({ length: count }, (_, i) => {
      const a = angle + i * Math.PI;
      const singer = f.spawn('chorusLine', 7 * Math.cos(a), 7 * Math.sin(a), .9, false,
        { singer: true, hpScale: .36, speedScale: 0 });
      singer.restUntil = Infinity;
      const m = marker(f, 'choir', singer.x, singer.z, 2.1, 16, 'Silence');
      m.target = singer.id;
      return { singer, m };
    });
    f.raidView = { title: 'The unbroken hymn', hint: 'Interrupt a singer, defeat it or enter its circle.', markers: [] };
  }
  s.singers = s.singers.filter(({ singer, m }) => {
    if (singer.dead) return false;
    if (singer.brokenUntil > f.now || f.held(singer) || singer.statuses.has('silenced') ||
        f.now >= m.until || participants(f).some(h => dist(m, h) <= m.r)) {
      f.kill(singer);
      return false;
    }
    return true;
  });
  const bonus = 15 * s.singers.length;
  f.boss.atk = s.attack * (1 + bonus / 100);
  if (!bonus) return wait(f, 35);
  f.raidView.markers = s.singers.map(o => o.m);
  f.raidView.progress = 'Boss ATK +' + bonus + '%';
}

const REFLECTIONS = {
  warrior: ['snap', 'ram'], assassin: ['ambush', 'rend'], mage: ['cinder', 'glob'], cleric: ['ripple', 'sap'],
  bard: ['burr', 'dust'], archer: ['stream', 'venom'], necromancer: ['spores', 'reap'], monk: ['reap', 'dust'],
};

function mirror(f, s) {
  if (!f.raidView) {
    const here = participants(f);
    if (!here.length) return;
    s.copies = here.map((h, i) => {
      const a = i * Math.PI * 2 / here.length;
      const copy = f.spawn('shardSkater', -8 * Math.sin(a), -8 * Math.cos(a), .9, false,
        { hpScale: .28, mirrorOf: h.id });
      copy.target = h;
      copy.def = { ...copy.def, patterns: REFLECTIONS[h.classId] };
      const m = marker(f, 'mirror', copy.x, copy.z, .92, 20, h.name);
      m.target = copy.id;
      return { copy, m };
    });
    f.raidView = { title: 'Reflections', hint: 'Your doubles attack in the style of your class.', markers: [] };
  }
  s.copies = s.copies.filter(({ copy, m }) => {
    if (!copy.dead && f.now >= m.until) f.kill(copy);
    // The marker follows target on the client using normal movement snapshots.
    return !copy.dead;
  });
  if (!s.copies.length) return wait(f, 46);
  f.raidView.markers = s.copies.map(o => o.m);
  f.raidView.progress = s.copies.length + ' left';
}

/** At each threshold the next ledge cracks for three seconds before falling.
 * Remain able to move or dodge back from the brink, including after a revive. */
function collapse(f, s) {
  const final = s.run === summit;
  const hp = f.boss.rageAt ? RAGE_THRESHOLD : f.boss.hp / f.boss.maxHp;
  const radius = final ? (hp > 1 / 6 ? 9 : 7) : hp > .75 ? 10.5 : hp > .5 ? 9 : hp > .25 ? 7.5 : 6;
  if (radius !== s.radius) {
    s.radius = radius;
    const m = { ...marker(f, 'collapse', 0, 0, radius, 3, 'Edge'), outer: true };
    s.pulse = m.until;
    f.raidView = { title: final ? 'III · Last light' : 'Crumbling ledge', hint: 'Stay inside the ring.', markers: [m] };
    if (final) f.raidView.phase = 3;
  }
  if (f.now < s.pulse + GRACE) return;
  pulse(f, s.pulse, p => Math.hypot(p.x, p.z) > radius, .38);
  s.pulse = f.now + 1.8;
}

const SUMMIT = [
  { title: 'I · Constellations', hint: 'Step on each star before the sky falls.', patterns: ['execution', 'cross', 'tremors'] },
  { title: 'II · Starfall', hint: 'Spread out and leave the falling stars.', patterns: ['phantoms', 'grid', 'spiral'] },
  { title: 'III · Last light', hint: 'Stay inside the ring.', patterns: ['storm', 'stampede', 'execution'] },
];

function summit(f, s) {
  const hp = f.boss.rageAt ? RAGE_THRESHOLD : f.boss.hp / f.boss.maxHp;
  const phase = hp > 2 / 3 ? 1 : hp > 1 / 3 ? 2 : 3;
  if (phase !== s.phase) {
    const { title, hint, patterns } = SUMMIT[phase - 1];
    s.phase = phase;
    f.boss.def = { ...f.boss.def, patterns, later: [] };
    f.boss.want = null;
    f.raidView = { title, hint, phase, markers: [] };
    s.next = Math.max(f.now + 2, f.boss.inertUntil + 3);
  }
  if (phase === 3) return collapse(f, s);
  if (f.now < s.next) return;
  const view = f.raidView;
  const here = participants(f);
  if (!view.markers.length) {
    if (!here.length) return;
    if (phase === 1) {
      const count = Math.min(3, here.length + 1);
      const u = s.turn++ * Math.PI / 4;
      view.markers = Array.from({ length: count }, (_, i) => {
        const a = u + i * 2 * Math.PI / count;
        return marker(f, 'star', 6 * Math.cos(a), 6 * Math.sin(a), 1.9, 7, 'Align');
      });
    } else view.markers = here.map(h => marker(f, 'nova', h.x, h.z, 2.5, 2, 'Starfall'));
  }
  const at = view.markers[0].until;
  if (phase === 1 && f.now <= at) {
    view.markers = view.markers.filter(m => !here.some(h => dist(h, m) <= m.r));
    view.progress = view.markers.length + ' left';
  }
  if (view.markers.length && f.now < at + GRACE) return;
  if (view.markers.length) {
    pulse(f, at, p => phase === 1 || view.markers.some(m => dist(m, p) <= m.r), phase === 1 ? .56 : .72);
  }
  view.markers = [];
  delete view.progress;
  s.next = f.now + (phase === 1 ? 17 : 10);
}

const mechanics = { 81: darkness, 85: ascender, 86: corners, 90: verdict, 93: choir, 94: locks, 95: mirror, 99: collapse, 100: summit };
export const raid = {
  startRaid(boss) {
    const run = mechanics[this.floorId];
    if (!run) return;
    this.raidState = { run, next: boss.inertUntil + 4, turn: 0, attack: boss.atk };
    if (run === summit) run(this, this.raidState);
  },
  rememberRaidSkill(h, skill) {
    if (this.raidState?.run !== ascender || !skill.power || skill.id === h.basic) return;
    this.raidState.echo = { hero: h, skill };
  },
  tickRaid(dt) {
    const s = this.raidState;
    if (!s || this.result || this.boss.dead || this.now < this.boss.rageAt) return;
    if (s.run === ascender && this.boss.rageAt && !this.boss.enraged) return;
    if (s.run === summit || this.now >= s.next) s.run(this, s, dt);
  },
};
