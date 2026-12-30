/** Creatures of the Forest of Echoes: bark, moss, bone and moonlight. */
import * as THREE from 'three';
import { attach, box, cone, cyl, dodeca, ico, joint, lerp, octa, part, plate, solidMaterial, taper, torus } from '../foes/forms.js';
import { chain, dress, grade, lamp, lights, limb, lookFrom, mirror, rough, swing, tones, tremble } from './common.js';

const LIT = '#ffffff';
const small = 0.001;

export function wolf({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial();
  const { low, high, dark, pale, haunch, maneLow, maneHigh, claw, light } = tones(palette, {
    low: ['#26364a', 'dark'], high: ['#506a7d', 'main'], dark: ['#24324a', 'dark', 0.9], pale: ['#8ba5ad', 'accent'], haunch: ['#40566a', 'main', 0.7],
    maneLow: ['#2f7f80', 'glow', 0.32], maneHigh: ['#8ff0dc', 'glow', 0.95], claw: ['#efe9da'], light: ['#6ff0d4', 'glow'],
  });
  const fur = grade(low, high, 0, 0.42);
  const mane = solidMaterial({ emissive: maneLow, emissiveIntensity: 0.8 });
  const glow = lamp(light, 1.7);
  const body = joint(object, 0, 0.8, 0);
  attach(body, [
    part(rough(taper(0.36, 0.3, 0.44, 0.62, 0.5), 0.02, 3), fur, { p: [0, 0.03, 0.2] }),
    part(rough(taper(0.27, 0.22, 0.32, 0.6, 0.54), 0.018, 4), fur, { p: [0, 0, -0.3], r: [-0.08, 0, 0] }),
    part(rough(taper(0.3, 0.26, 0.34, 0.34, 0.28), 0.018, 5), fur, { p: [0, 0.01, -0.54] }),
    part(taper(0.2, 0.14, 0.14, 0.3, 0.2), pale, { p: [0, -0.2, 0.34], r: [-0.35, 0, 0] }),
  ], solid);
  // Hackles: lit fur with a few strands of pure light. They stand up before a leap.
  const ruff = joint(body, 0, 0.18, 0.2);
  const hackles = [];
  const strands = [];
  for (let i = 0; i < 7; i++) {
    const z = 0.22 - i * 0.16;
    const h = 0.36 - Math.abs(i - 1.5) * 0.035;
    for (const s of [-1, 1]) hackles.push(part(cone(0.09, h, 4), grade(maneLow, maneHigh, 0, 0.36), { p: [s * 0.07, 0.08, z], r: [-0.85, 0, -s * 0.3] }));
    if (i % 2 === 0) strands.push(part(cone(0.035, h * 0.95, 4), LIT, { p: [0, 0.16, z - 0.02], r: [-0.95, 0, 0] }));
  }
  attach(ruff, hackles, mane);
  lights(ruff, strands, glow);

  const neck = joint(body, 0, 0.14, 0.46);
  attach(neck, [
    part(rough(taper(0.24, 0.34, 0.36, 0.26, 0.38), 0.018, 6), fur, { p: [0, 0.12, 0.08], r: [0.65, 0, 0] }),
    ...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => part(cone(0.08, 0.3, 4), pale, { p: [s * (0.17 - i * 0.03), 0.02 + i * 0.09, 0.06 + i * 0.03], r: [-1.9 + i * 0.25, 0, -s * 0.55] }))),
  ], solid);
  const head = joint(neck, 0, 0.27, 0.23);
  attach(head, [
    part(rough(taper(0.23, 0.26, 0.22, 0.2, 0.27), 0.012, 7), grade(low, high, -0.2, 0.15), { p: [0, 0.03, 0.02] }),
    part(taper(0.11, 0.15, 0.11, 0.28, 0.31), high, { p: [0, 0, 0.25], r: [0.1, 0, 0] }),
    part(box(0.075, 0.055, 0.05), '#141a26', { p: [0, 0.03, 0.405], ao: 0 }),
    ...[-1, 1].flatMap((s) => [
      part(cone(0.075, 0.24, 4), dark, { p: [s * 0.095, 0.23, -0.04], r: [-0.12, 0.7, -s * 0.2] }),
      part(cone(0.075, 0.2, 4), pale, { p: [s * 0.15, -0.03, 0], r: [-1.7, 0, -s * 0.5] }),
      part(cone(0.014, 0.07, 4), claw, { p: [s * 0.05, -0.085, 0.35], r: [Math.PI, 0, 0], ao: 0 }),
      part(taper(0.09, 0.07, 0.03, 0.05, 0.04), dark, { p: [s * 0.075, 0.1, 0.13], r: [0.3, 0, -s * 0.35] }),
    ]),
  ], solid);
  lights(head, [-1, 1].map((s) => part(octa(0.032), LIT, { p: [s * 0.08, 0.062, 0.148], s: [1.3, 0.75, 0.6] })), glow);
  const jaw = joint(head, 0, -0.06, 0.1);
  attach(jaw, [part(taper(0.1, 0.075, 0.05, 0.25, 0.22), dark, { p: [0, -0.03, 0.12] }), part(box(0.055, 0.02, 0.18), '#a8505f', { p: [0, 0, 0.12], ao: 0 }), ...[-1, 1].map((s) => part(cone(0.012, 0.055, 4), claw, { p: [s * 0.036, 0.015, 0.22], ao: 0 }))], solid);

  const legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([s, f]) => {
    const front = f > 0;
    const hip = joint(body, s * 0.14, front ? -0.02 : 0.02, front ? 0.32 : -0.56);
    attach(hip, [part(rough(taper(0.15, 0.09, 0.42, front ? 0.19 : 0.27, 0.11), 0.01, 20 + s + f), haunch, { p: [s * 0.015, -0.17, 0] })], solid);
    const knee = joint(hip, s * 0.01, -0.36, 0);
    attach(knee, [part(taper(0.085, 0.065, 0.36, 0.1, 0.075), dark, { p: [0, -0.16, 0] })], solid);
    const paw = joint(knee, 0, -0.33, 0);
    attach(paw, [part(taper(0.1, 0.12, 0.08, 0.13, 0.2, -0.03), haunch, { p: [0, -0.05, 0.04] }), ...[-0.035, 0, 0.035].map((x) => part(cone(0.012, 0.05, 4), claw, { p: [x, -0.07, 0.15], r: [1.6, 0, 0], ao: 0 }))], solid);
    return { s, front, hip, knee, paw };
  });
  const tail = [joint(body, 0, 0.12, -0.68)];
  attach(tail[0], [part(taper(0.1, 0.17, 0.32, 0.1, 0.16), fur, { p: [0, 0.14, 0] })], solid);
  tail.push(joint(tail[0], 0, 0.27, 0));
  attach(tail[1], [part(cone(0.12, 0.42, 5), grade(maneLow, maneHigh, 0, 0.4), { p: [0, 0.18, 0] })], mane);

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.16, 0], r: 0.14 }, back: { j: body, p: [0, 0.24, 0.12], size: 0.85 },
    spine: { j: body, pts: [[0, 0.24, 0.3, -0.5, 0, 0.75], [0, 0.2, 0.02, -0.6, 0, 0.7], [0, 0.17, -0.28, -0.7, 0, 0.6], [0, 0.16, -0.54, -0.8, 0, 0.55]] }, waist: { j: body, p: [0, 0, 0.3], r: [0.24, 0.38], tilt: 0.2, hang: 0.45 },
  }, lookFrom(palette, { metal: '#7f8a92', cloth: '#2f6f74', dark, glow: light }), solid);

  return {
    object, materials: [solid, mane], height: 1.55, radius: 0.72,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const breath = Math.sin(time * 2.4) * live;
      const reach = heavy ? 1.2 : 1;
      worn(pose);
      glow.level(live * (0.9 + breath * 0.1 + cast * 0.6 + wind * 0.9));
      ruff.scale.set(1 + wind * 0.25, 1 + wind * 0.95 + cast * 0.5 + guard * 0.4 - death * 0.5, 1);
      // Wound up: chest to the floor, haunches and tail high.
      body.position.set(-death * 0.15 + tremble(time, wind), lerp(0.8 + breath * 0.012 - wind * 0.17 + strike * 0.24 * reach - guard * 0.1 + cast * 0.03, 0.2, death), -wind * 0.3 + strike * 0.2 - hit * 0.14);
      body.rotation.set(wind * 0.36 - strike * 0.42 * reach - cast * 0.2 - hit * 0.16 + guard * 0.12, hit * 0.2, -death * 1.45 + hit * 0.1);
      neck.rotation.set(0.15 - wind * 0.15 + strike * 0.35 - cast * 0.55 - hit * 0.5 + guard * 0.45 + breath * 0.02 + death * 0.2, Math.sin(time * 0.7) * 0.08 * live, 0);
      head.rotation.set(-0.12 - wind * 0.4 + strike * 0.1 - cast * 0.95 - hit * 0.15 - guard * 0.35, Math.sin(time * 0.7 + 0.6) * 0.1 * live, 0);
      jaw.rotation.x = 0.06 + wind * 0.4 + strike * 0.75 + cast * 0.5 + hit * 0.4 + death * 0.3;
      for (const { s, front, hip, knee, paw } of legs) {
        let h = (front ? 0.1 : -0.35) + s * 0.06;
        let k = front ? -0.12 : 0.85;
        if (front) {
          h += -wind * 1.55 - strike * 1.45 * reach + s * strike * 0.2 - guard * 1.0 + hit * 0.3;
          k += wind * 0.55 + strike * 0.75 + guard * 0.55;
        } else {
          h += -wind * 0.2 + strike * 1.05 - guard * 0.2 + cast * 0.2;
          k += -wind * 0.25 - strike * 0.55 + guard * 0.3 - cast * 0.1;
        }
        h = lerp(h, front ? -0.75 - s * 0.2 : 0.35 + s * 0.2, death);
        k = lerp(k, front ? 0.6 : 0.5, death);
        hip.rotation.set(h, 0, s * (0.03 + wind * (front ? 0.3 : 0.12)));
        knee.rotation.x = k;
        paw.rotation.x = (-(h + k) - wind * 0.36 + strike * 0.42) * live;
      }
      tail[0].rotation.set(-2.0 + wind * 1.35 + strike * 0.35 + cast * 0.45 - guard * 0.4 - death * 0.3, 0, Math.sin(time * 1.9) * 0.16 * live);
      tail[1].rotation.set(0.35 + cast * 0.2, 0, Math.sin(time * 1.9 - 0.8) * 0.2 * live);
    },
  };
}

