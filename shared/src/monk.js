// Spirit is held in replicated statuses. The server owns charges, resource costs
// and targets. The client uses the same gate to explain a rejected press.
export const SPHERE_LIMIT = 5;
export function spiritBlock(id, spheres, fury, gate, mana) {
  if (id === 'throwSphere' && spheres < 1) return 'Gather a Spirit Sphere';
  if (id === 'fury' && spheres < 5) return 'Fury needs 5 spheres';
  if (id !== 'asuraStrike') return null;
  if (!fury) return 'Enter Fury first';
  if (spheres < (gate ? 4 : 5)) return gate ? 'Need 4 spheres' : 'Need 5 spheres';
  if (mana < 1) return 'Need mana for Asura';
  return null;
}

// Power already includes rank and STR. Keep the gentler curve for arena
// heroes and golems, whose health pools are much smaller than Tower bosses'.
export function asuraPower(power, mana, int, level, arena = false) {
  const spent = Math.max(0, mana);
  const bonus = arena ? (spent / (240 + 6 * level)) ** .75 : spent / 160;
  return power * (1 + Math.max(0, int) / 400) * (1 + bonus);
}

const breakMore = ['50% more Break damage.', s => { s.poise *= 1.5; }];
const quick = ['Recover 25% faster after release.', s => { s.dur -= (s.dur - s.wind) * .25; }];
const strike = (id, name, text, power, mana, cd, extra = {}) => ({
  id, name, text, power, mana, cd, kind: 'cone', r: 3, arc: 1.95, element: 'blunt',
  stats: ['str'], wind: .15, dur: .46, poise: 5, clip: 'heavy', fx: 'impact', five: breakMore, ten: quick, ...extra,
});
const guard = (id, name, text, mana, cd, effect, extra = {}) => ({
  id, name, text, mana, cd, kind: 'aid', wind: .1, dur: .39, clip: 'guard', fx: 'ward',
  aid: [{ who: 'self', ...effect }], five: ['Costs 3 less mana.', s => { s.mana -= 3; }],
  ten: ['Recovers 20% sooner.', s => { s.cd *= .8; }], ...extra,
});
const passive = (id, name, text, mods) => ({ id, name, kind: 'passive', text, mods });
const guardBuff = (value, time) => ({ id: 'guard', value, time, up: .005 });
const taunt = time => ({ id: 'taunt', time });
const weaken = (time, value) => ({ id: 'weaken', time, value });

export const MONK = [
  strike('palmStrike', 'Palm strike', 'Punch in a {r} m arc for {power%} damage. Recover up to {gain} mana per second. Every third hit builds a sphere.', 1, 0, 0,
    { clip: 'attack', gain: 5, dur: .42, wind: .12, poise: 1.5, ten: ['Recover up to 7 mana per second.', s => { s.gain = 7; }] }),
  guard('gatherSpirit', 'Gather spirit', 'Gather {spheres} Spirit Spheres, up to five, and gain {aid.0.grant.0.value%} speed for {aid.0.grant.0.time} s.', 7, 3,
    { grant: [{ id: 'swift', time: 3, value: .045, up: .006 }] },
    { spheres: 2, five: ['Gather three spheres.', s => { s.spheres = 3; }], ten: ['Gather four spheres.', s => { s.spheres = 4; }] }),
  strike('throwSphere', 'Throw Spirit Sphere', 'Spend one sphere to strike a line {range} m long for {power%} damage, shock foes for {to.1.time} s and slow them by {to.0.value%} for {to.0.time} s.', 2.3, 9, 4,
    { kind: 'line', range: 11, w: 1.6, clip: 'cast', fx: 'quake', to: [{ id: 'slow', value: .24, time: 3 }, { id: 'shocked', time: 4 }] }),
  passive('ironFists', 'Iron fists', 'Gain {mods.atkPct%} attack and {mods.poise%} Break damage.', { atkPct: .015, poise: .028 }),
  guard('fury', 'Fury', 'Spend all five spheres. Gain {aid.0.grant.0.value%} critical chance for {aid.0.grant.0.time} s. You can gather spheres again while in Fury.', 12, 16,
    { grant: [{ id: 'fury', value: .09, up: .012, time: 18 }] }, { clip: 'shout', fx: 'fury' }),
  strike('risingPalm', 'Rising palm', 'Strike three times for {power%} total damage within {r} m. The first hit grants one sphere and frightens foes for {to.0.time} s.', 2.7, 14, 6,
    { hits: 3, to: [{ id: 'frightened', time: 1.2 }], every: .12, dur: .57, clip: 'flurry', poise: 9 }),
  passive('deepBreath', 'Breath control', 'Increase maximum mana by {mods.manaPct%}.', { manaPct: .04 }),
  strike('asuraStrike', 'Asura Strike', 'Needs Throw Spirit Sphere 3, Fury 3, active Fury and five spheres. Spend all mana and spheres to punch through one target within {r} m and land behind it if space allows. Neutral melee hit, {power%} base. Scales with ATK, STR, INT and remaining mana. Ignores Tower armor. Ends Fury and stops natural and basic-hit mana recovery for {exhaustion} s ({arenaExhaustion} s in PvP).',
    6.4, 0, 24, { max: 5, element: 'neutral', arc: 2.45, r: 3.6, castTime: true, wind: 2, dur: 3, poise: 22, clip: 'asura', fx: 'asura', exhaustion: 20, arenaExhaustion: 10,
      three: breakMore, five: ['Recover half a second sooner after release.', s => { s.dur -= .5; }], ten: undefined }),
  strike('tigerStep', 'Tiger step', 'Rush {range} m through your foes for {power%} damage and blind them for {to.0.time} s. Gain {iframes} s of invulnerability.', 1.65, 12, 6,
    { kind: 'dash', range: 5.5, w: 2, to: [{ id: 'blinded', time: 2 }], iframes: .22, wind: .08, clip: 'attack' }),
  guard('stoneStance', 'Stone stance', 'Draw enemy attention for {aid.0.grant.1.time} s and reduce incoming damage by {aid.0.grant.0.value%} for {aid.0.grant.0.time} s.', 15, 13,
    { grant: [guardBuff(.15, 6), taunt(6)] }),
  passive('rootedFeet', 'Firm footing', 'Gain {mods.defPct%} defense and {mods.hpPct%} maximum HP.', { defPct: .02, hpPct: .012 }),
  strike('bellPalm', 'Bell palm', 'Send out a shockwave for {power%} damage within {r} m. Root foes for {to.1.time} s. Reduce enemy damage by {to.0.value%} for {to.0.time} s.', 1.8, 17, 10,
    { kind: 'nova', r: 4.2, to: [weaken(5, .12), { id: 'rooted', time: 2 }], fx: 'quake', poise: 11 }),
  guard('lotusWard', 'Lotus ward', 'Protect one ally within {aid.0.r} m with a shield worth {aid.0.shield.hpPct%} of their maximum HP for {aid.0.shield.time} s.', 18, 13,
    { who: 'ally', r: 8, shield: { hpPct: .1, time: 6 } }),
  passive('quietMind', 'Quiet mind', 'Perfect defenses restore {mods.perfectMana%} of your mana.', { perfectMana: .012 }),
  guard('diamondBody', 'Diamond body', 'Gain a {aid.0.shield.hpPct%} HP shield and {aid.0.grant.0.value%} damage reduction for {aid.0.shield.time} s.', 30, 30,
    { shield: { hpPct: .18, time: 7 }, grant: [guardBuff(.23, 7)] }),
];

