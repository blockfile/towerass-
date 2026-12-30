/** What lives in the first halls of the tower: vermin, and things somebody left behind. */
import * as THREE from 'three';
import { box, cone, cyl, ico, lerp, octa, part, plate, solidMaterial, taper, torus } from '../foes/forms.js';
import { chain, dress, ellipse, grade, limb, lookFrom, mirror, rough, swing, tones, tremble } from './common.js';
import { FLAT, SIDES, TAU, TINY, along, bendAt, coat, disc, footfall, gesture, hull, lantern, lit, puppet, turned } from './rig.js';

export function rat({ palette, adorn } = {}) {
  const solid = solidMaterial();
  const { fur, back, pale, skin, tooth, brass, light } = tones(palette, {
    fur: ['#a07f63', 'main'], back: ['#5f4648', 'dark'], pale: ['#dcc4a0', 'accent'], skin: ['#e09a90', 'accent', 0.85], tooth: ['#fbf1d6'], brass: ['#e0ac48', 'glow', 0.8], light: ['#ffc24a', 'glow'],
  });
  const glow = lantern(2);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const hips = joint(null, 0, 0.4, -0.2);
  const chest = joint(hips, 0, 0.02, 0.36);
  const head = joint(chest, 0, 0.07, 0.24);
  const jaw = joint(head, 0, -0.06, 0.1);
  const pelt = coat(pale, fur, back, -0.2, 0.3);
  soft(hips, [part(rough(hull([[-0.4, -0.05, 0], [-0.34, -0.04, 0.16, 0.16], [-0.18, 0.02, 0.265, 0.26], [0.02, 0.06, 0.28, 0.275], [0.2, 0.05, 0.235, 0.24], [0.38, 0.05, 0.2, 0.2], [0.52, 0.08, 0.13, 0.14], [0.6, 0.09, 0]], 8, 0.9), 0.012, 3), pelt, { ao: 0.1 })], along(2, [hips, chest], [0.02, 0.34]));
  put(head, [
    part(rough(hull([[-0.18, 0.04, 0], [-0.12, 0.05, 0.15, 0.15], [0, 0.05, 0.2, 0.18], [0.12, 0.015, 0.155, 0.135], [0.25, -0.02, 0.09, 0.08], [0.35, -0.035, 0.05, 0.045], [0.37, -0.035, 0]], 8), 0.008, 4), coat(pale, fur, back, -0.1, 0.2), { ao: 0.08 }),
    part(ico(0.05), skin, { p: [0, -0.015, 0.375], ao: 0 }),
    part(taper(0.075, 0.06, 0.1, 0.02, 0.02), tooth, { p: [0, -0.12, 0.315], r: [0.12, 0, 0], ao: 0, vary: 0.02 }),
    ...SIDES.flatMap((s) => [
      part(cone(0.07, 0.22, 4), pale, { p: [s * 0.17, -0.03, 0.0], r: [-1.9, 0, -s * 0.6] }),
      ...[0.25, -0.2].map((a) => limb([s * 0.05, -0.04, 0.3], [s * 0.3, -0.04 + a * 0.4, 0.27], 0.007, 0.003, pale, { seg: 3, ao: 0 })),
    ]),
  ]);
  put(head, SIDES.map((s) => lit(octa(0.036), light, { p: [s * 0.115, 0.085, 0.135], s: [0.8, 1, 1] })), glow);
  put(jaw, [part(hull([[-0.06, 0, 0], [-0.02, -0.01, 0.075, 0.03], [0.14, -0.01, 0.045, 0.025], [0.2, 0, 0]], 6), pale), part(box(0.05, 0.05, 0.015), tooth, { p: [0, 0.03, 0.15], ao: 0 })]);
  // One ear has been bitten
  const ears = SIDES.map((s) => {
    const j = joint(head, s * 0.13, 0.16, -0.03);
    const rim = (r) => disc(r, 9).map(([x, y], i) => (s > 0 && i === 2 ? [x * 0.45, y * 0.45] : [x, y]));
    put(j, [part(plate(rim(0.17), 0.035), fur, { p: [s * 0.07, 0.11, 0], r: [-0.1, s * 0.35, 0], ao: 0.1 }), part(plate(rim(0.115), 0.02), skin, { p: [s * 0.072, 0.1, 0.022], r: [-0.1, s * 0.35, 0], ao: 0.1 })]);
    return { s, j };
  });
  const tail = [];
  for (let i = 0; i < 4; i++) tail.push(joint(tail[i - 1] ?? hips, 0, i ? 0 : -0.04, i ? -0.27 : -0.32));
  soft(tail[0], [part(hull([[0.08, 0, 0], [0.04, 0, 0.07, 0.07], [-0.2, 0, 0.055, 0.055], [-0.45, 0, 0.044, 0.044], [-0.7, 0, 0.033, 0.033], [-0.95, 0, 0.022, 0.022], [-1.12, 0, 0]], 5), skin, { ao: 0.1 })], along(2, tail, [-0.1, -0.38, -0.65, -0.95]));
  put(tail[2], [part(torus(0.055, 0.02, 7), brass, { p: [0, 0, -0.08] })]);
  const feet = SIDES.flatMap((s) => [1, -1].map((f) => {
    const front = f > 0;
    const [x, z] = front ? [s * 0.16, 0.24] : [s * 0.21, -0.24];
    const j = joint(null, x, 0, z);
    put(j, [part(taper(0.08, 0.12, 0.06, front ? 0.12 : 0.18, front ? 0.17 : 0.25, -0.03), skin, { p: [0, 0.03, front ? 0.03 : 0.05] }), ...[-0.035, 0.035].map((d) => part(cone(0.02, 0.08, 3), tooth, { p: [d, 0.025, front ? 0.14 : 0.2], r: [1.6, 0, 0], ao: 0 }))]);
    if (front) span(chest, [s * 0.13, -0.1, 0.04], j, [0, 0.05, 0], 0.075, 0.035, fur);
    else {
      put(hips, [part(rough(ico(0.17), 0.012, 9 + s), fur, { p: [s * 0.17, -0.08, -0.05], s: [0.7, 1, 1.15] })]);
      span(hips, [s * 0.2, -0.14, -0.08], j, [0, 0.05, -0.02], 0.07, 0.035, fur);
    }
    return { j, s, front, x, z, at: (front ? 0 : 0.5) + (s > 0 ? 0.12 : 0) };
  }));
  finish(2.2);
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.2, 0], r: 0.13 }, back: { j: chest, p: [0, 0.2, -0.1], size: 0.6 },
    spine: { j: hips, pts: [[0, 0.3, 0.12, -0.4, 0, 0.6], [0, 0.28, -0.1, -0.7, 0, 0.6], [0, 0.18, -0.28, -1.1, 0, 0.5]] }, waist: { j: hips, p: [0, 0.02, 0.05], r: [0.31, 0.3], hang: 0.3 },
  }, lookFrom(palette, { metal: brass, cloth: skin, dark: back, glow: light }), solid);

  return {
    object, materials: [solid], height: 0.95, radius: 0.5,
    animate(pose) {
      const { time, attack, leap, cast, guard, hit, death, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const go = walk * live;
      const turns = stride / 1.2;
      const bound = Math.sin(turns * TAU) * go;
      const calm = live * (1 - go) * (1 - Math.max(wind, strike));
      const sniff = Math.max(0, Math.sin(time * 1.3)) * Math.sin(time * 19) * calm;
      // To bite it sits up and shows its teeth; to pounce it goes flat and wiggles.
      const rear = leap ? cast * 0.6 : Math.max(wind, cast * 0.6);
      const crouch = leap ? wind : guard;
      const flight = leap ? strike : 0;
      worn(pose);
      glow.level(live * (1 + wind * 0.8));
      hips.position.set(tremble(time, wind), lerp(0.4 + Math.sin(time * 5) * 0.008 * calm + Math.abs(bound) * 0.06 - crouch * 0.14 - rear * 0.05, 0.27, death), -0.2 - wind * 0.1 + strike * 0.14 - hit * 0.12);
      hips.rotation.set(-rear * 0.95 + crouch * 0.1 - flight * 0.25 + (strike - flight) * 0.12 - hit * 0.35 + bound * 0.16, 0, death * 3 + crouch * Math.sin(time * 22) * 0.12 * wind);
      chest.rotation.set(-rear * 0.1 + crouch * 0.22 + strike * 0.12 - bound * 0.26, Math.sin(time * 0.9) * 0.08 * calm, 0);
      head.rotation.set(-0.06 + rear * 0.85 - crouch * 0.3 + (strike - flight) * 0.35 - hit * 0.4 + sniff * 0.07 + bound * 0.12, Math.sin(time * 0.9 + 0.8) * 0.22 * calm, death * 0.3);
      jaw.rotation.x = 0.04 + wind * 0.75 + cast * 0.6 + strike * (0.25 + Math.sin(time * 40) * 0.25) + hit * 0.4 + death * 0.4;
      for (const { s, j } of ears) j.rotation.set(-crouch * 0.9 - hit * 0.9 - flight * 0.8 - go * 0.25 - death * 0.5, 0, s * (-crouch * 0.25 + Math.max(0, Math.sin(time * 2.3 + s) - 0.93) * 5 * calm));
      for (const { j, s, front, x, z, at } of feet) {
        const [ahead, lift] = footfall(turns + at, 0.6, 0.5);
        const y = lift * 0.13 * go + (front ? rear * 0.44 + flight * 0.3 : flight * 0.22);
        j.position.set(lerp(x * (1 - (front ? rear * 0.35 : 0)), -x * 0.75, death), lerp(y, 0.5 + (front ? 0.04 : 0), death), z + ahead * go * live + (front ? rear * 0.02 + crouch * 0.05 + strike * 0.16 + flight * 0.2 : -flight * 0.4 - crouch * 0.04) - hit * 0.08);
        j.rotation.set((front ? rear * 0.9 : flight * 1.2) + lift * 0.5 * go, 0, death * Math.PI + (front ? 0 : s * -0.1));
      }
      tail.forEach((t, i) => t.rotation.set((i ? 0.22 : 0.05) + rear * (i ? 0.02 : 0.6) + crouch * (i ? 0.3 : 0.2) - flight * 0.15 - go * 0.12 - death * 0.12, Math.sin(time * (2 + wind * 7) - i * 0.9 + turns * 3) * (0.2 + wind * 0.2) * live + death * 0.35, 0));
    },
  };
}

