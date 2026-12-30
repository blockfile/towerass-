/** Great beasts of the upper tower: a dragon, a rearing serpent and an armoured scorpion-beetle. */
import * as THREE from 'three';
import { attach, box, cone, cyl, dodeca, ico, joint, lerp, octa, part, plate, solidMaterial, taper } from '../foes/forms.js';
import { belly, chain, dress, ellipse, grade, lamp, lights, limb, lookFrom, mirror, plant, rough, swing, tones, tremble } from './common.js';

const LIT = '#ffffff';
const small = 0.001;
const FLAT = [Math.PI / 2, 0, 0]; // lays a plate on the ground plane: its y becomes z

export function wyrm({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.62 });
  const { hide, dark, under, web, web2, horn, light } = tones(palette, {
    hide: ['#7d3b3a', 'main'], dark: ['#3a2030', 'dark'], under: ['#d29a5e', 'accent'], web: ['#a8563f', 'accent', 0.62], web2: ['#6a2f38', 'main', 0.6], horn: ['#e6d6b8'], light: ['#ffab5a', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const maw = lamp(light, 2.4);
  const skin = grade(dark, hide, -0.25, 0.3);
  const body = joint(object, 0, 1.02, 0);
  attach(body, [
    part(rough(taper(0.5, 0.4, 0.56, 0.66, 0.56), 0.03, 301), skin, { p: [0, 0.03, 0.32] }),
    part(rough(taper(0.44, 0.34, 0.48, 0.62, 0.6), 0.025, 302), skin, { p: [0, 0, -0.2] }),
    part(rough(taper(0.34, 0.26, 0.36, 0.34, 0.3), 0.02, 303), skin, { p: [0, 0.02, -0.6] }),
    ...[0.52, 0.28, 0.03, -0.22, -0.45].map((z, i) => part(taper(0.36 - i * 0.025, 0.24 - i * 0.02, 0.1, 0.24, 0.2), under, { p: [0, -0.25 + i * 0.012, z], r: [i === 0 ? -0.5 : -0.1, 0, 0] })),
    ...[0.45, 0.18, -0.09, -0.36, -0.62].map((z, i) => part(cone(0.075, 0.34 - i * 0.03, 4), horn, { p: [0, 0.38 - i * 0.025, z], r: [-0.65, 0, 0] })),
    ...[-1, 1].map((s) => part(rough(dodeca(0.2), 0.02, 305 + s), hide, { p: [s * 0.24, 0.2, 0.26], s: [0.9, 0.9, 1.2] })),
  ], solid);

  const neck = [joint(body, 0, 0.12, 0.56)];
  const throat = belly(hide, under, 0.02, 0.14);
  attach(neck[0], [part(rough(taper(0.27, 0.38, 0.56, 0.28, 0.42), 0.02, 310), throat, { p: [0, 0.24, 0] }), ...[0.12, 0.38].map((y) => part(cone(0.06, 0.26, 4), horn, { p: [0, y, -0.2], r: [-1.1, 0, 0] }))], solid);
  neck.push(joint(neck[0], 0, 0.48, 0));
  attach(neck[1], [part(rough(taper(0.21, 0.28, 0.5, 0.22, 0.29), 0.015, 311), throat, { p: [0, 0.21, 0] }), ...[0.1, 0.32].map((y) => part(cone(0.05, 0.22, 4), horn, { p: [0, y, -0.15], r: [-1.1, 0, 0] }))], solid);
  const head = joint(neck[1], 0, 0.45, 0);
  attach(head, [
    part(rough(taper(0.27, 0.32, 0.23, 0.26, 0.32), 0.014, 312), skin, { p: [0, 0.05, 0.05] }),
    part(taper(0.15, 0.22, 0.14, 0.4, 0.44), hide, { p: [0, 0.025, 0.36], r: [0.1, 0, 0] }),
    part(taper(0.12, 0.14, 0.08, 0.08, 0.12), dark, { p: [0, 0.075, 0.53] }),
    ...[-1, 1].flatMap((s) => [
      part(taper(0.13, 0.09, 0.05, 0.26, 0.2), dark, { p: [s * 0.11, 0.16, 0.16], r: [0.25, 0, -s * 0.35] }),
      ...chain([[s * 0.11, 0.13, -0.05], [s * 0.2, 0.27, -0.27], [s * 0.21, 0.31, -0.52]], 0.06, 0.012, horn),
      part(cone(0.045, 0.22, 4), horn, { p: [s * 0.2, 0, -0.06], r: [-1.9, 0, -s * 0.5] }),
      part(cone(0.03, 0.15, 4), horn, { p: [s * 0.18, -0.08, 0.02], r: [-1.9, 0, -s * 0.6] }),
      ...[0.24, 0.38, 0.5].map((z, i) => part(cone(0.018, 0.08 + (i === 2 ? 0.03 : 0), 4), horn, { p: [s * (0.092 - i * 0.012), -0.075, z], r: [Math.PI, 0, 0], ao: 0 })),
    ]),
  ], solid);
  lights(head, [-1, 1].map((s) => part(octa(0.045), LIT, { p: [s * 0.142, 0.095, 0.17], s: [0.6, 0.7, 1.4], r: [0, 0, s * 0.3] })), glow);
  const jaw = joint(head, 0, -0.06, 0.1);
  attach(jaw, [part(taper(0.2, 0.13, 0.07, 0.46, 0.4), dark, { p: [0, -0.035, 0.2] }), part(cone(0.04, 0.14, 4), horn, { p: [0, -0.1, 0.36], r: [2.7, 0, 0] }), ...[-1, 1].flatMap((s) => [0.24, 0.36].map((z) => part(cone(0.016, 0.075, 4), horn, { p: [s * 0.072, 0.03, z], ao: 0 })))], solid);
  const fire = joint(head, 0, -0.045, 0.2);
  lights(fire, [part(octa(0.1), LIT, { s: [0.7, 0.55, 1.7] })], maw);

  const tail = [];
  [[0.27, 0.19, 0.5], [0.19, 0.12, 0.5], [0.12, 0.06, 0.52]].forEach(([a, b, len], i) => {
    const j = i ? joint(tail[i - 1], 0, 0, -[0.5, 0.5][i - 1] * 0.94) : joint(body, 0, 0.04, -0.7);
    attach(j, [
      limb([0, 0, 0.05], [0, 0, -len], a * 0.62, b * 0.62, i === 1 ? hide : dark, { seg: 6 }),
      ...[0.12, 0.36].map((z) => part(cone(0.05 - i * 0.008, 0.2 - i * 0.03, 4), horn, { p: [0, a * 0.62, -z], r: [-0.8, 0, 0] })),
      ...(i === 2 ? [part(plate([[0, 0.12], [0.2, -0.12], [0.07, -0.16], [0, -0.42], [-0.07, -0.16], [-0.2, -0.12]], 0.045), web, { p: [0, 0, -len], r: FLAT })] : []),
    ], solid);
    tail.push(j);
  });

  // Wings: an arm out to the wrist, then three long fingers with skin between them
  const wings = [-1, 1].map((s) => {
    const root = joint(body, s * 0.2, 0.28, 0.24);
    root.rotation.order = 'YXZ';
    const m = (pts) => mirror(pts, s);
    attach(root, [
      limb([0, 0, 0], [s * 0.42, 0.03, -0.06], 0.075, 0.055, dark, { seg: 6 }), limb([s * 0.42, 0.03, -0.06], [s * 0.85, 0, 0.12], 0.058, 0.045, dark, { seg: 6 }),
      part(plate(m([[0, 0], [0.42, -0.06], [0.85, 0.1], [0.8, -0.62], [0.46, -0.7], [0.1, -0.86], [0, -0.5]]), 0.022), web, { r: FLAT, ao: 0, vary: 0.05 }),
      limb([s * 0.42, 0.02, -0.06], [s * 0.46, 0.02, -0.7], 0.025, 0.012, web2, { seg: 4 }),
      part(cone(0.035, 0.24, 4), horn, { p: [s * 0.86, 0.05, 0.24], r: [1.2, 0, 0] }),
    ], solid);
    const tip = joint(root, s * 0.85, 0, 0.12);
    tip.rotation.order = 'YXZ';
    attach(tip, [
      ...[[1.25, -0.12, 0.034], [0.98, -0.72, 0.028], [0.5, -0.98, 0.024], [-0.05, -0.74, 0.022]].map(([x, z, r]) => limb([0, 0.012, 0], [s * x, 0.012, z], r, 0.008, dark, { seg: 4 })),
      part(plate(m([[0, 0], [1.25, -0.12], [0.98, -0.34], [0.98, -0.72], [0.68, -0.7], [0.5, -0.98], [0.26, -0.72], [-0.05, -0.74]]), 0.02), web, { r: FLAT, ao: 0, vary: 0.05 }),
    ], solid);
    return { s, root, tip };
  });

  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => {
    const front = f > 0;
    const [l1, l2] = front ? [0.44, 0.52] : [0.5, 0.52];
    const hip = joint(body, s * (front ? 0.27 : 0.24), front ? -0.08 : -0.02, front ? 0.36 : -0.42);
    attach(hip, [part(rough(taper(front ? 0.19 : 0.23, 0.12, l1 + 0.12, front ? 0.24 : 0.36, 0.14), 0.012, 320 + s + f * 2), skin, { p: [s * 0.03, -l1 / 2 + 0.03, 0] })], solid);
    const knee = joint(hip, s * 0.03, -l1, 0);
    attach(knee, [part(taper(0.12, 0.08, l2, 0.14, 0.09), dark, { p: [0, -l2 / 2 + 0.02, 0] }), part(taper(0.12, 0.17, 0.09, 0.14, 0.24), hide, { p: [0, -l2 + 0.045, 0.05] }), ...[-0.055, 0, 0.055].map((x) => part(cone(0.022, 0.12, 4), horn, { p: [x, -l2 + 0.03, 0.2], r: [1.75, 0, 0], ao: 0 }))], solid);
    return { s, front, hip, knee, l1, l2, z: front ? 0.42 : -0.38 };
  });

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.19, 0.02], r: 0.18 }, back: { j: body, p: [0, 0.3, -0.2], size: 1.0 },
    spine: { j: body, pts: [[0, 0.32, 0.42, -0.35, 0, 1.25], [0, 0.3, 0.08, -0.45, 0, 1.15], [0, 0.26, -0.26, -0.55, 0, 1.05], [0, 0.22, -0.58, -0.7, 0, 0.95], [-0.24, 0.3, 0.3, -0.2, 0.7, 0.9], [0.24, 0.3, 0.3, -0.2, -0.7, 0.9]] }, waist: { j: body, p: [0, 0, 0], r: [0.36, 0.46], tilt: 0.12, hang: 0.5 },
  }, lookFrom(palette, { metal: '#c29a55', cloth: web, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 2.1, radius: 1.15,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const breath = Math.sin(time * 1.7) * live;
      const n = heavy ? 1.15 : 1;
      worn(pose);
      glow.level(live * (1 + wind * 0.6 + cast * 0.4));
      maw.level(live * (0.35 + wind * 0.9 + cast * 1.1 + strike * 0.5));
      fire.scale.setScalar(Math.max(small, (0.5 + wind * 0.7 + strike * 0.9 + cast * 1.5) * live));
      body.position.set(tremble(time, wind), lerp(0.87 + breath * 0.015 + wind * 0.08 - strike * 0.12 - guard * 0.16 + cast * 0.02, 0.36, death), -wind * 0.22 + strike * 0.24 * n - hit * 0.14);
      body.rotation.set(-wind * 0.34 * n + strike * 0.16 - cast * 0.18 - hit * 0.14 + guard * 0.08, hit * 0.12, death * 0.32);
      const pitch = body.rotation.x;
      // Wound up: the neck coils back and high. Strike: it straightens and snaps.
      const n1 = lerp(0.72 + breath * 0.03 - wind * 0.42 + strike * 0.62 - cast * 0.2 + guard * 0.75 - hit * 0.55, 1.65, death);
      const n2 = lerp(-0.3 - breath * 0.03 - wind * 0.55 + strike * 0.75 + cast * 0.25 + guard * 0.2 - hit * 0.3, 0.35, death);
      neck[0].rotation.set(n1, 0, Math.sin(time * 0.8) * 0.06 * live + hit * 0.25 + death * 0.3);
      neck[1].rotation.set(n2, Math.sin(time * 0.8 + 0.7) * 0.1 * live, hit * 0.3);
      head.rotation.set(lerp(0.12 + wind * 0.32 + strike * 0.12 - cast * 0.12 - hit * 0.4 + guard * 0.3, 0.05, death) - (n1 + n2 + pitch), Math.sin(time * 0.8 + 1.2) * 0.1 * live, 0);
      jaw.rotation.x = 0.08 + breath * 0.02 + wind * 0.35 + strike * 0.7 + cast * 0.75 + hit * 0.4 + death * 0.25;
      tail.forEach((t, i) => t.rotation.set((i ? 0.06 : 0.22) + wind * (i ? 0.2 : 0.3) - strike * 0.12 - guard * 0.05 - death * (i ? 0.02 : 0.3), Math.sin(time * 1.25 - i * 0.8) * (0.16 + i * 0.05) * live + strike * (i - 0.5) * 0.35 + guard * 0.5 + death * 0.35, 0));
      const beat = Math.sin(time * 1.7 + 0.4) * live;
      for (const { s, root, tip } of wings) {
        root.rotation.set(-0.12 + wind * 0.72 + strike * 0.2, s * (0.42 - wind * 0.62 + strike * 0.35 - cast * 0.45 - guard * 1.15 - death * 0.1), s * lerp(0.62 + beat * 0.05 - wind * 0.22 - strike * 0.85 + cast * 0.1 - guard * 0.45 - hit * 0.35, -0.12 - (s > 0 ? 0.25 : 0), death));
        tip.rotation.set(0, s * (0.95 - wind * 1.0 - strike * 0.45 - cast * 0.75 - guard * 1.7 - death * 0.3), s * lerp(-0.42 - beat * 0.04 + wind * 0.5 + strike * 0.25 + cast * 0.3 + guard * 0.3, 0.05, death));
      }
      for (const { s, front, hip, knee, l1, l2, z } of legs) {
        const lift = front ? wind * (heavy ? 0.42 : s < 0 ? 0.42 : 0) : 0;
        plant(body, hip, knee, l1, l2, 0.02 + lift, z + (front ? wind * 0.06 + strike * 0.38 + (lift ? 0.12 : 0) : -strike * 0.08) + death * (front ? 0.25 : -0.2), front ? -1 : 1);
        hip.rotation.z = s * (0.17 + guard * 0.1 + death * 0.55);
      }
    },
  };
}

