/**
 * Hero skills for real-time combat. Cooldowns (cd) and times are in seconds, distances in world units.
 *   kind   cone | nova (around the hero) | dash (forward, hits along the way) | leap (to the aim point)
 *          blink (behind the enemy nearest the aim point) | shot | zone (at the aim point after a delay)
 *          self | ally (nearest the aim point, or the hero) | allies
 *   wind   delay from press to effect;  dur: how long the hero is busy. Haste shortens both.
 *   power  damage as a multiple of attack, split over `hits` that are `every` seconds apart
 *   poise  how much it fills an enemy's Break bar
 *   status, heal, shield, mana  extra effects. Damage and healing over time use `power` x attack per second.
 * clip and fx are read only by the client.
 */
export const STATUSES = {
  burn: { name: 'Burn', bad: true, desc: 'Takes fire damage every second.' },
  poison: { name: 'Poison', bad: true, desc: 'Takes poison damage every second.' },
  stun: { name: 'Stun', bad: true, desc: 'Cannot act.' },
  slow: { name: 'Slow', bad: true, desc: 'Moves and recovers more slowly.' },
  weaken: { name: 'Weaken', bad: true, desc: 'Deals less damage.' },
  sunder: { name: 'Sunder', bad: true, desc: 'Takes more damage.' },
  guard: { name: 'Guard', bad: false, desc: 'Takes less damage.' },
  focus: { name: 'Focus', bad: false, desc: 'Deals 30% more damage after a perfect dodge or parry.' },
  regen: { name: 'Regeneration', bad: false, desc: 'Recovers HP every second.' },
  taunt: { name: 'Taunt', bad: false, desc: 'Enemies go for this hero.' },
};

/** Order of the status bits in fight snapshots. */
export const STATUS_ORDER = Object.keys(STATUSES);