export function candle({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.6 });
  const { wax, waxLow, pool, tin, tinDark, wick, eye, cold, mid, tip } = tones(palette, {
    wax: ['#f0e2c6', 'accent', 1.05], waxLow: ['#cfb596', 'main'], pool: ['#d9c6b4', 'accent', 0.85], tin: ['#8f93a8', 'main', 0.85], tinDark: ['#4c4a60', 'dark'], wick: ['#2b2230'], eye: ['#2a1c30', 'dark', 0.4],
    cold: ['#1a3cff', 'glow', 0.4], mid: ['#3fa8ff', 'glow', 0.9], tip: ['#a8ecff', 'glow', 1.35],
  });
  const glow = lantern(1.45);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const body = joint(null, 0, 0.27, 0);
  const top = joint(body, 0, 0.42, 0);
  const dish = joint(body, 0, -0.03, 0);
  const melt = grade(waxLow, wax, -0.05, 0.6);
  // A column of wax that bends in the middle, with the pool it cries from
  const drip = (a, y, len, r) => part(turned([[-len, 0], [-len + r * 0.7, r], [-len * 0.45, r * 0.62], [0, r * 0.9], [r * 0.6, 0]], 5), melt, { p: [Math.sin(a) * 0.2, y, Math.cos(a) * 0.2], ao: 0 });
  soft(body, [
    part(rough(turned([[-0.02, 0], [-0.02, 0.24], [0.06, 0.215], [0.26, 0.195], [0.46, 0.2], [0.6, 0.215], [0.66, 0.19], [0.63, 0.13], [0.58, 0]], 9), 0.01, 5), melt, { ao: 0.05 }),
    drip(0.75, 0.62, 0.34, 0.05), drip(2.3, 0.6, 0.46, 0.055), drip(3.6, 0.62, 0.3, 0.05), drip(4.7, 0.6, 0.42, 0.05), drip(5.75, 0.62, 0.2, 0.045),
  ], along(1, [body, top], [0.1, 0.5]));
  put(top, [part(cyl(0.12, 0.12, 0.02, 8), pool, { p: [0, 0.18, 0], ao: 0 }), limb([0, 0.16, 0], [0.015, 0.28, 0], 0.018, 0.014, wick, { seg: 4 })]);
  // Face: a tired one
  const face = joint(top, 0, -0.02, 0.19);
  put(face, SIDES.flatMap((s) => [
    part(plate(disc(0.062, 8, 1.3), 0.03), eye, { p: [s * 0.085, 0.04, 0], r: [0, s * 0.4, 0], ao: 0 }),
    part(taper(0.1, 0.12, 0.035, 0.05, 0.05), wax, { p: [s * 0.09, 0.125, 0.0], r: [0.25, s * 0.4, -s * 0.38], ao: 0 }),
  ]));
  put(face, SIDES.map((s) => lit(octa(0.026), mid, { p: [s * 0.088, 0.03, 0.022] })), glow);
  const mouth = joint(face, 0, -0.1, 0.0);
  put(mouth, [part(plate(disc(0.045, 7), 0.03), eye, { ao: 0 })]);
  put(dish, [
    part(turned([[-0.04, 0], [-0.04, 0.2], [0.0, 0.36], [0.07, 0.43], [0.085, 0.42], [0.03, 0.34], [0.0, 0.2], [0.0, 0]], 12), grade(tinDark, tin, -0.05, 0.08), { ao: 0 }),
    part(torus(0.1, 0.03, 8), tin, { p: [0, 0.08, -0.52], r: [0, Math.PI / 2, 0] }),
    part(taper(0.12, 0.08, 0.03, 0.18, 0.12), tin, { p: [0, 0.18, -0.46], r: [-0.25, 0, 0] }),
  ]);
  const arms = SIDES.map((s) => {
    const j = joint(top, s * 0.19, -0.06, 0.03);
    put(j, [part(turned([[-0.26, 0], [-0.23, 0.05], [-0.13, 0.034], [0, 0.05], [0.04, 0]], 6), melt, { ao: 0 })]);
    return { s, j };
  });
  const feet = SIDES.map((s) => {
    const j = joint(null, s * 0.13, 0, 0.02);
    put(j, [part(rough(turned([[0, 0], [0, 0.11], [0.06, 0.095], [0.1, 0.05], [0.12, 0]], 7), 0.006, 20 + s), waxLow, { p: [0, 0, 0.03], s: [0.95, 1, 1.35] })]);
    span(body, [s * 0.11, 0, 0], j, [0, 0.07, 0], 0.07, 0.055, waxLow);
    return { s, j };
  });
  const flame = joint(top, 0, 0.22, 0);
  const lick = joint(flame, 0, 0.22, 0);
  soft(flame, [lit(turned([[0, 0], [0.05, 0.09], [0.14, 0.135], [0.26, 0.105], [0.4, 0.05], [0.54, 0]], 7), coat(cold, mid, tip, 0.02, 0.42))], along(1, [flame, lick], [0.1, 0.4]), glow);
  finish(2, 1.12);
  const worn = dress(adorn, {
    head: { j: top, p: [0, 0.16, 0], r: 0.22 }, back: { j: body, p: [0, 0.35, -0.18], size: 0.6 },
    spine: { j: body, pts: [[0, 0.5, -0.2, -0.9, 0, 0.5], [0, 0.3, -0.2, -1.2, 0, 0.5]] }, waist: { j: body, p: [0, 0.2, 0], r: [0.23, 0.23], hang: 0.3 },
  }, lookFrom(palette, { metal: tin, cloth: waxLow, dark: tinDark, glow: mid }), solid);

  return {
    object, materials: [solid], height: 1.55, radius: 0.46,
    throws: { tint: '#58b4ff', spark: '#c4f0ff', size: 1.05, trail: 1.1, mouth: [1.2, 0.45], lands: 'spores' },
    animate(pose) {
      const { time, attack, heavy, leap, cast, guard, hit, death, past = 0, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { draw, loose } = gesture(cast, past);
      const live = 1 - death;
      const go = walk * live;
      const turns = stride / 0.8;
      const rock = Math.sin(turns * TAU) * go;
      const bob = Math.sin(time * 2.2) * live * (1 - go);
      // Spent after a throw, the flame needs a moment to come back.
      const spent = cast > 0 ? Math.max(loose, past > 0 ? 1 - past : 0) : 0;
      const squash = 1 + bob * 0.02 - draw * 0.22 - wind * 0.12 + loose * 0.12 + strike * 0.05 - guard * 0.3 - hit * 0.12;
      worn(pose);
      glow.level((1 - death) * (0.92 + Math.sin(time * 13) * 0.05 + Math.sin(time * 7.3) * 0.05 + draw * 0.35 + wind * 0.3));
      body.position.set(rock * 0.04 + tremble(time, Math.max(wind, draw)), lerp(0.27 + Math.abs(rock) * 0.05, 0.05, death), -wind * 0.12 - draw * 0.08 + strike * 0.14 + loose * 0.08 - hit * 0.12);
      body.rotation.set(-wind * 0.35 - draw * 0.2 + strike * 0.55 + loose * 0.28 - hit * 0.35 + guard * 0.15, rock * 0.12, -rock * 0.14 + bob * 0.02);
      body.scale.set(lerp(1 / Math.sqrt(squash), 1.5, death), lerp(squash, 0.3, death), lerp(1 / Math.sqrt(squash), 1.5, death));
      top.rotation.set(-wind * 0.4 - draw * 0.35 + strike * (heavy || leap ? 0.8 : 0.65) + loose * 0.4 - hit * 0.3 + go * 0.08, 0, rock * 0.12 + Math.sin(time * 1.1) * 0.04 * live + death * 0.5);
      dish.rotation.set(-body.rotation.x * 0.6, 0, rock * 0.2);
      dish.position.y = -0.03;
      face.position.z = 0.19;
      mouth.scale.setScalar(0.7 + draw * 0.8 + wind * 0.7 + loose * 1.1 + hit * 0.6);
      for (const { s, j } of arms) j.rotation.set(-wind * 1.6 - draw * 1.2 - strike * 0.8 - loose * 1.7 - guard * 1.2 + rock * s * 0.5, 0, s * (0.3 + bob * 0.05 + draw * 1.5 + wind * 0.9 + loose * 0.3 + hit * 0.9 - guard * 0.5 + death * 0.6));
      for (const { s, j } of feet) {
        const [ahead, lift] = footfall(turns + (s > 0 ? 0.5 : 0), 0.42, 0.58);
        j.position.set(s * lerp(0.13, 0.26, death), lift * 0.13 * go, 0.02 + ahead * go + death * 0.1);
        j.rotation.set(-lift * 0.4 * go, s * 0.2, 0);
      }
      const k = Math.max(TINY, live * live * (1 + draw * 0.75 + wind * 0.35 + strike * 0.15 - spent * 0.75 - hit * 0.45));
      flame.scale.set(k * (0.95 + Math.sin(time * 11) * 0.05), k * (1 + Math.sin(time * 9.1) * 0.08 + draw * 0.25), k);
      // The flame hangs back while the body moves, and always stands up again.
      flame.rotation.set(-(body.rotation.x + top.rotation.x) * 0.75 - go * 0.45 + strike * 0.5 + loose * 0.5, 0, -(body.rotation.z + top.rotation.z) + Math.sin(time * 3.1) * 0.06);
      lick.rotation.set(-go * 0.35 + Math.sin(time * 5.3) * 0.12 + strike * 0.4, 0, Math.sin(time * 6.7) * 0.18 - rock * 0.35);
    },
  };
}