export function serpent({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.58 });
  const { hide, dark, under, hoodC, fang, light } = tones(palette, {
    hide: ['#3f7a6a', 'main'], dark: ['#1f3a3f', 'dark'], under: ['#cdb98a', 'accent'], hoodC: ['#b5803f', 'accent', 0.72], fang: ['#efe6d2'], light: ['#ffd76a', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const cHide = new THREE.Color(hide);
  const cDark = new THREE.Color(dark);
  const cUnder = new THREE.Color(under);
  // Banded coils: dark saddles over the main scales, pale where the belly shows
  const banded = (n, low) => (x, y, z) => (y < low ? cUnder : Math.floor(((Math.atan2(x, z) + Math.PI) / (Math.PI * 2)) * n + 0.01) % 3 === 0 ? cDark : cHide);
  const ring = (R, tube, seg, seed) => {
    const g = rough(new THREE.TorusGeometry(R, tube, 7, seg), tube * 0.09, seed);
    g.rotateX(Math.PI / 2);
    return g;
  };
  const crest = (n, R, tube) => ellipse(n, R, R).map(([x, z, a]) => part(cone(tube * 0.3, tube * 0.85, 4), dark, { p: [x * 1.02, tube * 0.98, z * 1.02], r: [0, a, 0] }));
  const low = joint(object, 0, 0.27, 0);
  attach(low, [part(ring(0.76, 0.28, 18, 401), banded(18, -0.14), { ao: 0.35 }), ...crest(9, 0.76, 0.28)], solid);
  const high = joint(object, 0, 0.62, -0.05);
  attach(high, [part(ring(0.46, 0.25, 15, 402), banded(15, -0.12), { ao: 0.35 }), ...crest(7, 0.46, 0.25)], solid);

  const neck = [];
  const throat = belly(hide, under, 0.03, 0.13);
  for (let i = 0; i < 5; i++) {
    const j = i ? joint(neck[i - 1], 0, 0.36, 0) : joint(object, 0, 0.68, -0.22);
    const r0 = 0.245 - i * 0.018;
    attach(j, [
      part(rough(cyl(r0 - 0.018, r0, 0.42, 7), 0.012, 410 + i), throat, { p: [0, 0.18, 0], ao: 0.12 }),
      part(cyl(r0 - 0.004, r0 + 0.004, 0.09, 7), i % 2 ? dark : hide, { p: [0, 0.3, -0.014], s: [1, 1, 0.98] }),
      ...[0.06, 0.24].map((y) => part(cone(0.05, 0.2, 4), dark, { p: [0, y, -r0 - 0.02], r: [-1.0, 0, 0] })),
    ], solid);
    neck.push(j);
  }
  // Hood, with two watching marks
  const hood = joint(neck[3], 0, 0.02, 0);
  attach(hood, [-1, 1].flatMap((s) => [
    part(plate(mirror([[0.05, -0.22], [0.3, -0.06], [0.5, 0.24], [0.44, 0.52], [0.22, 0.68], [0.05, 0.64]], s), 0.07), belly(dark, hoodC, -0.02, 0.01), { p: [0, 0, -0.03], r: [0, -s * 0.22, 0] }),
    ...[[0.2, -0.05, 0.36, -0.95], [0.34, 0.2, 0.4, -1.15], [0.34, 0.46, 0.32, -1.5]].map(([x, y, len, a]) => part(taper(0.02, 0.05, len, 0.02, 0.05), dark, { p: [s * x, y, 0.05 - x * 0.2], r: [0, 0, s * a] })),
  ]), solid);
  lights(hood, [-1, 1].map((s) => part(plate([[0, 0.1], [0.055, 0], [0, -0.1], [-0.055, 0]], 0.03), LIT, { p: [s * 0.29, 0.31, 0.095], r: [0, -s * 0.22, s * 0.3] })), glow);

  const head = joint(neck[4], 0, 0.36, 0);
  attach(head, [
    part(rough(taper(0.27, 0.37, 0.2, 0.3, 0.38), 0.014, 420), grade(dark, hide, -0.05, 0.14), { p: [0, 0.03, 0.04] }),
    part(taper(0.17, 0.26, 0.13, 0.3, 0.34), hide, { p: [0, 0.01, 0.33], r: [0.12, 0, 0] }),
    ...[-1, 1].flatMap((s) => [
      part(taper(0.12, 0.08, 0.05, 0.28, 0.2), dark, { p: [s * 0.13, 0.13, 0.14], r: [0.25, 0, -s * 0.35] }),
      part(cone(0.055, 0.24, 4), under, { p: [s * 0.19, 0.05, -0.12], r: [-1.75, 0, -s * 0.5] }),
      part(cone(0.026, 0.2, 4), fang, { p: [s * 0.075, -0.13, 0.43], r: [Math.PI + 0.12, 0, 0], ao: 0 }),
    ]),
  ], solid);
  lights(head, [-1, 1].map((s) => part(octa(0.045), LIT, { p: [s * 0.155, 0.07, 0.18], s: [0.6, 0.75, 1.3], r: [0, 0, s * 0.3] })), glow);
  const jaw = joint(head, 0, -0.06, 0.06);
  attach(jaw, [part(taper(0.23, 0.15, 0.06, 0.42, 0.36), under, { p: [0, -0.02, 0.2] }), part(box(0.1, 0.02, 0.3), '#8a2f45', { p: [0, 0.015, 0.2], ao: 0 }), part(plate([[-0.012, 0], [0.012, 0], [0.012, 0.24], [0.05, 0.36], [0, 0.29], [-0.05, 0.36], [-0.012, 0.24]], 0.012), '#c24a62', { p: [0, 0.03, 0.3], r: [1.45, 0, 0], ao: 0 })], solid);

  const tail = [joint(low, 0.74, -0.06, -0.12)];
  attach(tail[0], [limb([-0.03, 0, 0.12], [0.18, -0.03, -0.42], 0.2, 0.12, hide, { seg: 6 })], solid);
  tail.push(joint(tail[0], 0.18, -0.03, -0.42));
  attach(tail[1], [limb([0, 0, 0], [0.14, 0.22, -0.32], 0.12, 0.06, dark, { seg: 6 }), ...[0, 1, 2].map((i) => part(octa(0.075 - i * 0.015), under, { p: [0.15 + i * 0.025, 0.29 + i * 0.1, -0.35 - i * 0.03] })), part(cone(0.03, 0.2, 4), fang, { p: [0.23, 0.62, -0.44], r: [-0.25, 0, -0.25] })], solid);

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.15, 0], r: 0.2 }, back: { j: neck[2], p: [0, 0.15, -0.2], size: 1.1 },
    spine: { j: neck[1], pts: [[0, -0.12, -0.24, -0.95, 0, 1.0], [0, 0.18, -0.24, -0.95, 0, 0.95], [0, 0.46, -0.22, -0.95, 0, 0.9], [-0.2, 0.05, -0.12, -0.5, 1.1, 0.8], [0.2, 0.05, -0.12, -0.5, -1.1, 0.8]] }, waist: { j: high, p: [0, 0.1, 0], r: [0.8, 0.8], tilt: 0.1, hang: 0.45 },
  }, lookFrom(palette, { metal: '#c7a052', cloth: hoodC, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 2.55, radius: 1.1,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const n = heavy ? 1.03 : 1;
      worn(pose);
      glow.level(live * (1 + wind * 0.7 + cast * 0.9));
      low.rotation.y = -time * 0.16 * live - wind * 0.25 + strike * 0.3;
      low.scale.set(1 + strike * 0.04 + death * 0.12, 1 - death * 0.3, 1 + death * 0.12);
      high.rotation.set(0.05, time * 0.12 + wind * 0.5 - strike * 0.4, 0.06);
      high.position.set(0, 0.62 + Math.sin(time * 1.6) * 0.012 * live + guard * 0.16 - death * 0.24, -0.05 - wind * 0.06);
      high.scale.set(1 - guard * 0.1, 1 - death * 0.25, 1 - guard * 0.1);
      neck[0].position.set(tremble(time, wind), 0.68 - death * 0.32 - guard * 0.05, -0.22 - wind * 0.14 + strike * 0.2);
      // [idle, wound up, strike, cast, guard, hit, death] for each joint: an S that coils back, then straightens forward
      const S = [
        [-0.38, -0.12, 1.22, 0.3, -0.35, -0.3, 0.15],
        [-0.1, -0.35, 0.52, 0.15, 0.1, -0.25, 0.1],
        [0.32, -0.2, 0.05, -0.3, 0.75, -0.2, 0.15],
        [0.42, 0.05, -0.2, -0.4, 0.75, -0.15, 0.1],
        [0.3, 0.45, -0.15, -0.35, 0.45, 0.1, 0.1],
      ];
      let sum = 0;
      neck.forEach((j, i) => {
        const [idle, w, s, c, g, h, d] = S[i];
        const sway = Math.sin(time * 1.1 - i * 0.55) * live;
        const x = lerp(idle + sway * 0.04 + w * wind + s * strike * n + c * cast + g * guard + h * hit, d, death);
        sum += x;
        j.rotation.set(x, sway * 0.05, sway * 0.07 * (1 - strike) + hit * 0.16 + death * (i === 0 ? 1.35 : 0.12));
      });
      hood.scale.set(1 + wind * 0.75 + cast * 0.35 - strike * 0.25 - guard * 0.1 - death * 0.45, 1, 1);
      head.rotation.set(lerp(0.1 + wind * 0.28 + strike * 0.35 - cast * 0.75 - hit * 0.3 + guard * 0.35, 0.4, death) - sum, Math.sin(time * 1.1 - 3) * 0.1 * live, death * 0.2);
      jaw.rotation.x = 0.06 + wind * 0.75 + strike * 0.9 + cast * 0.8 + hit * 0.5 + death * 0.3;
      tail[0].rotation.set(0, Math.sin(time * 1.3) * 0.12 * live, 0);
      const rattle = Math.max(wind, cast * 0.8) * live;
      tail[1].rotation.set(-0.1 - rattle * 0.35 + death * 0.9, Math.sin(time * 1.3 - 0.7) * 0.2 * live, Math.sin(time * 38) * 0.14 * rattle);
    },
  };
}

