/** Timing, geometry and formulas both sides of a fight must agree on. Times in seconds, distances in world units, yaw 0 faces +Z. */
export const TICK = 1 / 30;

/** Long fights expose enemies to more damage. The clock pauses in corridors.
 * At 8 minutes of combat the bonus reaches 75%. Damage still requires a hit or effect. */
export function exposure(seconds) {
  const late = Math.max(0, seconds - 450);
  // A depleted party gets a stronger finish in minute ten.
  const finalMinute = Math.max(0, late - 90);
  return 1 + Math.min(17, (late * late / 1200) * (1 + finalMinute / 45));
}

export const RAGE_THRESHOLD = .15;
export const RAGE_SECONDS = 3;
export function rageOf(floor) {
  const heal = floor < 21 ? 5 : floor <= 50 ? 10 : floor <= 80 ? 15 : floor < 100 ? 20 : 30;
  return { heal, boost: Math.min(30, heal + 5) };
}

export const ARENA_RADIUS = 12;
export const BODY = 0.45;

/** Travel only. A jump follows the ground collision path and grants no immunity. */
export const SPRINT = 1.55;
export const JUMP_TIME = 0.68;

/** Impacts settle this late, so a press made in time still counts after crossing the network. */
export const GRACE = 0.12;
/** Oldest press timestamp the server accepts. */
export const MAX_REWIND = 0.25;

/**
 * Answering a blow: press dodge or parry after its flash and before it lands. Pressing before the flash fails, and an
 * early parry gives up the chance to parry that blow at all. An answer within `perfect` seconds of the flash is perfect:
 * it grants Focus and restores `heal` of maximum HP.
 */
export const ANSWER = { perfect: 0.27, heal: 0.025 };
/** `iframes` covers what has no flash (shots and rings); evading one within `near` seconds of the press is perfect too. */
export const DODGE = { time: 0.32, distance: 4.2, iframes: 0.3, near: 0.16, charges: 2, recharge: 1.8, gap: 0.38 };
/** Chance to evade an ordinary hit without spending a charge or earning a dodge reward. */
export const windEvasion = (wind = 0) => wind / 4;
export const evasion = (attrs, wind = 0) => Math.min(0.1, 0.001 * Math.max(0, attrs?.agi ?? 0)) + windEvasion(wind);
/** Extra seconds for a manual Perfect Dodge, both after a flash and before a shot or ring. */
export const perfectBonus = (attrs, cards) => Math.min(0.03, 0.0003 * Math.max(0, attrs?.luk ?? 0) + (cards?.lampMoth ?? 0) / 1000);
export const dodgeRecharge = stats => DODGE.recharge * (1 - .002 * (stats.attrs?.agi ?? 0))
  * (1 - (stats.cardPace?.recharge ?? stats.cards?.altarHare ?? 0) / 100);
/** Dodge charges per class: the Assassin has one more. */
export const dodgeCharges = (classId) => DODGE.charges + (classId === 'assassin' ? 1 : 0);
/** `window` is for shots. `recover` is how long a parry that met nothing leaves the hero unable to act, `free` one that met a blow. */
export const PARRY = { window: 0.22, recover: 0.45, free: 0.12, gap: 0.3, poise: 16, perfectPoise: 26 };
export const FOCUS = { time: 3, bonus: 0.3 };
export const BREAK = { time: 4, bonus: 0.5, max: 100 };
/** Fallen heroes rejoin after an encounter or at the boss entrance. */
export const ROOM_REVIVE_HP = 0.4;
export const POTION_GAP = 6;
/** Fractions of maximum HP recovered each second after the last actual HP loss. */
export const HP_REGEN = { delay: 5, combat: .005, between: .02 };
export const hpRegenRate = stage => stage === 'way' || stage === 'breath' ? HP_REGEN.between : HP_REGEN.combat;
/** Fraction of maximum mana recovered per second before gear, passives and Flow. */
export const manaRegen = (classId) => classId === 'mage' ? 0.008 : 0.006;

/** One second of basic attack recovery can be saved between successful swings. */
export const basicMana = (gain, elapsed) => gain * Math.min(1, Math.max(0, elapsed));