/** Something thrown out of a mouth on a stretching cord: a tongue. `out` is how far, in the model's units. */
function tongue({ joint, put, span }, parent, at, color, thick) {
  const root = joint(parent, ...at);
  const tip = joint(root, 0, 0, 0.3);
  span(root, [0, 0, 0], tip, [0, 0, 0], thick, thick * 0.75, color, { seg: 6, ao: 0.1 });
  put(tip, [part(rough(ico(thick * 2.1, 1), thick * 0.15, 6), color, { s: [1.1, 0.75, 1.2], ao: 0.1 })]);
  /** `pitch` is how far the mouth looks down: the tongue flies level all the same. */
  return (out, pitch, sway = 0) => {
    root.scale.setScalar(out > 0.02 ? 1 : TINY);
    root.rotation.x = -pitch;
    tip.position.set(sway, 0, Math.max(0.02, out));
  };
}

export function toad({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.55 });
  const { skin, back, pale, wart, maw, pink, lid, lip, light, spark } = tones(palette, {
    skin: ['#76a868', 'main'], back: ['#33564f', 'dark'], pale: ['#dccb92', 'accent'], wart: ['#a9b56a', 'accent', 0.75], maw: ['#5a2238'], pink: ['#ea7d92'], lid: ['#4c7a5a', 'main', 0.75], lip: ['#2a3f3c', 'dark', 0.7], light: ['#ffb32e', 'glow', 0.8], spark: ['#d8ff8a', 'glow'],
  });
  const glow = lantern(1.25);
  const rig = puppet(solid);
  const { object, joint, put, soft, span, finish } = rig;
  const body = joint(null, 0, 0.34, -0.06);
  const crown = joint(body, 0, 0.07, 0.04);
  const sac = joint(body, 0, -0.1, 0.34);
  put(body, [
    part(rough(hull([[-0.5, -0.08, 0], [-0.44, -0.07, 0.2, 0.15], [-0.24, 0.03, 0.4, 0.29], [0.02, 0.05, 0.46, 0.3], [0.12, 0, 0.45, 0.22], [0.34, -0.06, 0.39, 0.13], [0.5, -0.07, 0.24, 0.08], [0.55, -0.06, 0]], 10, 0.85), 0.014, 3), coat(pale, skin, back, -0.24, 0.3), { ao: 0.08 }),
    part(hull([[0.05, 0.05, 0], [0.12, 0.05, 0.36, 0.03], [0.34, 0.03, 0.31, 0.03], [0.46, 0.0, 0.18, 0.02], [0.5, 0, 0]], 8), maw, { ao: 0 }),
    ...SIDES.map((s) => part(rough(ico(0.23, 1), 0.012, 8 + s), coat(pale, skin, back, -0.24, 0.1), { p: [s * 0.4, -0.12, -0.2], s: [0.7, 0.85, 1.25], r: [0, s * 0.35, 0], ao: 0.1 })),
    ...[[0.2, 0.31, -0.12, 0.06], [-0.24, 0.29, -0.16, 0.07], [0.02, 0.34, -0.1, 0.05], [-0.1, 0.27, -0.31, 0.055], [0.15, 0.24, -0.35, 0.06], [0.37, 0.16, -0.1, 0.05], [-0.4, 0.13, -0.04, 0.055]].map(([x, y, z, r]) => part(ico(r), wart, { p: [x, y, z], s: [1, 0.7, 1] })),
  ]);
  put(body, [[0.09, 0.335, -0.2, 0.032], [-0.13, 0.335, -0.05, 0.03], [0.3, 0.25, -0.02, 0.028], [-0.32, 0.23, -0.24, 0.032]].map(([x, y, z, r]) => lit(octa(r), spark, { p: [x, y, z] })), glow);
  put(crown, [
    part(rough(hull([[-0.12, 0.05, 0], [-0.04, 0.08, 0.38, 0.17], [0.16, 0.08, 0.42, 0.15], [0.34, 0.03, 0.34, 0.11], [0.46, 0, 0.2, 0.06], [0.5, -0.01, 0]], 10, 0.35), 0.01, 5), coat(pale, skin, back, -0.05, 0.22), { ao: 0 }),
    part(hull([[0.0, 0, 0], [0.06, 0.01, 0.35, 0.03], [0.3, 0.01, 0.29, 0.03], [0.44, -0.01, 0.13, 0.02], [0.46, -0.01, 0]], 8), maw, { ao: 0 }),
    ...SIDES.map((s) => part(box(0.03, 0.015, 0.03), lip, { p: [s * 0.05, 0.075, 0.42], ao: 0 })),
    ...SIDES.flatMap((s) => chain([[0, -0.012, 0.505], [s * 0.21, 0.0, 0.455], [s * 0.36, 0.035, 0.33], [s * 0.42, 0.085, 0.17]], 0.022, 0.014, lip, { seg: 3, ao: 0 })),
  ]);
  const eyes = SIDES.map((s) => {
    const j = joint(crown, s * 0.23, 0.18, 0.1);
    put(j, [part(rough(ico(0.135, 1), 0.006, 12 + s), lid, { p: [0, 0.02, -0.02] }), part(box(0.12, 0.05, 0.04), '#1d1420', { p: [s * 0.036, 0.05, 0.118], r: [-0.25, s * 0.4, 0], ao: 0 })]);
    put(j, [lit(ico(0.095, 1), light, { p: [s * 0.022, 0.045, 0.045] })], glow);
    return { s, j };
  });
  put(sac, [part(ico(0.2, 1), pale, { s: [1.35, 0.85, 1], ao: 0.15 })]);
  const lick = tongue(rig, body, [0, 0.02, 0.4], pink, 0.055);
  const web = (k) => plate([[-0.07, -0.04], [0.07, -0.04], [0.17, 0.17], [0.075, 0.14], [0, 0.24], [-0.075, 0.14], [-0.17, 0.17]].map(([x, y]) => [x * k, y * k]), 0.05);
  const legs = SIDES.flatMap((s) => [1, -1].map((f) => {
    const front = f > 0;
    const [x, z] = front ? [s * 0.42, 0.3] : [s * 0.56, -0.16];
    const foot = joint(null, x, 0, z);
    put(foot, [part(web(front ? 0.95 : 1.35), front ? skin : lid, { p: [0, 0.03, 0], r: FLAT, ao: 0 })]);
    const hip = front ? [s * 0.33, 0.24, 0.1] : [s * 0.42, 0.2, -0.32];
    if (front) {
      const knee = joint(null, s * 0.46, 0.2, 0.18);
      span(body, [s * 0.33, -0.06, 0.18], knee, [0, 0, 0], 0.1, 0.075, skin);
      span(knee, [0, 0, 0], foot, [0, 0.04, 0], 0.075, 0.045, skin);
      return { foot, s, front, x, z, hip, knee };
    }
    span(body, [s * 0.42, -0.16, -0.36], foot, [0, 0.04, -0.03], 0.09, 0.05, lid);
    return { foot, s, front, x, z, hip };
  }));
  finish(7);
  const worn = dress(adorn, {
    head: { j: crown, p: [0, 0.22, 0.02], r: 0.24 }, back: { j: body, p: [0, 0.3, -0.18], size: 0.7 },
    spine: { j: body, pts: [[0, 0.34, -0.1, -0.4, 0, 0.6], [-0.25, 0.28, -0.2, -0.5, 0.5, 0.5], [0.25, 0.28, -0.2, -0.5, -0.5, 0.5]] }, waist: { j: body, p: [0, -0.02, -0.08], r: [0.5, 0.48], hang: 0.25 },
  }, lookFrom(palette, { metal: wart, cloth: lid, dark: back, glow: light }), solid);

  return {
    object, materials: [solid], height: 0.95, radius: 0.62,
    throws: { tint: '#b8d94e', spark: '#e4f59a', size: 1.5, trail: 0.6, mouth: [0.5, 0.65], lands: 'splash' },
    animate(pose) {
      const { time, attack, leap, cast, guard, hit, death, past = 0, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { draw, loose } = gesture(cast, past);
      const live = 1 - death;
      const go = Math.min(1, walk * 1.4) * live;
      // It travels in hops: on the ground for a moment, then in the air.
      const u = (stride / 1.35) % 1;
      const air = go * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.35) / 0.65))));
      const land = go * Math.max(0, 1 - Math.abs(u - 0.1) / 0.18);
      const croak = Math.max(0, Math.sin(time * 1.7)) ** 3 * live * (1 - go);
      const lash = leap ? 0 : wind;
      const squat = (leap ? wind : 0) + land * 0.6 + guard * 0.9;
      const flight = Math.max(leap ? strike : 0, air);
      worn(pose);
      glow.level(live * (1 + wind * 0.5 + draw * 0.5) + death * 0.15);
      body.position.set(tremble(time, Math.max(wind, draw)), lerp(0.34 + Math.sin(time * 1.7) * 0.01 * live - squat * 0.13 + lash * 0.05 + air * 0.24 + draw * 0.04 - hit * 0.08, 0.2, death), -0.06 - lash * 0.12 - draw * 0.08 + strike * 0.12 - hit * 0.14);
      body.rotation.set(-lash * 0.3 - squat * 0.12 - flight * 0.22 + (leap ? 0 : strike * 0.16) - draw * 0.25 + loose * 0.12 - hit * 0.2 + land * 0.1, 0, Math.sin(time * 0.7) * 0.02 * live);
      body.scale.set(1 + squat * 0.1 + hit * 0.08 + death * 0.22, lerp(1 - squat * 0.12 - hit * 0.15, 0.5, death), 1 + flight * 0.1 + death * 0.12);
      const open = lash * 0.55 + (leap ? 0 : strike) * 0.75 + loose * 0.85 + hit * 0.25 + death * 0.18 + Math.max(0, -attack) * (leap ? 0 : 0.1);
      crown.rotation.set(-open, Math.sin(time * 0.6) * 0.06 * live, 0);
      sac.scale.setScalar(Math.max(0.3, 0.6 + croak * 0.65 + lash * 0.95 + draw * 1.25 - strike * 0.3 - loose * 0.35 - death * 0.3));
      sac.position.set(0, -0.1 - lash * 0.04 - draw * 0.05, 0.34 + draw * 0.06);
      const out = leap ? 0 : strike > 0 ? 5 * strike ** 1.5 : 0;
      lick(out + death * 0.55, body.rotation.x - death * 0.25, death * 0.2);
      for (const { s, j } of eyes) {
        const shut = Math.max(0, Math.sin(time * 0.9 + 2) - 0.985) * 60 * live;
        j.position.y = 0.18 + wind * 0.05 + draw * 0.03 - hit * 0.1 - Math.min(1, shut) * 0.06 - death * 0.09;
        j.scale.set(1, Math.max(0.25, 1 - Math.min(1, shut) * 0.6 - hit * 0.5 - death * 0.5), 1);
        j.rotation.y = s * 0.1;
      }
      for (const { foot, s, front, x, z, hip, knee } of legs) {
        const lift = flight * (front ? 0.3 : 0.12) + (leap ? 0 : lash * (front ? 0.04 : 0));
        foot.position.set(x * (1 - flight * (front ? 0.2 : 0.3) + death * 0.15), lift, z + (front ? flight * 0.12 + squat * 0.03 + (leap ? 0 : strike * 0.05) : -flight * 0.5));
        foot.rotation.set(front ? flight * 0.5 : flight * 1.1, s * (front ? 0.35 : 0.6), 0);
        if (knee) bendAt(knee, [hip[0], hip[1] + body.position.y - 0.34, hip[2]], foot, s * 0.1, 0.06, -0.06);
      }
    },
  };
}

