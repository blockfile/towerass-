/**
 * Each boss has a distinct opening and a second sequence below half health.
 * A sequence is a list of beats. Within a beat every warning is relative to
 * the same aim, even when a fan opens one tine at a time.
 */
const { PI } = Math;
const beat = (count, step, delay = 0) => Array.from({ length: count }, (_, i) => {
  const s = step(i);
  return i ? { ...s, together: true, after: i * delay, clip: null } : s;
});
const cast = (shape, turn = 0) => ({ shape, turn, hold: [.68, .68], dmg: .92, clip: 'castBig', fixed: true });
const trail = (k, bend, w, turn = 0, len = 18) => cast({ k, bend, w, len }, turn);
const river = (bend = 2, w = 2.1) => trail('snake', bend, w);
const split = (bend = 5, w = 2) => trail('fork', bend, w);
const hook = (bend = 3, w = 2.4) => trail('bow', bend, w);
const braid = (bend = 2.4) => beat(2, i => river(i ? -bend : bend, 1.6));
const jaws = (bend = 4) => beat(2, i => hook(i ? -bend : bend, 1.9));
const spokes = (n, bend, turn = 0) => beat(n, i => trail('bow', bend, 1.65, turn + i * 2 * PI / n, 15));
const rake = (n, dir = 1) => beat(n, i => cast({ k: 'line', len: 18, w: 1.55 }, dir * (i - (n - 1) / 2) * .41), .14);
const blade = (r = 5, turn = 0) => ({ ...cast({ k: 'cone', r, arc: 2.2 }, turn), track: true, parry: true, hold: [.4, .62], clip: 'attack' });
const thrust = (len = 11) => ({ ...cast({ k: 'line', len, w: 1.9 }), track: true, parry: true, clip: 'heavy', dmg: 1.1 });
const breath = (arc = 1.1) => ({ ...cast({ k: 'cone', r: 10, arc }), track: true, hold: [.76, .92] });
const leap = (r = 2.5) => ({ ...cast({ k: 'circle', r }), from: 'target', clip: 'leap', move: 'leap' });
const rush = (len = 13) => ({ ...cast({ k: 'line', len, w: 2.5 }), track: true, move: 'dash', clip: 'leap' });
const quake = (r = 3) => ({ ...cast({ k: 'circle', r }), clip: 'heavy' });
const ripple = (speed = 8) => ({ ...quake(2.35), wave: { speed, width: .7, dmg: .72 } });
const band = (r0, r1) => cast({ k: 'donut', r0, r1 });
const fall = (r = 2.1) => ({ ...cast({ k: 'circle', r }), from: 'prey', sky: true });
// Petals surround one captured position, leaving a pocket in the centre.
const petals = (n, radius = 3.5, dir = 1) => beat(n, i => ({
  ...fall(1.7), from: 'petal', offset: radius, turn: dir * 2 * PI * i / n,
}), .095);
const hail = (n, every = .41) => beat(n, () => fall(1.75), every);
const spray = (n, spread = 1.4) => ({
  hold: [.44, .64], track: true, dmg: .57, clip: 'cast',
  shots: { n, spread, speed: 8.6, r: .32 },
});
const spiral = (n, spin = .31) => ({
  ...spray(n, PI * 2), clip: 'castBig',
  shots: { n, spread: PI * 2, speed: 7.4, r: .32, waves: 4, every: .24, spin },
});
const move = (name, ...parts) => ({ name, hint: name, min: 0, max: 24, steps: parts.flat() });

