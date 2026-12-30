/**
 * Being unseen (the status `veil`), and what enemies do about it. Methods of Fight. The numbers are in shared/src/unseen.js.
 *
 * A hero ends it with a blow that lands or a parry, by being hit, by calling enemies to them, or it runs out. Two things are
 * kept of it:
 *   lastSeen   where they vanished { x, z, yaw, at }: there every blow already meant for them goes
 *   cover      how often they have been seen again. A cast remembers it, so only the first one that lands is an ambush.
 * An enemy that sees nobody keeps its `hunt`: the spot it searches now, a target like any hero, so that every attack works
 * on it. The first is where they were last seen, the next ones lie around it, wherever the hero really is.
 */
import { TIRED, UNSEEN, isBehind, yawTo } from '@ascension/shared';
import { dist } from './measure.js';

/** Longest way to one spot, and the time spent looking about there, in seconds. */
const LEG = 1.8;
const LOOK = 0.7;
/** How far from the first spot it searches. */
const AROUND = [1.5, 4.5];

export const unseen = {
  hidden(u) {
    return !!u.statuses?.has('veil');
  },

  // ---------------------------------------------------------------- the hero

  /** What a new veil comes to with these enemies: { until, value }, or null if it changes nothing. */
  hide(h, until, value) {
    const old = h.statuses.get('veil');
    const foes = this.foes.filter((f) => !f.dead);
    const boss = foes.find((f) => f.boss);
    const patience = foes.length ? Math.max(...(boss ? [boss] : foes).map((f) => this.patience(f, 'unseen'))) : 1;
    if (!patience) this.emit('shrug', { id: (boss ?? foes[0]).id, s: 'veil' });
    const end = this.now + (until - this.now) * patience * (boss ? UNSEEN.boss : 1);
    const craft = Math.max(value || UNSEEN.ambush, old?.value ?? 0);
    if (!patience || (old && end <= old.until && craft <= old.value)) return null;
    for (const f of foes) this.tire(f, 'unseen', end);
    return { until: Math.max(end, old?.until ?? 0), value: craft };
  },
  vanish(h) {
    h.lastSeen = { x: h.x, z: h.z, yaw: h.yaw, at: this.now };
    this.strip(h, 'taunt');
  },
  /** Everyone sees this hero again before the time is over. */
  reveal(h) {
    if (!this.hidden(h)) return;
    h.cover += 1;
    this.strip(h, 'veil');
    for (const f of this.foes) if (f.tired.unseen) f.tired.unseen.until = this.now + TIRED.forget;
  },

  /** A cast begun out of sight: it may be the ambush, also if the veil runs out while it is on its way. */
  prepare(h, job) {
    if (this.hidden(h)) Object.assign(job, { cover: h.cover, craft: this.value(h, 'veil') });
  },
  /** The first such cast to reach an enemy is the ambush, with everything it hits. It gives the hero away. */
  spring(h, job, foes) {
    if (job.cover !== h.cover || !foes.some((f) => !f.dead && !this.sleeping(f))) return;
    job.ambush = job.craft;
    if (this.hidden(h)) this.reveal(h);
    else h.cover += 1;
  },
  /** What the ambush makes of a cast's meeting with one enemy: `sneak` is what it adds to every blow of it. */
  surprise(h, foe, { ambush, skill }, met) {
    if (!ambush) return met;
    const back = isBehind(foe, h.x, h.z);
    this.emit('ambush', { id: foe.id, by: h.id, s: skill.id, ...(back && { back: 1 }) });
    const more = (h.mods.night ?? 0) * Math.min(4, Math.max(0, this.now - (h.lastSeen?.at ?? this.now)));
    if (back && h.mods.nightSoon) this.makeReady(h, ['smokeVeil'], h.mods.nightSoon);
    return { ...met, sneak: (ambush + more) * (back ? UNSEEN.behind : 1) };
  },

  // ---------------------------------------------------------------- the enemies

  seenHeroes() {
    return this.standing().filter((h) => !this.hidden(h));
  },
  /** Where an enemy believes its target to be. */
  where(t) {
    return this.hidden(t) ? t.lastSeen : t;
  },
  /** Whom an enemy can strike at: everyone it sees, or the spot where it searches. Empty only when nobody stands. */
  marks(foe) {
    const local = h => !foe.home || dist(h, foe.home) < (foe.home.chief ? foe.home.r : 17);
    if (!foe.boss) {
      const bait = this.standing().filter((h) => h.decoy?.until > this.now && local(h.decoy) && dist(foe, h.decoy) <= h.bound.space.reach);
      if (bait.length) return bait.map((h) => h.decoy);
    }
    const seen = this.seenHeroes().filter(local);
    if (seen.length) {
      foe.hunt = null;
      return seen;
    }
    const lost = this.standing().filter(local);
    if (!lost.length) foe.hunt = null;
    return lost.length ? [this.searchFor(foe, lost)] : [];
  },
  searchFor(foe, lost) {
    const since = Math.max(...lost.map((h) => h.lastSeen.at));
    if (foe.hunt?.since >= since) return foe.hunt;
    const near = lost.reduce((a, b) => (dist(b.lastSeen, foe) < dist(a.lastSeen, foe) ? b : a));
    const { x, z, yaw } = (lost.includes(foe.target) ? foe.target : near).lastSeen;
    // Unless a blow is on its way already, it strikes there at once.
    if (!foe.plan) foe.restUntil = Math.min(foe.restUntil, this.now + this.rng.range(0.2, 0.5));
    return (foe.hunt = { x, z, yaw, home: { x, z }, since, leave: this.now + LEG, looks: 0 });
  },
  /** Whom a blow in the making turns to: it stays with its target, unless that one fell or it only searched until now. */
  heed(foe, target) {
    if (target.decoy && this.now < target.until) return target;
    if (target.characterId ? !(target.down || target.gone) : !this.seenHeroes().length) return target;
    foe.hunt = null;
    return this.pickTarget(foe, foe.home ? this.marks(foe) : this.seenHeroes()) ?? target;
  },
  /** It has struck. If it sees nobody, it looks about before it goes on. */
  lookAbout(foe) {
    this.marks(foe);
    if (foe.hunt && !foe.hunt.looks) Object.assign(foe.hunt, { looks: this.now, face: foe.yaw });
  },
  /** Between its strikes: walk to the spot, look about there, go on to the next. */
  search(foe, speed, dt) {
    const { now } = this;
    const { hunt } = foe;
    if (!hunt.looks && dist(foe, hunt) > foe.radius + 0.7 && now < hunt.leave) {
      this.turn(foe, yawTo(foe.x, foe.z, hunt.x, hunt.z), 5 * this.agility(foe) * dt);
      return void this.walk(foe, hunt, 0.2, speed * 0.8, dt);
    }
    if (!hunt.looks) Object.assign(hunt, { looks: now, face: foe.yaw });
    const k = (now - hunt.looks) / LOOK;
    if (k < 1) return void this.turn(foe, hunt.face + Math.sin(k * Math.PI * 2) * 1.2 * foe.side, 7 * this.agility(foe) * dt);
    const a = this.rng.range(0, Math.PI * 2);
    const d = this.rng.range(...AROUND);
    [hunt.x, hunt.z] = this.ground.place(hunt.home.x + Math.sin(a) * d, hunt.home.z + Math.cos(a) * d, 2);
    Object.assign(hunt, { looks: 0, leave: now + LEG });
  },
};
