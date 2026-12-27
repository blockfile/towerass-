/** Stock is built in local groups, then baked into the room with its furniture. */
import { Prop, greatsword, shade } from '../three/arenaKit.js';
import { box, cone, cyl, ico, octa, taper, torus } from '../three/kit.js';
import { motes } from '../three/sky.js';
import { barrel, crate, crates, planter, sack } from '../three/townFurniture.js';
import { BRASS, DARK, IRON, WOOD, beam, canopy, rail } from '../three/townKit.js';

const sides = [-1, 1];
const half = Math.PI / 2;
const copper = '#c46b40';
const steel = '#abb9d8';

function stand(width, levels) {
  const p = new Prop();
  const h = levels.at(-1);
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const dx = (width / 2 - 0.11) * x;
    p.add(box(0.13, h, 0.13), DARK, { p: [dx, h / 2, z * 0.34] });
    p.add(box(0.18, 0.14, 0.18), BRASS, { p: [dx, 0.09, z * 0.34] });
  }
  for (const y of levels) {
    p.add(box(width, 0.11, 0.9), '#9c603e', { p: [0, y - 0.055, 0] });
    p.add(box(width, 0.045, 0.93), BRASS, { p: [0, y - 0.104, 0] });
  }
  return p;
}

function flasks(p, s, x, y, z, n, step = 0.39) {
  const tints = ['#ff435e', '#5694ff', '#44dfc3', '#ffa226', '#ad70ff'];
  for (let i = 0; i < n; i++) {
    const q = new Prop();
    const tint = tints[i % tints.length];
    q.add(cyl(0.15, 0.103, 0.15, 7), tint, { p: [0, 0.075, 0] });
    q.lit(cyl(0.075, 0.15, 0.114, 7), tint, 0.89, { p: [0, 0.207, 0] });
    q.add(cyl(0.063, 0.075, 0.14, 7), '#ded3ca', { p: [0, 0.33, 0] });
    q.add(cyl(0.079, 0.079, 0.055, 7), BRASS, { p: [0, 0.394, 0] });
    q.add(cyl(0.05, 0.055, 0.065, 7), '#986343', { p: [0, 0.45, 0] });
    q.lit(octa(0.03), '#ffefde', 1.3, { p: [-0.058, 0.185, 0.12], s: [1, 1.9, 0.5] });
    p.merge(q, { at: [x + i * step, y, z + s.range(-0.058, 0.058)], k: s.range(0.79, 1.17) });
  }
}

function buckler(tint) {
  const p = new Prop();
  const tilt = [half - 0.34, 0, 0];
  p.add(cyl(0.53, 0.53, 0.14, 10), BRASS, { p: [0, 0.54, 0], r: tilt });
  p.add(cyl(0.44, 0.44, 0.18, 10), tint, { p: [0, 0.54, 0], r: tilt });
  p.add(ico(0.2), steel, { p: [0, 0.57, 0.09] });
  return p;
}

function helm(tint) {
  const p = new Prop();
  p.add(cyl(0.21, 0.235, 0.33, 8), IRON, { p: [0, 0.18, 0] });
  p.add(cyl(0.16, 0.3, 0.19, 8), tint, { p: [0, 0.39, 0] });
  p.add(cyl(0.305, 0.318, 0.054, 8), BRASS, { p: [0, 0.31, 0] });
  p.add(box(0.064, 0.21, 0.074), BRASS, { p: [0, 0.22, 0.25] });
  for (const sign of sides) p.add(taper(0.13, 0.099, 0.29, 0.32, 0.27), tint, { p: [sign * 0.21, 0.15, 0.036] });
  return p;
}