export function snail({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.5 });
  const { skin, back, sole, iron, brass, lash, ember, amber, core } = tones(palette, {
    skin: ['#8dbb9f', 'main'], back: ['#3f6c70', 'dark', 1.12], sole: ['#ece0b0', 'accent'], iron: ['#4b4860', 'dark', 0.85], brass: ['#c9964a', 'accent', 0.85], lash: ['#c8d6a0', 'accent', 1.1],
    ember: ['#c25a14', 'glow', 0.45], amber: ['#ffa53a', 'glow', 0.85], core: ['#ffe2a0', 'glow', 1.35],
  });
  const glow = lantern(1.35);
  const rig = puppet(solid);
  const { object, joint, put, soft, span, finish } = rig;
  const mid = joint(null, 0, 0.1, -0.15);
  const front = joint(mid, 0, 0, 0.45);
  const tail = joint(mid, 0, 0, -0.45);
  const neck = joint(front, 0, 0.12, 0.12);
  const head = joint(neck, 0, 0.32, 0.14);
  const hide = coat(sole, skin, back, -0.08, 0.14);
  soft(mid, [part(rough(hull([[-0.98, -0.07, 0], [-0.9, -0.06, 0.06, 0.035], [-0.6, -0.02, 0.17, 0.09], [-0.2, 0.02, 0.25, 0.13], [0.15, 0.03, 0.26, 0.15], [0.45, 0.02, 0.22, 0.14], [0.62, -0.02, 0.12, 0.08], [0.68, -0.04, 0]], 8, 0.65), 0.008, 3), hide, { ao: 0 })], along(2, [tail, mid, front], [-0.6, 0, 0.45]));
  span(front, [0, 0.02, 0.0], neck, [0, 0.06, 0.02], 0.19, 0.155, skin, { seg: 7 });
  span(neck, [0, 0.04, 0.01], head, [0, 0.02, -0.01], 0.155, 0.13, skin, { seg: 7 });
  put(head, [
    part(rough(ico(0.165, 1), 0.008, 5), coat(sole, skin, back, -0.12, 0.16), { p: [0, 0.02, 0.05], s: [1, 0.9, 1.15] }),
    part(taper(0.16, 0.13, 0.03, 0.06, 0.05), back, { p: [0, -0.055, 0.2], r: [0.3, 0, 0], ao: 0 }),
    ...SIDES.flatMap((s) => chain([[s * 0.07, -0.05, 0.17], [s * 0.12, -0.09, 0.28]], 0.03, 0.016, sole, { seg: 4 })),
  ]);
  const eyes = SIDES.map((s) => {
    const j = joint(head, s * 0.15, 0.34, 0.16);
    span(head, [s * 0.07, 0.1, 0.06], j, [0, 0, 0], 0.042, 0.028, skin, { seg: 5 });
    put(j, [part(ico(0.062, 0), sole, { p: [0, 0.01, -0.015] })]);
    put(j, [lit(octa(0.045), amber, { p: [0, 0.02, 0.035] })], glow);
    return { s, j };
  });
  const lick = tongue(rig, head, [0, -0.03, 0.18], lash, 0.035);
  // The shell is a ship's lantern: a drum on its side, a glass lens in each face, and iron cames wound like a spiral
  const shell = joint(mid, 0, 0.16, -0.05);
  const drum = [0, 0.36, -0.06];
  const flat = [0, 0, Math.PI / 2];
  put(shell, [
    part(rough(turned([[-0.17, 0], [-0.17, 0.4], [-0.09, 0.44], [0.09, 0.44], [0.17, 0.4], [0.17, 0]], 11), 0.006, 8), iron, { p: drum, r: flat, ao: 0.35 }),
    ...SIDES.map((s) => part(torus(0.375, 0.036, 11), brass, { p: [s * 0.18, drum[1], drum[2]], r: [0, Math.PI / 2, 0], ao: 0.2 })),
    part(turned([[0, 0.17], [0.07, 0.15], [0.09, 0.2], [0.17, 0.06], [0.18, 0]], 7), brass, { p: [0, drum[1] + 0.42, drum[2]] }),
    part(torus(0.085, 0.022, 8), iron, { p: [0, drum[1] + 0.66, drum[2]] }),
    part(taper(0.3, 0.36, 0.1, 0.34, 0.46), iron, { p: [0, -0.03, -0.04] }),
    ...SIDES.flatMap((s) => {
      const turn = Array.from({ length: 13 }, (_, i) => {
        const [a, r] = [i * 0.78 + 0.4, 0.35 * (1 - i / 14.5)];
        return [s * (0.19 + 0.135 * Math.sqrt(1 - (r / 0.36) ** 2)), drum[1] + Math.sin(a) * r, drum[2] - Math.cos(a) * r];
      });
      return chain(turn, 0.028, 0.018, iron, { seg: 3, ao: 0 });
    }),
  ]);
  const glass = coat(core, amber, ember, 0.04, 0.34);
  put(shell, SIDES.map((s) => lit(turned([[0.14, 0.35], [0.24, 0.28], [0.3, 0.16], [0.32, 0]], 11), (x, y, z) => glass(0, Math.hypot(y - drum[1], z - drum[2])), { p: drum, r: [0, 0, -s * Math.PI / 2] })), glow);
  finish(7);
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.16, 0.02], r: 0.14 }, back: { j: shell, p: [0, 0.5, -0.4], size: 0.7 },
    spine: { j: shell, pts: [[0, 0.8, 0.1, 0.3, 0, 0.6], [0, 0.7, -0.35, -0.7, 0, 0.6], [0, 0.4, -0.52, -1.4, 0, 0.55]] }, waist: { j: shell, p: [0, 0.0, -0.05], r: [0.3, 0.36], hang: 0.25 },
  }, lookFrom(palette, { metal: brass, cloth: skin, dark: iron, glow: amber }), solid);

  return {
    object, materials: [solid], height: 1.35, radius: 0.62,
    throws: { tint: '#cfe08a', spark: '#ffcf7a', size: 1.4, trail: 0.6, mouth: [0.7, 0.75], lands: 'splash' },
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death, past = 0, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { draw, loose } = gesture(cast, past);
      const live = 1 - death;
      const go = Math.min(1, walk * 2.2) * live;
      // It reaches out with its front and pulls the rest after it.
      const pull = Math.sin((stride / 0.55) * TAU) * go;
      const lag = Math.sin((stride / 0.55) * TAU - 1.6) * go;
      const hide = Math.max(guard, death, hit * 0.45);
      const sway = Math.sin(time * 1.1) * live;
      worn(pose);
      glow.level(live * (0.9 + Math.sin(time * 6.1) * 0.03 + draw * 0.8 + wind * 0.3 - loose * 0.2 - guard * 0.4 + hit * 0.3) + death * 0.05);
      // Before a throw it bunches up, rears its shell and fills its cheeks.
      mid.position.set(tremble(time, Math.max(wind, draw)), 0.1 + draw * 0.07, -0.15 - wind * 0.08 - draw * 0.06 + strike * 0.08 + loose * 0.08 - hit * 0.08);
      front.position.set(0, -draw * 0.07, 0.45 + pull * 0.07 - hide * 0.16 - draw * 0.16 + strike * 0.06 + loose * 0.08);
      tail.position.set(0, (lag > 0 ? lag * 0.03 : 0) - draw * 0.07, -0.45 + lag * 0.07 + hide * 0.12 + draw * 0.14);
      tail.rotation.y = Math.sin(time * 0.9) * 0.1 * live;
      neck.position.set(0, 0.12 - hide * 0.06, 0.12 - hide * 0.12);
      neck.rotation.set(-wind * 0.75 - draw * 0.6 + strike * 0.5 + loose * 0.55 + pull * 0.08 + sway * 0.03 + hide * 0.4, sway * 0.12, 0);
      head.position.set(0, lerp(0.32 + pull * 0.02 + wind * 0.06 + loose * 0.08 - draw * 0.12, 0.06, hide), lerp(0.14 - draw * 0.04 + strike * 0.12 + loose * 0.16, -0.08, hide));
      head.rotation.set(-neck.rotation.x * 0.8 - wind * 0.1 - loose * 0.35 + strike * 0.1, sway * 0.16, 0);
      head.scale.set(1 - hide * 0.25 + draw * 0.5, 1 - hide * 0.25 + draw * 0.28, 1 - hide * 0.25 + draw * 0.2);
      for (const { s, j } of eyes) {
        const feel = Math.sin(time * 1.4 + s) * 0.03 * live;
        // Struck, it pulls its eyes in first of all.
        const inn = Math.max(hide * 0.9, hit);
        j.position.set(s * lerp(0.15 + wind * 0.05 + draw * 0.03, 0.09, inn), lerp(0.34 + feel - wind * 0.08 + strike * -0.04, 0.12, inn), lerp(0.16 - feel - wind * 0.16 + strike * 0.1 + go * 0.05, 0.1, inn));
      }
      lick(strike > 0 ? 5 * strike ** 1.5 : 0, neck.rotation.x + head.rotation.x - 0.05, Math.sin(attack * 6) * 0.25);
      shell.position.set(0, 0.16 + pull * 0.012 - guard * 0.09 + draw * 0.06 - death * 0.06, -0.05 - draw * 0.05);
      shell.rotation.set(-0.12 - wind * 0.12 - draw * 0.48 + loose * 0.42 + strike * (heavy ? 0.5 : 0.12) + pull * 0.05 + guard * 0.2 - hit * 0.15, 0, sway * 0.03 + lag * 0.05 + death * 1.05);
    },
  };
}

