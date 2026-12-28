/** Each book keeps its cover seal as its binding, metalwork and ribbons improve. */
import { ITEM_TEMPLATES } from '@ascension/shared';
import { at, bit, both, clock, fine, lampAt } from './bits.js';
import { look } from './frame.js';
import { box, octa, slab, torusOf } from './shapes.js';
import { S, glow } from './stuff.js';

// One seal for each named volume, in ascending floor order.
const seals = [
  'key', 'skull', 'lamp', 'moth', 'lamp',
  'key', 'moth', 'skull', 'moon', 'eye',
  'moon', 'skull', 'hourglass', 'crown', 'eye',
  'sun', 'key', 'skull', 'moth', 'eye',
  'sun', 'moon', 'hourglass', 'lamp', 'moth',
  'crown', 'skull', 'hourglass', 'crown', 'moth',
  'key', 'skull', 'eye', 'hourglass', 'crown',
  'skull', 'sun', 'crown', 'key', 'moon',
  'eye', 'moth', 'lamp', 'sun', 'moon',
  'sun', 'skull', 'eye', 'key', 'hourglass',
];

const shape = (points, of, z, depth = .05) => bit(slab(points, depth, .012), of, { p: [0, 0, z] });
const jewel = (of, x, y, z, w, h = w) => bit(octa(w), of, { p: [x, y, z], s: [1, h / w, .6] });
const loop = (of, y, z, radius, width) => bit(torusOf(radius, width, 18), of, { p: [0, y, z] });

const stamps = {
  skull: (metal, gem) => [
    shape([[-.35,.23],[-.2,.39],[.2,.39],[.35,.23],[.32,-.1],[.18,-.18],[.17,-.34],[-.17,-.34],[-.18,-.18],[-.32,-.1]], S.ivory, .05, .1),
    both(() => [
      bit(box(.17,.15,.05), S.ink, { p: [.16,.04,.104], r: [0,0,20] }),
      jewel(gem, .16, .04, .145, .055, .073),
      bit(box(.035,.145,.04), S.ink, { p: [.066,-.304,.105] }),
    ]),
    shape([[-.052,-.15],[0,-.05],[.052,-.15]], S.ink, .114),
    jewel(metal, 0, .275, .107, .075, .1),
  ],
  eye: (metal, gem) => [
    shape([[-.49,0],[-.21,.21],[0,.26],[.21,.21],[.49,0],[.18,-.19],[0,-.23],[-.18,-.19]], metal, .04),
    shape([[-.38,0],[0,.17],[.38,0],[0,-.15]], S.ink, .082),
    jewel(gem, 0, 0, .133, .098, .228),
    [-1, 1].map(side => jewel(metal, 0, side * .35, .03, .055, .125)),
  ],
  key: (metal, gem) => [
    loop(metal, .215, .04, .192, .058),
    bit(box(.11,.49,.08), metal, { p: [0,-.196,.04] }),
    [-.38,-.22].map(y => bit(box(.2,.08,.08), metal, { p: [.125,y,.04] })),
    jewel(gem, 0, .215, .05, .091, .136),
  ],
  lamp: (metal, gem) => [
    loop(metal, .34, .032, .096, .032),
    shape([[-.34,.14],[0,.32],[.34,.14]], metal, .045, .07),
    bit(box(.495,.074,.075), metal, { p: [0,-.3,.051] }),
    both(() => bit(box(.063,.49,.065), metal, { p: [.227,-.064,.04], r: [0,0,-8] })),
    jewel(gem, 0, -.055, .095, .14, .214),
    jewel(metal, 0, -.363, .084, .085, .115),
  ],
  hourglass: (metal, gem) => [
    [-1, 1].map(side => [
      bit(box(.59,.085,.085), metal, { p: [0,side * .365,.05] }),
      bit(box(.071,.85,.065), metal, { p: [0,0,.047], r: [0,0,side * 35] }),
      jewel(gem, 0, side * .21, .07, .122, .103),
    ]),
  ],
  moon: (metal, gem) => [
    shape([[.17,.41],[-.13,.41],[-.356,.22],[-.41,-.06],[-.29,-.31],[-.02,-.42],[.23,-.34],[.33,-.21],[.04,-.24],[-.16,-.09],[-.175,.162]], metal, .06, .08),
    jewel(gem, .18, .087, .066, .118, .21),
  ],
  crown: (metal, gem) => [
    shape([[-.34,-.172],[-.465,.26],[-.187,.05],[0,.36],[.187,.05],[.465,.26],[.34,-.172]], metal, .05, .08),
    bit(box(.64,.085,.07), metal, { p: [0,-.275,.05] }),
    jewel(gem, 0, .034, .118, .097, .16),
    both(() => jewel(gem, .444, .27, .065, .048)),
  ],
  moth: (metal, gem) => [
    both(() => [
      shape([[0,.1],[.45,.36],[.38,.043],[.23,-.043],[.32,-.19],[.17,-.385],[.02,-.16]], metal, .04),
      jewel(S.ink, .26, .122, .085, .068),
    ]),
    jewel(gem, 0, 0, .09, .095, .34),
  ],
  sun: (metal, gem) => [
    loop(metal, 0, .035, .235, .048),
    clock(8, i => jewel(metal, 0, .344, .05, .052, i % 2 ? .075 : .14)),
    jewel(gem, 0, 0, .064, .14, .168),
  ],
};