function market(s) {
  const p = s.all;
  for (const sign of sides) {
    const q = stand(3.32, [0.38, 1.19, 2]);
    for (const y of [0.38, 1.19]) for (let i = 0; i < 4; i++) {
      const at = [(i - 1.5) * 0.73, y, 0.02];
      if (sign < 0) q.merge(crate(s, { goods: s.pick(['#dd4545', '#f4a235', '#a3be56', '#9868b8']), k: 0.67, h: 0.34 }), { at });
      else if (y < 1) q.merge(sack(s, { k: 0.74, tint: s.pick(['#dcc187', '#eee2bb', '#b7845e']) }), { at, ry: s.rand() });
      else {
        q.merge(buckler(i % 2 ? '#a03939' : '#206378'), { at, k: 0.62 });
        q.merge(helm(i % 2 ? '#7c879a' : steel), { at: [at[0], 2, 0], ry: -0.29 });
      }
    }
    if (sign < 0) flasks(q, s, -1.1, 2, 0, 7);
    q.merge(canopy(s, {
      high: { w: 3.52, d: 0, y: 3.66, z: -0.62 },
      low: { w: 3.72, d: 0, y: 3.16, z: 1.12 },
      tints: ['#e89528', '#ffe8b9'], stripe: 0.57, faces: [0], valance: 0.23,
    }));
    for (const x of [-1.64, 1.64]) q.add(box(0.084, 3.24, 0.084), WOOD, { p: [x, 1.62, 0.86] });
    s.put(q, { at: [sign * 4.39, 0, -4.52] });
  }
  s.put(crates(s, { goods: '#d84936' }), { at: [-3.96, 0, -2.04], ry: -0.2 });
  s.put(barrel(s, { open: '#eaa927' }), { at: [-5.59, 0, -1.91] });
  const cloth = stand(2.72, [0.32, 0.83]);
  for (const [j, tint] of ['#d84643', '#3e9ab7', '#73569e', '#e9af42', '#318568'].entries()) {
    const x = (j - 2) * 0.47;
    const h = s.range(0.65, 1.24);
    cloth.add(cyl(0.218, 0.22, h, 9), tint, { p: [x, 0.83 + h / 2, 0] });
    for (const y of [0.25, h - 0.1]) cloth.add(cyl(0.225, 0.225, 0.063, 9), BRASS, { p: [x, y + 0.83, 0] });
    cloth.add(cyl(0.089, 0.089, 0.15), '#dbad76', { p: [x, 0.83 + h, 0] });
  }
  s.put(cloth, { at: [4.32, 0, -1.75], ry: -0.14 });
  // Brass balance and two trays of coins.
  const balance = new Prop();
  balance.add(cyl(0.13, 0.19, 0.09, 8), BRASS, { p: [0, 0.045, 0] });
  balance.add(cyl(0.026, 0.06, 0.89), BRASS, { p: [0, 0.45, 0] });
  balance.add(octa(0.086), '#ffe2a4', { p: [0, 0.95, 0] });
  beam(balance, [-0.4, 0.75, 0], [0.4, 0.85, 0], 0.05, BRASS);
  for (const sign of sides) {
    const x = sign * 0.37;
    const y = 0.33 + sign * 0.05;
    for (const dx of [-0.14, 0.14]) beam(balance, [x + dx, y, 0], [x, y + 0.46, 0], 0.018, BRASS);
    balance.add(cyl(0.18, 0.123, 0.086, 8), '#eaac48', { p: [x, y, 0] });
    if (sign < 0) balance.add(cyl(0.085, 0.085, 0.086, 8), '#fbe595', { p: [x, y + 0.08, 0] });
  }
  p.merge(balance, { at: [-1.29, 0.77, -1.23] });
}