export function mimic({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.65 });
  const { wood, wood2, inside, iron, brass, tooth, pink, light, chalk } = tones(palette, {
    wood: ['#a06a42', 'main'], wood2: ['#7c4e38', 'dark', 1.1], inside: ['#33182c', 'dark', 0.45], iron: ['#6a6c80', 'dark', 1.15], brass: ['#e0ac52', 'accent'], tooth: ['#fbf0d4'], pink: ['#dc5a70'], light: ['#ffb83a', 'glow'], chalk: ['#e8dcc8', 'accent', 1.2],
  });
  const glow = lantern(1.8);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const body = joint(null, 0, 0.2, 0);
  const lid = joint(body, 0, 0.42, -0.28);
  const deep = joint(body, 0, 0.44, -0.08);
  const [w, d] = [1.0, 0.58];
  const fang = (x, y, z, len, up) => part(cone(0.045, len, 4), tooth, { p: [x, y + (up ? len / 2 : -len / 2), z], r: [up ? 0 : Math.PI, 0.78, 0], ao: 0.12, vary: 0.03 });
  put(body, [
    ...[0, 1, 2].map((i) => part(rough(taper(w - 0.02 + (i % 2) * 0.025, w - 0.04 + (i % 2) * 0.025, 0.138, d - 0.01 + (i % 2) * 0.02, d - 0.03 + (i % 2) * 0.02), 0.006, 3 + i), i % 2 ? wood2 : wood, { p: [0, 0.07 + i * 0.14, 0], ao: 0.12 })),
    part(box(w - 0.12, 0.02, d - 0.12), inside, { p: [0, 0.417, 0], ao: 0 }),
    ...SIDES.flatMap((s) => [
      part(box(0.1, 0.43, 0.03), iron, { p: [s * 0.3, 0.21, d / 2 + 0.01] }),
      ...SIDES.map((f) => part(taper(0.12, 0.13, 0.13, 0.12, 0.13), iron, { p: [s * (w / 2 - 0.04), 0.05, f * (d / 2 - 0.04)] })),
      part(torus(0.1, 0.024, 7, Math.PI), brass, { p: [s * (w / 2 + 0.03), 0.27, 0], r: [Math.PI, Math.PI / 2, 0] }),
    ]),
    // Someone counted days on it
    ...[0, 1, 2, 3].map((i) => part(box(0.014, 0.11, 0.01), chalk, { p: [-0.17 + i * 0.035, 0.23, d / 2 + 0.012], r: [0, 0, i === 3 ? 0 : 0.08], ao: 0 })), part(box(0.15, 0.014, 0.01), chalk, { p: [-0.118, 0.23, d / 2 + 0.016], r: [0, 0, 0.5], ao: 0 }),
    ...[-0.4, -0.2, -0.02, 0.17, 0.39].map((x, i) => fang(x, 0.41, d / 2 - 0.05, [0.13, 0.1, 0.12, 0.09, 0.14][i], true)),
    ...SIDES.map((s) => fang(s * (w / 2 - 0.07), 0.41, 0.05, 0.1, true)),
  ]);
  const [plain, worn2] = [new THREE.Color(wood), new THREE.Color(wood2)];
  const plank = (z) => (Math.floor(z / 0.15) % 2 ? worn2 : plain);
  const vault = (k, depth) => plate([[-0.3, 0], [0.3, 0], [0.3, 0.07], [0.22, 0.17], [0.08, 0.225], [-0.08, 0.225], [-0.22, 0.17], [-0.3, 0.07]].map(([x, y]) => [x * k, y * k]), depth);
  put(lid, [
    part(rough(vault(1, w + 0.02), 0.005, 9), (x, y, z) => plank(z), { p: [0, 0, 0.28], r: [0, Math.PI / 2, 0], ao: 0.1 }),
    ...[-0.3, 0.3].map((x) => part(vault(1.05, 0.1), iron, { p: [x, -0.002, 0.28], r: [0, Math.PI / 2, 0], ao: 0.1 })),
    part(box(w - 0.12, 0.02, d - 0.1), inside, { p: [0, -0.004, 0.28], ao: 0 }),
    // The hasp hangs over the edge like a nose
    part(plate([[-0.075, 0.08], [0.075, 0.08], [0.09, -0.06], [0, -0.13], [-0.09, -0.06]], 0.04), brass, { p: [0, 0.02, 0.6] }), part(plate([[-0.018, 0.02], [0.018, 0.02], [0.028, -0.05], [-0.028, -0.05]], 0.02), inside, { p: [0, -0.02, 0.622], ao: 0 }),
    ...[-0.42, -0.26, -0.13, 0.13, 0.26, 0.42].map((x, i) => fang(x, 0.0, 0.53, [0.14, 0.1, 0.12, 0.13, 0.09, 0.14][i], false)),
    ...SIDES.map((s) => fang(s * (w / 2 - 0.05), 0.0, 0.33, 0.1, false)),
  ]);
  put(deep, SIDES.map((s) => lit(plate(mirror([[-0.085, 0.015], [-0.02, 0.055], [0.075, 0.075], [0.06, -0.03], [-0.03, -0.045]], s), 0.04), light, { p: [s * 0.17, 0, 0] })), glow);
  const lap = [joint(body, 0, 0.43, 0.02)];
  lap.push(joint(lap[0], 0, 0, 0.28), null);
  lap[2] = joint(lap[1], 0, 0, 0.2);
  soft(lap[0], [part(hull([[-0.1, 0, 0], [-0.05, 0, 0.11, 0.03], [0.2, 0, 0.13, 0.032], [0.4, 0, 0.12, 0.03], [0.58, 0, 0.08, 0.024], [0.64, 0, 0]], 6), pink, { ao: 0.05 })], along(2, lap, [0.1, 0.34, 0.52]));
  const feet = SIDES.flatMap((s) => [1, -1].map((f) => {
    const [x, z] = [s * 0.37, f * 0.19];
    const j = joint(null, x, 0, z);
    put(j, [part(taper(0.12, 0.17, 0.1, 0.13, 0.2, -0.03), brass, { p: [0, 0.05, 0.02] }), ...[-0.05, 0, 0.05].map((k) => part(cone(0.026, 0.09, 4), tooth, { p: [k, 0.028, 0.14], r: [1.65, 0, 0], ao: 0 }))]);
    span(body, [s * 0.36, 0.04, f * 0.17], j, [0, 0.08, 0], 0.085, 0.06, wood2);
    return { j, s, f, x, z, at: s * f > 0 ? 0 : 0.5 };
  }));
  finish(2.4);
  const worn = dress(adorn, {
    head: { j: lid, p: [0, 0.22, 0.28], r: 0.24 }, back: { j: body, p: [0, 0.4, -0.3], size: 0.8 },
    spine: { j: lid, pts: [[-0.12, 0.2, 0.28, 0, 0.2, 0.6], [0.12, 0.2, 0.28, 0, -0.2, 0.6], [0, 0.2, 0.12, -0.4, 0, 0.6]] }, waist: { j: body, p: [0, 0.2, 0], r: [0.56, 0.36], tilt: 0.1, hang: 0.2 },
  }, lookFrom(palette, { metal: brass, cloth: pink, dark: iron, glow: light }), solid);

  return {
    object, materials: [solid], height: 0.95, radius: 0.62,
    throws: { tint: '#ffc85a', spark: '#fff0c0', size: 0.85, trail: 0.3, mouth: [0.85, 0.35] },
    animate(pose) {
      const { time, attack, heavy, leap, cast, guard, hit, death, past = 0, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { gather, loose } = gesture(cast, past);
      const live = 1 - death;
      const go = walk * live;
      const turns = stride / 0.8;
      const beat = Math.abs(Math.sin(turns * TAU)) * go;
      const roll = Math.sin(turns * TAU) * go;
      const calm = live * (1 - go) * (1 - Math.max(wind, strike, cast, hit));
      // Standing still it is only a chest, but it cannot help peeking.
      const peek = Math.max(0, Math.sin(time * 0.8 + 1)) ** 4 * calm;
      const gape = leap ? wind * 0.12 + strike * 1.15 : wind * (heavy ? 1.55 : 1.2) + strike * 0.02;
      const chew = attack > 0 && past > 0 ? Math.max(0, Math.sin(past * 16)) * 0.2 * (1 - past) : 0;
      const open = 0.05 + peek * 0.28 + beat * 0.32 + gape + chew + gather * 0.55 + loose * 0.75 + hit * 0.5;
      const rear = leap ? 0 : wind;
      const crouch = leap ? wind : guard;
      worn(pose);
      glow.level(live * (0.7 + Math.min(1, open) * 0.5 + wind * 0.4));
      body.position.set(tremble(time, wind), lerp(0.2 + beat * 0.06 + rear * 0.12 - crouch * 0.09 + (leap ? strike * 0.08 : 0) + Math.sin(time * 2) * 0.006 * live - gather * 0.05 + loose * 0.05, 0.03, death), -rear * 0.2 + strike * 0.16 - hit * 0.12);
      body.rotation.set(-rear * 0.42 + (leap ? -strike * 0.2 : strike * 0.3) - gather * 0.22 + loose * 0.1 - hit * 0.22 + crouch * 0.05, roll * 0.06, roll * 0.09 + death * 0.05);
      lid.rotation.set(-lerp(Math.max(0, open), 2.05, death), 0, death * 0.14 + hit * 0.05);
      const seen = Math.min(1, open * 2.2) * live;
      deep.position.set(0, 0.36 + seen * 0.11 + wind * 0.12, -0.12 - wind * 0.05);
      deep.rotation.x = -0.35;
      deep.scale.setScalar(Math.max(TINY, seen));
      // The tongue lolls while it trots, whips up before a bite and hangs out at the end.
      const out = Math.max(go * 0.9, wind * (leap ? 0.3 : 1), loose * 0.8, death, strike * 0.5);
      lap[0].scale.setScalar(Math.max(TINY, Math.min(1, out * 1.4)));
      lap[0].rotation.set(-rear * 0.35 - strike * 0.1 + go * 0.05 - loose * 0.4, roll * 0.25 + rear * Math.sin(time * 9) * 0.3, 0);
      lap[1].rotation.set(0.75 * go + rear * (0.3 + Math.sin(time * 9) * 0.35) + death * 0.55 + strike * 0.3, roll * 0.3, 0);
      lap[2].rotation.set(0.8 * go + rear * (0.4 + Math.sin(time * 9 - 1) * 0.5) + death * 0.5 + strike * 0.3 - beat * 0.5, 0, 0);
      for (const { j, s, f, x, z, at } of feet) {
        const [ahead, lift] = footfall(turns + at, 0.44, 0.55);
        const air = leap ? strike : 0;
        j.position.set(x + s * (crouch * 0.05 + death * 0.16), lift * 0.12 * go + (f > 0 ? rear * 0.24 : 0) + air * 0.12, z + ahead * go * live + (f > 0 ? rear * 0.04 : -rear * 0.05) + air * f * 0.14 + death * f * 0.08);
        j.rotation.set((f > 0 ? -rear * 0.7 : 0) + air * 0.8 - lift * 0.4 * go, s * (0.12 + death * 0.6), 0);
      }
    },
  };
}

