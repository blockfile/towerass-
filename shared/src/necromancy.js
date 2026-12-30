// The server keeps one timed bond per caster, shared by the raised creatures.
export const WRAITH = { reach: 13, interval: 1.2, cursedBonus: .25, extraPower: .1, max: 5 };
export function raisedLimit({ job, jobLevel = 1 }) {
  if (job === 'lich') return jobLevel >= 70 ? WRAITH.max : 4;
  return jobLevel >= 30 ? 3 : jobLevel >= 15 ? 2 : 1;
}
export const raisedPower = count => 1 + (count - 1) * WRAITH.extraPower;
const curse = (time, value = 0.28) => ({ id: 'cursed', time, value });
const root = time => ({ id: 'rooted', time });
const weaken = (time, value) => ({ id: 'weaken', time, value });
const wide = ['Increases the radius by 25%.', s => { s.r *= 1.25; }];
const deeper = ['Deals 50% more Break damage.', s => { s.poise *= 1.5; }];
const quicker = ['Recovers 30% faster after release.', s => { s.dur -= (s.dur - s.wind) * .3; }];
const shroud = (time, value) => ({ id: 'guard', time, value });
const zone = (id, name, text, power, mana, cd, extra = {}) => ({
  id, name, text, power, mana, cd, element: 'shadow', kind: 'zone', delay: .12, r: 3.1, range: 13,
  wind: .18, dur: .48, poise: 5, clip: 'cast', fx: 'hexSeal', five: wide, ten: deeper, ...extra,
});
const passive = (id, name, mods, text, extra = {}) => ({ id, name, mods, text, kind: 'passive', ...extra });
const lance = (id, name, text, power, extra) => ({
  id, name, text, power, kind: 'line', element: 'arcane', w: 1.65, range: 13, poise: 6,
  wind: .2, dur: .48, clip: 'cast', fx: 'boneSpear', five: deeper, ten: ['Widens the path by 40%.', s => { s.w *= 1.4; }], ...extra,
});