export function sprout({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial();
  const { bark, bark2, leaf, leaf2, mossy, petal, petal2, thorn, seed, light } = tones(palette, {
    bark: ['#6a5038', 'main'], bark2: ['#4b3829', 'dark'], leaf: ['#5d8a4c', 'main', 1.1], leaf2: ['#3f6b46', 'dark', 1.08], mossy: ['#738a52', 'main', 1.05],
    petal: ['#b2507a', 'accent'], petal2: ['#8a3a69', 'accent', 0.6], thorn: ['#dccfae'], seed: ['#e0b04c', 'glow', 0.6], light: ['#ffd86b', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const body = joint(object, 0, 0.52, 0);
  attach(body, [
    part(rough(ico(0.34, 1), 0.03, 4), grade(bark2, bark, -0.3, 0.2), { s: [1, 1.08, 0.94] }),
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2 + 0.3;
      return part(plate([[-0.1, 0], [0.1, 0], [0.12, 0.2], [0, 0.42], [-0.12, 0.2]], 0.03), i % 2 ? leaf : leaf2, { p: [Math.sin(a) * 0.3, -0.33, Math.cos(a) * 0.29], r: [0, a, 0], ao: 0.4 });
    }),
    part(rough(dodeca(0.13), 0.02, 8), mossy, { p: [-0.23, 0.18, 0.12], s: [1.2, 0.5, 1] }),
    // A cracked seed with a jagged grin
    part(plate([[-0.13, 0.02], [-0.07, -0.02], [-0.03, 0.015], [0.02, -0.025], [0.07, 0.015], [0.13, 0.025], [0.08, -0.075], [0, -0.095], [-0.08, -0.07]], 0.02), '#20150f', { p: [0, -0.01, 0.335], ao: 0 }),
  ], solid);
  lights(body, [-1, 1].map((s) => part(plate(mirror([[-0.055, 0], [0, 0.045], [0.06, 0.02], [0, -0.035]], s), 0.03), LIT, { p: [s * 0.125, 0.12, 0.31], r: [-0.1, s * 0.35, s * 0.25] })), glow);

  const flower = joint(body, 0, 0.32, -0.02);
  const petals = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    const j = joint(flower, Math.sin(a) * 0.08, 0.02, Math.cos(a) * 0.08);
    j.rotation.order = 'YXZ';
    attach(j, [part(plate([[-0.08, 0], [0.08, 0], [0.15, 0.22], [0, 0.44], [-0.15, 0.22]], 0.035), i % 2 ? petal : petal2, { ao: 0.45 })], solid);
    return { j, a };
  });
  attach(flower, [part(ico(0.1), seed, { p: [0, 0.08, 0] }), ...[0, 1, 2].map((i) => part(cone(0.02, 0.2, 4), seed, { p: [Math.sin(i * 2.1) * 0.045, 0.2, Math.cos(i * 2.1) * 0.045], r: [Math.cos(i * 2.1) * 0.25, 0, -Math.sin(i * 2.1) * 0.25] }))], solid);
  const heart = joint(flower, 0, 0.16, 0);
  lights(heart, [part(octa(0.05), LIT)], glow);

  // Bramble arms: two canes ending in a thorned club
  const arms = [-1, 1].map((s) => {
    const upper = joint(body, s * 0.3, 0.06, 0.02);
    attach(upper, [limb([0, 0, 0], [0, -0.28, 0], 0.055, 0.045, bark), part(cone(0.028, 0.12, 4), thorn, { p: [s * 0.07, -0.14, 0], r: [0, 0, -s * 1.4] })], solid);
    const fore = joint(upper, 0, -0.27, 0);
    attach(fore, [
      limb([0, 0, 0], [0, -0.26, 0], 0.047, 0.055, bark2),
      part(cone(0.026, 0.12, 4), thorn, { p: [-s * 0.07, -0.12, 0.02], r: [0, 0, s * 1.4] }),
      part(plate([[-0.05, 0], [0.05, 0], [0, 0.22]], 0.02), leaf, { p: [s * 0.04, -0.05, -0.04], r: [-0.6, 0, -s * 0.9] }),
      part(rough(dodeca(0.13), 0.015, 30 + s), bark, { p: [0, -0.32, 0] }),
      ...[[0, -0.46, 0, Math.PI, 0], [0.14, -0.33, 0, 0, -1.57], [-0.14, -0.33, 0, 0, 1.57], [0, -0.35, 0.14, 1.57, 0], [0.08, -0.42, 0.08, 2.4, -0.6], [-0.08, -0.42, 0.08, 2.4, 0.6]].map(([x, y, z, rx, rz]) => part(cone(0.036, 0.17, 4), thorn, { p: [x, y, z], r: [rx, 0, rz] })),
    ], solid);
    return { s, upper, fore };
  });
  const feet = [[-0.17, 0.12], [0.17, 0.12], [-0.15, -0.16], [0.15, -0.16]].map(([x, z], i) => {
    const f = joint(object, x, 0.3, z);
    const s = Math.sign(x);
    attach(f, [limb([0, 0, 0], [s * 0.09, -0.2, z * 0.5], 0.065, 0.05, bark2), limb([s * 0.09, -0.2, z * 0.5], [s * 0.2, -0.29, z * 1.1], 0.05, 0.014, bark2), limb([s * 0.09, -0.2, z * 0.5], [s * 0.04, -0.29, z * 1.5], 0.04, 0.012, bark2)], solid);
    return { f, i, s };
  });

  const worn = dress(adorn, {
    head: { j: body, p: [0, 0.36, 0], r: 0.24 }, back: { j: body, p: [0, 0.12, -0.28], size: 0.7 },
    spine: { j: body, pts: [[-0.24, 0.2, -0.14, -0.5, 0.7, 0.6], [0.24, 0.2, -0.14, -0.5, -0.7, 0.6], [0, 0.12, -0.3, -1.2, 0, 0.7], [0, -0.1, -0.3, -1.6, 0, 0.55]] }, waist: { j: body, p: [0, -0.1, 0], r: [0.37, 0.35], hang: 0.3 },
  }, lookFrom(palette, { metal: '#a08a5a', cloth: petal, dark: bark2, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.3, radius: 0.55,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const bob = Math.sin(time * 2.7) * live;
      worn(pose);
      glow.level(live * (1 + wind * 0.8 + cast * 0.6));
      body.position.set(tremble(time, wind), lerp(0.52 + bob * 0.02 + wind * 0.05 + strike * 0.03 - guard * 0.13 + cast * 0.06, 0.27, death), strike * 0.12 - hit * 0.14 - wind * 0.08);
      body.rotation.set(-wind * 0.42 + strike * 0.42 - hit * 0.45 + guard * 0.3 - cast * 0.18 + death * 1.3, Math.sin(time * 1.1) * 0.06 * live + (heavy ? 0 : wind * 0.35 - strike * 0.35), Math.sin(time * 1.35) * 0.05 * live + death * 0.3);
      for (const { s, upper, fore } of arms) {
        const lead = s < 0 || heavy ? 1 : 0.8;
        // Wound up: both clubs flung high and wide.
        upper.rotation.set(-0.35 + bob * 0.06 * s - wind * 2.35 * lead - strike * 1.45 * lead - guard * 1.45 - cast * 2.0 + hit * 0.7 + death * 0.4, 0, s * (0.55 + wind * 0.55 + cast * 0.35 - guard * 0.7 - strike * 0.4 + death * 0.4));
        fore.rotation.set(-0.75 + wind * 0.55 + strike * 0.75 * lead - guard * 0.75 + cast * 0.5, 0, -s * guard * 0.35);
      }
      const open = 0.62 + bob * 0.05 + cast * 0.75 - guard * 0.5 + wind * 0.8 + strike * 0.1 + hit * 0.2;
      petals.forEach(({ j, a }, i) => j.rotation.set(lerp(open, 1.5, death) + (i % 2) * 0.14, a, 0));
      flower.rotation.set(-0.1 + bob * 0.03, time * 0.1, 0);
      heart.rotation.y = time * 1.5;
      heart.scale.setScalar(1 + cast * 1.6 + wind * 0.8);
      feet.forEach(({ f, i, s }) => f.rotation.set(0, 0, s * (Math.sin(time * 2.7 + i) * 0.03 * live + death * 0.55)));
    },
  };
}

export function wisp({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ metalness: 0.35, roughness: 0.55 });
  const { iron, rust, weed, weed2, shell, low, high, light } = tones(palette, {
    iron: ['#50566a', 'main'], rust: ['#8a5b46', 'accent'], weed: ['#3f6a54', 'dark'], weed2: ['#345846', 'dark', 0.7], shell: ['#b9b7a6'],
    low: ['#2aa8b8', 'glow', 0.45], high: ['#b9fff0', 'glow', 1.3], light: ['#a6fff0', 'glow', 1.1],
  });
  const flameSkin = solidMaterial({ emissive: low, emissiveIntensity: 0.9, transparent: true, opacity: 0.86 });
  const hot = lamp(light, 1.9);
  const body = joint(object, 0, 0.92, 0);

  attach(body, [
    part(cyl(0.29, 0.21, 0.1, 6), iron, { p: [0, -0.32, 0] }),
    part(cyl(0.13, 0.05, 0.13, 6), rust, { p: [0, -0.43, 0] }),
    part(cyl(0.31, 0.31, 0.045, 6), rust, { p: [0, -0.255, 0] }),
    part(cyl(0.14, 0.35, 0.18, 6), iron, { p: [0, 0.4, 0] }),
    part(cyl(0.36, 0.36, 0.04, 6), rust, { p: [0, 0.31, 0] }),
    part(cyl(0.07, 0.12, 0.1, 6), iron, { p: [0, 0.53, 0] }),
    // Back bars of the cage, still straight
    ...[1, 2, 3, 4].map((i) => (i / 6) * Math.PI * 2 + Math.PI / 6).map((a) => limb([Math.sin(a) * 0.29, 0.3, Math.cos(a) * 0.29], [Math.sin(a) * 0.29, -0.26, Math.cos(a) * 0.29], 0.018, 0.018, iron, { seg: 4 })),
    // Barnacles
    ...[[0.27, -0.29, 0.1, 0.05], [0.24, -0.33, 0.17, 0.035], [-0.2, 0.43, 0.13, 0.05], [-0.26, 0.38, 0.05, 0.035]].map(([x, y, z, r]) => part(cone(r, r * 1.5, 5), shell, { p: [x, y, z], r: [z * 3, 0, -x * 4] })),
  ], solid);
  // Two bars bent outwards, where something got out
  const doors = [1, -1].map((s) => {
    const a = (s * Math.PI) / 6;
    const j = joint(body, Math.sin(a) * 0.29, 0.3, Math.cos(a) * 0.29);
    j.rotation.order = 'YXZ';
    attach(j, [limb([0, 0, 0], [0, -0.22, 0.05], 0.018, 0.018, iron, { seg: 4 }), limb([0, -0.22, 0.05], [s * 0.03, -0.38, 0.17], 0.018, 0.009, rust, { seg: 4 })], solid);
    return { j, a };
  });
  const loop = joint(body, 0, 0.58, 0);
  attach(loop, [part(torus(0.085, 0.018, 9), rust, { p: [0, 0.07, 0] }), part(torus(0.05, 0.014, 7), iron, { p: [0, 0.2, 0], r: [0, Math.PI / 2, 0] }), part(torus(0.05, 0.014, 7), iron, { p: [0.015, 0.28, 0], r: [0, 0.2, 0.3] })], solid);

  // Whoever was carrying it
  const fire = joint(body, 0, -0.22, 0);
  const tongues = [[0, 0, 0.17, 0.62], [0.09, 0.05, 0.1, 0.42], [-0.1, 0.02, 0.105, 0.46]].map(([x, z, r, h], i) => {
    const j = joint(fire, x, 0, z);
    attach(j, [part(rough(cone(r, h, 6), 0.012, 60 + i), grade(low, high, 0, h), { p: [0, h / 2, 0], ao: 0 }), part(ico(r * 0.98), low, { p: [0, r * 0.25, 0], ao: 0 })], flameSkin).castShadow = false;
    return j;
  });
  lights(fire, [part(octa(0.085), LIT, { p: [0, 0.17, -0.02] }), part(octa(0.03), LIT, { p: [0, 0.64, 0], s: [0.8, 2, 0.8] })], hot);
  const face = joint(fire, 0, 0.21, 0.155);
  attach(face, [...[-1, 1].map((s) => part(plate([[-0.025, 0.045], [0.025, 0.045], [0.03, -0.035], [0, -0.055], [-0.03, -0.035]], 0.02), '#0b1a24', { p: [s * 0.062, 0.03, 0], r: [0, 0, s * 0.2], ao: 0 })), part(plate([[-0.03, 0.02], [0.03, 0.02], [0.022, -0.05], [-0.022, -0.05]], 0.02), '#0b1a24', { p: [0, -0.08, 0.01], ao: 0 })], solid);

  // Water weed trailing below
  const strandsOf = (y, len, w) => [[-0.14, 0.1, 0], [0.12, 0.12, 0.6], [0.02, -0.16, 0], [-0.2, -0.06, 1]].map(([x, z, r], i) => part(taper(w, w * 0.72, len * (0.75 + (i % 3) * 0.2), 0.02, 0.016), i % 2 ? weed2 : weed, { p: [x, y - (len * (0.75 + (i % 3) * 0.2)) / 2, z], r: [0, r, 0], vary: 0.14 }));
  const weeds = [joint(body, 0, -0.36, 0)];
  attach(weeds[0], strandsOf(0, 0.26, 0.08), solid);
  weeds.push(joint(weeds[0], 0, -0.22, 0));
  attach(weeds[1], strandsOf(0, 0.24, 0.055), solid);
  // Sparks that wake and circle when it gathers itself
  const embers = joint(object);
  lights(embers, [0, 1, 2, 3, 4, 5].map((i) => part(octa(0.045), LIT, { p: [Math.sin((i / 6) * Math.PI * 2) * 0.62, Math.sin(i * 2.4) * 0.22, Math.cos((i / 6) * Math.PI * 2) * 0.62] })), hot);
  const drops = [0, 1].map(() => lights(object, [part(octa(0.022), LIT, { s: [0.7, 1.4, 0.7] })], hot));

  const worn = dress(adorn, {
    head: { j: body, p: [0, 0.5, 0], r: 0.2 }, back: { j: body, p: [0, 0.15, -0.3], size: 0.62 },
    spine: { j: body, pts: [[-0.25, 0.4, 0, 0, 0.8, 0.55], [0.25, 0.4, 0, 0, -0.8, 0.55], [0, 0.38, -0.27, -0.9, 0, 0.55], [0, -0.3, -0.24, -1.9, 0, 0.5]] }, waist: { j: body, p: [0, -0.2, 0], r: [0.36, 0.36], hang: 0.42 },
  }, lookFrom(palette, { metal: rust, cloth: weed, dark: iron, glow: light }), solid);

  return {
    object, materials: [solid, flameSkin], height: 1.9, radius: 0.45,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const bob = Math.sin(time * 1.6) * live;
      worn(pose);
      hot.level(live * (1 + wind * 0.8 + cast * 0.4));
      body.position.set(Math.sin(time * 0.8) * 0.06 * live + death * 0.12 + tremble(time, wind), lerp(0.92 + bob * 0.07 + wind * 0.4 + cast * 0.2 - guard * 0.1, 0.36, death), -wind * 0.25 + strike * 0.28 - hit * 0.18);
      body.rotation.set(Math.sin(time * 1.3) * 0.06 * live - wind * 0.95 + strike * 0.75 - hit * 0.5 - cast * 0.12, Math.sin(time * 0.6) * 0.22 * live + cast * Math.sin(time * 6) * 0.08, Math.sin(time * 1.05) * 0.09 * live + hit * 0.3 + death * 1.5);
      loop.rotation.set(-body.rotation.x * 0.6, 0, -body.rotation.z * 0.6 * live);
      const size = Math.max(small, (1 + wind * 0.12 + strike * (heavy ? 1.0 : 0.7) + cast * 0.6 - guard * 0.35 - hit * 0.3) * live);
      fire.scale.set(size, size * (1 + cast * 0.35), size * (1 + strike * 0.5));
      fire.rotation.set(strike * 1.05, 0, 0);
      tongues.forEach((t, i) => {
        t.rotation.set(Math.sin(time * 5 + i * 1.9) * 0.12, time * (i % 2 ? 0.9 : -0.7), Math.cos(time * 4.3 + i) * 0.12);
        t.scale.y = 1 + Math.sin(time * 7 + i * 2.1) * 0.13;
      });
      face.scale.set(1, 1 + strike * 0.7 + cast * 0.5 + wind * 0.5, 1);
      for (const { j, a } of doors) j.rotation.set(-0.15 - cast * 0.75 - strike * 0.5 - wind * 0.6 + guard * 0.35, a, 0);
      weeds.forEach((g, i) => g.rotation.set(-body.rotation.x * (i ? 0.1 : 0.75) + Math.sin(time * 1.7 - i * 0.9) * 0.14 - strike * 0.3, 0, -body.rotation.z * (i ? 0.1 : 0.7) * live + Math.sin(time * 1.2 - i * 0.7) * 0.12));
      const stir = Math.max(cast, wind, guard * 0.7);
      embers.position.copy(body.position);
      embers.rotation.y = time * 2.6;
      embers.scale.setScalar(Math.max(small, stir * (1 + cast * 0.35)));
      drops.forEach((d, i) => {
        const k = (time * 0.75 + i / 2) % 1;
        d.position.set([-0.12, 0.13][i] + body.position.x, Math.max(0.03, 0.42 - k * k * 0.42), 0.1);
        d.scale.setScalar(Math.max(small, (k > 0.92 ? 0 : Math.min(1, k * 5)) * live));
      });
    },
  };
}

