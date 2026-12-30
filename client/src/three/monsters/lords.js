/** Rulers of the upper tower: a faceless seraph, a reaper, a watching orrery and an armoured king. */
import * as THREE from 'three';
import { attach, box, cone, cyl, dodeca, ico, joint, lerp, octa, part, plate, solidMaterial, taper, torus } from '../foes/forms.js';
import { carry, chain, dress, ellipse, grade, lamp, lights, limb, lookFrom, mirror, plant, rough, swing, tones, tremble } from './common.js';

const LIT = '#ffffff';
const small = 0.001;

export function seraph({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.66 });
  const { robe, dark, gold, mask, feather, feather2, light } = tones(palette, {
    robe: ['#b9b4d0', 'main'], dark: ['#4d4870', 'dark'], gold: ['#c99a4c', 'accent'], mask: ['#dcd8e6', 'main', 1.3], feather: ['#cfcbe0', 'main', 1.12], feather2: ['#7c76a4', 'main', 0.6], light: ['#ffe2a0', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const body = joint(object, 0, 1.55, 0);
  // Narrow torso in fitted plate, high collar, long falling robe
  attach(body, [
    part(rough(taper(0.46, 0.26, 0.42, 0.28, 0.2), 0.012, 601), robe, { p: [0, 0.12, 0] }),
    part(taper(0.38, 0.2, 0.3, 0.1, 0.06), gold, { p: [0, 0.14, 0.12], r: [0.1, 0, 0] }),
    part(cyl(0.16, 0.19, 0.07, 8), gold, { p: [0, -0.1, 0] }),
    ...[-1, 1].flatMap((s) => [
      part(rough(taper(0.2, 0.16, 0.12, 0.26, 0.2), 0.01, 602 + s), gold, { p: [s * 0.27, 0.32, 0], r: [0, 0, -s * 0.25] }),
      part(plate(mirror([[0, 0], [0.13, 0.02], [0.2, 0.26], [0.05, 0.3]], s), 0.03), dark, { p: [s * 0.05, 0.3, -0.12], r: [-0.25, -s * 0.3, 0] }),
    ]),
    part(cyl(0.065, 0.08, 0.14, 6), dark, { p: [0, 0.37, 0] }),
  ], solid);
  const skirt = joint(body, 0, -0.12, 0);
  attach(skirt, [
    part(rough(cyl(0.17, 0.33, 0.62, 9), 0.018, 605), grade(dark, robe, -0.62, -0.05), { p: [0, -0.31, 0] }),
    ...ellipse(6, 0.27, 0.25).map(([x, z, a], i) => part(taper(0.13, 0.17, 0.66, 0.03, 0.03), i % 2 ? robe : gold, { p: [x, -0.33, z], r: [i % 2 ? -0.14 * Math.cos(a) : -0.1 * Math.cos(a), a, 0], ao: 0.4 })),
  ], solid);
  const train = joint(skirt, 0, -0.58, 0);
  attach(train, ellipse(8, 0.25, 0.23).map(([x, z, a], i) => part(taper(0.18, 0.03, 0.52 + (i % 3) * 0.13, 0.03, 0.014), i % 2 ? dark : robe, { p: [x * 0.85, -(0.52 + (i % 3) * 0.13) / 2 + 0.05, z * 0.85], r: [0, a, 0] })), solid);

  // The face is a blank shell with one seam of light
  const head = joint(body, 0, 0.44, 0.01);
  attach(head, [
    part(ico(0.17, 2), mask, { p: [0, 0.16, 0.02], s: [0.86, 1.28, 0.94], vary: 0.03 }),
    part(rough(cyl(0.12, 0.22, 0.38, 8), 0.01, 606), dark, { p: [0, 0.14, -0.08], s: [1, 1, 0.75] }),
    part(plate([[-0.17, 0], [-0.1, 0.13], [0, 0.17], [0.1, 0.13], [0.17, 0], [0.12, 0], [0, 0.09], [-0.12, 0]], 0.05), gold, { p: [0, 0.27, 0.1], r: [-0.25, 0, 0] }),
  ], solid);
  const seam = joint(head, 0, 0.13, 0.172);
  lights(seam, [part(plate([[0, 0.13], [0.018, 0.02], [0, -0.13], [-0.018, 0.02]], 0.025), LIT)], glow);

  const arms = [-1, 1].map((s) => {
    const upper = joint(body, s * 0.29, 0.26, 0);
    attach(upper, [part(taper(0.12, 0.14, 0.36, 0.13, 0.15), robe, { p: [0, -0.17, 0] })], solid);
    const fore = joint(upper, 0, -0.34, 0);
    attach(fore, [
      part(taper(0.12, 0.24, 0.36, 0.13, 0.28), robe, { p: [0, -0.15, -0.02] }), part(taper(0.245, 0.25, 0.04, 0.285, 0.29), gold, { p: [0, -0.33, -0.02] }),
      limb([0, -0.1, 0], [0, -0.42, 0.01], 0.035, 0.03, mask), part(taper(0.07, 0.05, 0.12, 0.035, 0.03), mask, { p: [0, -0.46, 0.01] }), ...[-0.022, 0.012].map((x) => part(cone(0.013, 0.13, 4), mask, { p: [x, -0.55, 0.01], r: [Math.PI, 0, 0] })),
    ], solid);
    return { s, upper, fore };
  });
  // A lance of light that only exists while a blow is coming
  const lance = joint(arms[0].fore, 0, -0.46, 0.02);
  lights(lance, [part(cyl(0.022, 0.03, 2.1, 5), LIT, { p: [0, -0.35, 0] }), part(octa(0.13), LIT, { p: [0, -1.5, 0], s: [0.62, 2.7, 0.35] }), ...[-1, 1].map((s) => part(cone(0.04, 0.42, 4), LIT, { p: [s * 0.13, -1.12, 0], r: [0, 0, s * 0.75] }))], glow);

  // Six wings. Every feather is its own blade.
  const wings = [[1.5, 7], [1.75, 8], [1.25, 6]].flatMap(([size, n], tier) => [-1, 1].map((s) => {
    const j = joint(body, s * 0.1, 0.26 - tier * 0.12, -0.17 - (tier === 1 ? 0.05 : 0));
    j.rotation.order = 'YXZ';
    const arc = (t) => [s * size * (0.08 + t * 0.62), size * (Math.sin(t * 2.3) * 0.2 - t * 0.02)];
    attach(j, [
      ...chain([0, 0.35, 0.7, 1].map((t) => [...arc(t), 0]), 0.06 * size, 0.022 * size, gold, { seg: 5 }),
      ...Array.from({ length: n }, (_, i) => {
        const t = 0.12 + (i / (n - 1)) * 0.88;
        const [x, y] = arc(t);
        const len = size * (0.34 + Math.sin(t * 1.9) * 0.36);
        const w = size * 0.075;
        return part(plate([[-w * 0.6, 0.02], [w * 0.6, 0.02], [w, -len * 0.62], [0, -len], [-w, -len * 0.62]], 0.02), grade(i % 2 ? feather2 : gold, i % 2 ? feather : robe, y - len * 0.9, y - len * 0.35), { p: [x, y, (i % 2 ? -1 : 1) * 0.014], r: [0, 0, s * (0.12 + t * t * 1.15)], ao: 0 });
      }),
      ...Array.from({ length: n - 2 }, (_, i) => {
        const t = 0.15 + (i / (n - 3)) * 0.75;
        const [x, y] = arc(t);
        return part(plate([[-0.05 * size, 0.02], [0.05 * size, 0.02], [0.04 * size, -0.2 * size], [0, -0.27 * size], [-0.04 * size, -0.2 * size]], 0.02), mask, { p: [x, y, 0.035], r: [0, 0, s * (0.12 + t * t)], ao: 0.3 });
      }),
    ], solid);
    return { s, tier, j };
  }));
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.36, 0], r: 0.17 }, back: { j: body, p: [0, 0.3, -0.3], size: 1.7 },
    spine: { j: body, pts: [[-0.3, 0.4, 0, 0, 0.5, 0.62], [0.3, 0.4, 0, 0, -0.5, 0.62], [-0.16, 0.44, -0.16, -0.4, 0.3, 0.7], [0.16, 0.44, -0.16, -0.4, -0.3, 0.7]] }, waist: { j: body, p: [0, -0.12, 0], r: [0.28, 0.24], hang: 0.5 },
  }, lookFrom(palette, { metal: gold, cloth: feather, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 3.1, radius: 0.85,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const bob = Math.sin(time * 1.4) * live;
      worn(pose);
      glow.level(live * (1 + wind * 0.3 + cast * 0.5));
      body.position.set(tremble(time, wind), lerp(1.55 + bob * 0.05 + wind * 0.22 - strike * 0.18 + cast * 0.28 - guard * 0.14, 0.32, death), -wind * 0.22 + strike * 0.32 - hit * 0.2);
      body.rotation.set(-wind * 0.22 + strike * 0.42 - cast * 0.12 - hit * 0.35 + guard * 0.12 + death * 1.15, (heavy ? 0 : -wind * 0.4 + strike * 0.35), bob * 0.02 + hit * 0.12 + death * 0.25);
      skirt.rotation.set(-body.rotation.x * 0.55 + Math.sin(time * 1.3) * 0.05 * live + wind * 0.12 + strike * 0.35, 0, Math.sin(time * 0.9) * 0.04);
      train.rotation.set(Math.sin(time * 1.3 - 0.8) * 0.1 + strike * 0.4 + wind * 0.2 + death * 0.3, 0, Math.sin(time * 0.9 - 0.7) * 0.07);
      head.rotation.set(0.06 + wind * 0.22 - strike * 0.3 - cast * 0.35 - hit * 0.35 + guard * 0.35 + death * 0.3, Math.sin(time * 0.6) * 0.12 * live, Math.sin(time * 0.5) * 0.06 * live);
      seam.scale.set(1 + cast * 1.4 + wind * 0.8, 1 + cast * 0.25, 1);
      for (const { s, upper, fore } of arms) {
        const lead = s < 0 || heavy ? 1 : 0;
        const x = -0.25 - lead * (wind * 2.35 + strike * 1.3) - (1 - lead) * (wind * 1.25 - strike * 0.5) - guard * 0.9 - cast * 1.15 + hit * 0.4;
        const f = -0.45 + lead * (-wind * 0.55 + strike * 0.4) - guard * 1.1 - cast * 0.2;
        upper.rotation.set(x * live, 0, s * (0.42 + wind * 0.3 - strike * 0.2 + cast * 0.75 - guard * 0.5 + bob * 0.03 + death * 0.5));
        fore.rotation.set(f * live, 0, -s * guard * 0.5);
        // The lance stays level over the shoulder, then drives forward with the arm.
        if (s < 0) lance.rotation.set(-1.45 + wind * 0.05 - (x + f + body.rotation.x), 0, 0);
      }
      const held = Math.max(wind, strike);
      lance.scale.set(Math.max(small, Math.min(1, held * 1.6)), Math.max(small, held), Math.max(small, Math.min(1, held * 1.6)));
      lance.visible = held > 0.02;
      for (const { s, tier, j } of wings) {
        const beat = Math.sin(time * 1.4 - tier * 0.7) * live;
        const lift = [0.85, 0.12, -0.75][tier];
        const up = [0.3, 0.42, 0.55][tier];
        j.rotation.set(-0.12 + tier * 0.05 - body.rotation.x * 0.4, s * (0.3 - wind * 0.35 + strike * 0.75 - cast * 0.3 - guard * (1.55 - tier * 0.12)), s * lerp(lift + beat * 0.07 + (wind + cast) * up - strike * [0.75, 0.3, -0.1][tier] - guard * [0.55, 0.1, -0.35][tier] - hit * 0.25, [-0.1, -0.35, -0.6][tier], death));
      }
    },
  };
}