export const MONK_JOBS = [
  { id: 'skySequence', name: 'Heavenward', kind: 'chain', of: 'risingPalm', steps: ['skyHook', 'gateBreaker'] },
  strike('skyHook', 'Sky hook', 'Lift your fist for {power%} damage in a {r} m arc.', 1.3, 0, 0, { step: 1 }),
  strike('gateBreaker', 'Gate breaker', 'Drive a palm forward for {power%} damage within {r} m. A hit opens the gate for 2 s.', 2.2, 0, 0, { step: 2, poise: 10 }),
  guard('zen', 'Zen', 'Fill all {spheres} Spirit Spheres.', 14, 6, {}, {
    spheres: SPHERE_LIMIT, per: { cd: -.3 },
    five: ['Costs 3 less mana and reduces base cooldown to 4 s.', s => { s.mana -= 3; s.cd -= .8; }],
    ten: ['Reduces base cooldown to 2 s.', s => { s.cd -= .5; }],
  }),
  guard('unboundSoul', 'Unbound soul', 'For {aid.0.grant.0.time} s, gain {aid.0.grant.0.value%} damage and {aid.0.grant.1.value%} faster mana regeneration.', 24, 40,
    { grant: [{ id: 'might', time: 10, value: .14, up: .008 }, { id: 'flow', value: .8, time: 10 }] }, { master: true, fx: 'fury' }),
  { id: 'gateSequence', name: 'Temple guard', kind: 'chain', of: 'tigerStep', steps: ['heelTurn', 'templeClap'] },
  strike('heelTurn', 'Heel turn', 'Sweep nearby foes for {power%} damage within {r} m.', 1.2, 0, 0, { step: 1, kind: 'nova', fx: 'quake' }),
  strike('templeClap', 'Temple clap', 'Deal {power%} damage in a {r} m arc and stun for {to.0.time} s.', 1.6, 0, 0,
    { step: 2, to: [{ id: 'stun', time: 1.3 }] }),
  guard('ironBreath', 'Iron breath', 'Gather {spheres} spheres and restore HP equal to {aid.0.heal.power%} of your healing power.', 16, 11,
    { heal: { power: 1.25 } }, { spheres: 2, fx: 'heal' }),
  guard('mountainHeart', 'Mountain heart', 'Draw aggro for {aid.0.grant.0.time} s and protect one hero within {aid.1.r} m with {aid.1.grant.0.value%} damage reduction for {aid.1.grant.0.time} s.', 32, 41,
    {}, { master: true, clip: 'shout', aid: [{ who: 'self', grant: [taunt(8)] }, { who: 'ally', r: 9, grant: [guardBuff(.15, 8)] }] }),
];

export const MONK_WAYS = [
  { ...passive('spiritSpring', 'Spirit spring', 'Increase natural mana regeneration by {mods.regenMana%}.', { regenMana: .06 }), way: true },
  strike('crashingTide', 'Crashing tide', 'Leap {range} m to deal {power%} damage within {r} m. Stun for {to.0.time} s.', 2.9, 20, 12,
    { way: true, kind: 'leap', r: 3, range: 7, wind: .32, dur: .68, fx: 'quake', to: [{ id: 'stun', time: 1 }] }),
  { ...passive('bronzeSkin', 'Bronze skin', 'Increase maximum HP by {mods.hpPct%}.', { hpPct: .021 }), way: true },
  guard('resoundingBell', 'Resounding bell', 'One hero within {aid.0.r} m deals {aid.0.grant.0.value%} more Break damage for {aid.0.grant.0.time} s.', 20, 17,
    { who: 'ally', r: 8, grant: [{ id: 'sway', value: .17, time: 7, up: .01 }] }, { way: true, clip: 'shout' }),
];