// Both names and timing belong to the monster, independent of floor order.
const book = {
  gatekeeper: [move('Gatebreaker', thrust(13), blade(4)), move('Iron Reprisal', leap(2), blade(5, -.4))],
  cisternHeart: [move('Drain Current', river(), fall()), move('Backwash', ripple(), river(-2.5))],
  sergeantVane: [move('Dead March', rush(), blade(4, .55)), move('Ghost Company', rake(3), thrust(12))],
  colossus: [move('Splitting Stone', split(), quake()), move('Cairnfall', petals(4), fall(2.6))],
  lampkeeper: [move('Spilled Oil', hook(), spray(5)), move('Wick to Wick', jaws(), fall())],
  broodmother: [move('Widow’s Web', spokes(4, 2), leap()), move('Egg Burst', petals(5), spray(8, PI * 2))],
  howlback: [move('Burrowing Fang', split(4), rush()), move('Hunting Ground', leap(2.1), ripple(10))],
  antlerPriest: [move('Golden Antlers', split(7), split(3)), move('Moon Shrine', petals(6), band(2.5, 6))],
  lastLantern: [move('Wayward Spark', river(-2), spray(7)), move('Funeral Lamps', hail(3), spiral(3))],
  eldergrove: [move('Old Roots', spokes(5, -4), split(6)), move('Forest Heart', band(3, 7), petals(5), quake(4))],

  sunder: [move('Broken Lintel', thrust(), split(6, 2.5)), move('Riven Earth', jaws(3), ripple())],
  pilgrimKing: [move('Empty Road', river(3), leap()), move('False Footsteps', hail(2), rush(), blade())],
  ashwing: [move('Scorched Wing', hook(-4), breath()), move('Phoenix Dive', leap(), spokes(5, 3))],
  tribune: [move('Scales of Light', jaws(5), thrust()), move('Final Appeal', fall(3), ripple())],
  marrowwyrm: [move('Bone Coil', braid(), breath(.8)), move('Rib Cage', petals(7), rush())],
  glasswright: [move('Kiln Fracture', split(6), spray(6)), move('Molten Glass', rake(4), hook(-3))],
  parchedOne: [move('Thirst', fall(2.8), rush(10)), move('Dust of Kings', spiral(4), leap(2))],
  warlordKesh: [move('Burning Standard', rush(), split(5)), move('Red Flank', blade(5, -.6), blade(5, .6), breath())],
  mesaQueen: [move('Scorpion Tail', hook(5), thrust(14)), move('Nest of Thorns', petals(5, 4), spiral(4, -.38))],
  embermaw: [move('Furnace Breath', breath(1.35), river()), move('Volcanic Crown', spokes(6, -3), ripple(9), fall())],

  tidewarden: [move('Breakwater', jaws(), blade(5)), move('Flood Surge', ripple(7), rush())],
  kindLight: [move('Guiding Stars', hail(3), split()), move('False Beacon', spiral(3), petals(4))],
  cantor: [move('Siren’s Call', band(4, 14), river(2)), move('Drowning Chorus', ripple(6), ripple(10))],
  mudlark: [move('Silt Run', river(-3), leap(2)), move('Mudslide', rush(9), breath(1.5))],
  anvilhead: [move('Hammer Line', thrust(14), ripple(8)), move('Anvil Drop', leap(3), split(7))],
  oysterEye: [move('Pearl Fan', spray(7), hook(-4)), move('Spiral Shell', spokes(5, 4), spiral(3, -.3))],
  ladyUndine: [move('Waltzing Tides', hook(4), hook(-4)), move('Last Dance', rush(11), blade(5, -.8), ripple())],
  kelpFather: [move('Dragging Fronds', braid(3), fall()), move('Kelp Forest', spokes(6, 4), petals(6))],
  longTeeth: [move('Shark Bite', jaws(4), rush(14)), move('Feeding Frenzy', leap(2), blade(5), leap(2.3))],
  kingBelow: [move('Abyssal Wake', river(3), band(3, 11)), move('Trench Collapse', petals(6), fall(3), ripple(7))],

  rimefang: [move('Frost Fangs', jaws(3), leap(2.3)), move('Ice Hunt', split(5), rush(14), blade())],
  censor: [move('Cold Decree', rake(3), fall(2.4)), move('Seal of Frost', petals(4), thrust(15))],
  admiralHoar: [move('Icebreaker', rush(15), split(7)), move('Broadside', rake(5), spray(7, 2))],
  lateSelf: [move('Faded Echo', thrust(12), hook(4)), move('Second Self', braid(), rush(10), blade(4))],
  hallfather: [move('Frozen Threshold', split(4), ripple(6)), move('Glacier Step', leap(3.1), band(4, 9))],
  avalanche: [move('Snow Shelf', hail(3, .46), breath(1.4)), move('Whiteout', spokes(5, 3), quake(4))],
  loomMother: [move('Twisted Thread', braid(-3), spray(5)), move('Shuttle Run', hook(-5), rush(12), hook(5))],
  bellringer: [move('Bronze Peal', ripple(7), fall(2.5)), move('Vespers', band(4, 8), ripple(9), thrust())],
  skyrend: [move('Shearing Gale', rake(4, -1), rush()), move('Talon Storm', spiral(3), leap(), blade())],
  winterQueen: [move('Crystal Tiara', petals(7), split()), move('Winter’s Throne', spokes(6, 3), spokes(6, -3, PI / 6), quake())],

  noonday: [move('Solar Flare', spokes(6, 1), spiral(3)), move('Zenith', fall(3), breath(1.4), band(3, 8))],
  gardener: [move('Bramble Walk', river(-3.2), petals(4)), move('Thorn Harvest', split(6), jaws(5), blade())],
  orionHusk: [move('Spectral Bow', spray(5, .9), thrust(15)), move('Hunter’s Belt', hail(3, .33), rake(3))],
  abbessNil: [move('Hollow Prayer', band(3.5, 13), fall(2)), move('Black Chapel', spokes(4, -4), jaws(3))],
  coalheart: [move('Live Embers', hail(4), rush(10)), move('Coal Seam', river(3), ripple(9), river(-3))],
  stoker: [move('Bellows', breath(1.5), spray(6)), move('Boiler Rupture', split(5), ripple(10), quake())],
  rubricant: [move('Quill Stroke', hook(-4), rake(3)), move('Redaction', rake(4), rake(4, -1))],
  stairWyrm: [move('Winding Flight', river(3), leap(3)), move('Spiral Ascent', spokes(4, 4), leap(2), ripple())],
  ninefold: [move('Nine Feathers', spray(9, 2.3), rush()), move('Three by Three', spokes(3, 2), spokes(3, 2, .7), spokes(3, 2, 1.4))],
  regentOfNothing: [move('Vacant Throne', petals(6), jaws()), move('Dark Dominion', band(4, 15), quake(4.5), spiral(5, -.32))],

  chamberlain: [move('Poisoned Courtesy', thrust(), fall()), move('Hidden Dagger', hook(-3), rush(9), thrust())],
  stamper: [move('Royal Seal', fall(3), leap()), move('Wax Impression', band(3, 7), petals(4), leap(2))],
  goodBoy: [move('Black Hound', rush(), leap(2.3)), move('Pack Instinct', jaws(4), leap(2), breath(.85))],
  taster: [move('Bitter Vintage', river(2.6), spray(6)), move('Last Supper', petals(6), spiral(4), fall())],
  mintmaster: [move('Coin Press', rake(3), quake(4.2)), move('Golden Rain', hail(4, .34), spray(12, 2 * PI))],
  oathkeeper: [move('Sacred Lance', thrust(16), split(4)), move('Unbroken Vow', leap(2.5), blade(5), thrust(13))],
  greenPrince: [move('Venomous Court', petals(5), breath(.9)), move('Serpent King', braid(), spiral(4), rush())],
  eighthChair: [move('Empty Council', petals(8, 4), hook(4)), move('Phantom Vote', spiral(4), split(7), split(4))],
  headsman: [move('Falling Axe', leap(), blade(6)), move('Scaffold', rake(3), thrust(), blade(6, .3))],
  kingAsh: [move('Cinder Crown', spokes(5, 2), breath(1.4)), move('Burnt Kingdom', petals(7), rush(), ripple(10))],

  usher: [move('Curtain Call', jaws(5), fall(2.6)), move('Exit Left', rake(5, -1), leap(3))],
  nanny: [move('Crooked Cradle', hook(5), leap(2.2)), move('Rock to Sleep', hook(-5), hook(5), ripple())],
  brushmarshal: [move('Sky Script', river(-2.8), rake(3)), move('Wind Standard', rush(15), spokes(4, -3), thrust(12))],
  feathered: [move('Crosswind', split(6), spiral(3, .48)), move('Downburst', leap(2.6), spray(9, 2.5), ripple())],
  insomniac: [move('Night Terror', hail(2), leap(3)), move('Waking Dream', braid(3), band(3, 12), quake(4))],
  glassQueen: [move('Splinter Waltz', spokes(4, 2), spokes(4, -2, PI / 4)), move('Crystal Palace', petals(7), split(6), spray(7))],
  paymaster: [move('Debt Collector', rush(12), ripple(8)), move('Heavy Purse', fall(2.6), leap(2.5), quake(4.5))],
  jester: [move('Tumbling Knives', spiral(3, -.44), rush()), move('Punchline', leap(2.2), hook(4), blade(5, -.6))],
  eleventh: [move('Unmarked Grave', split(5), petals(4)), move('Last Salute', thrust(13), ripple(8), split(6))],
  kingRain: [move('Monsoon', hail(4, .32), river(3)), move('Royal Flood', ripple(6.5), jaws(5), ripple(10))],

  huntsman: [move('Bone Arrows', spray(7, 1.7), split(4)), move('Wild Hunt', jaws(6), rush(16), spray(5))],
  archivist: [move('Margin Notes', rake(4), braid(2)), move('Erased Chapter', petals(5), spiral(5), thrust())],
  duchessCinder: [move('Cinder Train', river(3.4), rush(14)), move('Ember Ball', spokes(5, 4), hail(3), breath())],
  chamberKnight: [move('Grave Guard', thrust(13), band(3, 9)), move('Silent Watch', blade(5), rush(14), blade(6, .55))],
  kingOfKings: [move('High Command', split(7), thrust(15)), move('Royal Procession', spokes(6, 3), rush(15), ripple(8))],
  omission: [move('Lost Word', hook(-5), band(3, 12)), move('Vanishing Point', petals(6, 3.6, -1), fall(2.4), leap())],
  wrongDetail: [move('Distortion', river(3.6), hook(-5)), move('Double Vision', braid(), jaws(4), fall(2.6))],
  devourHour: [move('Pendulum', rake(5), hook(4)), move('Clock Hands', spokes(3, 3), spokes(4, -3), spokes(6, 1))],
  overtow: [move('Undercurrent', braid(2), ripple(7)), move('Riptide', band(4, 13), rush(15), river(-3))],
  proof: [move('Compass Rose', spokes(4, -4), rake(3)), move('Contradiction', split(7), jaws(5), thrust(15))],

  grandmother: [move('Snowdrift', river(-3), hail(3)), move('Frozen Hearth', petals(6), band(3, 11), breath(1.3))],
  hush: [move('Silent Knife', hook(3), thrust(16)), move('Stillness', fall(3), band(4, 14), thrust(15))],
  maybeTree: [move('Blighted Roots', spokes(5, 3), petals(5)), move('Seed of Doubt', split(6), spiral(4), braid(2.7))],
  packOfOne: [move('Lone Howl', breath(1.6), rush(14)), move('Many Shadows', rake(3), leap(2), rush(15))],
  firstAscender: [move('First Footfall', ripple(8), leap(2)), move('Forgotten Ascent', river(-3), thrust(15), spokes(5, -3))],
  fifthCorner: [move('Impossible Angle', spokes(5, -3), hook(5)), move('Folded Room', jaws(6), spokes(5, 2), jaws(3))],
  cartographer: [move('Trade Winds', river(3), split(7)), move('Uncharted Sky', spiral(5), rake(4, -1), river(-2))],
  sorrowEngine: [move('Fault Piston', rush(13), split(6, 2.6)), move('Grinding Gears', spokes(6, -4), ripple(6), spokes(6, 4))],
  farSide: [move('Dark of the Moon', hook(-6), petals(6)), move('Polar Night', band(4, 15), hail(3), split(6))],
  finalVerdict: [move('Divine Writ', petals(5), thrust(16)), move('Sentence of Light', spokes(5, 3), split(6), leap(3))],

  sunSwallower: [move('Eclipse', band(3.8, 16), spiral(5, -.35)), move('Devoured Sun', petals(8, 4), breath(1.5), ripple(9))],
  gravity: [move('Falling World', fall(3.2), ripple(10)), move('Singularity', band(5, 15), band(2, 6), quake(3))],
  legion: [move('Choir of Bones', spiral(5), split(6)), move('Dead Battalion', rake(5), jaws(5), rush(15))],
  secondGatekeeper: [move('Hellgate', thrust(15), breath(1.55)), move('Iron Pyre', leap(3), spokes(6, -4), blade(6))],
  victorious: [move('Silver Reflection', braid(3.3), thrust(14)), move('Shattered Victory', spokes(4, 3), rush(15), spokes(4, -3))],
  lastFlame: [move('Dying Spark', hook(-5), spiral(4, -.4)), move('Rekindling', fall(2.7), ripple(7), spiral(5))],
  draughtsman: [move('Storm Sketch', river(3.5), rake(5, -1)), move('Tempest Spiral', spokes(5, -3), spiral(5), hook(5))],
  firstVoice: [move('Resonance', ripple(8), spiral(4)), move('Echo Chamber', jaws(4), ripple(6), petals(6))],
  penultimate: [move('End of Days', split(7), fall(3)), move('Midnight Toll', spiral(5, -.3), leap(3), band(3, 12))],
  theAscendant: [move('Path of Stars', spokes(5, 3), petals(5, 4.6)), move('Crown of Dawn', spiral(5), spokes(7, -3), thrust(16))],
};