const list = [
  // Warrior
  { id: 'strike', name: 'Strike', desc: 'A wide swing for 100% damage. Recovers 5 mana on hit.', kind: 'cone', r: 3, arc: 2.2, wind: 0.13, dur: 0.46, power: 1, poise: 1.6, gain: 5, clip: 'attack', fx: 'slash' },
  { id: 'shieldBash', name: 'Shield bash', desc: 'Lunge forward for 170% damage. Fills much of the Break bar and stuns lesser enemies.', kind: 'dash', range: 3, w: 2.2, wind: 0.12, dur: 0.5, power: 1.7, poise: 13, mana: 14, cd: 6, status: { id: 'stun', time: 1.6, lesser: true }, clip: 'heavy', fx: 'impact' },
  { id: 'whirlwind', name: 'Whirlwind', desc: 'Spin for three hits of 90% damage on everything near you.', kind: 'nova', r: 3.5, wind: 0.15, dur: 0.75, power: 2.7, hits: 3, every: 0.2, poise: 6, mana: 22, cd: 7, clip: 'spin', fx: 'whirl' },
  { id: 'ironResolve', name: 'Iron resolve', desc: 'Gain a shield worth 25% of maximum HP, take 25% less damage and draw enemies to you for 6 s.', kind: 'self', wind: 0.05, dur: 0.3, mana: 18, cd: 16, shield: { hpPct: 0.25, time: 6 }, status: { id: 'guard', time: 6, value: 0.25 }, status2: { id: 'taunt', time: 6 }, clip: 'guard', fx: 'ward' },
  { id: 'executioner', name: 'Executioner', desc: 'Leap to the aim point for 380% damage, or 650% to enemies below 35% HP.', kind: 'leap', range: 7, r: 2.6, wind: 0.42, dur: 0.75, power: 3.8, execute: { below: 0.35, power: 6.5 }, poise: 9, mana: 30, cd: 12, clip: 'leap', fx: 'execute' },

  // Assassin
  { id: 'twinFangs', name: 'Twin fangs', desc: 'Two quick cuts for 80% damage. Recovers 4 mana on hit.', kind: 'cone', r: 2.5, arc: 2, wind: 0.08, dur: 0.34, power: 0.8, hits: 2, every: 0.08, poise: 1, gain: 4, clip: 'flurry', fx: 'slash' },
  { id: 'venomBlade', name: 'Venom blade', desc: 'Dash through enemies for 150% damage and poison them for 45% per second over 6 s.', kind: 'dash', range: 5, w: 1.8, wind: 0.08, dur: 0.36, power: 1.5, poise: 3, mana: 14, cd: 5, status: { id: 'poison', time: 6, power: 0.45 }, clip: 'attack', fx: 'venom' },
  { id: 'shadowstep', name: 'Shadowstep', desc: 'Appear behind an enemy near the aim point for 160% damage. Untouchable for 0.6 s.', kind: 'blink', range: 10, r: 2.4, arc: 2, wind: 0.1, dur: 0.35, power: 1.6, iframes: 0.6, poise: 3, mana: 18, cd: 9, clip: 'attack', fx: 'shadow' },
  { id: 'fanOfKnives', name: 'Fan of knives', desc: 'Throw seven knives in a fan for 65% damage each.', kind: 'shot', n: 7, spread: 1.05, speed: 19, range: 10, size: 0.28, wind: 0.12, dur: 0.4, power: 0.65, poise: 1, mana: 20, cd: 6, clip: 'spin', fx: 'knives' },
  { id: 'deathmark', name: 'Deathmark', desc: 'A single cut for 420% damage. Always a critical hit on a poisoned or broken enemy.', kind: 'cone', r: 3.2, arc: 1.5, wind: 0.24, dur: 0.6, power: 4.2, critIf: 'poison', poise: 8, mana: 32, cd: 13, clip: 'heavy', fx: 'execute' },

  // Mage
  { id: 'arcaneBolt', name: 'Arcane bolt', desc: 'A bolt for 105% damage. Recovers 4 mana on hit.', kind: 'shot', n: 1, spread: 0, speed: 21, range: 13, size: 0.3, wind: 0.12, dur: 0.44, power: 1.05, poise: 1, gain: 4, clip: 'cast', fx: 'arcane' },
  { id: 'fireball', name: 'Fireball', desc: 'Explodes for 250% damage and burns for 45% per second over 4 s.', kind: 'shot', n: 1, spread: 0, speed: 16, range: 14, size: 0.42, blast: 2.5, wind: 0.18, dur: 0.45, power: 2.5, poise: 5, mana: 20, cd: 4.5, status: { id: 'burn', time: 4, power: 0.45 }, clip: 'cast', fx: 'fire' },
  { id: 'frostNova', name: 'Frost nova', desc: 'Deal 160% damage around you, slow bosses by 25% and freeze lesser enemies for 2 s.', kind: 'nova', r: 5, wind: 0.18, dur: 0.5, power: 1.6, poise: 8, mana: 26, cd: 10, status: { id: 'slow', time: 4, value: 0.25 }, status2: { id: 'stun', time: 2, lesser: true }, clip: 'castBig', fx: 'frost' },
  { id: 'manaWard', name: 'Mana ward', desc: 'Recover 30% of maximum mana and gain a shield worth 240% attack for 6 s.', kind: 'self', wind: 0.05, dur: 0.3, cd: 14, manaPct: 0.3, shield: { power: 2.4, time: 6 }, clip: 'guard', fx: 'ward' },
  { id: 'starfall', name: 'Starfall', desc: 'Call stars onto the aim point for 560% damage after 0.7 s.', kind: 'zone', range: 12, r: 3.8, wind: 0.2, delay: 0.7, dur: 0.6, power: 5.6, poise: 10, mana: 42, cd: 13, clip: 'castBig', fx: 'starfall' },

  // Cleric
  { id: 'smite', name: 'Smite', desc: 'A swing of light for 105% damage. Heals you a little and recovers 5 mana on hit.', kind: 'cone', r: 3, arc: 2, wind: 0.14, dur: 0.48, power: 1.05, mendOnHit: 0.0015, poise: 1.5, gain: 5, clip: 'attack', fx: 'holy' },
  { id: 'mend', name: 'Mend', desc: 'Heal the ally you point at, or whoever is hurt the most, for 40% attack plus 6% of their maximum HP. Half as much on yourself.', kind: 'ally', range: 14, wind: 0.2, dur: 0.4, mana: 24, cd: 10, heal: { power: 0.4, hpPct: 0.06, self: 0.5 }, clip: 'cast', fx: 'heal' },
  { id: 'radiance', name: 'Radiance', desc: 'Deal 190% damage around you and heal every ally in reach for 20% attack. Half as much on yourself.', kind: 'nova', r: 5, wind: 0.2, dur: 0.55, power: 1.9, poise: 5, mana: 26, cd: 8, heal: { power: 0.2, allies: true, self: 0.5 }, clip: 'castBig', fx: 'radiance' },
  { id: 'sanctuary', name: 'Sanctuary', desc: 'Give every ally a shield worth 90% attack for 6 s and healing of 7% attack per second. Half the shield for yourself.', kind: 'allies', range: 24, wind: 0.15, dur: 0.45, mana: 30, cd: 18, shield: { power: 0.9, time: 6, self: 0.5 }, status: { id: 'regen', time: 6, power: 0.07 }, clip: 'guard', fx: 'ward' },
  { id: 'judgement', name: 'Judgement', desc: 'A blade of light strikes the aim point for 430% damage after 0.5 s and weakens enemies by 15% for 6 s.', kind: 'zone', range: 11, r: 2.8, wind: 0.2, delay: 0.5, dur: 0.6, power: 4.3, poise: 11, mana: 32, cd: 12, status: { id: 'weaken', time: 6, value: 0.15 }, clip: 'castBig', fx: 'judgement' },
];

export const SKILLS = Object.fromEntries(list.map((s) => [s.id, { mana: 0, cd: 0, gain: 0, poise: 0, hits: 1, every: 0, ...s }]));