function forge(s) {
  const hearth = new Prop();
  const rock = '#6a5c66';
  hearth.add(box(3.25, 0.52, 1.92), rock, { p: [0, 0.26, 0] });
  hearth.add(box(2.72, 2.6, 0.5), '#281d2c', { p: [0, 1.32, -0.66] });
  for (const sign of sides) for (let i = 0; i < 5; i++) {
    hearth.add(box(i % 2 ? 0.66 : 0.74, 0.405, 1.42), shade(rock, s.range(0.7, 1.4)), { p: [sign * 1.26, 0.73 + i * 0.42, -0.2] });
  }
  hearth.add(taper(1.38, 3.52, 1.48, 0.95, 1.82), IRON, { p: [0, 3.32, -0.21] });
  hearth.add(box(1.44, 1.18, 1), IRON, { p: [0, 4.54, -0.25] });
  hearth.add(box(3.58, 0.19, 1.94), copper, { p: [0, 2.63, -0.2] });
  hearth.lit(box(1.96, 1.62, 0.1), '#ff2e08', 0.58, { p: [0, 1.32, -0.36] });
  hearth.lit(box(2.02, 0.055, 1.13), '#ff5a0c', 2.4, { p: [0, 0.55, 0.25] });
  for (let i = 0; i < 16; i++) {
    const x = s.range(-0.91, 0.91);
    const z = s.range(-0.2, 0.65);
    hearth.add(ico(s.range(0.16, 0.23)), s.pick(['#bd3b20', '#4e2636', DARK]), { p: [x, 0.61, z] });
    if (i % 2) hearth.flame([x, 0.69, z], s.range(0.66, 1.38));
  }
  s.put(hearth, { at: [-4.33, 0, -3.97] });
  s.live(motes({ count: 47, area: [0.85, 0.99, 0.35], center: [-4.33, 1.71, -3.3], color: '#ffaf45', power: 4, size: 0.16, rise: 0.94, sway: 0.2 }));
  const anvil = new Prop();
  anvil.merge(barrel(s, { h: 0.63, r: 0.54 }));
  anvil.add(taper(0.39, 0.94, 0.3, 0.38, 0.66), IRON, { p: [0, 0.75, 0] });
  anvil.add(taper(1.23, 0.4, 0.35, 0.48, 0.4), '#52566a', { p: [0, 1.05, 0] });
  anvil.add(box(1.33, 0.15, 0.53), steel, { p: [0, 1.26, 0] });
  anvil.add(cone(0.21, 0.76, 6), '#797d97', { p: [0.94, 1.17, 0], r: [0, 0, -half] });
  anvil.lit(taper(0.69, 0.8, 0.09, 0.16, 0.2), '#ff6327', 1.24, { p: [0, 1.38, 0], r: [0, 0.25, 0] });
  s.put(anvil, { at: [-4.09, 0, -1.7], ry: -0.4 });
  s.put(barrel(s, { open: 'water' }), { at: [-5.5, 0, -1.45] });
  const rack = stand(3.25, [0.35]);
  for (const x of [-1.49, 1.49]) rack.add(box(0.18, 2.02, 0.25), WOOD, { p: [x, 1.02, -0.23] });
  for (const y of [0.84, 1.86]) rack.add(box(3.1, 0.17, 0.26), WOOD, { p: [0, y, -0.24] });
  for (let i = 0; i < 5; i++) {
    rack.merge(greatsword(s, { tint: i === 2 ? BRASS : steel, l: i === 2 ? 2.63 : 2.04, glow: i === 2 ? '#ff7221' : '#70e5ff' }), { at: [(i - 2) * 0.59, 0.39, i % 2 ? 0 : 0.18] });
  }
  s.put(rack, { at: [4.23, 0, -4.51] });
  const metals = stand(2.68, [0.22, 0.78]);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) {
    const x = (j - 1 + i / 2) * 0.68;
    for (const sign of sides) metals.add(taper(0.52, 0.66, 0.21, 0.3, 0.36), [steel, copper, BRASS][i], { p: [x, 0.89 + 0.22 * i, sign * 0.206] });
  }
  s.put(metals, { at: [4.34, 0, -1.71], ry: -0.22 });
  const hammer = new Prop();
  hammer.add(box(0.93, 0.083, 0.09), WOOD, { p: [0, 0.124, 0] });
  hammer.add(box(0.28, 0.24, 0.48), steel, { p: [-0.31, 0.12, 0] });
  hammer.add(box(0.31, 0.25, 0.18), BRASS, { p: [-0.31, 0.12, 0] });
  s.put(hammer, { at: [-1.17, 0.78, -1.28], ry: -0.6 });
}

