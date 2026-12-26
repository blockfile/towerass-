/**
 * Hero skills for real-time combat. Times are in seconds, distances in world units. Written for skill level 1;
 * skillAt() gives a skill as it is at a higher level.
 *
 *   kind   cone | nova (around the hero) | line (forward, through everything) | dash (forward, hits along the way)
 *          leap (to the aim point) | blink (behind the enemy nearest the aim point) | shot
 *          zone (once at the aim point, after `delay`) | field (stays at the aim point for `time`, works every `every`)
 *          song (follows the hero for `time` or until the next song; works on everyone within `r`)
 *          aid (nothing but its `aid`) | passive (`mods` per level, always active, takes no slot)
 *   wind   delay from press to effect;  dur: how long the hero is busy. Haste shortens both.
 *   power  damage as a multiple of attack, split over `hits` that are `every` apart. For a field: per second.
 *   poise  how much it fills an enemy's Break bar. For a field: per second.
 *   critIf always a critical hit on an enemy with this status, or that is `broken`; or a list of them
 *   to     statuses given to every enemy it strikes. `lesser` ones do not work on bosses.
 *   aid    what it does for heroes, a list of { who: self|ally|allies, r, heal, shield, grant, mana, cleanse, raise }
 *            ally: the one nearest the aim point, else whoever is hurt the most, else yourself. r: how far help reaches.
 *            heal { power, hpPct, self }: attack x power + the receiver's maximum HP x hpPct, times `self` on yourself
 *            shield { power, hpPct, time, self }   grant: statuses   mana: share of maximum mana
 *            cleanse: removes harmful statuses     raise { hp, n }: revives n fallen allies with that share of HP
 *            In a zone, field or song, `r` is left out: it reaches whoever stands inside.
 *   A status is { id, time, value, power }: `value` is its strength, `power` its damage or healing per second x attack.
 *
 * Growth per level: every power, heal and shield by GROWTH; a status value by its `up`, a status time by its `more`;
 * other numbers by `per`. At level 5 and 10 `five` and `ten` add something new: [what the player reads, change].
 * `clip` and `fx` are read only by the client.
 */
export const STATUSES = {
  burn: { name: 'Burn', bad: true, desc: 'Takes fire damage every second.' },
  poison: { name: 'Poison', bad: true, desc: 'Takes poison damage every second.' },
  bleed: { name: 'Bleed', bad: true, desc: 'Loses HP every second.' },
  stun: { name: 'Stun', bad: true, desc: 'Cannot act.' },
  slow: { name: 'Slow', bad: true, desc: 'Moves and recovers more slowly.' },
  weaken: { name: 'Weaken', bad: true, desc: 'Deals less damage.' },
  sunder: { name: 'Sunder', bad: true, desc: 'Takes more damage.' },
  mark: { name: 'Mark', bad: true, desc: 'The next skill that hits does much more damage.' },
  guard: { name: 'Guard', bad: false, desc: 'Takes less damage.' },
  aegis: { name: 'Aegis', bad: false, desc: 'The next blow does no damage.' },
  oath: { name: 'Oath', bad: false, desc: 'A warrior takes part of the damage.' },
  regen: { name: 'Regeneration', bad: false, desc: 'Recovers HP every second.' },
  focus: { name: 'Focus', bad: false, desc: 'Deals 30% more damage after a perfect dodge or parry.' },
  might: { name: 'Might', bad: false, desc: 'Deals more damage.' },
  keen: { name: 'Keen', bad: false, desc: 'Lands critical hits more often.' },
  swift: { name: 'Swift', bad: false, desc: 'Moves and acts faster.' },
  tempo: { name: 'Tempo', bad: false, desc: 'Skills are ready again sooner.' },
  flow: { name: 'Flow', bad: false, desc: 'Mana comes back faster.' },
  taunt: { name: 'Taunt', bad: false, desc: 'Enemies go for this hero.' },
  veil: { name: 'Veil', bad: false, desc: 'Enemies turn to someone else.' },
};

/** Order of the status bits in fight snapshots: bit i is STATUS_ORDER[i]. */
export const STATUS_ORDER = Object.keys(STATUSES);
/** What else a snapshot says about a unit, above the status bits. */
export const UNIT_FLAG = { down: 1 << 26, broken: 1 << 27, offline: 1 << 28, wounded: 1 << 29 };

export const SKILL_MAX = 10;
export const PASSIVE_MAX = 5;
export const GROWTH = 0.07;

