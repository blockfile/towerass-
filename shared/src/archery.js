/** Arrows use missile collision. The power of a fan is per arrow, that of a rain is shared by its pulses. */
const bow = (id, name, text, power, mana, cd, extra = {}) => ({
  id, name, text, power, mana, cd, kind: 'shot', element: 'blade', n: 1, spread: 0,
  range: 15, speed: 26, size: .24, wind: .18, dur: .46, poise: 3, arrow: true, clip: 'draw', fx: 'arrow',
  five: ['The shaft flies 25% faster.', s => { s.speed *= 1.25; }],
  ten: ['Pierces every target in its path.', s => { s.pierce = true; }],
  ...extra,
});
const breakMore = ['Deals twice as much Break damage.', s => { s.poise *= 2; }];
const bleed = (power, time = 4) => ({ id: 'bleed', time, power });
const root = time => ({ id: 'rooted', time });
const sting = (power, time = 5) => ({ id: 'poison', time, power });
const slow = (value, time = 4) => ({ id: 'slow', time, value });
const wide = ['Covers a 25% wider radius.', s => { s.r *= 1.25; }];
const rush = ['Resets Windstep.', s => { s.readies = ['windstep']; }];
const trail = (id, name, text, power, mana, cd, extra) => ({
  id, name, text, power, mana, cd, kind: 'field', element: 'poison', r: 3, range: 12,
  time: 5, every: .5, wind: .22, dur: .49, poise: 2, clip: 'cast', fx: 'venomCloud',
  five: wide, ten: rush, ...extra,
});