function still(s) {
  const pot = new Prop();
  pot.add(cyl(1.08, 1.15, 0.3, 12), IRON, { p: [0, 0.15, 0] });
  pot.lit(cyl(0.85, 0.93, 0.13, 10), '#ff691e', 1.6, { p: [0, 0.34, 0] });
  pot.add(cyl(1.07, 0.61, 0.58, 12), copper, { p: [0, 0.68, 0] });
  pot.add(cyl(0.88, 1.07, 0.49, 12), copper, { p: [0, 1.21, 0] });
  pot.lit(cyl(0.89, 0.89, 0.05, 12), '#26f6ca', 0.82, { p: [0, 1.48, 0] });
  for (const [r, y] of [[1.05, 0.97], [0.93, 1.47]]) pot.add(torus(r, 0.081, 12), BRASS, { p: [0, y, 0], r: [half, 0, 0] });
  for (const sign of sides) pot.add(torus(0.24, 0.056, 8), IRON, { p: [sign, 1.19, 0] });
  rail(pot, [[-1.21, 0, -1.15], [-1.21, 2.47, -1.15], [-0.7, 2.93, -0.91], [0, 2.93, -0.59], [0.25, 2.64, -0.22], [0.25, 2.28, -0.22]], 0.22, copper);
  pot.add(cyl(0.18, 0.23, 0.13), BRASS, { p: [0.25, 2.29, -0.22] });
  pot.lit(cyl(0.021, 0.06, 0.76), '#48ffcd', 1.68, { p: [0.25, 1.86, -0.22] });
  for (let i = 0; i < 9; i++) pot.lit(ico(s.range(0.05, 0.12)), '#8bffe1', 1.32, { p: [s.range(-0.56, 0.56), 1.49, s.range(-0.58, 0.57)] });
  s.put(pot, { at: [-4.12, 0, -3.09] });
  s.live(motes({ count: 32, area: [0.59, 0.78, 0.43], center: [-4.12, 2.23, -3.09], color: '#67ffcf', power: 2.3, size: 0.22, rise: 0.57, sway: 0.18 }));
  const levels = [0.38, 1.1, 1.82, 2.54];
  const bottles = stand(3.28, levels);
  for (const y of levels) flasks(bottles, s, -1.24, y, 0, 7, 0.41);
  s.put(bottles, { at: [4.27, 0, -4.46] });
  for (const sign of sides) {
    s.put(planter(s, { tint: copper }), { at: [sign * 5.38, 0, -1.54], k: 0.77 });
    s.put(planter(s), { at: [sign * 3.8, 0, -1.36], k: 0.58 });
  }
  flasks(s.all, s, -1.72, 0.77, -1.23, 3);
}

export function furnish(s, place) {
  ({ market, forge, still })[place](s);
  for (const sign of sides) {
    const x = sign * 5.48;
    const goods = place === 'forge' ? '#505469' : place === 'market' ? '#e59e44' : '#7a9a52';
    s.put(barrel(s, { open: goods }), { at: [x, 0, -0.12] });
    s.put(barrel(s, { h: 0.87, open: sign > 0 ? 'water' : undefined }), { at: [x - sign * 0.16, 0, 0.77] });
    s.put(crate(s, { goods }), { at: [x + sign * 0.21, 0, 1.59], ry: -sign * 0.21 });
    if (place === 'forge') {
      const shields = new Prop();
      for (const side of sides) shields.merge(buckler(side === sign ? IRON : '#973838'), { at: [side * 0.46, 0, side * 0.13] });
      s.put(shields, { at: [x, 0, 2.97], ry: -sign * 0.7 });
    } else s.put(planter(s, { tint: copper }), { at: [x, 0, 2.94], k: 0.89 });
    s.put(crates(s, { goods: place === 'market' }), { at: [sign * 4.59, 0, 4.39], k: 0.63, ry: sign * 0.19 });
  }
}