export const NECROMANCY = [
  { id: 'soulBolt', name: 'Soul bolt', kind: 'shot', element: 'shadow', power: .91, poise: 1, gain: 4,
    text: 'Fire a spirit for {power%} shadow damage up to {range} m. Hits restore up to {gain} mana per second.',
    n: 1, spread: 0, speed: 20, size: .32, range: 13, wind: .14, dur: .47, clip: 'cast', fx: 'soulBolt',
    five: ['Hits restore up to 6 mana per second.', s => { s.gain = 6; }], ten: ['Passes through enemies.', s => { s.pierce = true; }] },
  { id: 'raiseDead', name: 'Raise dead', kind: 'aid', mana: 19, cd: 15, wind: .35, dur: .7,
    text: 'Raise fallen monsters for {aid.0.grant.0.time} s. Until the first kill, summon a copy of a local monster. They share {aid.0.grant.0.value%} shadow damage every 1.2 s within 13 m, +10% per extra summon.',
    aid: [{ who: 'self', grant: [{ id: 'wraith', time: 10, value: .48, up: .035 }] }], clip: 'castBig', fx: 'raiseDead',
    five: ['Your summons stay 2 s longer.', s => { s.aid[0].grant[0].time += 2; }],
    ten: ['Summoning grants a shield worth 5% of your HP for 5 s.', s => { s.aid[0].shield = { hpPct: .05, time: 5 }; }] },
  lance('boneLance', 'Bone lance', 'Pierce a line {range} m long for {power%} arcane damage. Targets bleed for {to.0.power%} per second over {to.0.time} s.', 1.77,
    { mana: 15, cd: 6, to: [{ id: 'bleed', time: 4, power: .14 }] }),
  passive('soulKeeper', 'Soul keeper', { wraithPower: .045 }, 'Your raised monsters deal {mods.wraithPower%} more damage.'),
  { id: 'boneMantle', name: 'Bone mantle', kind: 'aid', mana: 18, cd: 18, wind: .1, dur: .4, clip: 'guard', fx: 'ward',
    text: 'Shield yourself for {aid.0.shield.hpPct%} of maximum HP for {aid.0.shield.time} s.',
    aid: [{ who: 'self', shield: { hpPct: .09, time: 6 } }],
    five: ['Take 10% less damage for 5 s.', s => { s.aid[0].grant = [shroud(5, .1)]; }],
    ten: ['Cleanse harmful effects on cast.', s => { s.aid[0].cleanse = true; }] },
  zone('soulSiphon', 'Soul siphon', 'Channel {hits} pulses for {power%} total shadow damage within {r} m. Each pulse that connects restores {mendOnHit%} of your HP.', 4.1, 28, 13,
    { hits: 4, every: .48, channel: true, delay: 0, r: 2.5, mendOnHit: .012, wind: .45, dur: .7, clip: 'castBig', fx: 'siphon',
      ten: ['Each connecting pulse restores 2% of your HP.', s => { s.mendOnHit = .02; }] }),
  passive('deadLetters', 'Dead letters', { matkPct: .015 }, 'Increase M.ATK by {mods.matkPct%}.'),
  zone('phantomHost', 'Phantom host', 'Call {hits} waves of spirits for {power%} total shadow damage within {r} m. Frighten enemies for {to.0.time} s.', 7.3, 43, 28,
    { r: 4.4, hits: 4, every: .31, wind: .78, dur: 1.1, poise: 16, clip: 'castBig', fx: 'phantomHost', to: [{ id: 'frightened', time: 2 }], ten: quicker }),

  zone('evilEye', 'Evil eye', 'Curse enemies within {r} m for {to.0.time} s and deal {power%} shadow damage. Cursed enemies hurt themselves when they attack.', 1.62, 14, 7,
    { to: [curse(6)], ten: ['The curse lasts 9 s.', s => { s.to[0].time = 9; }] }),
  zone('graspingHands', 'Grasping hands', 'Hands rise from the soil within {r} m. Deal {power%} arcane damage and root enemies for {to.0.time} s.', 1.8, 18, 10,
    { element: 'arcane', to: [root(2.1)], fx: 'grip', ten: ['Root for 3 s.', s => { s.to[0].time = 3; }] }),
  passive('graveChill', 'Grave chill', { vsStatus: .016, grimHarvest: .005 }, 'Deal {mods.vsStatus%} more damage to afflicted enemies. Soul bolt on a cursed foe restores {mods.grimHarvest%} HP once every 5 s.'),
  { id: 'wakeBell', name: 'Wake bell', kind: 'aid', mana: 23, cd: 21, wind: .2, dur: .56, clip: 'cast', fx: 'bless',
    text: 'Choose an ally within {aid.0.r} m or yourself. Reduce damage taken by {aid.0.grant.0.value%} for {aid.0.grant.0.time} s.',
    aid: [{ who: 'ally', r: 11, grant: [shroud(6, .14)] }], five: ['Protection lasts 2 s longer.', s => { s.aid[0].grant[0].time += 2; }],
    ten: ['Remove harmful effects from the target.', s => { s.aid[0].cleanse = true; }] },
  { id: 'graveMist', name: 'Grave mist', kind: 'field', element: 'poison', range: 12, r: 3.4, time: 6, every: .5, power: .47, poise: 2, mana: 22, cd: 14, wind: .34, dur: .6,
    text: 'Leave mist within {r} m for {time} s. Enemies inside deal {to.0.value%} less damage and take {power%} poison damage per second.',
    to: [weaken(1.4, .14)], clip: 'cast', fx: 'venomCloud', five: wide, ten: ['The mist lasts 8 s.', s => { s.time = 8; }] },
  passive('lastRites', 'Last rites', { buffTime: .035 }, 'Extend your buffs on allies by {mods.buffTime%}.'),
  zone('deathKnell', 'Death knell', 'Toll the bell within {r} m for {power%} shadow damage. Enemies take {to.0.value%} more damage for {to.0.time} s.', 5.25, 38, 26,
    { r: 4, poise: 18, wind: .68, dur: 1, clip: 'castBig', fx: 'requiem', to: [{ id: 'sunder', time: 7, value: .12, up: .003 }], ten: ['Also silences for 3 s.', s => { s.to.push({ id: 'silenced', time: 3 }); }] }),
];