export function reaper({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.8 });
  const { cloak, dark, bone, steel, haft, light } = tones(palette, {
    cloak: ['#4b4766', 'main'], dark: ['#211d30', 'dark'], bone: ['#d9d0ba', 'accent', 1.15], steel: ['#9aa3b8', 'accent', 0.8], haft: ['#4a3730', 'dark', 1.1], light: ['#8fdcff', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const edge = lamp(light, 1.7);
  const body = joint(object, 0, 1.35, 0);
  const cloth = grade(dark, cloak, -0.35, 0.3);
  attach(body, [
    part(rough(taper(0.6, 0.38, 0.5, 0.36, 0.28), 0.025, 701), cloth, { p: [0, 0.1, -0.02] }),
    // Ribs where the cloak hangs open
    ...[0, 1, 2].map((i) => part(torus(0.15 - i * 0.012, 0.022, 7, Math.PI), bone, { p: [0, 0.2 - i * 0.095, 0.1], r: [Math.PI / 2 + 0.15, 0, 0], s: [1, 1, 1] })),
    limb([0, 0.28, 0.19], [0, -0.05, 0.19], 0.02, 0.016, bone),
    // Torn mantle over the shoulders
    ...ellipse(9, 0.4, 0.27).map(([x, z, a], i) => (Math.abs(a - Math.PI * 2) < 0.2 || a < 0.2 ? [] : part(plate([[-0.15, 0.1], [0.15, 0.1], [0.12, -0.18 - (i % 3) * 0.09], [0.02, -0.1], [-0.08, -0.26 + (i % 2) * 0.1]], 0.025), i % 2 ? cloak : dark, { p: [x * 0.92, 0.27, z * 0.92], r: [-0.55 * Math.cos(a), a, 0], ao: 0.4 }))).flat(),
    ...[-1, 1].map((s) => part(rough(dodeca(0.17), 0.015, 703 + s), cloak, { p: [s * 0.31, 0.3, -0.01], s: [1.15, 0.75, 1] })),
  ], solid);
  // Hood: a peaked cowl with nothing behind the eyes
  const head = joint(body, 0, 0.36, 0.05);
  attach(head, [
    part(rough(cyl(0.12, 0.25, 0.36, 8), 0.012, 706), cloak, { p: [0, 0.17, -0.03], r: [0.12, 0, 0] }),
    ...chain([[0, 0.3, -0.04], [0, 0.45, -0.12], [0, 0.5, -0.27]], 0.13, 0.02, cloak, { seg: 6 }),
    part(plate([[0, 0.24], [0.12, 0.12], [0.135, -0.06], [0.07, -0.17], [-0.07, -0.17], [-0.135, -0.06], [-0.12, 0.12]], 0.05), '#08070d', { p: [0, 0.14, 0.175], r: [-0.05, 0, 0], ao: 0, vary: 0 }),
    ...[-1, 1].flatMap((s) => chain([[0, 0.42, 0.2], [s * 0.15, 0.28, 0.215], [s * 0.175, 0.07, 0.2], [s * 0.1, -0.06, 0.17]], 0.035, 0.03, dark, { seg: 4 })),
    part(taper(0.09, 0.05, 0.08, 0.06, 0.04), bone, { p: [0, 0.015, 0.195], ao: 0.4 }),
  ], solid);
  const eyes = joint(head, 0, 0.17, 0.215);
  lights(eyes, [-1, 1].map((s) => part(plate(mirror([[-0.035, -0.012], [0, 0.026], [0.042, 0.02], [0.01, -0.024]], s), 0.02), LIT, { p: [s * 0.052, 0, 0] })), glow);

  // The cloak below, in two torn layers
  const cloakUp = joint(body, 0, -0.1, -0.02);
  attach(cloakUp, [
    part(rough(cyl(0.21, 0.37, 0.55, 9), 0.025, 710), grade(dark, cloak, -0.55, 0), { p: [0, -0.24, 0], s: [1.05, 1, 0.85] }),
    ...ellipse(7, 0.31, 0.26).map(([x, z, a], i) => part(taper(0.2, 0.16, 0.55, 0.03, 0.025), i % 2 ? dark : cloak, { p: [x * 1.02, -0.29, z * 1.02], r: [-0.15 * Math.cos(a), a, 0], ao: 0.45 })),
  ], solid);
  const cloakLow = joint(cloakUp, 0, -0.45, 0);
  attach(cloakLow, ellipse(9, 0.33, 0.28).map(([x, z, a], i) => part(taper(0.25, 0.02, 0.44 + (i % 3) * 0.16, 0.03, 0.012), i % 2 ? cloak : dark, { p: [x, -(0.44 + (i % 3) * 0.16) / 2 + 0.05, z], r: [0, a, 0], ao: 0.55 })), solid);

  const arms = [-1, 1].map((s) => {
    const upper = joint(body, s * 0.33, 0.27, 0.02);
    upper.rotation.order = 'YXZ';
    attach(upper, [part(taper(0.15, 0.17, 0.42, 0.16, 0.18), cloak, { p: [0, -0.19, 0] })], solid);
    const fore = joint(upper, 0, -0.4, 0);
    attach(fore, [
      part(taper(0.15, 0.25, 0.3, 0.16, 0.32), cloth, { p: [0, -0.12, -0.03] }), ...[-0.07, 0.05].map((x) => part(cone(0.06, 0.24, 3), dark, { p: [x, -0.32, -0.14], r: [Math.PI, 0, 0] })),
      limb([0, -0.1, 0], [0, -0.42, 0], 0.03, 0.026, bone), part(taper(0.09, 0.075, 0.09, 0.05, 0.04), bone, { p: [0, -0.45, 0] }),
      ...[-0.032, 0, 0.032].flatMap((x) => chain(s < 0 ? [[x, -0.49, 0.02], [x, -0.55, 0.06], [x, -0.52, 0.1]] : [[x, -0.49, 0], [x * 1.6, -0.6, 0.03], [x * 1.9, -0.7, 0.01]], 0.015, 0.008, bone, { seg: 4 })),
    ], solid);
    return { s, upper, fore };
  });

  // Scythe, held in the right hand. The haft runs along the arm; the blade sweeps across the body.
  const grip = joint(arms[0].fore, 0, -0.5, 0.05);
  attach(grip, [
    ...chain([[0, 0.75, 0], [0.03, 0.2, 0], [-0.02, -0.5, 0], [0.02, -1.15, 0]], 0.032, 0.036, haft, { seg: 6 }),
    ...[0.62, -0.02, -0.95].map((y) => part(cyl(0.045, 0.045, 0.06, 6), steel, { p: [0, y, 0] })),
    part(cone(0.04, 0.2, 5), steel, { p: [0, 0.84, 0] }),
    part(rough(dodeca(0.09), 0.01, 715), steel, { p: [0.02, -1.14, 0], s: [1.2, 1, 0.8] }),
    part(plate([[-0.12, -1.06], [0.1, -1.04], [0.45, -1.06], [0.8, -0.93], [1.08, -0.66], [1.2, -0.4], [1.16, -0.74], [0.92, -1.1], [0.52, -1.31], [0.12, -1.33], [-0.2, -1.24]], 0.04), belt(steel, dark), { ao: 0, vary: 0.05 }),
    ...[[-0.2, -1.2, 1.9], [-0.12, -1.34, 2.5]].map(([x, y, r]) => part(cone(0.035, 0.24, 4), steel, { p: [x, y, 0], r: [0, 0, r] })),
  ], solid);
  // Honed outer edge
  lights(grip, [part(plate([[0.12, -1.33], [0.52, -1.31], [0.92, -1.1], [1.16, -0.74], [1.2, -0.4], [1.2, -0.76], [0.95, -1.14], [0.53, -1.36], [0.12, -1.375]], 0.045), LIT)], edge);

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.32, 0], r: 0.2 }, back: { j: body, p: [0, 0.25, -0.2], size: 1.25 },
    spine: { j: body, pts: [[-0.33, 0.36, 0, 0, 0.6, 0.85], [0.33, 0.36, 0, 0, -0.6, 0.85], [-0.17, 0.36, -0.2, -0.6, 0.25, 0.9], [0.17, 0.36, -0.2, -0.6, -0.25, 0.9]] }, waist: { j: body, p: [0, -0.08, 0], r: [0.32, 0.27], tilt: 0.2, hang: 0.7 },
  }, lookFrom(palette, { metal: '#8b91a5', cloth: cloak, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 2.7, radius: 0.7,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const bob = Math.sin(time * 1.3) * live;
      const flat = heavy ? 0 : 1;
      worn(pose);
      glow.level(live * (1 + wind * 0.8 + cast * 0.5));
      edge.level(live * (0.5 + wind * 0.8 + strike * 0.7 + cast * 0.7));
      body.position.set(Math.sin(time * 0.7) * 0.04 * live + tremble(time, wind), lerp(1.35 + bob * 0.05 + wind * 0.1 - strike * 0.16 - guard * 0.12 + cast * 0.22, 0.36, death), -wind * 0.2 + strike * 0.35 - hit * 0.2);
      body.rotation.set(0.08 - wind * (heavy ? 0.25 : 0.02) + strike * 0.38 - hit * 0.4 - cast * 0.15 + guard * 0.12 + death * 0.5, flat * (-wind * 0.75 + strike * 0.75), Math.sin(time * 0.9) * 0.03 * live + hit * 0.15);
      head.rotation.set(0.12 - wind * 0.05 - strike * 0.15 - cast * 0.35 - hit * 0.3 + guard * 0.25 + death * 0.7, flat * (wind * 0.6 - strike * 0.5) + Math.sin(time * 0.55) * 0.14 * live, Math.sin(time * 0.8) * 0.05 * live);
      eyes.scale.set(1 + wind * 0.4 + cast * 0.5, 1 + wind * 0.7 + cast * 0.8, 1);
      cloakUp.rotation.set(-body.rotation.x * 0.6 + bob * 0.04 + strike * 0.3 - wind * 0.1, 0, Math.sin(time * 0.95) * 0.05);
      cloakUp.scale.set(1 + death * 0.45, 1 - death * 0.5, 1 + death * 0.45);
      cloakLow.rotation.set(0.1 + Math.sin(time * 1.3 - 0.9) * 0.1 + strike * 0.45 + hit * 0.3 - wind * 0.15, 0, Math.sin(time * 0.95 - 0.8) * 0.09);

      const [right, left] = arms;
      const reach = Math.max(wind, strike);
      // Light blow: a level sweep from far right to left. Heavy: up over the hood and straight down.
      const ux = -0.55 + bob * 0.03 - wind * (heavy ? 2.35 : 0.95) - strike * (heavy ? 1.2 : 0.95) - cast * 1.7 - guard * 0.75 + hit * 0.4;
      const fx = -1.0 + reach * 0.85 + cast * 0.8 + guard * 0.05 - hit * 0.2;
      right.upper.rotation.set(ux * live, flat * (-wind * 1.05 + strike * 0.75) + guard * 0.5, -(0.3 + cast * 0.35 - guard * 0.1) + reach * 0.15);
      right.fore.rotation.set(fx * live, 0, 0);
      // At rest the scythe stands upright beside the hood; swinging, it extends the arm.
      carry(grip, [body, right.upper, right.fore], -Math.PI + 0.12 + death * 1.75, 0.3 + cast * -0.3 - guard * 1.25, reach, heavy ? 0.35 * wind - 0.1 : 0.05, heavy ? 0.45 * wind + 0.95 * strike : 0);
      left.upper.rotation.set((-0.5 - bob * 0.04 - wind * (heavy ? 2.1 : 0.9) + strike * 0.55 - cast * 1.45 - guard * 0.85 + hit * 0.5) * live, flat * wind * -0.35, 0.35 + cast * 0.45 + strike * 0.45 - guard * 0.6 + death * 0.4);
      left.fore.rotation.set((-0.85 + wind * 0.45 + strike * 0.3 + cast * 0.45 - guard * 0.5) * live, 0, 0);
    },
  };
}
/** Blade shading: bright spine fading to dark at the heel. */
function belt(steel, dark) {
  const a = new THREE.Color(dark);
  const b = new THREE.Color(steel);
  const out = new THREE.Color();
  return (x) => out.copy(a).lerp(b, THREE.MathUtils.clamp((x + 0.2) / 0.9, 0.35, 1));
}