/** Delay from flash to impact: the reaction window. 0.65 s on floor 1, 0.33 s on floor 100. */
export const leadOf = (floorId) => 0.65 - 0.32 * ((floorId - 1) / 99) ** 0.75;

/** The last floors still recommend five. Additional allies are optional. */
export const PARTY_LIMIT = 8;
const MAX_RECOMMENDED = 5;
export const recommendedParty = (floorId) => Math.min(MAX_RECOMMENDED, Math.ceil(floorId / 20));
/** Each extra hero beyond five adds 3% enemy attack, up to 9% for eight. */
export const partyAttackBonus = (count) => Math.max(0, Math.min(count, PARTY_LIMIT) - MAX_RECOMMENDED) * 0.03;

/** How fast a hero acts. `swift` is the strength of that status, 0 without it. */
export const haste = (stats, swift = 0) => Math.min(1.9, Math.min(1.6, 0.6 + 0.4 * (stats.speed / 100)) * (1 + swift));
/** A basic blow gives way to a skill this long after it began: its last hit has landed and was seen. What is left of it is added to the skill. */
export const givesWay = (basic, wind) => wind + (basic.hits - 1) * basic.every + 0.05;
export const moveSpeed = (stats, swift = 0, slow = 0, wind = 0) => 5.3 * haste(stats, Math.max(swift, wind)) * (1 - slow) * (1 + (stats.cardPace?.move ?? stats.cards?.lostSandal ?? 0) / 100);

/** A full circle has no duplicate final projectile. */
export function shotYaw(yaw, shots, i, wave = 0) {
  const { n, spread, spin = 0 } = shots;
  const side = n === 1 ? 0 : spread >= Math.PI * 2 ? i / n : i / (n - 1) - .5;
  return yaw + spin * wave + side * spread;
}

export const forward = (yaw) => [Math.sin(yaw), Math.cos(yaw)];
export const yawTo = (ax, az, bx, bz) => Math.atan2(bx - ax, bz - az);
export function angleBetween(a, b) {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/** Lateral offset along a curving attack. Mirror these three functions in the floor shader. */
export function pathOffset(k, bend, t) {
  if (k === 'snake') return bend * Math.sin(t * Math.PI * 2);
  if (k === 'bow') return bend * 4 * t * (1 - t);
  if (k === 'fork') return bend * Math.max(0, (t - .28) / .72);
  return 0;
}

/**
 * Is a body of radius `pad` at (px, pz) touched by a shape?
 *   circle { x, z, r }            donut { x, z, r0, r1 }  safe up to r0
 *   cone   { x, z, yaw, r, arc }  line  { x, z, yaw, len, w }  from x, z along yaw
 *   safe   { spots: [[x, z, r]] } everything except the spots
 */
export function inShape(s, px, pz, pad = BODY * 0.6) {
  const dx = px - s.x;
  const dz = pz - s.z;
  const dist = Math.hypot(dx, dz);
  switch (s.k) {
    case 'circle':
      return dist <= s.r + pad;
    case 'donut':
      return dist >= s.r0 - pad && dist <= s.r1 + pad;
    case 'cone':
      if (dist > s.r + pad) return false;
      return dist < pad * 2 || angleBetween(Math.atan2(dx, dz), s.yaw) <= s.arc / 2 + Math.asin(Math.min(1, pad / dist));
    case 'snake':
    case 'bow':
    case 'fork':
    case 'line': {
      const [fx, fz] = forward(s.yaw);
      const along = dx * fx + dz * fz;
      if (along < -pad || along > s.len + pad) return false;
      const lateral = dx * fz - dz * fx;
      const offset = pathOffset(s.k, s.bend, Math.min(1, Math.max(0, along / s.len)));
      return Math.abs((s.k === 'fork' ? Math.abs(lateral) : lateral) - offset) <= s.w / 2 + pad;
    }
    case 'safe':
      return !s.spots.some(([x, z, r]) => Math.hypot(px - x, pz - z) <= r - pad * 0.5);
    default:
      return false;
  }
}

/** Keep a point inside the arena. */
export function clampToArena(x, z, radius = ARENA_RADIUS - BODY) {
  const d = Math.hypot(x, z);
  return d <= radius ? [x, z] : [(x / d) * radius, (z / d) * radius];
}
