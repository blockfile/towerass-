/**
 * The ways: at job level 50 every hero of a superior job chooses one of two. Each brings one skill of its own.
 * Rows are written like those in skills.js and superior.js. New fields:
 *   again   { until, ...a row }: while it stands the same key does this instead, free. `until`: seconds; `falls`: happens by itself at the end
 *   stands  the seconds in which the next blow is taken standing; `answer` is what goes back
 *   mirror  strikes with the shape of the blow answered last;   price  share of HP it costs
 *   from 'axe'  a line from where the thing lies to where the hero stands
 */
import { FIRST_JOB } from './jobs.js';
import { DEATH_WAYS } from './necromancy.js';
import { MONK_WAYS } from './monk.js';
import { ARCHER_WAYS } from './archery.js';

export const WAY_ROWS = [
  ...ARCHER_WAYS,
  ...MONK_WAYS,
  ...DEATH_WAYS,
  // ---- Holdfast
  { id: 'bedrock', way: true, stats: ['vit', 'dex'], name: 'Bedrock', text: 'For {stands.time} s you stand. The next blow in that time, also a red one, does {stands.keep%} of its damage, and the ground gives it back: {stands.answer.power%} blunt damage within {stands.answer.r} m. If no blow comes, half of the wait is given back.', kind: 'aid', wind: 0, dur: 0.2, mana: 12, cd: 9, aid: [{ who: 'self' }], stands: { time: 0.8, keep: 0.45, answer: { element: 'blunt', kind: 'nova', r: 4.4, power: 4.2, poise: 14, fx: 'quake' } }, clip: 'guard', fx: 'ward',
    five: ['It counts as a perfect parry.', (s) => { s.stands.perfect = true; }], ten: ['Roots everyone it strikes for 2.5 s.', (s) => { s.stands.answer.to.push({ id: 'rooted', time: 2.5 }); }] },
  { id: 'standard', way: true, stats: ['vit', 'dex'], name: 'Standard', text: 'Plant your banner for {time} s. Within {r} m allies take {aid.0.grant.0.value%} less damage. Press again to pull it out: {again.power%} blunt damage within {again.r} m.', kind: 'field', range: 0.1, r: 4.5, time: 10, every: 0.5, wind: 0.12, dur: 0.35, power: 0, mana: 20, cd: 16, aid: [{ who: 'allies', grant: [{ id: 'guard', time: 1.2, value: 0.13, up: 0.004 }] }], again: { time: 10, element: 'blunt', kind: 'nova', r: 4.5, wind: 0.14, dur: 0.45, power: 3.8, poise: 14, clip: 'heavy', fx: 'quake' }, clip: 'heavy', fx: 'banner',
    five: ['Your blows from inside fill the Break bar 30% faster.', (s) => { s.aid[0].grant.push({ id: 'sway', time: 1.2, value: 0.3 }); }], ten: ['Pulled out, it roots for 3 s.', (s) => { s.again.to.push({ id: 'rooted', time: 3 }); }] },
  // ---- Reaver
  { id: 'bloodPrice', way: true, stats: ['str', 'agi'], name: 'Blood price', text: 'Pay {price%} of your HP. Your next {paid.n} skills within {paid.time} s cost no mana and do {paid.value%} more damage.', kind: 'aid', wind: 0, dur: 0.2, mana: 0, cd: 11, price: 0.07, paid: { n: 3, time: 8, value: 0.3, up: 0.015 }, aid: [{ who: 'self' }], clip: 'shout', fx: 'fury',
    five: ['Below half HP it costs nothing.', (s) => { s.freeLow = true; }], ten: ['Four skills.', (s) => { s.paid.n = 4; }] },
  { id: 'stayingAxe', way: true, stats: ['str', 'agi'], name: 'Axe that stays', text: 'Throw an axe {range} m through everything for {power%} blade damage. It stays in the ground. Press again within {again.time} s and it comes back to where you stand then, for {again.power%}, and leaves enemies bleeding.', element: 'blade', kind: 'line', range: 10, w: 1.7, wind: 0.14, dur: 0.42, power: 1.9, poise: 5, mana: 18, cd: 9, again: { time: 6, from: 'axe', falls: true, element: 'blade', kind: 'line', w: 1.9, range: 1, wind: 0.1, dur: 0.3, power: 2.7, poise: 7, to: [{ id: 'bleed', time: 6, power: 0.25 }], clip: 'attack', fx: 'slash' }, clip: 'attack', fx: 'slash',
    five: ['It bleeds for 9 s.', (s) => { s.again.to[0].time = 9; }], ten: ['On its way back it is always a critical hit.', (s) => { s.again.critIf = 'any'; }] },
  // ---- Plaguewright
  { id: 'steepedBlades', way: true, name: 'Steeped blades', text: 'Every ordinary cut that lands keeps poison, burning and bleeding alive {mods.steep} s longer, up to 12 s.', kind: 'passive', mods: { steep: 0.09 } },
  { id: 'jars', way: true, stats: ['dex', 'int'], name: 'Jars', text: 'Set a jar within {range} m. It triggers within {r} m. You can set up to three at once. The next skill of yours that strikes beside one breaks it: {jar.power%} blade damage within {jar.r} m, and poison. A breaking jar breaks the next.', kind: 'zone', range: 10, r: 1.8, delay: 0, wind: 0.08, dur: 0.26, power: 0, mana: 9, cd: 4.2, jar: { time: 16, element: 'blade', kind: 'zone', r: 3, power: 1.95, poise: 5, to: [{ id: 'poison', time: 6, power: 0.22 }], fx: 'needles' }, clip: 'cast', fx: 'dart',
    five: ['The cloud blinds for 1.5 s.', (s) => { s.jar.to.push({ id: 'blinded', time: 1.5 }); }], ten: ['Four jars.', (s) => { s.jars = 4; }] },
  // ---- Duskwalker
  { id: 'giveBack', way: true, stats: ['agi', 'luk'], name: 'Give it back', text: 'Within {mirror.time} s after a perfect dodge or parry you strike at least {r} m with the shape of the blow you just answered, for {power%} shadow damage. The harder that blow, the harder yours.', element: 'shadow', kind: 'cone', r: 3.6, arc: 2, wind: 0.1, dur: 0.4, power: 2.6, poise: 8, mana: 14, cd: 5, mirror: { time: 4 }, clip: 'heavy', fx: 'execute',
    five: ['Always a critical hit.', (s) => { s.critIf = 'any'; }], ten: ['A perfect answer makes it ready again.', (s) => { s.mirror.ready = true; }] },
  { id: 'longNight', way: true, name: 'Long night', text: 'Every second unseen makes your ambush {mods.night%} stronger. An ambush from behind brings Smoke veil {mods.nightSoon} s nearer.', kind: 'passive', mods: { night: 0.09, nightSoon: 1 } },
  // ---- Stormcaller
  { id: 'whiteHeat', way: true, name: 'White heat', text: 'Every fire skill adds a coal, up to five. Each makes all your damage {mods.heat%} greater and cools after 7 s. With five, the next fire skill burns you for 8% of your HP and puts them all out. A perfect dodge or parry takes one away and gives back 4% mana.', kind: 'passive', mods: { heat: 0.012 } },
  { id: 'hangingStar', way: true, stats: ['int', 'dex'], name: 'Hanging star', text: 'Hang a star in the sky. Press again within {again.time} s and it falls where you aim then: {again.power%} arcane damage within {again.r} m, and {grows%} more for every second it hung.', kind: 'aid', wind: 0.1, dur: 0.35, mana: 34, cd: 15, aid: [{ who: 'self' }], grows: 0.18, again: { time: 6, falls: true, element: 'arcane', kind: 'zone', range: 13, r: 3.6, wind: 0.08, delay: 0.25, dur: 0.35, power: 3.7, poise: 12, clip: 'castBig', fx: 'starfall' }, clip: 'castBig', fx: 'arcane',
    five: ['Its weight roots enemies for 2 s.', (s) => { s.again.to.push({ id: 'rooted', time: 2 }); }], ten: ['A smaller one falls beside it.', (s) => { s.again.hits = 2; s.again.every = 0.35; s.again.power *= 1.25; }] },
  // ---- Winterwright
  { id: 'blackIce', way: true, stats: ['int', 'agi'], name: 'Black ice', text: 'For {trail.time} s the ground freezes behind you and stays so for {trail.stays} s. On it you and your friends are {trail.swift%} faster, enemies are wet and slipping, {trail.slow%} slower.', kind: 'aid', wind: 0, dur: 0.2, mana: 18, cd: 14, aid: [{ who: 'self' }], trail: { time: 6, stays: 4, r: 1.7, swift: 0.18, slow: 0.25, up: 0.012 }, clip: 'cast', fx: 'frost',
    five: ['The trail lasts 8 s.', (s) => { s.trail.time = 8; }], ten: ['Enemies on it take 8% more damage.', (s) => { s.trail.sunder = 0.08; }] },
  { id: 'glassCurtain', way: true, stats: ['int', 'agi'], name: 'Glass curtain', text: 'A curtain of ice within {r} m of your aim, {len} m long for {jar.time} s, across your aim. Enemy shots end at it. Whoever touches it is frozen for {jar.touch.0.time} s. A blunt blow of yours bursts it: {jar.power%} blade damage within {jar.r} m.', kind: 'zone', range: 11, r: 1.6, delay: 0, len: 7, wind: 0.16, dur: 0.42, power: 0, mana: 26, cd: 15, jar: { wall: 7, time: 7, touch: [{ id: 'frozen', time: 1.6 }], by: 'blunt', element: 'blade', kind: 'zone', r: 4, power: 3.6, poise: 10, to: [], fx: 'lance' }, clip: 'castBig', fx: 'frost',
    five: ['The splinters leave enemies wet for 5 s.', (s) => { s.jar.to.push({ id: 'wet', time: 5 }); }], ten: ['It bursts by itself at the end.', (s) => { s.jar.ends = true; }] },
  // ---- Wellkeeper
  { id: 'inGoodTime', way: true, stats: ['int', 'dex'], name: 'In good time', text: 'Hold your hand over the friend you point at, or yourself. If a blow that has flashed is about to land on them, it does nothing, and both of you gain Focus. Otherwise they gain a shield worth {aid.0.shield.hpPct%} of their HP for {aid.0.shield.time} s.', kind: 'aid', wind: 0, dur: 0.22, mana: 14, cd: 7, aid: [{ who: 'ally', r: 14, shield: { hpPct: 0.06, time: 3 } }], word: true, clip: 'guard', fx: 'aegis',
    five: ['In time, it also heals them for 25% of your healing power.', (s) => { s.wordHeal = 0.25; }], ten: ['In time, it is ready again after 3 s.', (s) => { s.wordSoon = 4; }] },
  { id: 'threadOfLight', way: true, stats: ['int', 'dex'], name: 'Thread of light', text: 'Tie yourself to an enemy for {thread.time} s. {thread.value%} of what you do to it heals whoever is hurt the most. Tied to a friend instead, each of you gets half of what heals the other.', kind: 'aid', wind: 0.1, dur: 0.3, mana: 20, cd: 14, aid: [{ who: 'self' }], thread: { time: 9, value: 0.04, up: 0.002 }, clip: 'cast', fx: 'heal',
    five: ['The tied enemy deals 10% less damage.', (s) => { s.thread.weaken = 0.1; }], ten: ['The thread lasts 12 s.', (s) => { s.thread.time = 12; }] },
  // ---- Dawnhammer
  { id: 'openHand', way: true, stats: ['int', 'str'], name: 'Open hand', text: 'On until you press again: everyone within {hand.r} m deals {hand.value%} more damage, and it takes {hand.drain%} of your mana every second. Every perfect dodge or parry by any of you gives {hand.back%} back.', kind: 'aid', wind: 0, dur: 0.25, mana: 6, cd: 1, aid: [{ who: 'self' }], hand: { r: 12, value: 0.09, up: 0.007, drain: 0.045, back: 0.07 }, clip: 'castBig', fx: 'bless',
    five: ['Critical chance rises by 6%.', (s) => { s.hand.keen = 0.06; }], ten: ['Everyone takes 8% less damage too.', (s) => { s.hand.guard = 0.08; }] },
  { id: 'homewardHammer', way: true, stats: ['int', 'str'], name: 'Homeward hammer', text: 'Throw your mace {range} m for {power%} blunt damage. It turns and comes home to where you stand then, for {ends.power%}, and every friend it passes, and you, gain a shield worth {home.power%} attack.', element: 'blunt', kind: 'line', range: 9, w: 1.7, wind: 0.16, dur: 0.44, power: 2.1, poise: 8, mana: 20, cd: 8, home: { power: 0.3, time: 5 }, ends: { after: 0.75, from: 'axe', element: 'blunt', kind: 'line', w: 1.9, range: 1, r: 1, power: 2.1, poise: 8, to: [], fx: 'holy' }, clip: 'heavy', fx: 'holy',
    five: ['On its way home it stuns for 1.2 s.', (s) => { s.ends.to.push({ id: 'stun', time: 1.2 }); }], ten: ['The shields are half as large again.', (s) => { s.home.power *= 1.5; }] },
  // ---- Warsinger
  { id: 'medley', way: true, name: 'Medley', text: 'Every time you go on to another song, everyone who hears it does {mods.medley%} more damage for 10 s, up to three times over. The same song again ends it.', kind: 'passive', mods: { medley: 0.012 } },
  { id: 'dare', way: true, stats: ['dex', 'agi'], name: 'Dare', text: 'Call them out. The first perfect dodge or parry by any of you within {dare.time} s gives everyone Focus for {dare.focus} s, opens your Verse, and a ring of blades leaps from whoever answered: {dare.power%} blade damage within {dare.r} m.', kind: 'aid', wind: 0, dur: 0.25, mana: 16, cd: 13, aid: [{ who: 'self' }], dare: { time: 6, focus: 5, element: 'blade', kind: 'nova', r: 5, power: 3.8, poise: 9, fx: 'whirl' }, clip: 'shout', fx: 'crescendo',
    five: ['Unanswered, half of the wait is given back.', (s) => { s.dare.half = true; }], ten: ['The ring frightens for 2.5 s.', (s) => { s.dare.to.push({ id: 'frightened', time: 2.5 }); }] },
  // ---- Gravesinger
  { id: 'rest', way: true, stats: ['int', 'luk'], name: 'Rest', text: 'A bar without a note: every blow within {r} m that has not flashed yet comes {rest.time} s later, and those who meant to strike are {to.0.value%} slower for {to.0.time} s. One chosen hero gains Focus for {aid.0.grant.0.time} s.', kind: 'aid', r: 10, wind: 0, dur: 0.2, mana: 16, cd: 12, per: { cd: -0.2 }, aid: [{ who: 'ally', r: 10, grant: [{ id: 'focus', time: 5 }] }], rest: { r: 10, time: 0.7 }, to: [{ id: 'slow', time: 4, value: 0.25 }], clip: 'strum', fx: 'songDoubt',
    five: ['A blow so held does 25% less damage.', (s) => { s.rest.soft = 0.25; }], ten: ['They are silenced for 2 s as well.', (s) => { s.to.push({ id: 'silenced', time: 2 }); }] },
  { id: 'longNote', way: true, stats: ['int', 'luk'], name: 'Long note', text: 'Hold a note. Enemies within {note.r} m grow slower every second. Press again, or strike, to end it in a shout: {again.power%} sound damage within {again.r} m, and {grows%} more for every second it lasted, at most {again.time}.', kind: 'aid', wind: 0, dur: 0.2, mana: 22, cd: 14, aid: [{ who: 'self' }], note: { r: 6.5, slow: 0.1, power: 0.12 }, grows: 0.35, again: { time: 4, falls: true, element: 'sound', kind: 'nova', r: 6.5, wind: 0.05, dur: 0.4, power: 2.2, poise: 10, to: [], clip: 'strumBig', fx: 'dissonance' }, clip: 'strum', fx: 'songDoubt',
    five: ['The shout silences for 2.5 s.', (s) => { s.again.to.push({ id: 'silenced', time: 2.5 }); }], ten: ['Enemies who hear it deal 15% less damage.', (s) => { s.note.weaken = 0.15; }] },
];
export const WAYS = {
  champion: [['spiritSpring', 'gatherSpirit'], ['crashingTide', 'risingPalm']],
  ironheart: [['bronzeSkin', 'stoneStance'], ['resoundingBell', 'bellPalm']],
  lich: [['spiritWalk', 'boneLance'], ['deathless', 'boneMantle']],
  harbinger: [['nightTerrors', 'graspingHands'], ['undertaker', 'graveMist']],
  sharpshooter: [['silentFlight', 'broadhead'], ['heartSeeker', 'longDraw']],
  ranger: [['tripWire', 'thornSnare'], ['pathfinder', 'windstep']],
  holdfast: [['bedrock', 'ironResolve'], ['standard', 'oathguard']],
  reaver: [['bloodPrice', 'battleTrance'], ['stayingAxe', 'rend']],
  plaguewright: [['steepedBlades', 'venomBlade'], ['jars', 'venomCloud']],
  duskwalker: [['giveBack', 'shadowstep'], ['longNight', 'smokeVeil']],
  stormcaller: [['whiteHeat', 'fireball'], ['hangingStar', 'arcLightning']],
  winterwright: [['blackIce', 'frostNova'], ['glassCurtain', 'icelance']],
  wellkeeper: [['inGoodTime', 'mend'], ['threadOfLight', 'renewal']],
  dawnhammer: [['openHand', 'blessing'], ['homewardHammer', 'judgement']],
  warsinger: [['medley', 'hymnOfValor'], ['dare', 'crescendo']],
  gravesinger: [['rest', 'emptyChair'], ['longNote', 'dissonance']],
};
export const WAY_LEVEL = FIRST_JOB + 10;
/** What may be learned from another class, and what is different about the lent form. Always as strong as level 5, without its gifts. */
export const LOANS = {
  tigerStep: null, bellPalm: null, lotusWard: null,
  boneLance: null, evilEye: null, graspingHands: null,
  twinShot: null, broadhead: null, pinningShot: null,
  shieldBash: null, rend: null, earthshaker: null,
  fanOfKnives: null, venomCloud: null, numbingDart: (s) => { Object.assign(s.to[0], { value: 0.084 }); },
  fireball: null, arcLightning: null, frostNova: null,
  radiance: (s) => { s.aid = []; s.text = s.text.split(' Heals')[0]; }, judgement: null, purify: (s) => { s.aid[0].who = 'self'; delete s.aid[0].r; s.text = s.text.replace('one hero within {aid.0.r} m', 'you').replace('heals them', 'heals you'); },
  dissonance: null, lullaby: null, shatterpoint: (s) => { Object.assign(s.to[0], { value: 0.2, up: 0 }); },
};
export const LOAN_LEVELS = [20, 50];
export const LOAN_PRICE = 5;
export const lent = (id) => `lent_${id}`;