export function orrery({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.5, metalness: 0.35 });
  const { brass, dark, trim, white, iris, light } = tones(palette, {
    brass: ['#a5763f', 'main'], dark: ['#3a3048', 'dark'], trim: ['#dcb873', 'accent'], white: ['#d9d3c8', 'accent', 1.45], iris: ['#2f7d8c', 'glow', 0.5], light: ['#7ff0ff', 'glow'],
  });
  const glow = lamp(light, 2.1);
  const eyeball = solidMaterial({ roughness: 0.55 });
  const core = joint(object, 0, 1.5, 0);
  // The eye: white ball, faceted iris, burning pupil
  const eye = joint(core);
  attach(eye, [
    part(ico(0.44, 2), white, { vary: 0.04, ao: 0.4 }),
    part(cyl(0.2, 0.27, 0.05, 12), iris, { p: [0, 0, 0.405], r: [Math.PI / 2, 0, 0], ao: 0, vary: 0.25 }),
    part(cyl(0.135, 0.15, 0.03, 10), '#0a0d18', { p: [0, 0, 0.435], r: [Math.PI / 2, 0, 0], ao: 0, vary: 0 }),
    ...ellipse(12, 0.22, 0.22).map(([x, y, a]) => part(taper(0.018, 0.01, 0.09, 0.02, 0.02), dark, { p: [x * 0.86, y * 0.86, 0.43], r: [0, 0, -a], ao: 0 })),
    ...[0.6, 1.9, 3.1, 4.4, 5.5].flatMap((a, i) => chain([[Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.08], [Math.cos(a + 0.12) * 0.37, Math.sin(a + 0.12) * 0.37, 0.24], [Math.cos(a - 0.05) * 0.3, Math.sin(a - 0.05) * 0.3, 0.33]], 0.014, 0.006, i % 2 ? '#a34b58' : '#8a3f55', { seg: 4 })),
  ], eyeball);
  const pupil = joint(eye, 0, 0, 0.455);
  lights(pupil, [part(plate([[0, 0.13], [0.035, 0], [0, -0.13], [-0.035, 0]], 0.03), LIT)], glow);
  // A stare that burns, shown only on the strike
  const beam = joint(eye, 0, 0, 0.46);
  lights(beam, [part(cone(0.12, 1.9, 6), LIT, { p: [0, 0, 0.95], r: [Math.PI / 2, 0, 0] })], glow);

  // Riveted lids that close over it
  const shell = (s) => {
    const g = new THREE.SphereGeometry(0.495, 12, 5, 0, Math.PI * 2, 0, Math.PI * (s > 0 ? 0.32 : 0.42));
    if (s < 0) g.rotateX(Math.PI);
    return g;
  };
  const lidParts = (s) => [
    part(shell(s), grade(s > 0 ? brass : dark, s > 0 ? trim : brass, -0.45, 0.5), { ao: 0.2 }),
    part(s > 0 ? torus(0.42, 0.03, 16) : torus(0.482, 0.03, 16), trim, { p: [0, s > 0 ? 0.265 : -0.12, 0], r: [Math.PI / 2, 0, 0] }),
    ...ellipse(8, 1, 1).map(([x, z]) => part(octa(0.035), trim, { p: [x * (s > 0 ? 0.34 : 0.436), s > 0 ? 0.37 : -0.24, z * (s > 0 ? 0.34 : 0.436)] })),
    ...(s > 0 ? [part(cyl(0.06, 0.14, 0.12, 8), dark, { p: [0, 0.52, 0] }), part(cone(0.06, 0.34, 6), trim, { p: [0, 0.72, 0] })] : [part(cyl(0.16, 0.08, 0.14, 8), dark, { p: [0, -0.53, 0] }), part(cone(0.09, 0.5, 6), trim, { p: [0, -0.82, 0], r: [Math.PI, 0, 0] })]),
  ];
  const lids = [1, -1].map((s) => {
    const j = joint(core);
    attach(j, lidParts(s), solid);
    return { s, j };
  });
  // Turning rings: a tilt joint, and inside it a spin joint carrying ring, ticks and little worlds
  const rings = [[0.76, 0.045, 18, 12, [0.35, 0.3], 0.55, 1], [1.02, 0.05, 22, 16, [-0.55, 0.45], -0.38, 2], [1.3, 0.055, 26, 24, [0.2, -0.5], 0.24, 3]].map(([R, tube, seg, ticks, tilt, speed, worlds], n) => {
    const tip = joint(core);
    const spin = joint(tip);
    attach(spin, [
      part(torus(R, tube, seg), n === 1 ? trim : brass, { r: [Math.PI / 2, 0, 0], ao: 0.1 }),
      ...ellipse(ticks, R, R).map(([x, z, a], i) => part(box(0.022, i % 4 ? 0.09 : 0.17, 0.03), n === 1 ? brass : trim, { p: [x, 0, z], r: [0, a, 0], ao: 0 })),
      ...ellipse(worlds, R, R).map(([x, z], i) => part(rough(ico(0.1 + ((n + i) % 3) * 0.03, 1), 0.008, 760 + n * 5 + i), [trim, iris, dark, brass][(n + i) % 4], { p: [x, 0, z] })),
    ], solid);
    lights(spin, ellipse(worlds, R, R).map(([x, z]) => part(octa(0.06), LIT, { p: [-x, 0, -z], s: [1, 1.5, 1] })), glow);
    return { tip, spin, tilt, speed, n };
  });

  const worn = dress(adorn, {
    head: { j: core, p: [0, 0.6, 0], r: 0.26 }, back: { j: core, p: [0, 0.1, -0.45], size: 1.25 },
    spine: { j: lids[0].j, pts: [[-0.3, 0.42, 0.05, 0, 0.6, 0.95], [0.3, 0.42, 0.05, 0, -0.6, 0.95], [0, 0.42, -0.32, -0.6, 0, 1.05], [0, 0.44, 0.24, 0.5, 0, 0.7]] }, waist: { j: core, p: [0, -0.3, 0], r: [0.56, 0.56], tilt: 0.25, hang: 0.6 },
  }, lookFrom(palette, { metal: trim, cloth: brass, dark, glow: light }), solid);

  return {
    object, materials: [solid, eyeball], height: 2.5, radius: 1.1,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const bob = Math.sin(time * 1.2) * live;
      worn(pose);
      glow.level(live * (1 + wind * 0.8 + cast * 0.4));
      core.position.set(tremble(time, wind) * 1.4, lerp(1.5 + bob * 0.06 + wind * 0.18 - strike * 0.12 + cast * 0.15 - guard * 0.1, 0.5, death), -wind * 0.25 + strike * 0.35 - hit * 0.25);
      core.rotation.set(-wind * 0.15 + strike * 0.2 - hit * 0.5, 0, hit * 0.3 + death * 0.5);
      // It looks around until it has something to look at.
      const roam = (1 - Math.max(wind, strike, cast, guard)) * live;
      eye.rotation.set(Math.sin(time * 0.9) * 0.12 * roam - cast * 0.35 + wind * 0.12 + death * 0.9, Math.sin(time * 0.55) * 0.3 * roam, 0);
      pupil.scale.set(1 + wind * 2.4 + cast * 1.6 + strike * 0.6 - guard * 0.5 + bob * 0.1, 1 + wind * 0.25 + cast * 0.2, 1);
      const fire = strike * (heavy ? 1.25 : 0.9);
      beam.scale.set(Math.max(small, fire), Math.max(small, fire), Math.max(small, fire));
      beam.visible = fire > 0.03;
      const blink = Math.pow(Math.max(0, Math.sin(time * 0.75)), 60) * 0.5 * roam;
      const shut = Math.min(1, guard + blink + death * 0.9 + hit * 0.45);
      for (const { s, j } of lids) {
        j.position.y = s * (0.03 + wind * 0.15 + cast * 0.16 + strike * 0.05) * (1 - shut);
        // Lids roll over the eye from behind; wound up, they peel right back.
        j.rotation.x = s > 0 ? shut * 0.98 - (wind + cast) * 0.4 - 0.12 : -shut * 0.4;
      }
      // Wound up, every ring snaps level and races; free, each keeps its own tilt.
      const free = (1 - wind) * live;
      for (const { tip, spin, tilt, speed, n } of rings) {
        tip.rotation.set(tilt[0] * free + Math.sin(time * 0.4 + n) * 0.12 * free + strike * (1.25 - n * 0.12) + cast * [0.9, -0.7, 0.4][n] + guard * [0.2, 1.3, 0.2][n], 0, tilt[1] * free + guard * [1.2, 0, -1.2][n] + hit * [0.6, -0.5, 0.4][n] - death * 0.5);
        spin.rotation.y = time * speed + wind * (n % 2 ? -1 : 1) * 1.6 + strike * 0.8;
        spin.scale.setScalar(1 + wind * (0.1 + n * 0.06) + cast * 0.16 - guard * [0.0, 0.18, 0.3][n] + strike * 0.05);
        tip.position.y = -death * [0.1, 0.22, 0.36][n] + wind * [0.34, 0, -0.34][n];
      }
    },
  };
}