export const SIGNATURES = Object.fromEntries(Object.keys(book).map(id => [id, [id + 'Opening', id + 'Finale']]));
export const SIGNATURE_MOVES = Object.fromEntries(Object.entries(book).flatMap(([id, moves]) =>
  moves.map((pattern, i) => [SIGNATURES[id][i], pattern])));

// Last stands. The first beat announces the danger, the later beats punish
// different escape directions. Reuse the normal warning, parry and hit rules.
const ultimates = {
  gatekeeper: move('Bar the Gate', split(4), blade(5.5), thrust()),
  cisternHeart: move('High Water', ripple(6), band(4, 9), fall()),
  sergeantVane: move('Last Muster', rake(3), rush(10), blade(6)),
  colossus: move('Ruptured Core', spokes(4, 1), quake(4), ripple(7)),
  lampkeeper: move('A Hundred Wicks', petals(5), spray(6), fall(3)),
  broodmother: move('Widow Knot', braid(), leap(), jaws()),
  howlback: move('Pack Frenzy', rush(11), blade(), leap(3)),
  antlerPriest: move('Antler Charge', split(6), split(-4), thrust(15)),
  lastLantern: move('Hungry Lights', spiral(4), petals(4), leap()),
  eldergrove: move('Roots of Ages', spokes(5, -4), band(3, 8), ripple()),
  sunder: move('Continental Rift', thrust(17), split(7), quake()),
  pilgrimKing: move('Martyr March', rush(9), ripple(9), blade(6.5)),
  ashwing: move('Burning Pinions', jaws(5), breath(), hail(3)),
  tribune: move('Scorched Decree', rake(4), blade(), rush()),
  marrowwyrm: move('Boneyard', fall(3), leap(3), spokes(4, -3)),
  glasswright: move('Prism Fracture', split(3), rake(5), spray(7)),
  parchedOne: move('Thirst of Ages', band(3, 11), hook(-5), leap(3.5)),
  warlordKesh: move('No Quarter', blade(6), rush(15), blade(6, PI)),
  mesaQueen: move('Sinking Plateau', petals(6, 4), band(5, 10), quake(3.5)),
  // The rift ignites twice along the same captured line, even if the prey turns.
  embermaw: move('Pyre Trail', beat(2, () => river(3, 2.8), 1.05), breath(1.4), ripple(9)),
  tidewarden: move('Spring Tide', braid(3), ripple(7), band(2, 7)),
  kindLight: move('False Harbour', petals(4), leap(2), spiral(5)),
  cantor: move('Drowning Hymn', ripple(7), spiral(4), ripple(11)),
  mudlark: move('Undertow', hook(4), rush(10), hook(-4)),
  anvilhead: move('Keel Breaker', rush(16), thrust(8), ripple()),
  oysterEye: move('Pearl Storm', spray(8), hail(4, .29), band(4, 8)),
  ladyUndine: move('Moonlit Foam', river(-3), petals(6, 3.8, -1), ripple(8)),
  kelpFather: move('Strangling Fronds', spokes(5, 5), jaws(3), leap()),
  longTeeth: move('Voracious Bite', jaws(3), rush(14), jaws(6)),
  kingBelow: move('Abyssal Current', spiral(6, -.28), braid(4), ripple(10)),
  rimefang: move('Shatterclaw', leap(2.8), blade(6, -.6), blade(6, .6)),
  censor: move('Seal of Silence', petals(5, 4.6), thrust(14), band(4, 11)),
  admiralHoar: move('Frozen Broadside', rake(5, -1), spray(6), rush(16)),
  lateSelf: move('Lost Seconds', hail(3, .48), hook(5), hook(-5)),
  hallfather: move('Fallen Rafters', rake(3, -1), hail(4), quake(4)),
  avalanche: move('Snowblind Charge', fall(4), rush(18), ripple(10)),
  loomMother: move('Frozen Weft', braid(4), rake(4), split(3)),
  bellringer: move('Last Toll', ripple(6), ripple(9), ripple(12)),
  skyrend: move('Broken Firmament', hail(5, .26), spokes(5, 2), leap()),
  winterQueen: move('Absolute Winter', petals(7), spiral(5, -.4), band(3, 10)),
  noonday: move('Blazing Zenith', spokes(6, 1), breath(1.6), fall(3)),
  gardener: move('Briar Crown', petals(6), river(4), thrust(13)),
  orionHusk: move('Constellation Fall', rake(5), hail(3), spray(8)),
  abbessNil: move('Vow of Cinders', band(3, 8), petals(4), quake(4)),
  coalheart: move('Furnace Burst', quake(4), spiral(6), rush(12)),
  stoker: move('Bellows Blast', breath(1.8), rake(3), breath(.8)),
  rubricant: move('Blood Script', hook(6), split(4), hook(-6)),
  stairWyrm: move('Coiling Ascent', spiral(4, .54), river(5), blade(5.5)),
  ninefold: move('Nine Scars', rake(5), spokes(4, -2), band(4, 10)),
  regentOfNothing: move('Hollow Sun', spiral(6), band(3, 10), leap(3)),
  chamberlain: move('Closing Ceremony', jaws(6), thrust(15), blade(6)),
  stamper: move('Royal Imprint', leap(3.5), ripple(8), leap(2.5)),
  goodBoy: move('Off the Leash', rush(12), leap(2), rush(15)),
  taster: move('Final Draught', spray(7), river(4), petals(4)),
  mintmaster: move('Rain of Coin', hail(4, .26), spiral(6), quake()),
  oathkeeper: move('Unbroken Oath', thrust(10), blade(6), thrust(16)),
  greenPrince: move('Emerald Briars', split(6), petals(5), braid()),
  eighthChair: move('Eight Empty Seats', petals(8, 5), quake(3), band(4, 9)),
  headsman: move('Severance', blade(7, .75), blade(7, -.75), thrust(13)),
  kingAsh: move('Crown of Embers', spiral(5), rush(16), spokes(6, 3)),
  usher: move('Final Bow', rake(4, -1), split(5), blade(5)),
  nanny: move('Last Lullaby', spiral(4, -.25), fall(3.5), ripple(7)),
  brushmarshal: move('Three Strokes', hook(4), river(2.7), hook(-5)),
  feathered: move('Quill Tempest', spray(9), rake(4), leap(3)),
  insomniac: move('Waking Terror', petals(5, 4, -1), rush(), band(4, 8)),
  glassQueen: move('Thousand Splinters', spokes(6, -2), spray(8), spokes(4, 3)),
  paymaster: move('Last Payment', rush(14), petals(4), thrust(15)),
  jester: move('Cruel Encore', leap(3), spiral(5), leap(3)),
  eleventh: move('Eleventh Hour', rake(5), petals(6, 4), thrust(12)),
  kingRain: move('Cloudbreak', hail(5, .3), braid(3), ripple(11)),
  huntsman: move('Cornered Prey', jaws(5), rake(3), leap(2.8)),
  archivist: move('Burning Record', petals(4), split(6), spiral(6)),
  duchessCinder: move('Cinder Waltz', hook(5), spiral(5, -.38), hook(-5)),
  chamberKnight: move('Guard of Honour', thrust(15), rush(12), blade(7)),
  kingOfKings: move('Imperial Edict', spokes(7, 3), ripple(8), blade(6)),
  omission: move('Erasure', band(3, 11), river(3), fall(3.5)),
  wrongDetail: move('Hidden Flaw', braid(2), petals(5, 3.7), split(5)),
  devourHour: move('Stolen Time', ripple(6), hail(3, .37), rush(15)),
  overtow: move('Reverse Flood', river(4), river(-4), band(3, 9)),
  proof: move('Broken Axiom', rake(4), rake(3, -1), ripple(10)),
  grandmother: move('Thread of Fate', braid(4), petals(6), spiral(4)),
  hush: move('Soundless Strike', rush(13), blade(7, PI), fall(3)),
  maybeTree: move('Branching Futures', split(3), spokes(5, 4), split(6)),
  packOfOne: move('Solitary Hunt', leap(), rush(15), jaws(5)),
  firstAscender: move('First Light', thrust(16), petals(6), ripple(11)),
  fifthCorner: move('Oblique Cut', spokes(5, -2), hook(6), rake(5)),
  cartographer: move('Vanishing Roads', rake(5), braid(3), band(3, 10)),
  sorrowEngine: move('Overpressure', ripple(9), spokes(6, 3), quake(4)),
  farSide: move('Dark Hemisphere', hook(-5), leap(3), spiral(5, .38)),
  finalVerdict: move('Sentence of Stars', petals(7, 4), thrust(17), ripple(8)),
  sunSwallower: move('Total Eclipse', band(3.5, 11), spiral(7), quake(4)),
  gravity: move('Orbital Decay', spiral(6, -.42), petals(5), fall(3.2)),
  legion: move('Unbroken Ranks', rake(5, -1), rush(15), rake(3)),
  secondGatekeeper: move('Double Portcullis', split(5), rake(4), split(3)),
  victorious: move('Victory Lap', rush(15), hook(-6), ripple(11)),
  lastFlame: move('Endless Pyre', petals(6, 4.2), breath(1.55), spiral(6)),
  draughtsman: move('Last Blueprint', braid(4), spokes(6, 2), thrust(16)),
  firstVoice: move('Primordial Chord', ripple(7), spray(9), ripple(12)),
  penultimate: move('One Step Remains', spokes(5, -3), leap(3.2), band(3.6, 9)),
  theAscendant: move('Wings of Judgement', jaws(6), petals(6, 4), spiral(6, -.36), ripple(10)),
};

export const ULTIMATE_MOVES = Object.fromEntries(Object.entries(ultimates).map(([id, p]) => [id + 'Rage', p]));
