import {
  Prop, TAU, arch, banner, crystal, greatsword, mix, obelisk, ribs, shade, skull, statue, throne, tree,
} from './arenaKit.js';
import { box, cyl, ico, octa, taper, torus } from './kit.js';

// Art direction follows the numbered sites in atlasData. A floor's motif is
// also repeated as a smaller silhouette near its optional approach.
const motifs = [
  'gate pool banner cairn lamp spindle cairn moon ship tree',
  'cairn ribs kite scales ribs sun gate banner pipes ribs',
  'gate lamp pipes ship press shell harp tree arc ribs',
  'crystal gate ship mirror ribs cairn spindle harp crystal dial',
  'dial sun star throne crane forge book chain perch throne',
  'banner book gate table press blades tree throne crane forge',
  'ship wheels book perch lamp crystal banner skull bust gate',
  'book book vault gate throne chain table wheels pool star',
  'forge bell tree blades crane star book wheels moon scales',
  'eclipse crane pipes gate mirror lamp book tree cairn',
].join(' ').split(' ');

const flat = [Math.PI / 2, 0, 0];
const sides = [-1, 1];

function axle(p, { trim, lamp, cloth }, y, r, n) {
  p.add(torus(r, .14, n), trim, { p: [0, y, 0] });
  p.add(cyl(.44, .44, .51, 8), cloth, { p: [0, y, 0], r: flat });
  p.lit(octa(.22), lamp, 1.45, { p: [0, y, .34] });
  for (let i = 0; i < n; i++) {
    const a = i * TAU / n, x = Math.sin(a), h = Math.cos(a);
    p.add(box(.36, .41, .39), trim, { p: [x * r, y + h * r, 0], r: [0, 0, -a] });
    if (i % 2 === 0) p.add(box(.13, r, .19), trim, { p: [.5 * r * x, y + h * r * .5, 0], r: [0, 0, -a] });
  }
}

