import { box, cyl, octa, taper, torus } from './kit.js';

const flat = [Math.PI / 2, 0, 0];
const brass = '#cd8642', light = '#ffdf82';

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