const list = [
  // ================================================================ Warrior
  { id: 'strike', name: 'Strike', text: 'A wide swing for {power%} damage. Recovers {gain} mana on hit.', kind: 'cone', r: 3, arc: 2.2, wind: 0.13, dur: 0.46, power: 1, poise: 1.6, gain: 5, clip: 'attack', fx: 'slash',
    five: ['Recovers 7 mana on hit.', (s) => { s.gain = 7; }], ten: ['Reaches further and fills more of the Break bar.', (s) => { s.r = 3.5; s.poise = 2.6; }] },
  // Bulwark
  { id: 'shieldBash', name: 'Shield bash', text: 'Lunge forward for {power%} damage. Fills much of the Break bar and stuns lesser enemies for {to.0.time} s.', kind: 'dash', range: 3, w: 2.2, wind: 0.12, dur: 0.5, power: 1.6, poise: 12, mana: 14, cd: 6, to: [{ id: 'stun', time: 1.6, lesser: true }], clip: 'heavy', fx: 'impact',
    five: ['Fills even more of the Break bar.', (s) => { s.poise = 17; }], ten: ['Also weakens what it hits by 6% for 5 s.', (s) => { s.to.push({ id: 'weaken', time: 5, value: 0.06 }); }] },
  { id: 'ironResolve', name: 'Iron resolve', text: 'Gain a shield worth {aid.0.shield.hpPct%} of maximum HP, take {aid.0.grant.0.value%} less damage and draw enemies to you for {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.05, dur: 0.3, mana: 18, cd: 16, aid: [{ who: 'self', shield: { hpPct: 0.14, time: 6 }, grant: [{ id: 'guard', time: 6, value: 0.2, up: 0.004 }, { id: 'taunt', time: 6 }] }], clip: 'guard', fx: 'ward',
    five: ['Lasts 8 s.', (s) => { s.aid[0].shield.time = 8; for (const g of s.aid[0].grant) g.time = 8; }], ten: ['Allies near you take 6% less damage too.', (s) => { s.aid.push({ who: 'allies', r: 7, others: true, grant: [{ id: 'guard', time: 8, value: 0.06 }] }); }] },
  { id: 'thickSkin', name: 'Weathered', text: '{mods.hpPct%} more HP and {mods.defPct%} more defense.', kind: 'passive', mods: { hpPct: 0.02, defPct: 0.03 } },
  { id: 'oathguard', name: 'Oathguard', text: 'For {aid.0.grant.0.time} s you take {aid.0.grant.0.value%} of the damage meant for the ally you point at.', kind: 'aid', wind: 0.08, dur: 0.35, mana: 16, cd: 14, aid: [{ who: 'ally', r: 14, others: true, grant: [{ id: 'oath', time: 8, value: 0.36, up: 0.012 }] }], clip: 'shout', fx: 'oath',
    five: ['The ally also gains a shield worth 8% of your maximum HP.', (s) => { s.aid[0].shield = { ownHpPct: 0.08, time: 8 }; }], ten: ['Lasts 12 s.', (s) => { s.aid[0].grant[0].time = 12; s.aid[0].shield.time = 12; }] },
  { id: 'earthshaker', name: 'Earthshaker', text: 'Slam the ground for {power%} damage around you. Slows enemies by {to.0.value%} for {to.0.time} s and stuns lesser ones.', kind: 'nova', r: 4.6, wind: 0.3, dur: 0.65, power: 2.1, poise: 13, mana: 24, cd: 11, to: [{ id: 'slow', time: 4, value: 0.25 }, { id: 'stun', time: 1.2, lesser: true }], clip: 'heavy', fx: 'quake',
    five: ['Reaches further.', (s) => { s.r = 5.6; }], ten: ['Leaves armor cracked: enemies take 8% more damage for 5 s.', (s) => { s.to.push({ id: 'sunder', time: 5, value: 0.08 }); }] },
  { id: 'riposte', name: 'Riposte', text: 'A parry strikes back for {mods.riposte%} damage.', kind: 'passive', mods: { riposte: 0.4 } },
  { id: 'unbroken', name: 'Unbroken line', text: 'Every ally near you takes {aid.0.grant.0.value%} less damage for {aid.0.grant.0.time} s, and enemies turn to you.', kind: 'aid', wind: 0.2, dur: 0.55, mana: 34, cd: 36, aid: [{ who: 'allies', r: 10, grant: [{ id: 'guard', time: 7, value: 0.18, up: 0.006 }] }, { who: 'self', grant: [{ id: 'taunt', time: 7 }] }], clip: 'shout', fx: 'banner',
    five: ['Also gives a shield worth 60% of your attack.', (s) => { s.aid[0].shield = { power: 0.6, time: 7 }; }], ten: ['The next blow against each of them does nothing.', (s) => { s.aid[0].grant.push({ id: 'aegis', time: 2, value: 1 }); }] },
  // Warpath
  { id: 'whirlwind', name: 'Whirlwind', text: 'Spin for {hits} hits, {power%} damage in total, on everything near you.', kind: 'nova', r: 3.5, wind: 0.15, dur: 0.75, power: 2.7, hits: 3, every: 0.2, poise: 6, mana: 20, cd: 7, clip: 'spin', fx: 'whirl',
    five: ['One more turn.', (s) => { s.hits = 4; s.power *= 1.12; s.dur = 0.85; }], ten: ['Reaches further, and each turn that hits restores 1% of your HP.', (s) => { s.r = 4.2; s.mendOnHit = 0.01; }] },
  { id: 'rend', name: 'Rend', text: 'A deep cut for {power%} damage that bleeds for {to.0.power%} per second over {to.0.time} s.', kind: 'cone', r: 3.4, arc: 1.7, wind: 0.14, dur: 0.48, power: 1.45, poise: 4, mana: 16, cd: 6, to: [{ id: 'bleed', time: 6, power: 0.32 }], clip: 'attack', fx: 'rend',
    five: ['Bleeds for 9 s.', (s) => { s.to[0].time = 9; }], ten: ['Enemies that bleed take 8% more damage for 6 s.', (s) => { s.to.push({ id: 'sunder', time: 6, value: 0.08 }); }] },
  { id: 'weaponMaster', name: 'Weapon mastery', text: '{mods.atkPct%} more attack, and blows fill the Break bar {mods.poise%} faster.', kind: 'passive', mods: { atkPct: 0.03, poise: 0.05 } },
  { id: 'executioner', name: 'Executioner', text: 'Leap to the aim point for {power%} damage, or {execute.power%} to enemies below {execute.below%} HP.', kind: 'leap', range: 7, r: 2.6, wind: 0.42, dur: 0.75, power: 3.8, execute: { below: 0.35, power: 6.2 }, poise: 9, mana: 30, cd: 12, clip: 'leap', fx: 'execute',
    five: ['Works on enemies below 45% HP.', (s) => { s.execute.below = 0.45; }], ten: ['Killing with it makes it ready again.', (s) => { s.resetOnKill = true; }] },
  { id: 'battleTrance', name: 'Battle trance', text: 'Deal {aid.0.grant.0.value%} more damage and move {aid.0.grant.1.value%} faster for {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.05, dur: 0.3, mana: 20, cd: 22, aid: [{ who: 'self', grant: [{ id: 'might', time: 8, value: 0.18, up: 0.012 }, { id: 'swift', time: 8, value: 0.1 }] }], clip: 'shout', fx: 'fury',
    five: ['Lasts 11 s.', (s) => { for (const g of s.aid[0].grant) g.time = 11; }], ten: ['Allies near you deal 10% more damage too.', (s) => { s.aid.push({ who: 'allies', r: 9, others: true, grant: [{ id: 'might', time: 11, value: 0.1 }] }); }] },
  { id: 'noQuarter', name: 'No quarter', text: '{mods.vsBroken%} more damage to broken enemies.', kind: 'passive', mods: { vsBroken: 0.08 } },
  { id: 'skysplitter', name: 'Skysplitter', text: 'A wave of force flies {range} m ahead for {power%} damage and leaves enemies taking {to.0.value%} more damage for {to.0.time} s.', kind: 'line', range: 12, w: 2.6, wind: 0.4, dur: 0.8, power: 7.6, poise: 16, mana: 52, cd: 24, to: [{ id: 'sunder', time: 6, value: 0.1, up: 0.005 }], clip: 'heavy', fx: 'skysplit',
    five: ['The wave is wider.', (s) => { s.w = 3.6; }], ten: ['Always a critical hit on a broken enemy.', (s) => { s.critIf = 'broken'; }] },

  // ================================================================ Assassin
  { id: 'twinFangs', name: 'Twin fangs', text: 'Two quick cuts for {power%} damage in total. Recovers {gain} mana on hit.', kind: 'cone', r: 2.5, arc: 2, wind: 0.08, dur: 0.34, power: 0.74, hits: 2, every: 0.08, poise: 1, gain: 4, clip: 'flurry', fx: 'slash',
    five: ['Recovers 6 mana on hit.', (s) => { s.gain = 6; }], ten: ['A third cut.', (s) => { s.hits = 3; s.power *= 1.15; }] },
  // Venom
  { id: 'venomBlade', name: 'Venom blade', text: 'Dash through enemies for {power%} damage and poison them for {to.0.power%} per second over {to.0.time} s.', kind: 'dash', range: 5, w: 1.8, wind: 0.08, dur: 0.36, power: 1.2, poise: 3, mana: 14, cd: 5, to: [{ id: 'poison', time: 6, power: 0.36 }], clip: 'attack', fx: 'venom',
    five: ['The poison lasts 9 s.', (s) => { s.to[0].time = 9; }], ten: ['Untouchable while dashing.', (s) => { s.iframes = 0.35; }] },
  { id: 'numbingDart', name: 'Numbing dart', text: 'A dart for {power%} damage. Its target deals {to.0.value%} less damage for {to.0.time} s.', kind: 'shot', n: 1, spread: 0, speed: 22, range: 12, size: 0.3, wind: 0.1, dur: 0.36, power: 1.25, poise: 3, mana: 14, cd: 8, to: [{ id: 'weaken', time: 6, value: 0.14, up: 0.004 }], clip: 'cast', fx: 'dart',
    five: ['Also slows by 20%.', (s) => { s.to.push({ id: 'slow', time: 6, value: 0.2 }); }], ten: ['Goes through everything in its way.', (s) => { s.pierce = true; }] },
  { id: 'toxicology', name: 'Toxicology', text: 'Poison, burning and bleeding do {mods.dot%} more damage.', kind: 'passive', mods: { dot: 0.08 } },
  { id: 'venomCloud', name: 'Venom cloud', text: 'A cloud stays at the aim point for {time} s. Enemies in it take {power%} damage per second and are poisoned.', kind: 'field', range: 10, r: 3, time: 6, every: 0.5, wind: 0.15, dur: 0.4, power: 0.42, poise: 2, mana: 24, cd: 13, to: [{ id: 'poison', time: 3, power: 0.3 }], clip: 'cast', fx: 'venomCloud',
    five: ['The cloud is larger.', (s) => { s.r = 3.8; }], ten: ['Enemies in it take 8% more damage.', (s) => { s.to.push({ id: 'sunder', time: 1.5, value: 0.08 }); }] },
  { id: 'rupture', name: 'Rupture', text: 'A cut for {power%} damage that makes all remaining poison, burning and bleeding do its damage at once, plus {rupture%}.', kind: 'cone', r: 3, arc: 1.8, wind: 0.14, dur: 0.45, power: 2.2, rupture: 0.2, poise: 6, mana: 22, cd: 10, per: { rupture: 0.03 }, clip: 'heavy', fx: 'rupture',
    five: ['Leaves a third of the poison in place.', (s) => { s.keep = 0.34; }], ten: ['Spreads the poison to enemies nearby.', (s) => { s.spreadTo = 4; }] },
  { id: 'opening', name: 'Exploit weakness', text: '{mods.vsStatus%} more damage to enemies with any harmful effect.', kind: 'passive', mods: { vsStatus: 0.04 } },
  { id: 'thousandStings', name: 'Thousand stings', text: 'Throw {n} poisoned needles in every direction, {power%} damage each. They poison for {to.0.power%} per second over {to.0.time} s.', kind: 'shot', n: 16, spread: 6.28, speed: 15, range: 9, size: 0.3, wind: 0.2, dur: 0.6, power: 0.8, poise: 1.2, mana: 40, cd: 24, to: [{ id: 'poison', time: 6, power: 0.45 }], clip: 'spin', fx: 'needles',
    five: ['The needles go through enemies.', (s) => { s.pierce = true; }], ten: ['You are untouchable while you throw.', (s) => { s.iframes = 0.6; }] },
  // Shadow
  { id: 'fanOfKnives', name: 'Fan of knives', text: 'Throw {n} knives in a fan for {power%} damage each.', kind: 'shot', n: 7, spread: 1.05, speed: 19, range: 10, size: 0.28, wind: 0.12, dur: 0.4, power: 0.38, poise: 1, mana: 20, cd: 6, clip: 'spin', fx: 'knives',
    five: ['Two more knives.', (s) => { s.n = 9; s.spread = 1.25; }], ten: ['The knives make their targets bleed for 20% per second over 4 s.', (s) => { s.to.push({ id: 'bleed', time: 4, power: 0.2 }); }] },
  { id: 'shadowstep', name: 'Shadowstep', text: 'Appear behind an enemy near the aim point for {power%} damage. Untouchable for {iframes} s.', kind: 'blink', range: 10, r: 2.4, wind: 0.1, dur: 0.35, power: 1.5, iframes: 0.6, poise: 3, mana: 18, cd: 9, per: { cd: -0.2 }, clip: 'attack', fx: 'shadow',
    five: ['Your critical chance rises by 15% for 4 s.', (s) => { s.aid.push({ who: 'self', grant: [{ id: 'keen', time: 4, value: 0.15 }] }); }], ten: ['Marks the target: the next skill does 40% more damage.', (s) => { s.to.push({ id: 'mark', time: 6, value: 0.4 }); }] },
  { id: 'keenEdge', name: 'Keen edge', text: '{mods.crit} more critical chance and {mods.critDmg} more critical damage.', kind: 'passive', mods: { crit: 1.5, critDmg: 3 } },
  { id: 'smokeVeil', name: 'Smoke veil', text: 'Vanish in smoke for {aid.0.grant.0.time} s: enemies turn to someone else, and you move {aid.0.grant.1.value%} faster.', kind: 'aid', wind: 0.02, dur: 0.2, iframes: 0.4, mana: 18, cd: 18, per: { cd: -0.4 }, aid: [{ who: 'self', grant: [{ id: 'veil', time: 4 }, { id: 'swift', time: 4, value: 0.2 }] }], clip: 'roll', fx: 'smoke',
    five: ['Critical chance rises by 40% while it lasts.', (s) => { s.aid[0].grant.push({ id: 'keen', time: 4, value: 0.4 }); }], ten: ['Dodges are ready again at once.', (s) => { s.freshDodges = true; }] },
  { id: 'deathmark', name: 'Deathmark', text: 'A single cut for {power%} damage. Always a critical hit on a poisoned or broken enemy.', kind: 'cone', r: 3.2, arc: 1.5, wind: 0.24, dur: 0.6, power: 3.6, critIf: ['poison', 'broken'], poise: 8, mana: 32, cd: 13, clip: 'heavy', fx: 'execute',
    five: ['The enemy then takes 8% more damage for 6 s.', (s) => { s.to.push({ id: 'sunder', time: 6, value: 0.08 }); }], ten: ['Against enemies below 30% HP it does half as much again.', (s) => { s.execute = { below: 0.3, power: s.power * 1.5 }; }] },
  { id: 'afterimage', name: 'Afterimage', text: 'A perfect dodge or parry takes {mods.perfectHaste} s off every cooldown.', kind: 'passive', mods: { perfectHaste: 0.25 } },
  { id: 'moonless', name: 'Moonless night', text: 'Strike everything around you {hits} times for {power%} damage in total. Untouchable for {iframes} s.', kind: 'nova', r: 6.5, wind: 0.15, dur: 0.95, power: 6.6, hits: 5, every: 0.16, iframes: 1, poise: 14, mana: 52, cd: 26, clip: 'spin', fx: 'moonless',
    five: ['Two more cuts.', (s) => { s.hits = 7; s.every = 0.12; s.power *= 1.12; }], ten: ['Ends with your critical chance 30% higher for 6 s.', (s) => { s.aid.push({ who: 'self', grant: [{ id: 'keen', time: 6, value: 0.3 }] }); }] },

  // ================================================================ Mage
  { id: 'arcaneBolt', name: 'Arcane bolt', text: 'A bolt for {power%} damage. Recovers {gain} mana on hit.', kind: 'shot', n: 1, spread: 0, speed: 21, range: 13, size: 0.3, wind: 0.12, dur: 0.44, power: 0.96, poise: 1, gain: 4, clip: 'cast', fx: 'arcane',
    five: ['Recovers 6 mana on hit.', (s) => { s.gain = 6; }], ten: ['Goes through everything in its way.', (s) => { s.pierce = true; }] },
  // Ruin
  { id: 'fireball', name: 'Fireball', text: 'Explodes for {power%} damage and burns for {to.0.power%} per second over {to.0.time} s.', kind: 'shot', n: 1, spread: 0, speed: 16, range: 14, size: 0.42, blast: 2.5, wind: 0.18, dur: 0.45, power: 2, poise: 5, mana: 20, cd: 5.2, to: [{ id: 'burn', time: 4, power: 0.36 }], clip: 'cast', fx: 'fire',
    five: ['A larger explosion.', (s) => { s.blast = 3.3; }], ten: ['Two smaller fireballs fly beside it.', (s) => { s.n = 3; s.spread = 0.5; s.sides = 0.2; }] },
  { id: 'arcLightning', name: 'Arc lightning', text: 'Lightning through everything in a line for {power%} damage. Stuns lesser enemies for {to.0.time} s.', kind: 'line', range: 12, w: 1.3, wind: 0.14, dur: 0.42, power: 2.3, poise: 5, mana: 18, cd: 6.5, to: [{ id: 'stun', time: 0.8, lesser: true }], clip: 'cast', fx: 'lightning',
    five: ['A wider path.', (s) => { s.w = 2; }], ten: ['Strikes twice.', (s) => { s.hits = 2; s.every = 0.18; s.power *= 1.35; }] },
  { id: 'kindling', name: 'Kindling', text: '{mods.atkPct%} more attack, and burning does {mods.dot%} more damage.', kind: 'passive', mods: { atkPct: 0.02, dot: 0.05 } },
  { id: 'cinderfield', name: 'Cinderfield', text: 'The ground at the aim point burns for {time} s: {power%} damage per second to everything on it.', kind: 'field', range: 12, r: 3, time: 6, every: 0.5, wind: 0.2, dur: 0.5, power: 0.85, poise: 2, mana: 32, cd: 13, to: [{ id: 'burn', time: 2, power: 0.2 }], clip: 'cast', fx: 'cinder',
    five: ['A larger fire.', (s) => { s.r = 3.8; }], ten: ['Burns for 9 s.', (s) => { s.time = 9; }] },
  { id: 'starfall', name: 'Starfall', text: 'Call stars onto the aim point for {power%} damage after {delay} s.', kind: 'zone', range: 12, r: 3.8, wind: 0.2, delay: 0.7, dur: 0.6, power: 5.4, poise: 10, mana: 48, cd: 13, clip: 'castBig', fx: 'starfall',
    five: ['The stars fall sooner.', (s) => { s.delay = 0.45; }], ten: ['A second, smaller wave follows.', (s) => { s.hits = 2; s.every = 0.45; s.power *= 1.3; }] },
  { id: 'surge', name: 'Arcane surge', text: 'A perfect dodge or parry restores {mods.perfectMana%} of your mana, and Focus gives {mods.focusBonus%} more damage.', kind: 'passive', mods: { perfectMana: 0.03, focusBonus: 0.04 } },
  { id: 'cataclysm', name: 'Cataclysm', text: 'After {delay} s the sky comes down on a wide area for {power%} damage.', kind: 'zone', range: 13, r: 5.4, wind: 0.35, delay: 1.3, dur: 0.85, power: 9.4, poise: 20, mana: 80, cd: 32, to: [{ id: 'burn', time: 6, power: 0.4 }], clip: 'castBig', fx: 'cataclysm',
    five: ['Even wider.', (s) => { s.r = 6.4; }], ten: ['Leaves the ground burning for 5 s.', (s) => { s.leaves = 'cinderfield'; s.leavesTime = 5; }] },
  // Rime
  { id: 'frostNova', name: 'Frost nova', text: 'Deal {power%} damage around you, slow bosses by {to.0.value%} and freeze lesser enemies for {to.1.time} s.', kind: 'nova', r: 5, wind: 0.18, dur: 0.5, power: 1.6, poise: 8, mana: 24, cd: 10, to: [{ id: 'slow', time: 4, value: 0.22, up: 0.008 }, { id: 'stun', time: 2, lesser: true }], clip: 'castBig', fx: 'frost',
    five: ['The slow lasts 6 s.', (s) => { s.to[0].time = 6; }], ten: ['You gain a shield worth 70% attack.', (s) => { s.aid.push({ who: 'self', shield: { power: 0.7, time: 6 } }); }] },
  { id: 'manaWard', name: 'Mana ward', text: 'Recover {aid.0.mana%} of maximum mana and gain a shield worth {aid.0.shield.power%} attack for {aid.0.shield.time} s.', kind: 'aid', wind: 0.05, dur: 0.3, cd: 14, aid: [{ who: 'self', mana: 0.3, shield: { power: 1.15, time: 6 } }], clip: 'guard', fx: 'ward',
    five: ['The ally hurt most gets half the shield.', (s) => { s.aid.push({ who: 'ally', r: 14, others: true, shield: { power: 0.74, time: 6 } }); }], ten: ['Every ally near you gets half the shield.', (s) => { s.aid[1] = { who: 'allies', r: 7, others: true, shield: { power: 0.94, time: 6 } }; }] },
  { id: 'deepWell', name: 'Deep well', text: '{mods.manaPct%} more mana, and it comes back {mods.regenMana%} faster.', kind: 'passive', mods: { manaPct: 0.05, regenMana: 0.08 } },
  { id: 'icelance', name: 'Ice lance', text: 'A lance of ice for {power%} damage. Always a critical hit on a slowed enemy.', kind: 'shot', n: 1, spread: 0, speed: 26, range: 14, size: 0.32, wind: 0.16, dur: 0.42, power: 2.2, critIf: 'slow', poise: 5, mana: 18, cd: 5.5, clip: 'cast', fx: 'lance',
    five: ['Goes through everything in its way.', (s) => { s.pierce = true; }], ten: ['Slows by 20% for 3 s.', (s) => { s.to.push({ id: 'slow', time: 3, value: 0.2 }); }] },
  { id: 'spellweave', name: 'Spellweave', text: 'For {aid.0.grant.0.time} s the whole party’s skills are ready again {aid.0.grant.0.value%} sooner.', kind: 'aid', wind: 0.15, dur: 0.45, mana: 28, cd: 26, aid: [{ who: 'allies', r: 14, grant: [{ id: 'tempo', time: 10, value: 0.14, up: 0.004 }] }], clip: 'castBig', fx: 'weave',
    five: ['Mana comes back 60% faster too.', (s) => { s.aid[0].grant.push({ id: 'flow', time: 10, value: 0.6 }); }], ten: ['Lasts 14 s.', (s) => { for (const g of s.aid[0].grant) g.time = 14; }] },
  { id: 'coldSnap', name: 'Cold snap', text: '{mods.vsSlow%} more damage to slowed or frozen enemies.', kind: 'passive', mods: { vsSlow: 0.04 } },
  { id: 'blizzard', name: 'Blizzard', text: 'A snowstorm rages at the aim point for {time} s: {power%} damage per second, and enemies in it are {to.0.value%} slower.', kind: 'field', range: 13, r: 5, time: 7, every: 0.5, wind: 0.3, dur: 0.8, power: 1.35, poise: 3, mana: 68, cd: 30, to: [{ id: 'slow', time: 1.5, value: 0.3 }], clip: 'castBig', fx: 'blizzard',
    five: ['A wider storm.', (s) => { s.r = 6; }], ten: ['Allies inside take 15% less damage.', (s) => { s.aid.push({ who: 'allies', grant: [{ id: 'guard', time: 1.2, value: 0.15 }] }); }] },

  // ================================================================ Cleric
  { id: 'smite', name: 'Smite', text: 'A swing of light for {power%} damage. Heals you a little and recovers {gain} mana on hit.', kind: 'cone', r: 3, arc: 2, wind: 0.14, dur: 0.48, power: 1.3, mendOnHit: 0.0015, poise: 1.5, gain: 5, clip: 'attack', fx: 'holy',
    five: ['Recovers 7 mana on hit.', (s) => { s.gain = 7; }], ten: ['Heals the ally who is hurt most, too.', (s) => { s.aid.push({ who: 'ally', r: 10, others: true, onHit: true, heal: { hpPct: 0.006 } }); }] },
  // Mercy
  { id: 'mend', name: 'Mend', text: 'Heal the ally you point at, or whoever is hurt the most, for {aid.0.heal.power%} attack plus {aid.0.heal.hpPct%} of their maximum HP. Half as much on yourself.', kind: 'aid', wind: 0.2, dur: 0.4, mana: 22, cd: 8, aid: [{ who: 'ally', r: 14, heal: { power: 0.42, hpPct: 0.024, self: 0.5 } }], per: { cd: -0.06 }, clip: 'cast', fx: 'heal',
    five: ['Also heals 25% attack over the next 5 s.', (s) => { s.aid[0].grant = [{ id: 'regen', time: 5, power: 0.05 }]; }], ten: ['Heals half as much again below 35% HP.', (s) => { s.aid[0].heal.low = 1.5; }] },
  { id: 'renewal', name: 'Renewal', text: 'The ally you point at recovers {aid.0.grant.0.total%} attack in HP over {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.12, dur: 0.35, mana: 16, cd: 11, aid: [{ who: 'ally', r: 14, grant: [{ id: 'regen', time: 8, power: 0.032 }] }], clip: 'cast', fx: 'renew',
    five: ['Lasts 11 s.', (s) => { s.aid[0].grant[0].time = 11; }], ten: ['Works on every ally in reach.', (s) => { s.aid[0].who = 'allies'; s.aid[0].r = 4; }] },
  { id: 'gentleHands', name: 'Gentle hands', text: 'Your healing is {mods.healing%} stronger.', kind: 'passive', mods: { healing: 0.03 } },
  { id: 'purify', name: 'Purify', text: 'Take every harmful effect off all allies near you and heal them for {aid.0.heal.power%} attack.', kind: 'aid', wind: 0.12, dur: 0.4, mana: 22, cd: 26, per: { cd: -0.3 }, aid: [{ who: 'allies', r: 7, cleanse: true, heal: { power: 0.08, self: 0.5 } }], clip: 'castBig', fx: 'purify',
    five: ['They take 8% less damage for 4 s.', (s) => { s.aid[0].grant = [{ id: 'guard', time: 4, value: 0.08 }]; }], ten: ['The next blow against each of them does nothing.', (s) => { s.aid[0].grant.push({ id: 'aegis', time: 1.5, value: 1 }); }] },
  { id: 'sanctuary', name: 'Sanctuary', text: 'Give every ally a shield worth {aid.0.shield.power%} attack for {aid.0.shield.time} s, and heal them for {aid.0.grant.0.total%} attack in that time. Half the shield for yourself.', kind: 'aid', wind: 0.15, dur: 0.45, mana: 30, cd: 22, aid: [{ who: 'allies', r: 9, shield: { power: 0.22, time: 6, self: 0.5 }, grant: [{ id: 'regen', time: 6, power: 0.02 }] }], clip: 'guard', fx: 'ward',
    five: ['Lasts 8 s.', (s) => { s.aid[0].shield.time = 8; s.aid[0].grant[0].time = 8; }], ten: ['Fills a fifth of everyone’s mana.', (s) => { s.aid[0].mana = 0.2; }] },
  { id: 'overflowing', name: 'Overflowing cup', text: '{mods.overheal%} of the healing beyond full HP becomes a shield.', kind: 'passive', mods: { overheal: 0.06 } },
  { id: 'callBack', name: 'Call back', text: 'Revive a fallen ally from afar with {aid.0.raise.hp%} HP, and heal every ally for {aid.1.heal.power%} attack.', kind: 'aid', wind: 0.6, dur: 1, mana: 50, cd: 75, per: { cd: -2 }, aid: [{ who: 'allies', r: 24, raise: { hp: 0.4, n: 1 } }, { who: 'allies', r: 24, heal: { power: 0.2, self: 0.5 } }], clip: 'castBig', fx: 'callback',
    five: ['Those revived cannot be hurt for 4 s.', (s) => { s.aid[0].raise.mercy = 4; }], ten: ['Revives everyone who has fallen.', (s) => { s.aid[0].raise.n = 5; }] },
  // Dawn
  { id: 'radiance', name: 'Radiance', text: 'Deal {power%} damage around you and heal every ally in reach for {aid.0.heal.power%} attack. Half as much on yourself.', kind: 'nova', r: 5, wind: 0.2, dur: 0.55, power: 1.8, poise: 5, mana: 24, cd: 8, aid: [{ who: 'allies', r: 6, heal: { power: 0.07, self: 0.5 } }], clip: 'castBig', fx: 'radiance',
    five: ['Reaches further.', (s) => { s.r = 6; s.aid[0].r = 7.5; }], ten: ['Enemies deal 6% less damage for 4 s.', (s) => { s.to.push({ id: 'weaken', time: 4, value: 0.06 }); }] },
  { id: 'blessing', name: 'Blessing', text: 'Every ally deals {aid.0.grant.0.value%} more damage for {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.12, dur: 0.4, mana: 22, cd: 16, aid: [{ who: 'allies', r: 16, grant: [{ id: 'might', time: 12, value: 0.1, up: 0.004 }] }], clip: 'castBig', fx: 'bless',
    five: ['They also move and act 8% faster.', (s) => { s.aid[0].grant.push({ id: 'swift', time: 12, value: 0.08 }); }], ten: ['Lasts 18 s.', (s) => { for (const g of s.aid[0].grant) g.time = 18; }] },
  { id: 'devotion', name: 'Devotion', text: '{mods.hpPct%} more HP, defense and attack.', kind: 'passive', mods: { hpPct: 0.02, defPct: 0.02, atkPct: 0.02 } },
  { id: 'aegis', name: 'Aegis', text: 'The next blow against the ally you point at does no damage. Waits for {aid.0.grant.0.time} s.', kind: 'aid', wind: 0.1, dur: 0.35, mana: 20, cd: 28, per: { cd: -0.2 }, aid: [{ who: 'ally', r: 16, grant: [{ id: 'aegis', time: 4, value: 1 }] }], clip: 'guard', fx: 'aegis',
    five: ['Stops two blows.', (s) => { s.aid[0].grant[0].value = 2; }], ten: ['Protects every ally in reach.', (s) => { s.aid[0].who = 'allies'; s.aid[0].r = 4; }] },
  { id: 'judgement', name: 'Judgement', text: 'A blade of light strikes the aim point for {power%} damage after {delay} s. Enemies deal {to.0.value%} less damage for {to.0.time} s.', kind: 'zone', range: 11, r: 2.8, wind: 0.2, delay: 0.5, dur: 0.6, power: 3.6, poise: 11, mana: 32, cd: 12, to: [{ id: 'weaken', time: 6, value: 0.1, up: 0.003 }], clip: 'castBig', fx: 'judgement',
    five: ['Strikes a wider area.', (s) => { s.r = 3.6; }], ten: ['Marks enemies: the next skill does 50% more damage.', (s) => { s.to.push({ id: 'mark', time: 8, value: 0.5 }); }] },
  { id: 'lastingLight', name: 'Lasting light', text: 'Everything good you give to others lasts {mods.buffTime%} longer.', kind: 'passive', mods: { buffTime: 0.06 } },
  { id: 'daybreak', name: 'Daybreak', text: 'Dawn breaks at the aim point for {power%} damage, heals allies in it for {aid.0.heal.power%} attack and leaves enemies marked: the next skill does {to.0.value%} more damage.', kind: 'zone', range: 13, r: 4.6, wind: 0.3, delay: 0.6, dur: 0.8, power: 5.8, poise: 16, mana: 60, cd: 30, to: [{ id: 'mark', time: 10, value: 0.6 }], aid: [{ who: 'allies', heal: { power: 0.2, self: 0.5 } }], clip: 'castBig', fx: 'daybreak',
    five: ['Allies in it deal 12% more damage for 8 s.', (s) => { s.aid[0].grant = [{ id: 'might', time: 8, value: 0.12 }]; }], ten: ['The light stays for 5 s and keeps healing.', (s) => { s.lingers = { time: 5, heal: 0.05 }; }] },

  // ================================================================ Bard
  { id: 'chord', name: 'Struck chord', text: 'A ringing note for {power%} damage. Recovers {gain} mana on hit.', kind: 'shot', n: 1, spread: 0, speed: 18, range: 9.5, size: 0.36, wind: 0.12, dur: 0.42, power: 1, poise: 1.4, gain: 4, clip: 'strum', fx: 'note',
    five: ['Recovers 6 mana on hit.', (s) => { s.gain = 6; }], ten: ['Two notes instead of one.', (s) => { s.n = 2; s.spread = 0.16; s.power *= 0.6; }] },
  // Hymns
  { id: 'hymnOfValor', name: 'Hymn of valor', text: 'A song that follows you for {time} s. Allies who hear it deal {aid.0.grant.0.value%} more damage.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 16, cd: 2, aid: [{ who: 'allies', grant: [{ id: 'might', time: 1.4, value: 0.11, up: 0.004 }] }], clip: 'strum', fx: 'songValor',
    five: ['It also raises critical chance by 6%.', (s) => { s.aid[0].grant.push({ id: 'keen', time: 1.4, value: 0.06 }); }], ten: ['Heard twice as far away.', (s) => { s.r = 18; }] },
  { id: 'quickstep', name: 'Quickstep', text: 'A song that follows you for {time} s. Allies who hear it move and act {aid.0.grant.0.value%} faster.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 16, cd: 2, aid: [{ who: 'allies', grant: [{ id: 'swift', time: 1.4, value: 0.12, up: 0.002 }] }], clip: 'strum', fx: 'songSwift',
    five: ['Their skills are ready again 8% sooner.', (s) => { s.aid[0].grant.push({ id: 'tempo', time: 1.4, value: 0.08 }); }], ten: ['Heard twice as far away.', (s) => { s.r = 18; }] },
  { id: 'carryingVoice', name: 'Carrying voice', text: 'Songs reach {mods.songRange} m further, and what you give to others lasts {mods.buffTime%} longer.', kind: 'passive', mods: { songRange: 0.8, buffTime: 0.04 } },
  { id: 'hearthsong', name: 'Hearthsong', text: 'A song that follows you for {time} s. Allies who hear it recover {aid.0.grant.0.power%} attack in HP per second, and mana {aid.0.grant.1.value%} faster.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 18, cd: 2, aid: [{ who: 'allies', grant: [{ id: 'regen', time: 1.4, power: 0.035 }, { id: 'flow', time: 1.4, value: 0.5, up: 0.05 }] }], clip: 'strum', fx: 'songHearth',
    five: ['They take 6% less damage.', (s) => { s.aid[0].grant.push({ id: 'guard', time: 1.4, value: 0.06 }); }], ten: ['Heard twice as far away.', (s) => { s.r = 18; }] },
  { id: 'crescendo', name: 'Crescendo', text: 'Finish your song: everyone who hears it keeps its effect for {keepSong} s and gains a shield worth {aid.0.shield.power%} attack. You can start another song at once.', kind: 'aid', wind: 0.2, dur: 0.5, keepSong: 10, mana: 24, cd: 20, per: { keepSong: 0.4 }, aid: [{ who: 'allies', r: 12, shield: { power: 0.28, time: 8 } }], clip: 'strumBig', fx: 'crescendo',
    five: ['It also heals them for 15% attack.', (s) => { s.aid[0].heal = { power: 0.15 }; }], ten: ['Critical chance rises by 15% for 8 s.', (s) => { s.aid[0].grant = [{ id: 'keen', time: 8, value: 0.15 }]; }] },
  { id: 'onTheBeat', name: 'On the beat', text: 'For 6 s after a perfect dodge or parry your songs are {mods.beat%} stronger.', kind: 'passive', mods: { beat: 0.07 } },
  { id: 'anthem', name: 'Anthem of the climb', text: 'For {aid.0.grant.0.time} s every ally deals {aid.0.grant.0.value%} more damage, moves {aid.0.grant.1.value%} faster and has skills ready {aid.0.grant.2.value%} sooner.', kind: 'aid', wind: 0.35, dur: 0.8, mana: 50, cd: 48, aid: [{ who: 'allies', r: 24, grant: [{ id: 'might', time: 10, value: 0.2, up: 0.005 }, { id: 'swift', time: 10, value: 0.12 }, { id: 'tempo', time: 10, value: 0.2 }] }], clip: 'strumBig', fx: 'anthem',
    five: ['Lasts 13 s.', (s) => { for (const g of s.aid[0].grant) g.time = 13; }], ten: ['Fallen allies rise with 25% HP.', (s) => { s.aid.push({ who: 'allies', r: 24, raise: { hp: 0.25, n: 5 } }); }] },
  // Dirges
  { id: 'dissonance', name: 'Dissonance', text: 'A shriek of strings in front of you for {power%} damage. Fills much of the Break bar.', kind: 'cone', r: 5.5, arc: 1.3, wind: 0.14, dur: 0.45, power: 1.9, poise: 10, mana: 18, cd: 6, clip: 'strum', fx: 'dissonance',
    five: ['Enemies are 20% slower for 3 s.', (s) => { s.to.push({ id: 'slow', time: 3, value: 0.2 }); }], ten: ['Reaches wider and further.', (s) => { s.r = 7; s.arc = 1.8; }] },
  { id: 'lullaby', name: 'Lullaby', text: 'Notes settle on the aim point for {power%} damage. Lesser enemies fall asleep for {to.1.time} s, bosses are {to.0.value%} slower.', kind: 'zone', range: 11, r: 3.2, wind: 0.15, delay: 0.4, dur: 0.5, power: 1.5, poise: 6, mana: 22, cd: 13, to: [{ id: 'slow', time: 5, value: 0.22, up: 0.01 }, { id: 'stun', time: 2.6, lesser: true }], clip: 'strum', fx: 'lullaby',
    five: ['Reaches a wider area.', (s) => { s.r = 4.2; }], ten: ['Those it touches deal 12% less damage for 5 s.', (s) => { s.to.push({ id: 'weaken', time: 5, value: 0.12 }); }] },
  { id: 'perfectPitch', name: 'Perfect pitch', text: '{mods.atkPct%} more attack and {mods.crit} more critical chance.', kind: 'passive', mods: { atkPct: 0.02, crit: 0.8 } },
  { id: 'dirgeOfDoubt', name: 'Dirge of doubt', text: 'A song that follows you for {time} s. Enemies who hear it deal {to.0.value%} less damage.', kind: 'song', r: 9, time: 20, wind: 0.1, dur: 0.3, mana: 18, cd: 2, to: [{ id: 'weaken', time: 1.4, value: 0.1, up: 0.0025 }], clip: 'strum', fx: 'songDoubt',
    five: ['They also take 6% more damage.', (s) => { s.to.push({ id: 'sunder', time: 1.4, value: 0.06 }); }], ten: ['Heard twice as far away.', (s) => { s.r = 18; }] },
  { id: 'shatterpoint', name: 'Shatterpoint', text: 'One piercing note through everything ahead for {power%} damage. Enemies are marked: the next skill does {to.0.value%} more damage.', kind: 'line', range: 12, w: 1.8, wind: 0.22, dur: 0.55, power: 3.3, poise: 15, mana: 28, cd: 13, to: [{ id: 'mark', time: 8, value: 0.35, up: 0.02 }], clip: 'strumBig', fx: 'shatter',
    five: ['A wider note.', (s) => { s.w = 2.8; }], ten: ['Always a critical hit on a slowed enemy.', (s) => { s.critIf = 'slow'; }] },
  { id: 'heckler', name: 'Heckler', text: '{mods.vsStatus%} more damage to enemies with any harmful effect, and blows fill the Break bar {mods.poise%} faster.', kind: 'passive', mods: { vsStatus: 0.03, poise: 0.05 } },
  { id: 'requiem', name: 'Requiem', text: '{hits} waves of sound around you for {power%} damage in total. Enemies take {to.0.value%} more damage for {to.0.time} s.', kind: 'nova', r: 8, wind: 0.3, dur: 0.9, power: 7, hits: 5, every: 0.4, poise: 18, mana: 58, cd: 28, to: [{ id: 'sunder', time: 6, value: 0.1, up: 0.003 }], clip: 'strumBig', fx: 'requiem',
    five: ['Reaches the whole arena around you.', (s) => { s.r = 11; }], ten: ['Every wave heals allies who hear it for 6% attack.', (s) => { s.aid.push({ who: 'allies', r: 11, everyHit: true, heal: { power: 0.06 } }); }] },
];