const lich = { stats: ['int', 'dex'] };
const herald = { stats: ['int', 'vit'] };
export const DEATH_JOBS = [
  { id: 'osseousChain', name: 'Marrow chain', kind: 'chain', of: 'boneLance', steps: ['splinterBone', 'boneCage'] },
  lance('splinterBone', 'Splinter', 'Shatter the lance in a line for {power%} arcane damage over {range} m.', 1.23, { step: 1 }),
  zone('boneCage', 'Bone cage', 'Deal {power%} arcane damage within {r} m and root enemies for {to.0.time} s.', 1.52, 0, 0,
    { step: 2, element: 'arcane', fx: 'grip', to: [root(2)] }),
  zone('soulPyre', 'Soul pyre', 'Ignite a funeral pyre within {r} m. Deal {power%} fire damage, then burn for {to.0.power%} per second over {to.0.time} s.', 3.3, 26, 13,
    { ...lich, element: 'fire', to: [{ id: 'burn', time: 5, power: .32 }], wind: .4, dur: .76, fx: 'cinder', ten: ['The fire burns 2 s longer.', s => { s.to[0].time += 2; }] }),
  zone('blackProcession', 'Black procession', 'Channel {hits} waves of the dead within {r} m for {power%} total shadow damage. Each wave curses enemies for {to.0.time} s.', 12.6, 48, 62,
    { ...lich, master: true, hits: 6, every: .4, channel: true, delay: 0, r: 5.4, wind: .85, dur: 1.16, clip: 'castBig', poise: 26, fx: 'phantomHost', to: [curse(6, .44)], ten: quicker }),
  { id: 'malison', name: 'Malison', kind: 'chain', of: 'evilEye', steps: ['veilOfAsh', 'coldDebt'] },
  zone('veilOfAsh', 'Veil of ash', 'Blind enemies within {r} m for {to.0.time} s and deal {power%} shadow damage.', 1.05, 0, 0,
    { step: 1, to: [{ id: 'blinded', time: 3 }] }),
  zone('coldDebt', 'Cold debt', 'Chill the ground within {r} m for {power%} ice damage. Slow enemies by {to.0.value%} for {to.0.time} s.', 1.54, 0, 0,
    { step: 2, element: 'ice', fx: 'frost', to: [{ id: 'slow', value: .26, time: 4 }] }),
  zone('plagueBearer', 'Plague bearer', 'Infect enemies within {r} m for {power%} poison damage and {to.0.power%} more per second for {to.0.time} s. Spread their ailments within {fever} m.', 2.7, 25, 15,
    { ...herald, element: 'poison', fever: 3, fx: 'venomCloud', to: [{ id: 'poison', time: 5, power: .31 }], ten: ['Spread within 5 m.', s => { s.fever = 5; }] }),
  zone('lastJudgment', 'The final toll', 'Deal {power%} arcane damage within {r} m. Enemies deal {to.0.value%} less damage for {to.0.time} s and are stunned for {to.1.time} s.', 9.2, 42, 58,
    { ...herald, master: true, element: 'arcane', r: 5, wind: .7, dur: 1.1, clip: 'castBig', fx: 'requiem', poise: 31, to: [weaken(9, .23), { id: 'stun', time: 2 }], ten: quicker }),
];
export const DEATH_WAYS = [
  lance('spiritWalk', 'Spirit walk', 'Send a spirit through enemies for {power%} shadow damage over {range} m. Gain a shield worth {aid.0.shield.hpPct%} of maximum HP for {aid.0.shield.time} s.', 2.4,
    { ...lich, way: true, element: 'shadow', mana: 19, cd: 11, aid: [{ who: 'self', shield: { hpPct: .06, time: 4 } }] }),
  passive('deathless', 'Deathless', { hpPct: .019 }, 'Raise maximum HP by {mods.hpPct%}.', { way: true }),
  zone('nightTerrors', 'Night terrors', 'Drive enemies away for {to.0.time} s and deal {power%} shadow damage within {r} m.', 2.4, 17, 11,
    { ...herald, way: true, to: [{ id: 'frightened', time: 2.2 }] }),
  passive('undertaker', 'Undertaker', { dot: .04 }, 'Increase damage over time by {mods.dot%}.', { way: true }),
];
