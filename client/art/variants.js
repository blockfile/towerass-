/** Additional equipment sculptures for the rarity rows. Only the studio imports these parts. */
import { at, bit } from '../src/three/forge/bits.js';
import { finish } from '../src/three/forge/finish.js';
import { look, pair } from '../src/three/forge/frame.js';
import { octa, slab, torusOf } from '../src/three/forge/shapes.js';
import { S, glow } from '../src/three/forge/stuff.js';
import { COLLAR, FIGURE, SHOULDER, SKIRT, SLEEVE, TORSO } from './parts/armor.js';
import { BOOT, SOLE, SPUR } from './parts/boots.js';
import { CHARM } from './parts/charms.js';
import { CUFF, GLOVE } from './parts/gloves.js';
import { CREST, HELM } from './parts/helmets.js';
import { CHAIN, LINE, hang } from './parts/necklaces.js';
import { BAND, SETTING, ringOf } from './parts/rings.js';

function helm({ n, rank, pick, base, metal, trim, light, stone }) {
  const cap = pick('dome barbute sallet great hood kettle nasal mask morion flaps turban skull');
  const crest = pick('feather comb ramhorns plume crystals horns antlers fin spikes wings brush halo ears', 1, 5);
  return [
    HELM[cap]({ of: metal, trim, lining: base, fur: base, second: trim, rim: trim, eyes: rank ? light : undefined, jewel: stone }),
    CREST[crest]({ of: rank === 3 ? S.gold : trim, color: light, seed: n + 1, base: metal, quill: metal }),
    rank > 1 && bit(octa(.145), stone, { p: [0, .31, .55], s: [1, 1.45, 1] }),
    look({ turn: [7 + n % 9, (n % 2 ? -1 : 1) * (17 + n % 21), -5 + n % 10] }),
  ];
}

function armor({ n, rank, pick, base, metal, trim, light, stone }) {
  const shape = FIGURE[pick('broad stout slim wasp bell')];
  const body = TORSO[pick('jerkin plate ribs scales coat quilt carapace cloak bands robe plumed')];
  const shoulder = SHOULDER[pick('cap leaves fur layered spiked epaulette crystals puffed', 3, 3)];
  const sleeve = SLEEVE[pick('short long bell torn lames', 2)];
  const collar = COLLAR[pick('gorget scarf high chain fur ruff', 2)];
  return [shape([
    body({ of: metal, under: base, trim, hoop: trim, second: trim, seed: n + 1, edge: trim, light: glow(light) }),
    sleeve({ of: base, trim, edge: trim, cuff: metal }),
    shoulder({ of: trim, trim: metal, seed: n + 1, thorn: metal, fringe: base }),
    collar({ of: base, trim: metal, medal: stone, edge: trim, seed: n + 1 }),
    rank > 0 && SKIRT[pick('belt tassets tails fringe rope')]({ of: base, trim, edge: trim, buckle: metal }),
  ]), look({ turn: [6, -10 - n % 20, 0] })];
}

function gloves({ n, rank, pick, base, metal, trim, stone, light }) {
  const pose = pick('open easy fist grip claw point beckon');
  const hand = GLOVE[pick('wraps gauntlet stone claws fingerless scaled hook evening knuckles pincer bones')];
  const wrist = CUFF[pick('folded spiked bracer fur chain rolled strapped trumpet roped flared', 2, 3)];
  const parts = [
    hand({ of: metal, trim, pose, seed: n + 1, claw: trim, under: base, light: glow(light), button: stone }),
    wrist({ of: base, inside: trim, trim, edge: trim, band: metal, thorn: metal, buckle: metal, button: stone, seed: n + 1 }),
  ];
  return rank === 0 || rank === 2
    ? [parts, look({ turn: [12, 160 + n % 38, 10 + n % 22] })]
    : pair(parts, undefined, { pose: pick('spread crossed laid opposed') });
}

function boots({ n, pick, base, metal, trim }) {
  const shoe = BOOT[pick('laced greave taloned curled fur bucket hoof heeled riding sabaton roots')];
  const sole = SOLE[pick('flat hobnails blade thick heel crampon hoop', 2)];
  const spur = SPUR[pick('star wings bells leaves shield laces', 4)];
  return pair([
    shoe({ of: base, metal, trim, under: trim, inside: trim, claw: metal, top: trim, seed: n + 1, edge: metal, lace: trim }),
    sole({ of: metal, nail: trim }), spur({ of: trim }),
  ], undefined, { pose: pick('stand step tossed heels hung', 1) });
}

function ring({ n, rank, pick, base, metal, trim, stone }) {
  const band = BAND[pick('flat twisted thorn round chain split double snake gear coil cornered vine stones')];
  const setting = SETTING[pick('cup claw bloom crown stepped crossed oval globe box three held', 3, 3)];
  return [
    ringOf({
      band: band({ of: metal, second: trim, thorn: trim, leaf: trim, edge: trim, wire: base }),
      top: setting({ of: trim, gem: stone, side: S.diamond, ball: stone, inside: stone, one: stone, other: metal }),
      size: 1.14 + rank * .16,
    }),
    look({ turn: [12 + n % 15, -18 - n % 27, 11 - n % 17] }),
  ];
}

const charms = 'leaf jewel skull crown shell star moon lantern mask snowflake drop hourglass sun book vial tower bell feather beetle eye heart egg flower tooth anchor';
function charm(name, { metal, base, stone, trim, light }) {
  const of = ['jewel', 'drop', 'heart', 'egg', 'vial', 'beetle', 'flower'].includes(name) ? stone : metal;
  return CHARM[name]({
    of, frame: trim, cap: trim, eyes: S.ink, star: stone, pearl: stone, face: stone, rib: trim,
    heart: stone, clasp: trim, band: trim, roof: trim, bar: base, quill: base, gem: stone, lid: trim,
    iris: stone, sand: stone, light: glow(light),
  });
}

function necklace(f) {
  const { n, rank, pick, metal, trim, stone } = f;
  const chain = CHAIN[pick('links cord rope pearls graded plates teeth vine ribbon', 2, 2)];
  return [
    chain({ of: metal, second: trim, knot: trim, gem: stone, line: LINE[pick('v loop swag heart')], seed: n + 1 }),
    hang(charm(pick(charms), f), { of: trim, size: .82 + rank * .11 }),
    look({ turn: [4, -16 + n % 22, 5 - n % 10] }),
  ];
}

function artifact(f) {
  const { n, rank, pick, metal, trim, stone, light } = f;
  const radius = .54 + .015 * (n % 6);
  const rays = 3 + n % 5;
  return [
    charm(pick(charms, 4, 3), f),
    bit(torusOf(radius, .039, 24, Math.PI * (1.25 + rank * .25)), trim, { p: [0, 0, -.15], r: [0, 0, -45 + n % 90] }),
    Array.from({ length: rays }, (_, i) => at([
      bit(slab([[-.07, radius - .12], [-.1, radius], [0, radius + .09 + rank * .05], [.1, radius], [.07, radius - .12]], .08), metal),
      bit(octa(.065), rank > 1 ? glow(light) : stone, { p: [0, radius, .04] }),
    ], { p: [0, 0, -.15], r: [0, 0, i * 360 / rays] })),
    look({ turn: [8, -10 - n % 18, n % 23 - 11] }),
  ];
}

const recipes = { helmet: helm, armor, gloves, boots, ring, necklace, artifact };
export const equipmentVariant = (piece, rarity) => recipes[piece.slot](finish(piece, rarity));