const BASE = { mana: 0, cd: 0, gain: 0, poise: 0, hits: 1, every: 0, to: [], aid: [] };
/** Every skill at level 1. In a fight, use skillAt(id, level). */
export const SKILLS = Object.fromEntries(list.map((s) => [s.id, { ...BASE, ...s, max: s.kind === 'passive' ? PASSIVE_MAX : SKILL_MAX }]));

const tidy = (n) => Math.round(n * 1e4) / 1e4;
const cache = new Map();
/** A skill as it is at `level`: plain numbers, nothing left to work out. Do not change the result. */
export function skillAt(id, level = 1) {
  const key = `${id}:${level}`;
  if (cache.has(key)) return cache.get(key);
  const { five, ten, per = {}, mods, ...plain } = SKILLS[id];
  const s = structuredClone(plain);
  const n = Math.min(Math.max(1, level), s.max);
  const more = n - 1;
  s.level = n;
  if (mods) s.mods = Object.fromEntries(Object.entries(mods).map(([k, v]) => [k, tidy(v * n)]));
  for (const [k, v] of Object.entries(per)) s[k] = tidy(s[k] + v * more);
  const grow = 1 + GROWTH * more;
  if (s.power) s.power *= grow;
  if (s.execute) s.execute.power *= grow;
  const status = (x) => {
    if (x.power) x.power *= grow;
    if (x.up) x.value += x.up * more;
    if (x.more) x.time += x.more * more;
    delete x.up;
    delete x.more;
  };
  s.to.forEach(status);
  for (const a of s.aid) {
    for (const part of [a.heal, a.shield]) for (const k of ['power', 'hpPct']) if (part?.[k]) part[k] *= grow;
    a.grant?.forEach(status);
  }
  if (n >= 5) five?.[1](s);
  if (n >= 10) ten?.[1](s);
  round(s);
  cache.set(key, s);
  return s;
}
function round(o) {
  for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'number') o[k] = tidy(v);
    else if (v && typeof v === 'object') round(v);
  }
}