export function scarab({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.55, metalness: 0.15 });
  const { shell, dark, plateC, tip, light } = tones(palette, {
    shell: ['#8a5a34', 'main'], dark: ['#3b2a2c', 'dark'], plateC: ['#c9985a', 'accent'], tip: ['#ecdcb8', 'accent', 1.35], light: ['#ffb14f', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const inner = lamp(light, 1.7);
  const carapace = grade(dark, shell, -0.2, 0.22);
  const body = joint(object, 0, 0.56, 0);
  attach(body, [
    part(rough(ico(0.46, 1), 0.03, 501), dark, { p: [0, -0.02, -0.3], s: [1.0, 0.62, 1.3] }),
    // Shield over the shoulders, ridged and edged
    part(rough(ico(0.42, 1), 0.02, 502), carapace, { p: [0, 0.08, 0.32], s: [1.25, 0.72, 0.9] }),
    part(taper(0.78, 1.02, 0.09, 0.3, 0.42), plateC, { p: [0, 0.1, 0.4], r: [0.35, 0, 0] }),
    ...[-0.3, 0, 0.3].map((x, i) => part(cone(0.07, i === 1 ? 0.36 : 0.26, 4), tip, { p: [x, 0.38 - Math.abs(x) * 0.25, 0.26], r: [-0.6, 0, -x * 1.2] })),
    part(rough(dodeca(0.2), 0.015, 503), dark, { p: [0, 0.02, -0.84], s: [1.1, 0.9, 0.9] }),
  ], solid);
  const core = joint(body, 0, 0.13, -0.32);
  lights(core, [part(ico(0.34), LIT, { s: [0.95, 0.42, 1.3] })], inner);
  const lids = [-1, 1].map((s) => {
    const j = joint(body, s * 0.05, 0.24, 0.12);
    j.rotation.order = 'YXZ';
    attach(j, [
      part(rough(ico(0.4, 1), 0.018, 505 + s), carapace, { p: [s * 0.2, -0.1, -0.46], s: [0.72, 0.74, 1.42], r: [0.04, -s * 0.08, 0] }),
      ...[0.1, 0.45, 0.8].map((z, i) => part(taper(0.14 - i * 0.02, 0.2 - i * 0.03, 0.06, 0.12, 0.2), plateC, { p: [s * 0.24, [0.17, 0.2, 0.08][i], -z], r: [i === 2 ? -0.55 : i ? -0.05 : 0.3, 0, -s * 0.3] })),
    ], solid);
    return { s, j };
  });

  const head = joint(body, 0, -0.02, 0.62);
  attach(head, [
    part(rough(taper(0.34, 0.42, 0.24, 0.24, 0.32), 0.015, 510), carapace, { p: [0, 0, 0.06] }),
    part(taper(0.26, 0.34, 0.07, 0.14, 0.2), plateC, { p: [0, 0.13, 0.1], r: [0.3, 0, 0] }),
    ...chain([[0, 0.12, 0.16], [0, 0.32, 0.36], [0, 0.56, 0.4]], 0.075, 0.014, tip),
    ...[-1, 1].flatMap((s) => chain([[s * 0.11, -0.09, 0.2], [s * 0.17, -0.12, 0.36], [s * 0.05, -0.13, 0.46]], 0.045, 0.012, tip)),
  ], solid);
  lights(head, [-1, 1].flatMap((s) => [[0.13, 0.03, 0.04], [0.07, 0.075, 0.026]].map(([x, y, r]) => part(octa(r), LIT, { p: [s * x, y, 0.215], s: [1.1, 0.8, 0.7] }))), glow);

  // Claws: arm, forearm with the fixed jaw, and a moving jaw
  const claws = [-1, 1].map((s) => {
    const arm = joint(body, s * 0.4, -0.04, 0.46);
    arm.rotation.order = 'YXZ';
    attach(arm, [limb([0, 0, 0], [s * 0.1, 0.02, 0.44], 0.1, 0.075, dark, { seg: 6 }), part(rough(dodeca(0.13), 0.01, 520 + s), plateC, { p: [s * 0.1, 0.03, 0.44] })], solid);
    const fore = joint(arm, s * 0.1, 0.02, 0.44);
    fore.rotation.order = 'YXZ';
    attach(fore, [
      limb([0, 0, 0], [0, 0, 0.26], 0.07, 0.1, dark, { seg: 6 }),
      part(rough(ico(0.23, 1), 0.015, 522 + s), carapace, { p: [0, 0.01, 0.4], s: [1.05, 0.72, 1.25] }),
      part(taper(0.14, 0.24, 0.06, 0.22, 0.34), plateC, { p: [0, 0.16, 0.38] }),
      ...chain([[s * 0.13, 0, 0.54], [s * 0.22, 0, 0.78], [s * 0.12, 0, 1.04]], 0.1, 0.02, shell, { seg: 6 }),
      ...[0.7, 0.84].map((z) => part(cone(0.03, 0.09, 4), tip, { p: [s * 0.12, 0, z], r: [0, 0, s * 1.57] })),
    ], solid);
    const finger = joint(fore, -s * 0.1, 0, 0.54);
    attach(finger, [...chain([[0, 0, 0], [-s * 0.08, 0, 0.2], [s * 0.05, 0, 0.42]], 0.08, 0.018, shell, { seg: 6 }), ...[0.14, 0.26].map((z) => part(cone(0.026, 0.08, 4), tip, { p: [-s * 0.01, 0, z], r: [0, 0, -s * 1.57] }))], solid);
    return { s, arm, fore, finger };
  });

  // Six legs in two sets of three that step in turn
  const sets = [0, 1].map((k) => {
    const g = joint(object, 0, 0.56, 0);
    attach(g, [-1, 1].flatMap((s) => [0.26, -0.18, -0.62].map((z, i) => ((i + (s > 0 ? 1 : 0)) % 2 === k ? [
      limb([s * 0.3, -0.02, z], [s * 0.74, 0.24, z * 1.35 + 0.04], 0.07, 0.05, shell, { seg: 5 }),
      limb([s * 0.74, 0.24, z * 1.35 + 0.04], [s * 0.98, -0.2, z * 1.6], 0.05, 0.034, dark, { seg: 5 }),
      limb([s * 0.98, -0.2, z * 1.6], [s * 1.06, -0.55, z * 1.75], 0.032, 0.008, tip, { seg: 4 }),
      part(cone(0.03, 0.13, 4), tip, { p: [s * 0.76, 0.31, z * 1.35 + 0.04], r: [0, 0, -s * 0.5] }),
    ] : [])).flat()), solid);
    return g;
  });

  const tail = [];
  for (let i = 0; i < 5; i++) {
    const j = i ? joint(tail[i - 1], 0, 0.33, 0) : joint(body, 0, 0.04, -0.88);
    const r = 0.155 - i * 0.017;
    attach(j, [
      part(rough(cyl(r * 0.8, r, 0.34, 6), 0.012, 530 + i), belly(shell, dark, -0.04, 0.08), { p: [0, 0.16, 0] }),
      part(taper(r * 1.3, r * 1.75, 0.1, r * 0.9, r * 1.4), plateC, { p: [0, 0.27, -r * 0.45] }),
      part(cone(0.035, 0.15, 4), tip, { p: [0, 0.22, -r * 1.15], r: [-1.1, 0, 0] }),
      ...(i === 4 ? [part(rough(ico(0.15, 1), 0.01, 540), carapace, { p: [0, 0.42, 0], s: [1, 1.2, 1] })] : []),
    ], solid);
    tail.push(j);
  }
  const sting = joint(tail[4], 0, 0.54, 0);
  lights(sting, chain([[0, -0.02, 0], [0, 0.16, 0.03], [0, 0.32, 0.12]], 0.06, 0.008, LIT), glow);

  const worn = dress(adorn, {
    head: { j: body, p: [0, 0.42, 0.28], r: 0.3 }, back: { j: body, p: [0, 0.32, -0.05], size: 1.1 },
    spine: { j: body, pts: [[-0.4, 0.26, 0.3, 0, 0.8, 0.9], [0.4, 0.26, 0.3, 0, -0.8, 0.9], [-0.28, 0.36, -0.3, -0.3, 0.5, 1], [0.28, 0.36, -0.3, -0.3, -0.5, 1]] }, waist: { j: body, p: [0, 0.02, -0.22], r: [0.6, 0.74], tilt: 0.08, hang: 0.4 },
  }, lookFrom(palette, { metal: plateC, cloth: shell, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.75, radius: 1.1,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const breath = Math.sin(time * 1.9) * live;
      worn(pose);
      glow.level(live * (1 + wind * 0.9 + cast * 0.4));
      inner.level(live * (0.55 + cast * 0.9 + wind * 0.2));
      body.position.set(tremble(time, wind), lerp(0.56 + breath * 0.012 + wind * 0.13 - strike * 0.08 - guard * 0.16 + cast * 0.04, 0.26, death), -wind * 0.2 + strike * 0.26 - hit * 0.14);
      body.rotation.set(-wind * 0.3 + strike * 0.14 - hit * 0.22 + guard * 0.1 - cast * 0.1, hit * 0.14, death * 0.22);
      head.rotation.set(wind * 0.1 + strike * 0.25 + guard * 0.2 + breath * 0.03 - hit * 0.2, Math.sin(time * 0.9) * 0.1 * live, 0);
      for (const { s, j } of lids) {
        const open = cast + breath * 0.012 + death * 0.18;
        j.rotation.set(open * 0.5, -s * open * 0.55, s * open * 0.45);
      }
      core.scale.setScalar(1 + cast * 0.12 * (1 + Math.sin(time * 14) * 0.3) - death * 0.2);
      for (const { s, arm, fore, finger } of claws) {
        const lead = heavy ? 1 : s < 0 ? 1 : 0.7;
        // Wound up: arms flung wide and high, jaws gaping. Strike: they clash together in front.
        arm.rotation.set(lerp(-0.12 + breath * 0.03 - wind * 0.6 * lead + strike * 0.05 - guard * 0.35 - cast * 0.35 + hit * 0.2, 0.25, death), s * (0.55 + wind * 0.75 * lead - strike * 0.6 - guard * 0.75 + cast * 0.45 + death * 0.4), 0);
        fore.rotation.set(0.08 - wind * 0.15 + strike * 0.15 - guard * 0.2 - cast * 0.3, -s * (0.75 - wind * 0.5 - strike * 0.45 + guard * 0.25 - cast * 0.45 - death * 0.2), 0);
        finger.rotation.y = -s * (0.22 + breath * 0.05 + wind * 0.7 - strike * 0.3 - guard * 0.15 + cast * 0.5 + hit * 0.3 - death * 0.1);
      }
      const step = Math.sin(time * 2.2) * live;
      sets.forEach((g, i) => {
        const k = i ? 1 : -1;
        g.position.set(0, 0.56 + Math.max(0, step * k) * 0.02 - death * 0.2, strike * 0.1);
        g.rotation.set(0, step * k * 0.03 + strike * k * 0.08, 0);
        g.scale.set(1 + death * 0.18 + guard * 0.05, 1 - death * 0.35, 1);
      });
      // The tail arches over the back; on a heavy blow it stabs past the head
      const stab = strike * (heavy ? 1 : 0.55);
      const T = [[-0.75, -0.15, 0.75, 0.1, -0.25], [0.45, -0.3, 0.25, -0.15, -0.1], [0.62, -0.25, -0.1, -0.2, 0.1], [0.68, 0.05, -0.2, -0.2, 0.15], [0.6, 0.3, -0.35, -0.1, 0.1]];
      tail.forEach((t, i) => {
        const [idle, w, s, c, d] = T[i];
        t.rotation.set(lerp(idle + Math.sin(time * 1.5 - i * 0.5) * 0.03 * live + w * wind + s * stab * 1.15 + c * cast + guard * 0.06 - hit * 0.08, d, death), 0, Math.sin(time * 1.2 - i * 0.6) * 0.05 * live + hit * 0.08 + death * (i ? 0.12 : 1.1));
      });
      sting.scale.setScalar(1 + wind * 0.8 + strike * 0.25);
    },
  };
}
