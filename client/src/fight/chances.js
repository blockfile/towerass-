/** Which of the player's skills would make a stronger combo if they were used this very moment. */
import { clampToArena, forward, inShape, isStrong, meet, reacts, spellTiming, yawTo } from '@ascension/shared';

/** From the press to the server and into its next step, in seconds. */
const LAG = 0.08;

const within = (foes, shape) => foes.filter((f) => inShape(shape, f.x, f.z, f.radius));

/** The enemies a skill would hit from `me` towards `aim`, as the server judges it. Of a shot, the first in its way and those its explosion reaches. */
function reached(s, me, aim, foes) {
  const { x, z } = me;
  const yaw = aim ? yawTo(x, z, aim.x, aim.z) : me.yaw;
  switch (s.kind) {
    case 'cone':
      return within(foes, { k: 'cone', x, z, yaw, r: s.r, arc: s.arc });
    case 'nova':
      return within(foes, { k: 'circle', x, z, r: s.r });
    case 'line':
    case 'dash':
      return within(foes, { k: 'line', x, z, yaw, len: s.range, w: s.w });
    case 'blink': {
      const prey = nearest(foes, aim ?? me);
      return prey && Math.hypot(prey.x - x, prey.z - z) <= s.range + 3 ? [prey] : [];
    }
    case 'shot': {
      if (s.n > 3) return within(foes, { k: 'cone', x, z, yaw, r: s.range, arc: s.spread });
      const way = within(foes, { k: 'line', x, z, yaw, len: s.range, w: s.size * 2 });
      if (s.pierce) return way;
      const first = nearest(way, me);
      return first && s.blast ? within(foes, { k: 'circle', x: first.x, z: first.z, r: s.blast }) : first ? [first] : [];
    }
    case 'zone':
    case 'field':
    case 'leap': {
      const [fx, fz] = forward(yaw);
      const far = Math.min(s.range, aim ? Math.hypot(aim.x - x, aim.z - z) : 4);
      const [tx, tz] = clampToArena(x + fx * far, z + fz * far);
      return within(foes, { k: 'circle', x: tx, z: tz, r: s.r });
    }
    default:
      return [];
  }
}
function nearest(foes, p) {
  let best = null;
  let least = Infinity;
  for (const f of foes) {
    const d = Math.hypot(f.x - p.x, f.z - p.z) - f.radius;
    if (d < least) [best, least] = [f, d];
  }
  return best;
}

/**
 * `skills` are those that could be used now, `foes` have x, z, radius and lasts(effect): until when they carry it.
 * Returns { keys: { [skill]: effect }, on: { [foe]: [effect] } }. An effect that would be over before the blow lands does not count.
 */
export function chances(skills, me, aim, foes, now) {
  const keys = {};
  const on = {};
  for (const s of skills) {
    if (!reacts(s)) continue;
    const wind = me.stats ? spellTiming(s, me.stats, me.u?.value('swift')).wind : s.wind;
    let best = null;
    for (const f of reached(s, me, aim, foes)) {
      const lands = now + LAG + wind + (s.delay ?? 0) + (s.speed ? Math.hypot(f.x - me.x, f.z - me.z) / s.speed : 0);
      const combo = meet(s, { has: (id) => f.lasts(id) > lands })?.combo;
      if (!combo || !isStrong(combo)) continue;
      (on[f.id] ??= new Set()).add(combo.on);
      if (!best || combo.x > best.x) best = combo;
    }
    if (best) keys[s.id] = best.on;
  }
  return { keys, on };
}