export function king({ palette, adorn = [] } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.55, metalness: 0.3 });
  const { plateA, dark, gold, cape, cape2, steel, light } = tones(palette, {
    plateA: ['#5c6484', 'main'], dark: ['#2b2d42', 'dark'], gold: ['#c99b48', 'accent'], cape: ['#7a2c3e', 'main', 0.62], cape2: ['#4e1f30', 'dark', 0.85], steel: ['#a9b2c6', 'accent', 1.3], light: ['#ffa45c', 'glow'],
  });
  const glow = lamp(light, 2.0);
  const metal = grade(dark, plateA, -0.5, 0.9);
  const body = joint(object, 0, 1.5, 0);
  attach(body, [
    part(rough(taper(0.7, 0.62, 0.3, 0.48, 0.44), 0.02, 801), dark, { p: [0, 0.05, 0] }),
    part(taper(0.72, 0.74, 0.12, 0.5, 0.52), gold, { p: [0, 0.14, 0] }),
    // Hanging plates round the hips
    ...ellipse(8, 0.4, 0.31).map(([x, z, a], i) => part(taper(0.27, 0.33, 0.52 - (i % 2) * 0.1, 0.06, 0.05), i % 2 ? plateA : dark, { p: [x, -0.17 + (i % 2) * 0.04, z], r: [-0.2 * Math.cos(a), a, 0], ao: 0.4 })),
    part(plate([[-0.14, 0.1], [0.14, 0.1], [0.16, -0.45], [0, -0.62], [-0.16, -0.45]], 0.04), cape, { p: [0, 0.02, 0.36], r: [-0.12, 0, 0] }),
  ], solid);
  const chest = joint(body, 0, 0.18, 0);
  // The throne came with him: its back rises behind his head, bolted to the armour
  attach(chest, [
    part(rough(taper(1.02, 0.7, 0.72, 0.62, 0.48), 0.025, 805), metal, { p: [0, 0.38, 0] }),
    part(rough(taper(0.8, 0.56, 0.5, 0.16, 0.12), 0.012, 806), plateA, { p: [0, 0.42, 0.29], r: [0.08, 0, 0] }),
    ...[-1, 1].flatMap((s) => [
      limb([s * 0.4, 0.68, 0.34], [0, 0.2, 0.39], 0.035, 0.03, gold, { seg: 4 }),
      // Tiered shoulders
      part(rough(taper(0.5, 0.62, 0.3, 0.52, 0.66), 0.02, 808 + s), plateA, { p: [s * 0.68, 0.78, 0], r: [0, 0, -s * 0.22] }),
      part(taper(0.66, 0.7, 0.08, 0.7, 0.72), gold, { p: [s * 0.72, 0.63, 0], r: [0, 0, -s * 0.22] }),
      part(rough(taper(0.3, 0.44, 0.18, 0.34, 0.46), 0.015, 811 + s), dark, { p: [s * 0.63, 0.97, 0], r: [0, 0, -s * 0.22] }),
      ...[-0.16, 0.16].map((z) => part(cone(0.06, 0.3, 4), gold, { p: [s * 0.82, 1.04, z], r: [0, 0, -s * 0.5] })),
      // Throne posts
      limb([s * 0.46, 0.2, -0.4], [s * 0.56, 1.78, -0.52], 0.07, 0.055, gold, { seg: 6 }),
      part(octa(0.11), gold, { p: [s * 0.57, 1.9, -0.53], s: [0.8, 1.5, 0.8] }),
      limb([s * 0.24, 0.5, -0.45], [s * 0.28, 1.92, -0.54], 0.035, 0.03, gold, { seg: 4 }),
    ]),
    part(plate([[-0.46, 0], [0.46, 0], [0.56, 1.1], [0.42, 1.34], [0.2, 1.42], [0, 1.72], [-0.2, 1.42], [-0.42, 1.34], [-0.56, 1.1]], 0.09), grade(dark, cape2, 0.5, 2), { p: [0, 0.5, -0.46], r: [-0.07, 0, 0], ao: 0.3 }),
    part(taper(0.5, 0.36, 0.14, 0.44, 0.4), gold, { p: [0, 0.78, 0.02] }),
  ], solid);
  lights(chest, [
    part(octa(0.09), LIT, { p: [0, 0.42, 0.41], s: [0.9, 1.4, 0.5] }),
    part(octa(0.11), LIT, { p: [0, 1.93, -0.52], s: [0.8, 1.4, 0.5] }),
    ...[-1, 1].map((s) => part(octa(0.05), LIT, { p: [s * 0.38, 1.7, -0.49], s: [0.8, 1.5, 0.5] })),
  ], glow);

  const head = joint(chest, 0, 0.84, 0.08);
  const spires = adorn.includes('crown') ? [] : ellipse(7, 0.19, 0.2).map(([x, z, a], i) => part(taper(0.012, 0.11, i === 0 ? 0.34 : 0.22, 0.012, 0.04), gold, { p: [x, 0.47 + (i === 0 ? 0.06 : 0), z], r: [0, a, 0] }));
  attach(head, [
    part(rough(taper(0.33, 0.29, 0.36, 0.36, 0.32), 0.01, 815), plateA, { p: [0, 0.18, 0] }),
    part(plate([[-0.15, 0.13], [0, 0.17], [0.15, 0.13], [0.13, -0.1], [0, -0.22], [-0.13, -0.1]], 0.05), steel, { p: [0, 0.17, 0.18] }),
    part(plate([[-0.115, 0.055], [-0.015, 0.02], [-0.015, -0.12], [0.015, -0.12], [0.015, 0.02], [0.115, 0.055], [0.115, 0.0], [0.03, -0.03], [-0.03, -0.03], [-0.115, 0.0]], 0.03), '#0b0a12', { p: [0, 0.2, 0.2], ao: 0, vary: 0 }),
    part(cyl(0.215, 0.205, 0.09, 9), gold, { p: [0, 0.35, 0] }),
    ...spires,
    // Beard of iron plates
    ...[-0.08, 0, 0.08].map((x) => part(taper(0.07, 0.03, 0.24 - Math.abs(x), 0.03, 0.02), steel, { p: [x, -0.07 + Math.abs(x) * 0.4, 0.19], r: [0.1, 0, 0] })),
  ], solid);
  lights(head, [-1, 1].map((s) => part(plate(mirror([[-0.035, -0.008], [0.045, 0.022], [0.035, -0.02]], s), 0.02), LIT, { p: [s * 0.066, 0.215, 0.216] })), glow);

  const capeTop = joint(chest, 0, 0.66, -0.36);
  attach(capeTop, [-0.42, 0, 0.42].map((x, i) => part(taper(0.46, 0.56, 0.95, 0.045, 0.04), i % 2 ? cape2 : cape, { p: [x, -0.47, i % 2 ? 0.02 : -0.02], r: [0, 0, x * 0.12], ao: 0.4, vary: 0.05 })), solid);
  const capeLow = joint(capeTop, 0, -0.92, 0);
  attach(capeLow, [-0.52, -0.18, 0.18, 0.52].map((x, i) => part(plate([[-0.22, 0.04], [0.22, 0.04], [0.23, -0.72 - (i % 2) * 0.12], [0.06, -0.62], [-0.05, -0.9 + (i % 2) * 0.1], [-0.2, -0.68]], 0.035), i % 2 ? cape : cape2, { p: [x, 0, i % 2 ? 0.02 : -0.02], ao: 0.4, vary: 0.05 })), solid);

  const arms = [-1, 1].map((s) => {
    const upper = joint(chest, s * 0.72, 0.62, 0);
    upper.rotation.order = 'YXZ';
    attach(upper, [part(rough(taper(0.27, 0.23, 0.66, 0.28, 0.24), 0.012, 820 + s), dark, { p: [0, -0.33, 0] })], solid);
    const fore = joint(upper, 0, -0.68, 0);
    attach(fore, [
      part(rough(taper(0.25, 0.31, 0.5, 0.26, 0.33), 0.012, 823 + s), plateA, { p: [0, -0.24, 0] }), part(taper(0.33, 0.33, 0.07, 0.35, 0.35), gold, { p: [0, -0.46, 0] }),
      part(cone(0.07, 0.3, 4), gold, { p: [s * 0.08, 0.02, -0.12], r: [-0.5, 0, 0] }),
      part(rough(taper(0.2, 0.22, 0.2, 0.2, 0.22), 0.01, 826 + s), dark, { p: [0, -0.6, 0.01] }), ...[-0.07, 0, 0.07].map((x) => part(box(0.055, 0.1, 0.09), plateA, { p: [x, -0.68, 0.08] })),
    ], solid);
    return { s, upper, fore };
  });
  // Greatsword in the right hand; it continues the line of the arm
  const sword = joint(arms[0].fore, 0, -0.64, 0.04);
  attach(sword, [
    part(cyl(0.04, 0.045, 0.62, 6), dark, { p: [0, 0.17, 0] }), part(octa(0.1), gold, { p: [0, 0.53, 0] }),
    part(taper(0.78, 0.5, 0.12, 0.12, 0.14), gold, { p: [0, -0.18, 0] }), ...[-1, 1].map((s) => part(cone(0.07, 0.26, 4), gold, { p: [s * 0.44, -0.12, 0], r: [0, 0, -s * 1.1] })),
    part(plate([[-0.15, -0.22], [0.15, -0.22], [0.19, -0.5], [0.15, -0.62], [0.17, -1.65], [0, -2.02], [-0.17, -1.65], [-0.15, -0.62], [-0.19, -0.5]], 0.07), steel, { ao: 0, vary: 0.05 }),
    part(plate([[-0.05, -0.24], [0.05, -0.24], [0.03, -1.6], [-0.03, -1.6]], 0.09), dark, { ao: 0 }),
  ], solid);
  lights(sword, [0, 1, 2, 3].map((i) => part(plate([[0, 0.09], [0.035, 0], [0, -0.09], [-0.035, 0]], 0.1), LIT, { p: [0, -0.5 - i * 0.31, 0] })), glow);

  const legs = [-1, 1].map((s) => {
    const hip = joint(body, s * 0.24, -0.08, 0);
    attach(hip, [part(rough(taper(0.33, 0.27, 0.74, 0.36, 0.28), 0.012, 830 + s), dark, { p: [0, -0.34, 0] })], solid);
    const knee = joint(hip, 0, -0.7, 0);
    attach(knee, [
      part(rough(taper(0.27, 0.32, 0.56, 0.28, 0.34), 0.012, 833 + s), plateA, { p: [0, -0.32, 0] }), part(rough(dodeca(0.17), 0.01, 836 + s), gold, { p: [0, 0, 0.08], s: [1, 1.1, 0.8] }),
      part(taper(0.3, 0.38, 0.15, 0.36, 0.56, 0.02), dark, { p: [0, -0.63, 0.08] }), part(cone(0.09, 0.22, 4), gold, { p: [0, -0.64, 0.4], r: [1.5, 0, 0] }),
    ], solid);
    return { s, hip, knee };
  });

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.42, 0], r: 0.25 }, back: { j: chest, p: [0, 0.7, -0.52], size: 1.75 },
    spine: { j: chest, pts: [[-0.62, 1.08, 0, 0, 0.45, 1.15], [0.62, 1.08, 0, 0, -0.45, 1.15], [-0.86, 0.95, 0, 0, 0.9, 1], [0.86, 0.95, 0, 0, -0.9, 1]] }, waist: { j: body, p: [0, 0.2, 0], r: [0.46, 0.4], tilt: 0.16, hang: 0.8 },
  }, lookFrom(palette, { metal: gold, cloth: cape, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 3.9, radius: 1.05,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const breath = Math.sin(time * 1.3) * live;
      const flat = heavy ? 0 : 1;
      const armed = Math.max(wind, strike);
      worn(pose);
      glow.level(live * (0.95 + wind * 0.7 + cast * 0.6));
      // Dying, he goes to his knees and hangs on the sword.
      body.position.set(tremble(time, wind), lerp(1.5 + breath * 0.008 - wind * 0.04 - strike * 0.2 - guard * 0.16 + cast * 0.02, 0.82, death), -wind * 0.16 + strike * 0.22 - hit * 0.16);
      body.rotation.set(-wind * 0.06 + strike * 0.12 + guard * 0.05 - hit * 0.1 + death * 0.1, 0, 0);
      chest.rotation.set(0.02 + breath * 0.012 - wind * (heavy ? 0.28 : 0.04) + strike * (heavy ? 0.42 : 0.24) - hit * 0.22 - cast * 0.16 + guard * 0.16 + death * 0.5, flat * (-wind * 0.62 + strike * 0.62) + hit * 0.12, death * 0.12);
      head.rotation.set(0.08 - strike * 0.15 - cast * 0.2 - hit * 0.2 + guard * 0.1 + death * 0.5, flat * (wind * 0.5 - strike * 0.4) + Math.sin(time * 0.5) * 0.08 * live, 0);

      const [right, left] = arms;
      // At rest both hands lie on the pommel, blade planted in front.
      const ux = lerp(-0.72 + breath * 0.012 - wind * (heavy ? 2.25 : 0.76) - strike * (heavy ? 0.72 : 0.68) - cast * 2.1 - guard * 0.1 + hit * 0.3, -0.75, death);
      const fx = lerp(-1.25 + armed * 1.05 + cast * 1.0 + guard * 0.25, -0.9, death);
      right.upper.rotation.set(ux, flat * (-wind * 1.05 + strike * 0.6), lerp(0.5, heavy ? 0.12 : -0.05, armed) * (1 - cast * 0.75) + guard * 0.05);
      right.fore.rotation.set(fx, 0, 0);
      carry(sword, [body, chest, right.upper, right.fore], -cast * Math.PI - guard * 0.3 - death * 1.1, guard * 2.05, armed, 0.04);
      left.upper.rotation.set(lerp(-0.78 + breath * 0.012 - wind * (heavy ? 2.15 : 0.35) - strike * (heavy ? 0.72 : -0.55) - cast * 0.35 - guard * 0.5 + hit * 0.35, -0.6, death), flat * wind * -0.3, lerp(-0.5, heavy ? -0.2 : 0.4, armed) + cast * 1.0 - guard * 0.1);
      left.fore.rotation.set(lerp(-1.25 + armed * (heavy ? 0.95 : 0.45) + cast * 0.6 - guard * 0.1, -0.9, death), 0, 0);

      for (const { s, hip, knee } of legs) {
        const step = s < 0 ? -wind * 0.32 + strike * 0.48 : wind * 0.14 - strike * 0.3;
        plant(body, hip, knee, 0.7, 0.7, 0.0 + death * 0.02, s * 0.06 + step - death * 0.35, 1);
        hip.rotation.z = s * (0.05 + guard * 0.05 + death * 0.12);
      }
      capeTop.rotation.set(0.1 - chest.rotation.x * 0.7 + breath * 0.02 + strike * 0.42 - wind * 0.05 + hit * 0.2 + cast * 0.15, 0, Math.sin(time * 0.8) * 0.02);
      capeLow.rotation.set(0.06 + Math.sin(time * 1.3 - 0.8) * 0.05 + strike * 0.3 + cast * 0.2 + death * 0.6, 0, Math.sin(time * 0.8 - 0.6) * 0.03);
    },
  };
}