export function crab({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.55, metalness: 0.12 });
  const { shell, dark, pale, steel, steel2, brush, chink, light } = tones(palette, {
    shell: ['#d06a45', 'main'], dark: ['#7a3338', 'dark'], pale: ['#f2cfa0', 'accent'], steel: ['#a9b2c9', 'accent', 0.92], steel2: ['#565b76', 'dark', 1.15], brush: ['#a8324c', 'main', 0.7], chink: ['#241c30', 'dark', 0.4], light: ['#ffd45a', 'glow'],
  });
  const glow = lantern(1.6);
  const { object, joint, put, span, finish } = puppet(solid);
  const turn = joint(null);
  const body = joint(turn, 0, 0.36, 0);
  const helm = joint(body, 0, 0.08, -0.04);
  const chitin = coat(pale, shell, shell, -0.2, 0.12);
  put(body, [
    part(rough(hull([[-0.42, 0, 0], [-0.36, 0, 0.3, 0.12], [-0.1, 0.01, 0.52, 0.19], [0.16, 0.0, 0.5, 0.18], [0.38, -0.02, 0.32, 0.12], [0.46, -0.03, 0]], 10), 0.012, 3), chitin, { ao: 0.1 }),
    ...SIDES.flatMap((s) => [part(taper(0.1, 0.07, 0.1, 0.05, 0.04), pale, { p: [s * 0.07, -0.05, 0.45], r: [0.2, 0, s * 0.15] }), part(cone(0.05, 0.16, 4), dark, { p: [s * 0.5, 0.03, 0.16], r: [0, 0, -s * 1.2] })]),
  ]);
  // Somebody's helmet, with the dent that made him leave it
  const dome = turned([[-0.02, 0.36], [-0.05, 0.58], [-0.015, 0.59], [0.055, 0.465], [0.2, 0.435], [0.33, 0.33], [0.41, 0.18], [0.44, 0]], 14);
  const pos = dome.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = [pos.getX(i) + 0.26, pos.getY(i) - 0.28, pos.getZ(i) - 0.27];
    const near = Math.max(0, 1 - Math.hypot(x, y, z) / 0.24);
    pos.setXYZ(i, pos.getX(i) + near * 0.17, pos.getY(i) - near * 0.12, pos.getZ(i) - near * 0.17);
  }
  const brim = new THREE.Color(steel2);
  const plateOf = grade(steel2, steel, -0.08, 0.36);
  put(helm, [
    part(dome, (x, y, z) => (y < 0.055 && Math.hypot(x, z) > 0.47 ? brim : plateOf(x, y)), { ao: 0, vary: 0.035 }),
    // Comb from brow to nape, and what is left of the brush in it
    ...chain([[0, 0.07, 0.475], [0, 0.23, 0.44], [0, 0.37, 0.32], [0, 0.455, 0.1], [0, 0.455, -0.1], [0, 0.37, -0.32], [0, 0.23, -0.44], [0, 0.07, -0.475]], 0.035, 0.035, steel2, { seg: 4, ao: 0 }),
    ...[0, 1, 2, 3, 4].map((i) => part(taper(0.06, 0.09, 0.24 - Math.abs(i - 1.6) * 0.03, 0.12, 0.1), brush, { p: [0, 0.55 - (i - 1.7) ** 2 * 0.026, 0.14 - i * 0.11], r: [0.4 - i * 0.3, 0, (i % 2 - 0.5) * 0.14], ao: 0.35 })),
    ...ellipse(10, 0.468, 0.468).map(([x, z]) => part(octa(0.024), pale, { p: [x, 0.085, z], ao: 0 })),
    // A cut in the brim
    part(plate([[-0.035, 0.06], [0.035, 0.06], [0, -0.09]], 0.05), chink, { p: [0.4, -0.02, 0.4], r: [-Math.PI / 2, 0, 0.78], ao: 0 }),
    part(plate([[-0.05, 0.06], [0.05, 0.06], [0.035, -0.15], [-0.035, -0.15]], 0.035), steel, { p: [0, 0.02, 0.5], r: [0.12, 0, 0] }),
  ]);
  const eyes = SIDES.map((s) => {
    const j = joint(body, s * 0.17, 0.2, 0.62);
    span(body, [s * 0.12, 0.0, 0.4], j, [0, 0, 0], 0.032, 0.026, shell, { seg: 5 });
    put(j, [part(ico(0.068, 0), dark, { p: [0, 0.02, -0.012] })]);
    put(j, [lit(octa(0.052), light, { p: [0, 0.035, 0.026] })], glow);
    return { s, j };
  });
  const claws = SIDES.map((s) => {
    const k = s < 0 ? 1.28 : 0.86; // one claw is a fist, the other a fork
    const palm = joint(body, s * 0.58, 0.02, 0.5);
    const elbow = joint(body, s * 0.62, 0.04, 0.2);
    span(body, [s * 0.4, -0.02, 0.18], elbow, [0, 0, 0], 0.085, 0.075, shell, { seg: 6 });
    span(elbow, [0, 0, 0], palm, [0, 0, 0], 0.08, 0.095 * k, dark, { seg: 6 });
    put(palm, [
      part(rough(hull([[-0.08, 0, 0], [-0.03, 0, 0.1, 0.09], [0.12, 0.0, 0.17, 0.13], [0.26, 0, 0.13, 0.1], [0.32, 0, 0]].map(([z, y, a, b]) => [z * k, y, a * k, (b ?? 0) * k]), 7), 0.008, 14 + s), chitin, { ao: 0.1 }),
      part(hull([[0.18, 0, 0], [0.22, 0, 0.065, 0.06], [0.4, 0, 0.045, 0.045], [0.56, 0, 0]].map(([z, y, a, b]) => [z * k, y, a * k, (b ?? 0) * k]), 5), shell, { p: [s * 0.09 * k, 0, 0], r: [0, -s * 0.1, 0], ao: 0 }),
      ...[0.3, 0.41].map((z) => part(cone(0.03 * k, 0.07 * k, 4), pale, { p: [s * 0.045 * k, 0, z * k], r: [0, 0, s * 1.57], ao: 0 })),
    ]);
    const nip = joint(palm, -s * 0.07 * k, 0, 0.2 * k);
    put(nip, [part(hull([[-0.04, 0, 0], [0, 0, 0.055, 0.055], [0.18, 0, 0.042, 0.042], [0.35, 0, 0]].map(([z, y, a, b]) => [z * k, y, a * k, (b ?? 0) * k]), 5), dark, { r: [0, s * 0.12, 0], ao: 0 }), part(cone(0.028 * k, 0.07 * k, 4), pale, { p: [s * 0.045 * k, 0, 0.13 * k], r: [0, 0, -s * 1.57], ao: 0 })]);
    return { s, k, palm, elbow, nip };
  });
  const legs = SIDES.flatMap((s) => [0.16, -0.08, -0.3].map((z, i) => {
    const hip = [s * 0.42, -0.04, z];
    const at = [s * (0.86 - (i === 2 ? 0.06 : 0)), 0, z * 1.7 + 0.02];
    const foot = joint(turn, ...at);
    const knee = joint(turn, (hip[0] + at[0]) / 2 + s * 0.09, 0.42, (z + at[2]) / 2);
    span(body, hip, knee, [0, 0, 0], 0.07, 0.055, shell);
    span(knee, [0, 0, 0], foot, [0, 0, 0], 0.052, 0.01, dark);
    return { s, i, hip, at, foot, knee };
  }));
  finish(2.4);
  const worn = dress(adorn, {
    head: { j: helm, p: [0, 0.46, 0], r: 0.26 }, back: { j: helm, p: [0, 0.3, -0.36], size: 0.7 },
    spine: { j: helm, pts: [[-0.3, 0.32, 0, 0, 0.7, 0.6], [0.3, 0.32, 0, 0, -0.7, 0.6], [0, 0.42, -0.26, -0.6, 0, 0.6]] }, waist: { j: helm, p: [0, 0.03, 0], r: [0.6, 0.6], tilt: 0.06, hang: 0.25 },
  }, lookFrom(palette, { metal: steel, cloth: brush, dark: steel2, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.1, radius: 0.75,
    animate(pose) {
      const { time, attack, heavy, leap, cast, guard, hit, death, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const still = 1 - Math.max(wind, strike, cast, guard, hit);
      const go = walk * live;
      // Crabs go sideways, even when they are in a hurry to get to you.
      const aside = 1.05 * Math.min(1, go * 1.3) * still;
      const [dx, dz] = [-Math.sin(aside), Math.cos(aside)];
      const turns = stride / 0.66;
      const bob = Math.sin(turns * TAU * 2) * go;
      const breath = Math.sin(time * 2.1) * live * (1 - go);
      const both = heavy || leap;
      const duck = Math.max(guard, hit * 0.7);
      worn(pose);
      glow.level(live * (1 + wind * 0.5));
      turn.rotation.y = aside;
      const y = lerp(0.36 + breath * 0.012 + bob * 0.02 + wind * (leap ? -0.12 : 0.12) + (leap ? strike * 0.1 : 0) - duck * 0.14 + cast * 0.05, 0.26, death);
      body.position.set(tremble(time, wind), y, -wind * 0.14 + strike * 0.14 - hit * 0.12);
      body.rotation.set(-wind * (both ? 0.4 : 0.16) + strike * 0.16 - cast * 0.12, 0, bob * 0.03 + death * 3.0);
      // The helmet was not made for it: it slips, and it is a good place to hide in.
      helm.position.set(0, 0.08 + wind * 0.03 - duck * 0.03 + strike * 0.02 + death * 0.05, -0.04);
      helm.rotation.set(-0.2 + duck * 0.24 - wind * 0.12 + strike * 0.2 + breath * 0.015, 0.12, 0.06 + bob * 0.05 + hit * 0.18);
      for (const { s, j } of eyes) {
        const look = Math.sin(time * 1.3 + s * 0.7) * 0.02 * live;
        const inn = Math.max(duck, death * 0.4);
        j.position.set(s * (0.17 + wind * 0.02), lerp(0.2 + look + wind * 0.07, 0.02, inn), lerp(0.62, 0.42, inn));
      }
      for (const { s, k, palm, elbow, nip } of claws) {
        const lead = s < 0 || both ? 1 : 0.8;
        const up = both ? 0.85 : 0.42;
        const snip = Math.max(0, Math.sin(time * 1.6 + s * 1.4)) ** 6 * live * still;
        palm.position.set(
          s * lerp(0.56 + wind * (both ? -0.12 : 0.22) * lead - strike * (both ? 0.28 : 0.4) - duck * 0.24 + cast * 0.2 - go * 0.06, 0.6, death),
          lerp(0.04 + breath * 0.015 + bob * s * 0.03 + wind * up * lead - strike * (both ? 0.24 : 0.02) + duck * 0.08 + cast * 0.6 + go * 0.12, 0.1, death),
          lerp(0.42 - wind * (both ? 0.16 : 0.1) + strike * (both ? 0.3 : 0.42) * lead - duck * 0.06 - cast * 0.1, 0.2, death),
        );
        palm.rotation.set(-wind * (both ? 1.5 : 0.35) - cast * 1.0 - go * 0.3 + strike * (both ? 0.35 : 0) - 0.12, s * lerp(-0.45 + wind * 0.35 - strike * 0.2 - duck * 0.7, -1, death), 0);
        nip.rotation.y = -s * lerp(0.12 + snip * 0.35 + wind * 0.85 + cast * 0.5 + go * 0.1 - strike * 0.12, 0.3, death);
        bendAt(elbow, [s * 0.4, -0.02, 0.18], palm, s * 0.12, 0.04 - death * 0.04, -0.04 * k);
      }
      for (const { s, i, hip, at, foot, knee } of legs) {
        const [ahead, lift] = footfall(turns + (i % 2) * 0.5 + (s > 0 ? 0.5 : 0), 0.38, 0.58);
        const spread = wind * 0.05 + duck * 0.08 + (leap ? strike * 0.05 : 0);
        foot.position.set(
          lerp(at[0] + s * spread + ahead * dx * go, s * (0.28 + i * 0.04), death),
          lerp(lift * 0.12 * go + (leap ? strike * 0.18 : 0), 0.62, death),
          lerp(at[2] + ahead * dz * go + Math.sin(time * 2 + i * 2 + s) * 0.008 * live, hip[2] * 0.8, death),
        );
        // On its back the hips are on the other side.
        const side = lerp(1, -1, death);
        bendAt(knee, [hip[0] * side, y + hip[1] * side, hip[2] + body.position.z], foot, s * lerp(0.1, 0.2, death), lerp(0.24, 0.12, death), 0);
      }
    },
  };
}

export function crow({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.6 });
  const { plume, dark, sheen, ruff, ruff2, beak, leg, brass, light } = tones(palette, {
    plume: ['#4d5078', 'main'], dark: ['#2a2844', 'dark'], sheen: ['#7f8fc0', 'main', 1.35], ruff: ['#f2e8d6', 'accent', 1.15], ruff2: ['#c9b8b0', 'accent', 0.85], beak: ['#d8a95a', 'accent', 0.8], leg: ['#8a7060', 'accent', 0.6], brass: ['#e0ac48', 'glow', 0.8], light: ['#ff8a4a', 'glow'],
  });
  const glow = lantern(2.1);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const body = joint(null, 0, 0.52, 0);
  const neck = joint(body, 0, 0.14, 0.24);
  const head = joint(neck, 0, 0.2, 0.08);
  const jaw = joint(head, 0, -0.03, 0.1);
  put(body, [part(rough(hull([[-0.44, -0.05, 0], [-0.36, -0.04, 0.11, 0.09], [-0.15, 0.0, 0.2, 0.18], [0.08, 0.03, 0.235, 0.22], [0.26, 0.08, 0.17, 0.17], [0.36, 0.12, 0]], 8), 0.01, 3), coat(dark, plume, plume, -0.2, 0.15), { ao: 0.15 })]);
  span(body, [0, 0.08, 0.2], neck, [0, 0.03, 0.02], 0.16, 0.12, plume, { seg: 7 });
  span(neck, [0, 0.03, 0.02], head, [0, 0, -0.01], 0.12, 0.1, plume, { seg: 7 });
  // A court ruff, starched once
  const collar = joint(neck, 0, 0.05, 0.02);
  put(collar, ellipse(16, 0.16, 0.16).map(([x, z, a], i) => part(taper(0.09, 0.045, 0.17, 0.05, 0.05), i % 2 ? ruff : ruff2, { p: [x, i % 2 ? 0.02 : -0.012, z], r: [Math.PI / 2 - 0.1, 0, -a], ao: 0.1, vary: 0.04 })));
  put(neck, [part(plate([[0, 0.05], [0.05, 0], [0, -0.07], [-0.05, 0]], 0.025), brass, { p: [0, -0.1, 0.2], r: [-0.25, 0, 0] })]);
  put(head, [
    part(rough(ico(0.15, 1), 0.008, 5), coat(plume, plume, sheen, -0.1, 0.16), { s: [0.95, 0.95, 1.1], ao: 0.1 }),
    part(hull([[0.06, 0, 0], [0.09, 0.01, 0.075, 0.07], [0.22, 0.005, 0.055, 0.05], [0.36, -0.02, 0.025, 0.025], [0.43, -0.055, 0]], 6), beak, { ao: 0.1 }),
    ...[-0.07, 0, 0.07].map((x, i) => part(cone(0.035, 0.2, 4), i === 1 ? sheen : plume, { p: [x, 0.12, -0.13], r: [-2.0, 0, -x * 4] })),
  ]);
  put(head, SIDES.map((s) => lit(octa(0.034), light, { p: [s * 0.105, 0.045, 0.105] })), glow);
  put(jaw, [part(hull([[-0.03, 0, 0], [0, -0.015, 0.055, 0.03], [0.14, -0.02, 0.035, 0.022], [0.25, -0.02, 0]], 5), leg, { ao: 0 })]);
  const quill = (len, w) => plate([[-w * 0.45, 0.02], [w * 0.45, 0.02], [w * 0.6, -len * 0.72], [0, -len], [-w * 0.6, -len * 0.72]], 0.022);
  const wings = SIDES.map((s) => {
    const arm = joint(body, s * 0.15, 0.14, 0.12);
    arm.rotation.order = 'YXZ';
    put(arm, [
      part(plate(mirror([[-0.04, 0.05], [0.4, 0.1], [0.44, -0.04], [0.3, -0.16], [0, -0.2]], s), 0.05), plume, { r: FLAT, ao: 0 }),
      ...[0.02, 0.13, 0.24, 0.35].map((x, i) => part(quill(0.4 + i * 0.025, 0.14), i % 2 ? dark : plume, { p: [s * x, -0.012 - i * 0.004, -0.06], r: [Math.PI / 2, 0, s * i * 0.06], ao: 0 })),
    ]);
    const hand = joint(arm, s * 0.41, 0, 0.03);
    hand.rotation.order = 'YXZ';
    put(hand, [
      part(plate(mirror([[-0.03, 0.06], [0.24, 0.04], [0.26, -0.03], [-0.02, -0.14]], s), 0.045), sheen, { r: FLAT, ao: 0 }),
      ...[0, 1, 2, 3, 4].map((i) => part(quill(0.46 + i * 0.035, 0.115), i % 2 ? plume : dark, { p: [s * (0.02 + i * 0.055), -0.01 - i * 0.004, -0.02], r: [Math.PI / 2, 0, s * (0.12 + i * 0.26)], ao: 0 })),
    ]);
    return { s, arm, hand };
  });
  const tail = joint(body, 0, -0.02, -0.36);
  put(tail, [-2, -1, 0, 1, 2].map((i) => part(quill(0.36 - Math.abs(i) * 0.03, 0.12), i % 2 ? plume : dark, { p: [i * 0.03, -Math.abs(i) * 0.006, 0.04], r: [Math.PI / 2, 0, -i * 0.2], ao: 0 })));
  const legs = SIDES.map((s) => {
    const foot = joint(null, s * 0.11, 0, 0.02);
    const knee = joint(null, s * 0.12, 0.24, -0.08);
    put(foot, [...[-0.5, 0, 0.5].map((a) => part(cone(0.024, 0.17, 4), leg, { p: [Math.sin(a) * 0.08, 0.02, 0.02 + Math.cos(a) * 0.08], r: [Math.PI / 2, 0, -a], ao: 0 })), part(cone(0.02, 0.1, 4), leg, { p: [0, 0.02, -0.05], r: [-Math.PI / 2, 0, 0], ao: 0 })]);
    span(body, [s * 0.1, -0.13, -0.02], knee, [0, 0, 0], 0.075, 0.035, dark);
    span(knee, [0, 0, 0], foot, [0, 0.02, 0], 0.024, 0.02, leg);
    return { s, foot, knee };
  });
  finish(3, 1.18);
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.14, 0], r: 0.12 }, back: { j: body, p: [0, 0.2, 0], size: 0.7 },
    spine: { j: body, pts: [[0, 0.24, 0.05, -0.4, 0, 0.5], [0, 0.18, -0.14, -0.7, 0, 0.5], [0, 0.1, -0.3, -1, 0, 0.45]] }, waist: { j: body, p: [0, 0, 0.02], r: [0.26, 0.28], hang: 0.3 },
  }, lookFrom(palette, { metal: brass, cloth: ruff, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.25, radius: 0.55,
    throws: { tint: '#7f8fd0', spark: '#c8d2ff', size: 0.9, trail: 0.4, mouth: [0.95, 0.65] },
    animate(pose) {
      const { time, attack, leap, cast, guard, hit, death, past = 0, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { gather, draw, loose } = gesture(cast, past);
      const live = 1 - death;
      const go = walk * live;
      const u = (stride / 1.7) % 1;
      const hop = go * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.2) / 0.8))));
      const calm = live * (1 - go) * (1 - Math.max(wind, strike, cast, hit));
      // It climbs to dive, and holds itself up on beating wings.
      const climb = leap ? wind : 0;
      const stoop = leap ? strike : 0;
      const peck = leap ? 0 : wind;
      const stab = leap ? 0 : strike;
      const beat = Math.sin(time * 15);
      const spread = Math.min(1, climb + stoop * 0.75 + hop * 0.55 + peck * 0.35 + stab * 0.3 + gather * 0.5 + loose * 0.4 + hit * 0.7 + death);
      const y = 0.52 + climb * (0.62 + beat * 0.04) + hop * 0.2 - stoop * 0.1 - stab * 0.06 - guard * 0.12 + Math.sin(time * 2.4) * 0.008 * calm;
      worn(pose);
      glow.level(live * (1 + wind * 0.7));
      body.position.set(tremble(time, Math.max(wind, draw)), lerp(y, 0.17, death), -wind * 0.12 + strike * 0.14 - hit * 0.14);
      body.rotation.set(-climb * 0.75 + stoop * 0.12 - peck * 0.3 + stab * 0.5 - gather * 0.2 + loose * 0.3 - hit * 0.4 + guard * 0.2 + hop * 0.12, 0, death * 2.75 + hit * 0.15);
      // Birds turn their heads in jerks.
      const beatNo = Math.floor(time * 1.5);
      const glance = Math.sin(beatNo * 2.4) * 0.55 * calm;
      neck.rotation.set(-peck * 0.55 + stab * 0.7 + climb * 0.35 + stoop * 0.55 - gather * 0.4 + loose * 0.5 + guard * 0.4, 0, 0);
      head.position.set(0, 0.2 - guard * 0.08, 0.08 + stab * 0.12 + stoop * 0.1 - peck * 0.06 + Math.sin(u * TAU) * 0.04 * go);
      head.rotation.set(-body.rotation.x * 0.8 - neck.rotation.x + stab * 1.15 + stoop * 0.3 + peck * 0.1 - loose * 0.2, glance, Math.sin(beatNo * 1.7) * 0.3 * calm);
      jaw.rotation.x = 0.03 + wind * 0.25 + stab * 0.35 + gather * 0.25 + loose * 0.75 + hit * 0.6 + death * 0.4;
      collar.rotation.set(0.25 + stab * 0.2, 0, 0);
      collar.scale.setScalar(1 + gather * 0.25 + climb * 0.1);
      for (const { s, arm, hand } of wings) {
        const flap = climb * (0.45 + beat * 0.5) + hop * (0.2 + Math.sin(u * TAU * 2) * 0.35) - stoop * 0.05 + peck * 0.35 + loose * 0.35 + gather * 0.15 + hit * 0.45;
        const lying = death * 0.32;
        // While the body rears up the wings stay level, so that they are seen from above.
        arm.rotation.set(-0.05 * (1 - spread) - body.rotation.x * climb, s * lerp(1.32, 0.08 + stoop * 0.75, spread), s * (lerp(-0.3, flap, spread) - lying));
        hand.rotation.set(0, s * lerp(0.12, stoop * 0.45, spread), s * lerp(-0.05, flap * 0.55 - 0.05, spread));
        arm.scale.set(lerp(0.85, 1.12, spread), 1, 1);
      }
      tail.rotation.set(0.08 + climb * -0.5 + Math.sin(time * 2.4) * 0.03 * live - stab * 0.35 + hop * 0.2 - guard * 0.2, 0, 0);
      tail.scale.set(0.8 + spread * 0.6, 1, 1);
      for (const { s, foot, knee } of legs) {
        const air = Math.max(climb, stoop, hop);
        foot.position.set(lerp(s * 0.11, -s * 0.09, death), lerp(climb * 0.42 + hop * 0.13 + stoop * 0.24, 0.44, death), lerp(0.02 + climb * 0.02 - stoop * 0.36 + hop * 0.04 - peck * 0.02 + (go ? Math.sin(u * TAU + s * 0.4) * 0.08 * go : 0), -0.12, death));
        foot.rotation.set(air * 0.9 + stoop * 0.6 - death * 2.4, s * 0.15, 0);
        const at = body.position;
        bendAt(knee, [lerp(s * 0.1, -s * 0.1, death), at.y + lerp(-0.13, 0.12, death), at.z - 0.02], foot, s * 0.02, 0, -0.08);
      }
    },
  };
}