export const ARCHERY = [
  bow('quickArrow', 'Quick arrow', 'Shoot {range} m for {power%} physical damage. Hits restore up to {gain} mana per second.', .88, 0, 0,
    { gain: 4, wind: .17, poise: 1.2, dur: .43, five: ['Recover up to 6 mana per second on hit.', s => { s.gain = 6; }] }),
  bow('twinShot', 'Twin shot', 'Loose two arrows side by side over {range} m for {power%} physical damage each. Hold to repeat at your attack speed, spending mana for each pair.', 1.06, 12, 0,
    { attackPaced: 'quickArrow', n: 2, spread: .032, poise: 2, five: ['A paid hit restores {gain} mana once every {gainEvery} s.', s => { s.gain = 5; s.gainEvery = 2; }] }),
  bow('broadhead', 'Broadhead', 'A barbed arrow flies {range} m, deals {power%} damage and causes bleeding for {to.0.power%} per second over {to.0.time} s.', 1.35, 14, 7,
    { to: [bleed(.27)], five: ['Bleeding lasts 6 s.', s => { s.to[0].time = 6; }] }),
  { id: 'eagleEye', name: 'Eagle eye', kind: 'passive', text: 'Gain {mods.crit}% critical chance.', mods: { crit: 1.3 } },
  bow('splitVolley', 'Split volley', 'Fire {n} arrows in a {range} m fan, each dealing {power%} physical damage and blinding for {to.0.time} s.', .53, 19, 8,
    { n: 5, to: [{ id: 'blinded', time: 1.6 }], spread: .65, poise: 1.4, five: ['Two more arrows.', s => { s.n += 2; }] }),
  // Retain the learned rank and saved key of the old draw. The stat bonus is applied by skillBuff.
  { id: 'longDraw', name: 'Improve Concentration', kind: 'aid', text: 'Focus your aim and quicken your attacks.',
    aid: [{ who: 'self' }], mana: 16, cd: 12, wind: 0, dur: .22, clip: 'guard', fx: 'ward',
    five: ['Costs 3 less mana.', s => { s.mana -= 3; }], ten: ['Reduce cooldown by 2 s.', s => { s.cd -= 2; }] },
  { id: 'steadyGrip', name: 'Steady grip', kind: 'passive', text: 'Gain {mods.critDmg}% critical damage.', mods: { critDmg: 3 } },
  { id: 'skyfallVolley', name: 'Arrow rain', kind: 'zone', element: 'blade', text: 'Rain {hits} waves of arrows within {r} m for {power%} total damage. Slows by {to.0.value%} for {to.0.time} s.',
    range: 14, r: 4, power: 5.4, mana: 32, cd: 22, hits: 4, every: .27, delay: .18, poise: 11, castTime: true, wind: .55, dur: .85, to: [slow(.25)], clip: 'draw', fx: 'arrowRain', five: wide, ten: ['Resets Split volley.', s => { s.readies = ['splitVolley']; }] },
  bow('pinningShot', 'Pinning shot', 'Pin a target within {range} m for {power%} damage and root the target for {to.0.time} s. The pin bleeds for {to.1.power%} per second over {to.1.time} s.', 1.5, 12, 7,
    { to: [root(2.6), bleed(.09,3)], five: ['Roots for 3.5 s.', s => { s.to[0].time = 3.5; }] }),
  trail('thornSnare', 'Thorn snare', 'Scatter thorns within {r} m for {time} s. They deal {power%} poison damage per second and slow enemies by {to.0.value%}.', .37, 16, 10,
    { to: [slow(.3, 2)], ten: ['Thorns stay for 7 s.', s => { s.time = 7; }] }),
  { id: 'woodcraft', name: 'Woodcraft', kind: 'passive', text: 'Deal {mods.dot%} more damage with poison, burning and bleeding.', mods: { dot: .06 } },
  { id: 'windstep', name: 'Windstep', kind: 'aid', text: 'Gain {aid.0.grant.0.value%} speed for {aid.0.grant.0.time} s and a shield worth {aid.0.shield.power%} attack.',
    aid: [{ who: 'self', grant: [{ id: 'swift', value: .2, time: 4, up: .01 }], shield: { power: .9, time: 4 } }], wind: 0, dur: .18, mana: 15, cd: 13, clip: 'guard', fx: 'ward',
    five: ['Restore 8% of your mana.', s => { s.aid[0].mana = .08; }], ten: ['Avoid hits for the first 0.3 s.', s => { s.iframes = .3; }] },
  // Ten ranks keep points already spent on Viper shot working in every saved build.
  { id: 'viperShot', name: 'Viper coating', kind: 'passive', max: 10, mods: { viperShot: .028 },
    text: 'Quick arrow poisons one target for {mods.viperShot%} of ATK per second for 4 s. Once every 5 s.' },
  { id: 'trailSense', name: 'Trail sense', kind: 'passive', text: 'Deal {mods.vsSlow%} more damage to slowed, stunned or frozen enemies.', mods: { vsSlow: .045 } },
  trail('briarMaze', 'Briar maze', 'Raise a thicket within {r} m for {time} s. It deals {power%} damage per second, silences for {to.0.time} s and makes targets take {to.1.value%} more damage.', .79, 29, 22,
    { castTime: true, wind: .52, dur: .8, r: 4.5, time: 6, to: [{ id: 'silenced', time: 2 }, { id: 'sunder', value: .09, time: 4 }] }),
];

