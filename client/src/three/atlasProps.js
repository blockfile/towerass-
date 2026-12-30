import { TAU } from './arenaKit.js';
import { box, cyl, octa, taper, torus } from './kit.js';

const flat = [Math.PI / 2, 0, 0];
const iron = '#332d42', brass = '#cd8642', light = '#ffdf82';
const colors = {
  press: '#ffb43a', spike: '#ffbcae', web: '#a7fff2', eclipse: '#ffaf56',
  frost: '#a2e6ff', fire: '#ff672e', tide: '#52cffa', arc: '#c885ff',
};

// Trap pieces occupy a unit radius. The marker sets their width from the
// authoritative damage area. Only the moving pieces rise during a strike.
function mechanism(type, base, moving) {
  const glow = colors[type] ?? light;
  const n = type === 'press' ? 4 : type === 'frost' ? 6 : 8;
  if (type === 'press') {
    base.add(box(1.38, .09, 1.38), iron, { p: [0, -.022, 0] });
    base.add(cyl(.47, .51, .045, 12), brass, { p: [0, .038, 0] });
    base.lit(octa(.34), glow, 1.18, { p: [0, .059, 0], s: [.69, .054, 1] });
    for (const x of [-.59, .59]) {
      base.add(box(.143, .11, 1.36), brass, { p: [x, .065, 0] });
      for (const z of [-.51, .51]) {
        base.add(box(.22, .36, .23), iron, { p: [x, .19, z] });
        moving.add(taper(.24, .32, .28, .24, .32), brass, { p: [x, .27, z] });
        moving.lit(box(.31, .052, .31), glow, 1.28, { p: [x, .13, z] });
      }
    }
    for (const z of [-.51, .51]) moving.add(box(1.13, .16, .088), iron, { p: [0, .33, z] });
    return;
  }
  base.add(torus(.75, .041, n), iron, { p: [0, .024, 0], r: flat });
  for (let i = 0; i < n; i++) {
    const a = TAU * i / n, x = Math.sin(a), z = Math.cos(a);
    base.add(cyl(.105, .13, .135, 5), iron, { p: [x * .76, .05, z * .76] });
    base.lit(octa(.053), glow, 1.3, { p: [x * .76, .126, z * .76] });
    if (type === 'web') {
      moving.lit(box(.017, .029, .96), glow, 1.36, { p: [x * .37, .42, z * .37], r: [.68, a, 0, 'YXZ'] });
    } else if (type === 'eclipse' || type === 'tide') {
      moving.lit(octa(.087), glow, 1.38, { p: [x * .54, .44, z * .54], r: [.51 * z, 0, -.51 * x], s: [1, 3.2, 1] });
    } else if (type === 'arc') {
      moving.lit(box(.042, .49, .038), glow, 1.64, { p: [.63 * x, .31, .63 * z], r: [-.51 * z, 0, .51 * x] });
      moving.lit(box(.047, .52, .045), '#ffc4ff', 1.61, { p: [.6 * x, .71, .6 * z], r: [.46 * z, 0, -.46 * x] });
    } else {
      const r = i % 2 === 0 ? .27 : .61;
      const pos = { p: [r * x, .52, r * z], s: [1, i % 2 ? .92 : 1.15, 1] };
      if (type === 'spike') moving.add(cyl(.007, .115, .9, 4), '#cbbfba', pos);
      else moving.lit(octa(.146), i % 2 ? glow : type === 'fire' ? light : '#d1ffff', 1.13, { ...pos, s: [1, i % 2 ? 3.25 : 4.18, 1] });
    }
  }
  if (type === 'web') {
    for (let i = 1; i < 4; i++) moving.lit(torus(.19 * i, .012, n), glow, 1.13, { p: [0, .77 - .16 * i, 0], r: flat });
  } else if (type === 'eclipse' || type === 'tide') {
    if (type === 'eclipse') base.add(cyl(.49, .49, .103, 16), '#160a2d', { p: [0, .008, 0] });
    moving.lit(torus(.47, .038, 16), glow, 1.38, { p: [0, .66, 0], r: flat });
  }
}

// The broken amethyst seal leaves gaps for attack telegraphs. The crest
// follows the creature, with a pair of hovering relics flanking its body.
function regalia(body, crest, theme) {
  const violet = '#bc7aff', dark = '#372254', gold = '#ffd27c';
  const accent = ({ web: '#94ffe0', mint: gold, lens: '#ff985c' })[theme] ?? '#f7bdff';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    body.lit(torus(1, .036, 8, 1.12), violet, 1.3, { p: [0, .049, 0], r: [Math.PI / 2, 0, a + .22] });
    body.lit(octa(.12), accent, 1.25, { p: [Math.sin(a), .07, Math.cos(a)], s: [.81, .31, 1.54], r: [0, a, 0] });
  }
  crest.add(cyl(.32, .26, .15, 7), dark);
  crest.lit(torus(.31, .035, 7), gold, 1.29, { r: flat });
  for (const k of [-1, 0, 1]) {
    const pose = { p: [k * .27, .174, .12], r: [0, 0, -.42 * k] };
    crest.add(octa(.147), brass, { ...pose, s: [1, k ? 1.43 : 2.19, 1] });
    crest.lit(octa(.102), k ? violet : accent, 1.54, { ...pose, p: [k * .27, .213, .194], s: [1, k ? 1.41 : 2.23, 1] });
  }
  for (const k of [-1, 1]) {
    const x = k * 1.18;
    crest.add(octa(.24), dark, { p: [x, -.52, -.31], s: [1, 2.31, .84], r: [0, 0, -.27 * k] });
    crest.lit(octa(.111), violet, 1.33, { p: [x, -.52, -.16], s: [1, 3.58, .86], r: [0, 0, -.27 * k] });
    if (theme === 'web') {
      for (let j = 0; j < 3; j++) crest.lit(octa(.07), accent, 1.18, {
        p: [x + k * (.15 + j * .088), -.32 - j * .18, -.31],
        s: [1, 4.54 - j * .65, 1], r: [0, 0, -k * (.58 + j * .37)],
      });
    } else if (theme === 'mint') {
      crest.add(taper(.47, .24, .47, .43, .26), brass, { p: [x, -.4, -.32] });
      crest.lit(box(.48, .064, .47), accent, 1.31, { p: [x, -.18, -.32] });
    } else if (theme === 'lens') {
      crest.add(cyl(.207, .207, .08, 12), '#170d2f', { p: [x, -.43, -.09], r: flat });
      crest.lit(torus(.21, .033, 12), accent, 1.36, { p: [x, -.43, -.045] });
    } else {
      crest.lit(torus(.24, .031, 4), accent, 1.23, { p: [x, -.43, -.31], r: [Math.PI / 2, 0, -.27 * k, 'ZXY'] });
    }
  }
}

export function atlasProp(kind, body, floating) {
  if (kind.startsWith('trap:')) return mechanism(kind.slice(5), body, floating);
  if (kind.startsWith('atlasMini:')) return regalia(body, floating, kind.slice(10));
  if (kind === 'atlasExit') {
    for (const z of [-.54, 0, .54]) for (const side of [-1, 1]) {
      floating.lit(box(.68, .04, .107), '#78ffdb', 1.3, { p: [side * .285, .15, z], r: [0, -.53 * side, 0] });
    }
    return;
  }
  floating.lit(torus(.19, .047, 4), '#ffbf63', 1.47);
  floating.lit(octa(.075), light, 1.38);
}