export function treant({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.9, metalness: 0 });
  const { low, high, bark2, plateA, plateB, pale, moss, fungus, leafA, leafB, leafC, light } = tones(palette, {
    low: ['#3c2e29', 'dark', 0.8], high: ['#745a45', 'main'], bark2: ['#4a3831', 'dark'], plateA: ['#5d483a', 'main', 0.55], plateB: ['#6d5442', 'main', 0.78], pale: ['#a08768', 'main', 1.25],
    moss: ['#5f7f4a', 'accent', 0.7], fungus: ['#c9b48a', 'accent', 1.3], leafA: ['#2f6b5c', 'accent', 0.5], leafB: ['#458970', 'accent', 0.75], leafC: ['#6fae86', 'accent', 1.08], light: ['#8dffcf', 'glow'],
  });
  const bark = grade(low, high, 0, 2.4);
  const barkArm = grade(low, high, -1.6, 0.2);
  const glow = lamp(light, 1.45);

  attach(object, [0, 1, 2, 3, 4, 5, 6].flatMap((i) => {
    const a = (i / 7) * Math.PI * 2 + 0.22;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const r = 1.05 + (i % 3) * 0.22;
    return [
      limb([x * 0.32, 0.72, z * 0.3], [x * 0.75, 0.24, z * 0.7], 0.22, 0.17, bark2, { seg: 6 }),
      limb([x * 0.75, 0.25, z * 0.7], [x * r, 0.02, z * r], 0.17, 0.04, bark2),
      limb([x * 0.8, 0.2, z * 0.75], [x * r * 0.9 + z * 0.35, 0.02, z * r * 0.9 - x * 0.35], 0.1, 0.03, bark2, { seg: 4 }),
    ];
  }), solid);

  const trunk = joint(object, 0, 0.5, 0);
  const plates = Array.from({ length: 11 }, (_, i) => {
    const a = (i / 11) * Math.PI * 2 + 0.3;
    return Math.cos(a) > 0.72 ? [] : part(rough(taper(0.16, 0.24, 1.1 + (i % 3) * 0.25, 0.08, 0.1), 0.03, 200 + i), i % 2 ? plateA : plateB, { p: [Math.sin(a) * 0.52, 0.85 + (i % 4) * 0.12, Math.cos(a) * 0.48], r: [0, a, (i % 2 ? 1 : -1) * 0.07], ao: 0.4 });
  }).flat();
  const caps = [[0.62, 1.02, 0.26], [-0.62, 0.69, 0.33], [-0.35, 2.02, 0.36], [0.3, 2.1, 0.35]];
  attach(trunk, [
    part(rough(cyl(0.5, 0.62, 1.0, 9), 0.05, 210), bark, { p: [0, 0.45, 0] }),
    part(rough(cyl(0.58, 0.5, 0.95, 9), 0.05, 211), bark, { p: [0, 1.35, 0] }),
    part(rough(cyl(0.42, 0.6, 0.45, 8), 0.05, 212), bark, { p: [0, 1.98, -0.04] }),
    ...plates,
    // Brow, nose, cheeks and a bearded chin, grown around the face
    part(rough(taper(0.92, 0.72, 0.2, 0.26, 0.2), 0.03, 213), plateB, { p: [0, 1.66, 0.44], r: [0.35, 0, 0] }),
    ...[-1, 1].map((s) => part(rough(taper(0.3, 0.18, 0.13, 0.2, 0.14), 0.02, 214 + s), pale, { p: [s * 0.25, 1.62, 0.6], r: [0.2, 0, s * 0.32] })),
    part(rough(taper(0.12, 0.22, 0.4, 0.14, 0.24), 0.02, 216), plateB, { p: [0, 1.32, 0.58] }),
    ...[-1, 1].map((s) => part(rough(taper(0.2, 0.26, 0.34, 0.12, 0.14), 0.02, 218 + s), plateA, { p: [s * 0.42, 1.14, 0.42], r: [0, s * 0.6, s * 0.12] })),
    part(rough(taper(0.6, 0.42, 0.24, 0.22, 0.18), 0.03, 220), plateA, { p: [0, 0.68, 0.5], r: [-0.15, 0, 0] }),
    ...[-0.2, -0.07, 0.08, 0.21].map((x, i) => part(cone(0.055, 0.3 + (i % 2) * 0.12, 4), moss, { p: [x, 0.5 - (i % 2) * 0.05, 0.6], r: [Math.PI - 0.1, 0, 0] })),
    part(rough(dodeca(0.22), 0.04, 221), moss, { p: [-0.5, 1.9, 0.18], s: [1.2, 0.5, 1] }),
    part(rough(dodeca(0.2), 0.04, 222), moss, { p: [0.52, 0.5, 0.25], s: [1, 0.6, 0.8] }),
    ...[[0.55, 0.95, 0.24, 0.8], [0.6, 0.78, 0.16, 0.95], [-0.56, 0.62, 0.28, -0.9]].map(([x, y, z, a]) => part(cyl(0.17, 0.09, 0.06, 6), fungus, { p: [x, y, z], r: [0, a, 0], ao: 0.3 })),
  ], solid);
  lights(trunk, [
    ...[-1, 1].map((s) => part(plate(mirror([[-0.14, -0.015], [-0.03, 0.075], [0.13, 0.05], [0.1, -0.04], [0, -0.06]], -s), 0.06), LIT, { p: [s * 0.24, 1.45, 0.575], r: [0, s * 0.18, 0] })),
    ...caps.map(([x, y, z], i) => part(cone(0.055, 0.08, 6), LIT, { p: [x, y, z], r: [0, 0, i] })),
  ], glow);
  const mouth = joint(trunk, 0, 1.0, 0.555);
  lights(mouth, [part(plate([[-0.27, 0.05], [-0.17, 0.1], [-0.1, 0.03], [-0.02, 0.1], [0.07, 0.035], [0.15, 0.1], [0.27, 0.06], [0.17, -0.06], [0.09, -0.01], [0.01, -0.1], [-0.08, -0.015], [-0.18, -0.08]], 0.06), LIT)], glow);

  // Broad canopy with the bare first branches showing through like antlers
  const crown = joint(trunk, 0, 2.1, -0.08);
  attach(crown, [
    ...[-1, 1].flatMap((s) => [
      ...chain([[s * 0.1, -0.1, 0], [s * 0.75, 0.74, 0.1], [s * 1.2, 1.35, 0.3]], 0.17, 0.02, bark2),
      limb([s * 0.7, 0.7, 0.1], [s * 1.38, 0.8, 0.35], 0.06, 0.012, pale), limb([s * 0.95, 1.02, 0.2], [s * 0.8, 1.5, 0.35], 0.05, 0.01, pale), limb([s * 1.0, 1.1, 0.24], [s * 1.5, 1.35, 0.4], 0.045, 0.01, pale),
    ]),
    limb([0, 0, -0.05], [0.05, 0.9, -0.2], 0.2, 0.1, bark2),
  ], solid);
  const foliage = joint(crown);
  attach(foliage, [
    [0, 0.98, -0.3, 0.66, leafA], [-0.6, 0.78, -0.35, 0.52, leafB], [0.62, 0.76, -0.36, 0.54, leafA], [-0.28, 0.56, 0.12, 0.38, leafB], [0.32, 0.58, 0.12, 0.38, leafB],
    [-1.05, 0.62, -0.1, 0.36, leafA], [1.08, 0.6, -0.12, 0.36, leafB], [0.02, 1.36, -0.22, 0.42, leafC], [-0.52, 1.18, -0.28, 0.34, leafC], [0.55, 1.16, -0.28, 0.34, leafC], [0, 0.6, -0.8, 0.5, leafA],
  ].map(([x, y, z, r, c], i) => part(rough(ico(r, 1), r * 0.12, 230 + i), c, { p: [x, y, z], s: [1.12, 0.78, 1], ao: 0.5, vary: 0.13 })), solid);
  // Hanging lights, one curtain a side
  const vines = [-1, 1].map((s) => {
    const v = joint(crown, s * 0.9, 0.38, 0.08);
    const lines = [[-0.25, 0, 0.18, 0.55], [0.05, 0, 0, 0.85], [0.28, 0.08, -0.25, 0.6]];
    attach(v, lines.flatMap(([x, y, z, len]) => [limb([s * x, y, z], [s * x, y - len, z], 0.018, 0.01, moss, { seg: 4 }), ...[0.35, 0.65].map((f, n) => part(plate([[0, 0.05], [0.05, 0], [0, -0.09], [-0.05, 0]], 0.012), leafC, { p: [s * x + (n ? 0.05 : -0.05), y - len * f, z], r: [0, n, 0.3] }))]), solid);
    lights(v, lines.map(([x, y, z, len]) => part(octa(0.05), LIT, { p: [s * x, y - len - 0.03, z] })), glow);
    return v;
  });

  const arms = [-1, 1].map((s) => {
    const upper = joint(trunk, s * 0.6, 1.62, 0.02);
    attach(upper, [part(rough(dodeca(0.3), 0.04, 250 + s), barkArm, { s: [1, 0.95, 1] }), limb([0, 0, 0], [s * 0.1, -0.95, 0], 0.2, 0.14, barkArm, { seg: 6 }), part(rough(dodeca(0.2), 0.03, 252 + s), moss, { p: [s * 0.03, 0.18, 0], s: [1.3, 0.5, 1.2] }), limb([s * 0.08, -0.4, 0], [s * 0.42, -0.2, -0.05], 0.05, 0.01, pale)], solid);
    const fore = joint(upper, s * 0.1, -0.93, 0);
    attach(fore, [limb([0, 0.03, 0], [0, -0.85, 0.02], 0.15, 0.2, barkArm, { seg: 6 }), part(rough(dodeca(0.17), 0.02, 254 + s), bark2), limb([0, -0.3, 0], [s * 0.3, -0.05, -0.1], 0.05, 0.01, pale)], solid);
    const hand = joint(fore, 0, -0.85, 0.02);
    attach(hand, [
      part(rough(dodeca(0.22), 0.03, 256 + s), bark2, { s: [1.1, 0.8, 1] }),
      ...[-0.17, 0, 0.17].flatMap((x) => chain([[x, -0.08, 0.06], [x * 1.5, -0.34, 0.16], [x * 1.3, -0.62, 0.08]], 0.065, 0.02, pale)),
      limb([-s * 0.16, -0.02, 0.1], [-s * 0.3, -0.2, 0.28], 0.055, 0.012, pale),
    ], solid);
    return { s, upper, fore, hand };
  });
  // Roots it can push up through the floor in front of it
  const spikes = joint(object);
  attach(spikes, [-0.75, -0.28, 0.24, 0.72].flatMap((x, i) => chain([[x, -0.1, 1.35 + (i % 2) * 0.3], [x + 0.04, 0.45, 1.47 + (i % 2) * 0.3], [x - 0.02, 0.95 + (i % 2) * 0.12, 1.71 + (i % 2) * 0.3]], 0.13, 0.02, pale)), solid);

  const worn = dress(adorn, {
    head: { j: crown, p: [0, 1.5, -0.2], r: 0.46 }, back: { j: trunk, p: [0, 1.7, -0.5], size: 1.75 },
    spine: { j: trunk, pts: [[-0.6, 1.95, 0, 0, 0.8, 1.2], [0.6, 1.95, 0, 0, -0.8, 1.2], [0, 1.6, -0.55, -1.1, 0, 1.4], [0, 0.9, -0.6, -1.4, 0, 1.2]] }, waist: { j: trunk, p: [0, 0.3, 0], r: [0.74, 0.74], tilt: 0.22, hang: 0.7 },
  }, lookFrom(palette, { metal: '#b0905a', cloth: '#3f5f56', dark: bark2, glow: light }), solid);

  return {
    object, materials: [solid], height: 4.3, radius: 1.35,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const sway = Math.sin(time * 0.95) * live;
      const n = heavy ? 1 : 0.8;
      worn(pose);
      glow.level(live * (0.95 + sway * 0.05 + wind * 0.55 + cast * 0.4 - guard * 0.3));
      trunk.position.set(tremble(time, wind), 0.5 - guard * 0.12 - death * 0.12, -death * 0.15);
      trunk.rotation.set(0.03 + sway * 0.012 - wind * 0.24 * n + strike * 0.38 * n - hit * 0.17 - cast * 0.12 + guard * 0.12 - death * 1.28, (heavy ? 0 : 1) * (wind * 0.32 - strike * 0.28), sway * 0.022 + hit * 0.06 + death * 0.14);
      for (const { s, upper, fore, hand } of arms) {
        const lead = heavy ? 1 : s < 0 ? 1 : 0.45;
        upper.rotation.set(-0.28 + sway * 0.05 * s - wind * 2.45 * lead - strike * 1.25 * lead - guard * 1.35 - cast * 1.55 + hit * 0.35 - death * 0.5, -s * guard * 0.5, s * (0.36 + wind * 0.42 + cast * 0.75 - guard * 0.55 - strike * 0.3 * lead + death * 0.75));
        fore.rotation.set(-0.45 + wind * 0.15 * lead + strike * 0.3 * lead - guard * 0.85 - cast * 0.35, 0, -s * guard * 0.3);
        hand.rotation.set(0.1 - wind * 0.6 * lead + strike * 0.55 * lead - cast * 0.5, 0, 0);
      }
      crown.rotation.set(sway * 0.02 - strike * 0.12 + wind * 0.1 + hit * 0.12, 0, Math.sin(time * 0.95 - 0.5) * 0.03 * live);
      foliage.scale.setScalar(1 + sway * 0.012 + cast * 0.07 + wind * 0.05 - death * 0.25);
      vines.forEach((v, i) => v.rotation.set(-trunk.rotation.x * 0.8 * live + Math.sin(time * 1.4 + i) * 0.08 - strike * 0.25, 0, Math.sin(time * 1.1 + i * 1.6) * 0.09));
      mouth.scale.set(1 + cast * 0.12, 0.85 + sway * 0.05 + cast * 1.5 + strike * 0.9 + wind * 0.9 + hit * 0.5, 1);
      const up = Math.max(cast, heavy ? strike : 0) * live;
      spikes.position.y = -1.25 + up * 1.15;
      spikes.visible = up > 0.03;
    },
  };
}