export const ARCHER_JOBS = [
  { id: 'crosswind', kind: 'chain', name: 'Crosswind', of: 'twinShot', steps: ['fletching', 'lastFeather'] },
  bow('fletching', 'Red fletching', 'Mark a {range} m line with a shot for {power%} damage and {to.0.power%} bleeding per second for {to.0.time} s.', .9, 0, 0, { step: 1, to: [bleed(.17)] }),
  bow('lastFeather', 'Last feather', 'Shoot {range} m down the same line for {power%} damage. Pierces armor, raising damage taken by {to.0.value%} for {to.0.time} s.', 1.3, 0, 0, { step: 2, critIf: 'bleed', to: [{ id: 'sunder', time: 4, value: .08 }] }),
  { id: 'falconBolt', name: 'Falcon pact', kind: 'aid', mana: 19, cd: 22, wind: .12, dur: .4, clip: 'guard', fx: 'ward',
    text: 'For {aid.0.grant.0.time} s, every third landed arrow calls a falcon strike for {aid.0.grant.0.value%} additional ATK damage. Counts once per volley, at most once every 2 s.',
    aid: [{ who: 'self', grant: [{ id: 'falconPact', value: .5, up: .06, time: 10 }] }],
    five: ['Lasts 2 s longer.', s => { s.aid[0].grant[0].time += 2; }], ten: ['Reduce recovery by 4 s.', s => { s.cd -= 4; }] },
  bow('horizonShot', 'Beyond the horizon', 'Charge one piercing arrow through every enemy within {range} m. Deal {power%} physical damage, or {execute.power%} to targets below {execute.below%} HP.', 7.2, 35, 24,
    { master: true, finish: true, execute: { below: .25, power: 9 }, castTime: true, wind: .9, dur: 1.2, range: 23, speed: 38, size: .65, poise: 17, pierce: true, critIf: ['broken', 'sunder'], five: breakMore, ten: ['Recover 30% faster after release.', s => { s.dur -= (s.dur - s.wind) * .30; }] }),
  { id: 'snareLine', kind: 'chain', name: 'Snare line', of: 'pinningShot', steps: ['ankleHook', 'vineSplit'] },
  bow('ankleHook', 'Ankle hook', 'Shoot up to {range} m for {power%} physical damage and slow by {to.0.value%} for {to.0.time} s.', 1.22, 0, 0, { step: 1, to: [slow(.3)] }),
  bow('vineSplit', 'Vine split', 'An arrow bursts within {blast} m for {power%} damage and blinds for {to.0.time} s.', 1.6, 0, 0, { step: 2, blast: 2.6, to: [{ id: 'blinded', time: 3 }], five: breakMore, ten: ['Blinds for 5 s.', s => { s.to[0].time = 5; }] }),
  trail('adderNest', 'Adder nest', 'Seed a {r} m nest for {time} s. Foes take {power%} damage per second and suffer {to.0.power%} poison per second for {to.0.time} s.', .48, 20, 11, { to: [sting(.22, 3)] }),
  { id: 'wildHunt', name: 'The wild hunt', master: true, kind: 'zone', element: 'blade', text: 'Channel {hits} volleys within {r} m for {power%} total damage. Roots for {to.0.time} s and causes {to.1.power%} bleeding per second for {to.1.time} s.',
    range: 15, r: 4.6, hits: 5, every: .32, delay: 0, castTime: true, channel: true, wind: .48, dur: .78, power: 7, to: [root(3), bleed(.28)], mana: 32, cd: 34, poise: 16, clip: 'draw', fx: 'arrowRain', five: wide, ten: ['Resets Adder nest.', s => { s.readies = ['adderNest']; }] },
];

export const ARCHER_WAYS = [
  bow('silentFlight', 'Silent flight', 'An arrow flies {range} m for {power%} damage and silences its target for {to.0.time} s.', 2.25, 15, 9, { way: true, to: [{ id: 'silenced', time: 3 }] }),
  { id: 'heartSeeker', way: true, name: 'Heart seeker', kind: 'passive', mods: { vsBroken: .055 }, text: 'Deal {mods.vsBroken%} more damage during Break.' },
  bow('tripWire', 'Tripwire', 'An arrow snaps a net over {blast} m for {power%} physical damage and roots enemies for {to.0.time} s.', 2, 18, 10, { way: true, blast: 3, to: [root(2.5)], five: breakMore, ten: ['Roots for 4 s.', s => { s.to[0].time = 4; }] }),
  { id: 'pathfinder', way: true, name: 'Pathfinder', kind: 'passive', mods: { speed: 1.8 }, text: 'Gain {mods.speed} speed.' },
];