/** `total` is what a status does over its whole time. */
const read = (o, k) => (k === 'total' ? o.power * o.time : o?.[k]);
const valueOf = (s, path, pct) => {
  const v = path.split('.').reduce(read, s);
  if (typeof v !== 'number') throw new Error(`${s.id}: no number at ${path}`);
  const n = pct ? v * 100 : v;
  return `${Math.round(n * (n < 10 ? 10 : 1)) / (n < 10 ? 10 : 1)}${pct ? '%' : ''}`;
};
/**
 * What a skill does at `level`, in pieces: strings, and { now, next } for every number that depends on the level.
 * `next` is left out where the next level changes nothing.
 */
export function skillText(id, level = 1) {
  const now = skillAt(id, level);
  const next = level < now.max ? skillAt(id, level + 1) : null;
  return SKILLS[id].text.split(/(\{[^}]+\})/).filter(Boolean).map((piece) => {
    const m = piece.match(/^\{([\w.]+)(%?)\}$/);
    if (!m) return piece;
    const out = { now: valueOf(now, m[1], m[2]) };
    if (next) {
      const then = valueOf(next, m[1], m[2]);
      if (then !== out.now) out.next = then;
    }
    return out;
  });
}
/** The same as one plain sentence. */
export const skillWords = (id, level = 1) => skillText(id, level).map((p) => (typeof p === 'string' ? p : p.now)).join('');
/** What levels 5 and 10 add: [[5, words], [10, words]]. Passive skills have none. */
export const skillMilestones = (id) => [[5, SKILLS[id].five], [10, SKILLS[id].ten]].filter(([, x]) => x).map(([level, [words]]) => [level, words]);
