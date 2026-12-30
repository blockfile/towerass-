/** Rarity-specific silhouettes, shared by the painter and the weapon in hand. */
import { bow } from './bows.js';
import { at, bit } from './bits.js';
import { BLADE, GRIP, GUARD, KNIFE, POMMEL, sword } from './blades.js';
import { finish } from './finish.js';
import { look, pair } from './frame.js';
import { knuckles } from './knuckles.js';
import { grimoire } from './grimoires.js';
import { BODY, NECK, PEGBOX, lute } from './lutes.js';
import { HANDLE, MACE, mace } from './maces.js';
import { cyl, isPicture, octa, slab, torusOf } from './shapes.js';
import { HEAD, SHAFT, staff } from './staffs.js';
import { S, glow } from './stuff.js';

// Four distinct cuts on one floor. The other dimensions (hilt, handle,
// soundboard, etc.) advance on different cycles as the floors change.
const blades = 'leaf rapier flame saber cleaver scimitar hollow forked arming great falchion twin broad slant saw crystal';
const daggers = 'chopper kunai punch claw shear kris double sai fang breaker wheel shard trowel reaper hooked';
const heads = [
  'crook mushroom bell fork key flower lantern',
  'crescent trident wheel rings claw crystals',
  'plume hourglass serpent horns skull brazier',
  'sun scales banner wings',
];
const collar = (of, y = -.08) => bit(cyl(.125, .1, .1, 8), of, { p: [0, y, 0], tag: 'trim' });

// A flared mounting below the head, with swept prongs on the upper tiers.
function mount({ rank, metal, stone, light, n }) {
  if (rank < 1) return collar(metal);
  const length = .23 + .028 * (n % 5);
  const prong = [[0, -.15], [.06, -.17], [length, .02], [length + .06, .19], [length - .04, .09], [0, -.03]];
  return [
    collar(metal),
    rank >= 2 && [-1, 1].map(side => bit(slab(prong, .06), metal, { p: [0, 0, .04], r: [0, side < 0 ? 180 : 0, 0] })),
    bit(octa(.115), stone, { p: [0, -.06, .12], s: [1, 1.6, 1] }),
    rank === 3 && bit(octa(.052), glow(light), { p: [0, -.06, .21] }),
  ];
}

function rod(f) {
  const { rank, n, metal, base, trim, light, stone, pick } = f;
  const top = pick(heads[rank], -rank);
  const handle = pick('gnarled jointed square twisted wound climbed faceted straight spine', 1, 5);
  const head = HEAD[top]({ of: metal, base, ring: trim, roof: trim, light, seed: n + 1, rays: 8 + n % 6, feathers: 4 + n % 3 });
  const width = .87 + (n % 7) * .044;
  return [
    staff({
      head: at(head, { s: [width, isPicture() ? 1 : .83, 1] }),
      shaft: SHAFT[handle]({ of: base, fit: metal, second: metal, ring: trim, wrap: trim, vine: trim }),
      more: [mount(f), rank === 3 && [
        bit(torusOf(.48, .03, 18), S.gold, { p: [0, .52, -.13] }),
        ...[-1, 1].map(sign => bit(octa(.092), stone, { p: [.48 * sign, .52, -.13], s: [1, 1.85, 1] })),
      ]],
    }),
    look({ lean: -23 - (n * 7 + rank * 5) % 20, roll: 10 + n % 11, rim: light }),
  ];
}

function blade(f) {
  const { n, rank, base, metal, trim, stone, light, pick } = f;
  return [
    sword({
      blade: BLADE[pick(blades)]({ of: metal, groove: base, seed: n + 1 }),
      guard: GUARD[pick('flared horns leaves wings knuckle scroll tines crown ring drooped spiked', 2, 3)]({ of: trim }),
      grip: GRIP[pick('cord turned plain twisted stacked rag')]({ of: base, wound: trim }),
      pommel: POMMEL[pick('wheel spike stone fishtail bud lobes hook ball ring', 3)]({ of: metal, gem: stone }),
      more: bit(octa(.115), rank >= 2 ? glow(light) : stone, { p: [0, .04, .11], s: [.83, 1.4, 1] }),
    }),
    look({ lean: -38 - (n + rank * 3) % 14, roll: 23, rim: light }),
  ];
}

function knives({ pick, n, rank, metal, trim, base, enamel }) {
  const knife = (kind, of) => KNIFE[kind]({ of, fit: trim, grip: base, seed: n % 6 + 1 });
  return pair(knife(pick(daggers), metal), knife(pick(daggers, 3, 3), rank ? enamel : metal),
    { pose: pick('fan cross side meet turned behind') });
}

function hammer(f) {
  const { n, rank, metal, trim, base, light, stone, pick } = f;
  const top = pick('hammer flanged skull beaked club urchin bell crystal gear fist bud anvil flail gavel totem star censer');
  const head = MACE[top]({ of: top === 'crystal' ? stone : metal, fit: trim, core: base, thorn: trim, band: trim, light, seed: n + 1 });
  return [
    mace({ head, handle: HANDLE[pick('wood rope cord gold branch iron bone', 3)]({ of: base, wound: trim, fit: metal }), more: mount(f) }),
    look({ lean: -30 - (n * 3 + rank * 7) % 16, roll: 15, tilt: 7, rim: light }),
  ];
}

function instrument({ rank, n, pick, metal, base, trim, light, enamel }) {
  const kind = pick('pear round box horned shell heart leaf boat lyre waist shard disc kite harp');
  const body = BODY[kind]({ wood: base, face: rank % 2 ? enamel : metal, rim: trim, arms: metal, bar: trim, of: metal, pillar: base, plates: trim });
  return [
    lute({
      body, neck: NECK[pick('plain bound branch bone')]({ of: base, fret: metal, wound: trim }),
      head: PEGBOX[pick('bent fork scroll spear leafy hoop beak paddle', 3)]({ of: trim, peg: metal }),
      strings: 3 + (n % 2), string: light,
      more: [collar(trim, .43), rank === 3 && bit(torusOf(.17, .027, 12), metal, { p: [0, -.16, .16] })],
    }),
    look({ lean: -28 - (n * 3 + rank * 7) % 18, roll: -24, rim: light }),
  ];
}

const recipes = { knuckles, bow, grimoire, sword: blade, staff: rod, daggers: knives, mace: hammer, lute: instrument };
export const weaponVariant = (piece, rarity) => recipes[piece.weapon](finish(piece, rarity));