export function grimoire({ n, rank, base, metal, trim, stone, light }) {
  const w = .74 + n % 4 * .028;
  const h = .97 + n % 3 * .038;
  const depth = .185 + (n * 4 + rank + 1) % 5 * .017;
  const face = depth + .102;
  const board = [[-w,-h],[w-.07,-h],[w,-h+.07],[w,h-.07],[w-.07,h],[-w,h]];
  const setting = rank >= 1 ? glow(light, 1.7) : stone;
  const leaf = (side, i) => bit(slab([[-.046,0],[.06,0],[.075,-.3],[.008,-.24],[-.068,-.32]], .036, .007), i ? S.gold : S.red,
    { p: [side * .34, -h + .06, i ? -.09 : .075], r: [0,0,side * (7 + n % 7)] });
  return [
    // Pages recessed into the cover boards, with a bound spine and raised bands.
    bit(box(w * 2 - .14, h * 2 - .143, depth * 2), S.paper),
    [-1, 1].map(side => shape(board, base, side * (depth + .05), .107)),
    bit(box(.21, h * 2, face * 2 + .018), base, { p: [-w+.06,0,0] }),
    [-.76, -.45, .45, .76].map(y => bit(box(.235,.082,face * 2 + .066), trim, { p: [-w+.054,h*y,0], tag: 'trim' })),
    leaf(n % 2 ? 1 : -1, 0), rank >= 1 && leaf(n % 2 ? -1 : 1, 1),
    fine(() => Array.from({ length: 8 }, (_, i) => bit(box(w * 2 - .131, h * 2 - .134, .012), i % 3 ? S.bone : S.brass, { p: [0,0,depth * (i - 3.5) / 4] }))),
    // Brass corners and a clasp on the open edge.
    [-1, 1].map(y => [
      [-1, 1].map(x => bit(slab([[0,.052],[.083,0],[.355,0],[.208,.112],[.115,.12],[.075,.266],[0,.386]], .065, .012), metal,
        { p: [x * (w - .018),y * (h - .017),face + .028], r: [y === 1 ? 180 : 0,x === 1 ? 180 : 0,0] })),
      rank >= 0 && jewel(trim, .05, y * (h - .18), face + .043, .09, .165),
    ]),
    bit(box(.122,.165,face * 2 + .055), trim, { p: [w-.027,0,0] }),
    bit(box(.223,.165,.05), trim, { p: [w-.078,0,face+.034] }),
    jewel(stone, w-.133, 0, face+.071, .079, .115),
    // Front and back medallions. Keep the central seal legible at bag size.
    jewel(metal, 0, 0, -face, .33, .53),
    rank >= 0 && bit(torusOf(.548,.03,24), trim, { p: [.038,0,face+.016] }),
    at(stamps[seals[n]](rank < 1 ? S.brass : metal, setting), { p: [.038,0,face+.025] }),
    rank >= 1 && lampAt([.05,.02,face+.31], light, .4, .8),
    rank >= 2 && both(() => [
      shape([[.24,h-.14],[.52,h+.042],[.67,h+.22],[.67,h-.063],[.53,h-.16]], metal, face+.04),
      jewel(stone, .575, h-.04, face+.102, .061, .105),
    ]),
    rank === 3 && [
      clock(12, () => jewel(setting, 0, .548, face+.056, .034, .051)),
      both(() => shape([[.56,-.02],[.85,.17],[1.09,.66],[.905,.522],[.942,.792],[.62,.42]], metal, -.04, .138)),
    ],
    fine(() => [
      [-1, 1].map(x => bit(box(.025,h*1.43,.022), trim, { p: [.048+x*(w-.172),0,face+.009] })),
      [-1, 1].map(y => bit(box(w*1.48,.024,.022), trim, { p: [.048,y*(h-.143),face+.009] })),
    ]),
    look({ turn: [16 + n % 4 * 3, -26 - n % 3 * 4, 9 + (n + rank + 1) % 6 * 2], rim: light, fill: .925 }),
  ];
}

const bindings = [S.greenhide, S.redhide, S.plum, S.bluehide, S.blackhide, S.hide, S.ebony];
const clasps = [S.bronze, S.iron, S.copper, S.verdigris];
const gems = [S.amethyst, S.rose, S.aqua, S.emerald, S.amber];
export default Object.fromEntries(Object.values(ITEM_TEMPLATES).filter(t => t.weapon === 'grimoire').map(t => {
  const n = (t.floor - 1) / 2;
  const stone = gems[n % gems.length];
  return [t.id, () => grimoire({ n, rank: -1, base: bindings[n % bindings.length], metal: clasps[n % clasps.length], trim: n % 2 ? S.silver : S.brass, stone, light: stone.tip })];
}));