// A separate rigid subassembly gives the spindle, stamp and lens motion
// without requiring a skeleton or per-part draw calls.
export function signature(s, id, look, realm) {
  const motif = motifs[id - 1];
  const { trim, lamp, cloth } = realm;
  const { wall, stone, accent } = look;
  const p = new Prop(), moving = new Prop();
  const post = (x, h, size = .36) => {
    p.add(taper(size, size * 1.65, h, size, size * 1.63), wall, { p: [x, h / 2, 0] });
    for (const y of [.28, h - .24]) p.add(box(size * 1.85, .2, size * 1.81), trim, { p: [x, y, 0] });
    p.lit(octa(size * .6), lamp, 1.21, { p: [x, h + .15, 0], s: [1, 1.8, 1] });
  };
  let animate;
  switch (motif) {
    case 'spindle': {
      for (const x of [-1.8, 1.8]) post(x, 4.65);
      const silk = id === 6 ? '#a5fff1' : '#ffccff';
      moving.add(cyl(.26, .26, 5.4, 7), trim, { p: [0, 2.7, 0] });
      for (const k of sides) {
        moving.add(cyl(1.12, 1.12, .26, 10), trim, { p: [0, 2.7 + k * 1.6, 0] });
        moving.add(cyl(k === 1 ? .85 : .49, k === 1 ? .49 : .85, 1.48, 10), '#468b95', { p: [0, 2.7 + k * .74, 0] });
        for (let i = 0; i < 5; i++) {
          moving.lit(torus(.52 + i * .079, .041, 10), silk, 1.05, { p: [0, 2.7 + k * i * .31, 0], r: [Math.PI / 2 + .13, 0, 0] });
          const h = .93 + i * .87, dy = (h - 2.7) * .8;
          p.lit(box(Math.hypot(1.7, dy), .044, .04), silk, .95, { p: [k * .91, h - dy / 2, .1], r: [0, 0, Math.atan2(dy, k * 1.7)] });
        }
      }
      moving.lit(octa(.52), silk, 1.6, { p: [0, 5.41, 0], s: [1, 1.76, 1] });
      animate = (o, t) => { o.rotation.y = t * .75; };
      break;
    }
    case 'press': {
      for (const x of [-1.64, 1.64]) post(x, 4.88, .59);
      p.add(box(3.92, .51, 1.32), trim, { p: [0, 4.5, 0] });
      p.add(taper(2.25, 2.93, 1.2, 1.88, 2.35), stone, { p: [0, .6, 0] });
      p.add(cyl(.85, .87, .19, 12), '#ffca44', { p: [0, 1.25, 0] });
      axle(p, realm, 4.52, 1.27, 12);
      moving.add(cyl(.52, .52, 2.4, 8), '#785743', { p: [0, 1.35, 0] });
      moving.add(taper(1.58, 2.13, .73, 1.29, 1.74), '#7f5c40', { p: [0, .42, 0] });
      moving.lit(box(2.17, .12, 1.77), '#ffbb47', 1.5);
      animate = (o, t) => { o.position.y = 1.31 + 1.86 * (1 - Math.pow(.5 + .5 * Math.cos(t * 2.6), 11)); };
      break;
    }
    case 'eclipse': case 'sun': case 'moon': case 'mirror': case 'dial': case 'star': {
      const dark = motif === 'eclipse';
      const glow = dark ? '#ffc45b' : lamp;
      for (const x of [-1.39, 1.39]) post(x, 2.5);
      p.add(cyl(1.55, 1.6, .34, 18), dark ? '#100d21' : cloth, { p: [0, 3, 0], r: flat });
      p.lit(torus(1.55, .12, 24), glow, 1.54, { p: [0, 3, .2] });
      p.add(torus(2.11, .058, 20), trim, { p: [0, 3, .19] });
      if (motif === 'moon') p.lit(torus(1.23, .24, 16, Math.PI), '#fffbc2', 1.32, { p: [0, 3, .18], r: [0, 0, 1.98] });
      else if (motif === 'mirror') p.add(ico(1.37, 1), '#b9e9ff', { p: [0, 3, .19], s: [1, 1, .16] });
      else if (motif === 'dial') p.add(taper(.03, .35, 1.73, .1, .21), trim, { p: [.46, 3.5, .33], r: [0, 0, -.65] });
      else if (!dark) p.lit(octa(1.13), glow, 1.49, { p: [0, 3, .23], s: [.63, 1, .46] });
      const rays = motif === 'star' ? 5 : dark ? 16 : 12;
      for (let i = 0; i < rays; i++) {
        const a = i * TAU / rays;
        moving.lit(octa(.17), glow, i % 2 ? 1.05 : 1.65, {
          p: [Math.sin(a) * 2, Math.cos(a) * 2, .27], r: [0, 0, -a], s: [1, i % 2 ? 1.4 : 3.2, 1],
        });
      }
      if (dark) moving.lit(torus(1.29, .055, 22, 3.72), '#ff743f', 1.58, { p: [0, 0, .24] });
      animate = (o, t) => { o.position.y = 3; o.rotation.z = t * (dark ? .38 : .12); };
      break;
    }
    case 'tree':
      p.merge(tree(s, { h: 4.6, r: .54, bark: wall, clump: 1.33, branches: 4, roots: 4, leaf: [cloth, realm.glint, mix(lamp, stone, .5)] }));
      break;
    case 'ribs':
      p.merge(ribs(s, { w: 3.7, h: 4.7, n: 5, step: .71, tint: '#e6cbad', broken: id === 15 ? 0 : .22 }));
      break;
    case 'crystal': case 'shell':
      p.merge(crystal(s, { n: 7, r: .66, spread: 1.41, h: 5.26, tint: motif === 'shell' ? '#eb8cb5' : accent, tip: lamp, glow: .52 }));
      break;
    case 'wheels': case 'pool': case 'arc':
      for (const x of [-1.3, 1.3]) post(x, 2.51);
      axle(moving, realm, 0, 1.85, 12);
      animate = (o, t) => { o.position.y = 2.37; o.rotation.z = t * (motif === 'arc' ? .88 : -.31); };
      break;
    case 'blades':
      for (const k of [-1, 0, 1]) p.merge(greatsword(s, { tint: accent, edge: trim, glow: lamp, l: 4.73 }), { at: [k * .58, 0, 0], rz: -k * .33 });
      break;
    case 'bust': case 'skull':
      if (motif === 'skull') p.merge(skull(s, { tint: accent, eyes: lamp }), { at: [0, 2.5, 0], k: 1.58 });
      else p.merge(statue(s, { tint: stone, eyes: lamp, accent: trim, crown: true }));
      break;
    case 'banner': case 'kite': case 'ship': {
      const ship = motif === 'ship';
      if (ship) p.add(taper(4.5, 2.8, 1.16, 2.54, 1.44), '#583434', { p: [0, .58, 0] });
      post(0, 5.2);
      p.merge(banner(s, { w: ship ? 2.87 : 2.12, h: 3.22, tint: cloth, emblem: lamp, bar: trim }), { at: [0, 4.94, .47] });
      for (const k of sides) if (!ship) post(k * 1.72, 2.4);
      break;
    }
    case 'throne': p.merge(throne(s, { tint: wall, seat: cloth, accent: trim, h: 4.96 })); break;
    case 'forge': case 'lamp':
      p.merge(obelisk(s, { tint: stone, h: 2.71, glow: lamp }));
      p.add(cyl(1.39, .74, 1.14, 9), trim, { p: [0, 3.2, 0] });
      p.flame([0, 3.81, 0], 2.22);
      break;
    case 'book': case 'table':
      p.add(taper(2.57, 3.19, 1.6, 1.27, 1.73), wall, { p: [0, .8, 0] });
      for (const k of sides) {
        p.add(box(1.93, .26, 2.68), cloth, { p: [k * .95, 2.68, 0], r: [1.08, 0, k * .18] });
        p.add(box(1.81, .4, 2.53), '#ffebbf', { p: [k * .87, 2.72, .17], r: [1.08, 0, k * .18] });
        for (let i = 0; i < 5; i++) p.add(box(1.05, .052, .055), trim, { p: [k * .84, 2.31 + i * .23, .64 - i * .124] });
      }
      break;
    case 'cairn':
      for (let i = 0; i < 6; i++) p.add(ico(1.52 - i * .17), shade(stone, .83 + .1 * i), { p: [i * -.22, .48 + .69 * i, 0], s: [1.1, .46, 1], r: [0, .72 * i, .17] });
      break;
    case 'harp': case 'pipes': case 'perch':
      for (let i = -3; i < 4; i++) {
        const h = 5.4 - Math.abs(i) * .93;
        p.add(cyl(.23, .27, h, 8), trim, { p: [.54 * i, h / 2, 0] });
        p.lit(cyl(.25, .28, .15, 8), lamp, 1.4, { p: [.54 * i, h, 0] });
      }
      break;
    case 'crane': case 'scales': case 'chain':
      post(0, 5.47, .53);
      p.add(box(4.55, .21, .35), trim, { p: [0, 4.86, 0] });
      for (const k of sides) {
        for (let i = 0; i < 7; i++) p.add(torus(.15, .054, 6), trim, { p: [k * 1.71, 4.72 - i * .36, 0], s: [1, 1.55, 1], r: [0, i % 2 ? 1.08 : 0, 0] });
        p.add(cyl(.7, .32, .47, 8), stone, { p: [k * 1.71, 2.03, 0] });
        p.lit(octa(.35), lamp, 1.45, { p: [k * 1.71, 2.48, 0] });
      }
      break;
    case 'bell': case 'gate': case 'vault':
      p.merge(arch(s, { w: 2.83, h: 2.64, depth: 1.25, pier: .77, tint: stone, trim }));
      if (motif === 'bell') {
        p.add(cyl(.47, 1.28, 1.84, 9), trim, { p: [0, 2.63, 0] });
        p.lit(octa(.3), lamp, 1.3, { p: [0, 1.57, 0] });
      } else {
        for (let i = -2; i <= 2; i++) p.add(taper(.16, .024, 3.28, .17, .14), trim, { p: [.53 * i, i ? 2.07 : 2.75, 0] });
        if (motif === 'vault') axle(p, realm, 1.46, .92, 8);
      }
      break;
  }
  return { p, moving, animate };
}
