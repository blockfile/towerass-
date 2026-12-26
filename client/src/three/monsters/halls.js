/** Creatures of the Forgotten Entrance: cold stone, iron and standing water. */
import * as THREE from 'three';
import { attach, bake, box, cone, cyl, dodeca, ico, joint, lerp, lightbit, octa, part, plate, solidMaterial, taper, torus } from '../kit.js';
import { dress, grade, lamp, lights, limb, lookFrom, mirror, rough, shade, swing, tones, tremble } from './common.js';

export function bat({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ side: THREE.DoubleSide });
  const { fur, fur2, skin, skin2, chest, nose, bone, light } = tones(palette, {
    fur: ['#4a3a5e', 'main'], fur2: ['#342845', 'dark'], skin: ['#7d4a68', 'accent', 0.8], skin2: ['#6d4060', 'accent', 0.62],
    chest: ['#7c6990', 'main', 1.18], nose: ['#9d6282', 'accent'], bone: ['#b7a4a8'], light: ['#ff6a4a', 'glow'],
  });
  const body = joint(object, 0, 1.25, 0);

  attach(body, [
    part(rough(ico(0.25, 1), 0.02, 3), grade(fur2, fur, -0.25, 0.2), { s: [0.92, 1.2, 0.9] }),
    part(ico(0.2, 0), chest, { p: [0, 0.08, 0.1], s: [1.05, 1, 0.75] }),
    ...[-0.1, 0, 0.1].map((x) => part(cone(0.05, 0.16, 4), chest, { p: [x, 0.02 - Math.abs(x) * 0.4, 0.23], r: [Math.PI - 0.25, 0, 0] })),
    part(cone(0.1, 0.26, 4), fur2, { p: [0, -0.34, -0.06], r: [Math.PI - 0.25, 0, 0] }),
  ], solid);

  const head = joint(body, 0, 0.3, 0.1);
  attach(head, [
    part(rough(ico(0.19, 1), 0.012, 5), fur, { p: [0, 0.03, 0], s: [1.05, 0.92, 1] }),
    part(taper(0.13, 0.17, 0.12, 0.12, 0.16), skin, { p: [0, -0.02, 0.16], r: [0.2, 0, 0] }),
    part(taper(0.07, 0.1, 0.06, 0.03, 0.05), nose, { p: [0, 0.05, 0.225], r: [-0.4, 0, 0] }),
    ...[-1, 1].flatMap((s) => [
      part(cone(0.1, 0.36, 4), fur, { p: [s * 0.15, 0.27, -0.02], r: [0, 0.5 * s, -s * 0.4], s: [1, 1, 0.55] }),
      part(cone(0.06, 0.25, 4), skin, { p: [s * 0.148, 0.25, 0.025], r: [0.08, 0.5 * s, -s * 0.4], s: [1, 1, 0.5] }),
    ]),
  ], solid);
  const eye = lamp(light, 2.6);
  lights(head, [-1, 1].map((s) => part(octa(0.036), '#fff', { p: [s * 0.088, 0.07, 0.17], s: [1.2, 0.8, 0.7] })), eye);
  const jaw = joint(head, 0, -0.07, 0.1);
  attach(jaw, [
    part(taper(0.13, 0.08, 0.05, 0.15, 0.1), fur2, { p: [0, -0.02, 0.06] }),
    ...[-1, 1].map((s) => part(cone(0.014, 0.07, 4), '#efe6d6', { p: [s * 0.045, 0.02, 0.11], ao: 0 })),
  ], solid);
  attach(head, [-1, 1].map((s) => part(cone(0.02, 0.12, 4), '#efe6d6', { p: [s * 0.045, -0.1, 0.225], r: [Math.PI, 0, 0], ao: 0 })), solid);

  const wings = [-1, 1].map((s) => {
    const inner = joint(body, s * 0.16, 0.16, -0.06);
    attach(inner, [
      part(plate(mirror([[0, 0.05], [0.56, 0.24], [0.52, -0.2], [0.3, -0.1], [0.06, -0.34]], s), 0.018), skin, { ao: 0.35 }),
      limb([0, 0.04, 0.01], [s * 0.56, 0.24, 0.01], 0.042, 0.028, fur2),
      limb([s * 0.56, 0.24, 0.012], [s * 0.52, -0.18, 0.012], 0.016, 0.01, bone, { seg: 4 }),
    ], solid);
    const outer = joint(inner, s * 0.55, 0.23, 0);
    attach(outer, [
      part(plate(mirror([[0, 0.02], [0.66, -0.12], [0.5, -0.22], [0.44, -0.46], [0.26, -0.32], [0.12, -0.5], [-0.03, -0.42]], s), 0.016), skin2, { ao: 0.35 }),
      limb([0, 0.01, 0.01], [s * 0.66, -0.12, 0.01], 0.028, 0.01, fur2, { seg: 4 }),
      limb([0, 0, 0.012], [s * 0.44, -0.45, 0.012], 0.015, 0.008, bone, { seg: 4 }),
      limb([0, 0, 0.012], [s * 0.12, -0.49, 0.012], 0.015, 0.008, bone, { seg: 4 }),
      part(cone(0.026, 0.14, 4), bone, { p: [s * 0.0, 0.08, 0.02], r: [0.3, 0, 0] }),
    ], solid);
    return { s, inner, outer };
  });
  const feet = joint(body, 0, -0.26, 0.04);
  attach(feet, [-1, 1].flatMap((s) => [
    limb([s * 0.08, 0.02, 0], [s * 0.09, -0.12, 0.03], 0.025, 0.018, fur2),
    ...[-0.035, 0, 0.035].map((x) => part(cone(0.013, 0.09, 4), bone, { p: [s * 0.09 + x, -0.15, 0.06], r: [2.4, 0, 0] })),
  ]), solid);

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.19, -0.02], r: 0.17 }, back: { j: body, p: [0, 0.14, -0.2], size: 0.62 },
    spine: { j: body, pts: [[0, 0.24, -0.16, -0.7, 0, 0.55], [0, 0.06, -0.26, -1.2, 0, 0.55], [0, -0.14, -0.26, -1.6, 0, 0.45]] }, waist: { j: body, p: [0, -0.1, 0], r: [0.27, 0.27], hang: 0.5 },
  }, lookFrom(palette, { metal: '#8a7f95', cloth: skin, dark: fur2, glow: light }), solid);

  return {
    object, materials: [solid], height: 2, radius: 0.55,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      eye.level((1 - death) * (1 + wind));
      worn(pose);
      const live = 1 - death;
      const flap = Math.sin(time * 9) * (1 - Math.max(wind, strike, guard) * 0.8) * live;
      const lag = Math.sin(time * 9 - 0.9) * (1 - Math.max(wind, strike, guard) * 0.8) * live;
      body.position.set(Math.sin(time * 1.1) * 0.05 * live + tremble(time, wind), lerp(1.25 - flap * 0.05 + wind * 0.5 - strike * 0.28 + cast * 0.15 - guard * 0.15, 0.24, death), strike * 0.2 - hit * 0.12);
      body.rotation.set(0.12 - wind * 0.7 + strike * 0.55 - hit * 0.7 - cast * 0.3 + death * 1.35, 0, Math.sin(time * 1.1) * 0.06 * live + hit * 0.35 + death * 0.5);
      head.rotation.set(-0.12 + wind * 0.5 - strike * 0.3 + hit * 0.5 - cast * 0.35 + death * 0.4, 0, 0);
      jaw.rotation.x = 0.1 + strike * 0.75 + cast * 0.7 + wind * 0.35 + hit * 0.5;
      feet.rotation.x = 0.2 - strike * (heavy ? 1.6 : 1.2) + wind * 0.4 - guard * 0.8;
      for (const { s, inner, outer } of wings) {
        inner.rotation.set(0, s * (-0.12 + wind * 0.45 - strike * 0.85 - guard * 1.25 - cast * 0.15 - death * 0.2), s * (0.12 + flap * 0.55 + wind * 0.62 - strike * 0.45 + cast * 0.35 - hit * 0.4 - death * 0.95));
        outer.rotation.set(0, s * (-0.1 - strike * 0.55 - guard * 1.35 - death * 0.5), s * (-0.05 + lag * 0.5 + wind * 0.35 - strike * 0.35 + cast * 0.3 - hit * 0.5 - death * 0.9));
      }
    },
  };
}

/** Shared by the golem and the colossus: stones held together by light. */
const stone = (r, color, seed, o = {}) => part(rough(dodeca(r), r * 0.13, seed), color, { vary: 0.12, ao: 0.32, ...o });

export function golem({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.92, metalness: 0 });
  const { rock, rock2, pale, iron, light } = tones(palette, {
    rock: ['#7d8296', 'main'], rock2: ['#5f6379', 'dark'], pale: ['#9a9cab', 'accent'], iron: ['#4a4b5b', 'dark', 0.6], light: ['#5fc4ff', 'glow'],
  });
  const glow = lamp(light, 1.9);
  const torso = joint(object, 0, 0.98, 0);
  attach(torso, [
    stone(0.4, rock, 11, { p: [0, 0.12, 0], s: [1.2, 0.95, 0.95] }),
    part(rough(box(0.5, 0.34, 0.42), 0.035, 4), rock2, { p: [0.02, -0.27, 0.0], r: [0, 0.15, 0.06], ao: 0.3 }),
    // A piece of carved wall, still square
    part(rough(taper(0.44, 0.36, 0.34, 0.14, 0.12), 0.015, 9), pale, { p: [0.0, 0.17, 0.33], r: [0.1, 0, 0.07] }),
    stone(0.19, rock2, 12, { p: [-0.36, 0.36, -0.08] }),
    stone(0.16, pale, 13, { p: [0.3, 0.42, -0.14] }),
    part(torus(0.47, 0.035, 9), iron, { p: [0, -0.1, 0], r: [Math.PI / 2, 0, 0], s: [1, 0.88, 1.5] }),
  ], solid);
  lights(torso, [
    part(plate([[0, 0.17], [0.045, 0.06], [0.015, 0.05], [0.07, -0.14], [-0.01, 0], [0.012, 0.015], [-0.035, 0.09]], 0.02), '#fff', { p: [-0.04, 0.17, 0.408], r: [0.1, 0, 0.12] }),
    part(octa(0.075), '#fff', { p: [0, -0.1, 0.33] }),
    part(octa(0.1), '#fff', { p: [0, 0.42, 0.06] }),
  ], glow);
  const head = joint(torso, 0, 0.6, 0.12);
  attach(head, [
    part(rough(taper(0.3, 0.36, 0.26, 0.28, 0.34), 0.022, 21), rock, { p: [0, 0.03, 0] }),
    part(rough(taper(0.38, 0.4, 0.09, 0.2, 0.24), 0.018, 22), pale, { p: [0, 0.13, 0.09], r: [0.15, 0, 0.03] }),
    part(taper(0.26, 0.2, 0.1, 0.12, 0.1), rock2, { p: [0, -0.1, 0.11] }),
  ], solid);
  lights(head, [-1, 1].map((s) => part(box(0.075, 0.035, 0.03), '#fff', { p: [s * 0.085, 0.045, 0.165], r: [0, 0, s * 0.16] })), glow);

  const arms = [-1, 1].map((s) => {
    const upper = joint(torso, s * 0.52, 0.24, 0);
    attach(upper, [stone(0.21, rock2, 30 + s, { p: [s * 0.05, -0.02, 0], s: [1, 1.15, 1] })], solid);
    const orb = lightbit(upper, octa(0.06), glow, [s * 0.08, -0.29, 0]);
    const fore = joint(upper, s * 0.09, -0.36, 0);
    // Broken column drums for forearms
    attach(fore, [
      part(rough(cyl(0.17, 0.2, 0.34, 8), 0.012, 40 + s), pale, { p: [0, -0.16, 0], r: [0, 0.2, s * 0.05] }),
      part(cyl(0.21, 0.21, 0.07, 8), rock, { p: [0, 0.0, 0] }),
      stone(0.225, rock, 50 + s, { p: [0, -0.44, 0.03], s: [1.05, 0.95, 1.1] }),
      ...[-0.1, 0.02, 0.13].map((x) => part(box(0.1, 0.12, 0.12), rock2, { p: [x, -0.53, 0.19], r: [0.3, 0, x] })),
    ], solid);
    return { s, upper, fore, orb };
  });
  const legs = [-1, 1].map((s) => {
    const leg = joint(object, s * 0.24, 0.52, 0);
    attach(leg, [
      stone(0.17, rock2, 60 + s, { p: [0, -0.08, 0], s: [1, 1.1, 1] }),
      part(rough(taper(0.3, 0.38, 0.26, 0.34, 0.46), 0.02, 70 + s), rock, { p: [s * 0.02, -0.385, 0.03] }),
    ], solid);
    return { s, leg };
  });

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.2, 0], r: 0.21 }, back: { j: torso, p: [0, 0.35, -0.36], size: 0.95 },
    spine: { j: torso, pts: [[-0.42, 0.5, -0.08, -0.2, 0.5, 0.75], [0.4, 0.52, -0.12, -0.2, -0.5, 0.7], [0, 0.45, -0.3, -0.6, 0, 0.9], [-0.2, 0.2, -0.38, -1.1, 0.2, 0.7]] }, waist: { j: torso, p: [0, 0.02, 0], r: [0.55, 0.47], tilt: 0.45, hang: 0.55 },
  }, lookFrom(palette, { metal: '#8f8a7c', cloth: '#5b3a4a', dark: rock2, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.85, radius: 0.72,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      worn(pose);
      const live = 1 - death;
      const sway = Math.sin(time * 1.5) * live;
      const k = heavy ? 1 : 0.75;
      torso.position.set(sway * 0.015 + tremble(time, wind), lerp(0.98 + sway * 0.025 + wind * 0.08 - strike * 0.18 * k - guard * 0.16 + cast * 0.12, 0.34, death), strike * 0.12 - hit * 0.16);
      torso.rotation.set(0.06 - wind * 0.42 * k + strike * 0.5 * k - hit * 0.3 + guard * 0.22 - cast * 0.12 + death * 0.25, (heavy ? 0 : wind * 0.55 - strike * 0.45), sway * 0.02 + hit * 0.1 + death * 0.3);
      head.position.set(death * 0.25, 0.6 + sway * 0.015 - death * 0.34 - guard * 0.1, 0.12 + death * 0.42);
      head.rotation.set(-0.05 + wind * 0.25 - strike * 0.3 + hit * 0.35 - cast * 0.3, 0, death * 0.9);
      for (const { s, upper, fore, orb } of arms) {
        const lead = heavy ? 1 : s < 0 ? 1 : 0.18;
        upper.position.set(s * (0.52 + cast * 0.12 + hit * 0.06 + death * 0.12), 0.24 + sway * 0.02 - death * 0.3, death * (s < 0 ? 0.12 : -0.1));
        upper.rotation.set(-0.15 - wind * 2.75 * lead - strike * 1.65 * lead - guard * 1.35 - cast * 1.2 + hit * 0.4 - death * 0.5, guard * -s * 0.5, s * (0.12 + wind * 0.12 + cast * 0.75 - guard * 0.42 - strike * 0.16 * lead + death * 0.5));
        fore.rotation.set(-0.35 - wind * 0.5 * lead + strike * 0.25 * lead - guard * 0.75 - cast * 0.3 - death * 0.2, 0, -s * guard * 0.35);
        fore.position.set(s * 0.09, -0.36 - Math.sin(time * 1.5 + 0.7) * 0.012 - strike * 0.06 * lead + death * 0.12, 0);
        orb.rotation.y = time;
        orb.scale.setScalar(1 + wind * 0.6);
      }
      for (const { s, leg } of legs) {
        leg.position.set(s * (0.24 + death * 0.16), 0.52, death * s * 0.16);
        leg.rotation.set(-wind * s * 0.12 + strike * s * 0.15, 0, s * death * 0.35);
      }
      glow.level((0.85 + Math.sin(time * 2.2) * 0.12 + wind * 0.8 + cast * 0.5) * live);
    },
  };
}

export function slime({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial();
  const { deep, high, rim, lump, pool, bone, iron, rust, light } = tones(palette, {
    deep: ['#17606b', 'dark'], high: ['#4fc3ab', 'main'], rim: ['#3fa89c', 'main', 0.8], lump: ['#62cdb4', 'main', 1.15], pool: ['#236f78', 'main', 0.55],
    bone: ['#d8ccb0'], iron: ['#8b8fa3'], rust: ['#a0673f', 'accent'], light: ['#8ff5ff', 'glow'],
  });
  const jelly = solidMaterial({ transparent: true, opacity: 0.46, roughness: 0.62, metalness: 0, depthWrite: false, emissive: shade(high, 0.16), emissiveIntensity: 1 });
  const blob = (r, detail, seed, flat = -0.5) => {
    const g = rough(ico(r, detail), r * 0.035, seed);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / r;
      if (y < flat) pos.setY(i, flat * r);
      const spread = 1 + Math.max(0, 0.28 - y) * 0.3;
      pos.setX(i, pos.getX(i) * spread);
      pos.setZ(i, pos.getZ(i) * spread);
    }
    return g;
  };
  const tint = grade(deep, high, 0, 1.15);
  const mass = joint(object);
  const skin = attach(mass, [part(blob(0.78, 2, 8), tint, { p: [0, 0.4, 0], vary: 0.07, ao: 0.1 })], jelly);
  skin.renderOrder = 3;
  // Puddle and drips around the foot
  attach(object, [
    part(rough(cyl(0.98, 1.08, 0.05, 11), 0.03, 6), pool, { p: [0, 0.03, 0], ao: 0 }),
    ...[[0.95, 0.5, 0.13], [-1.0, 0.28, 0.1], [-0.72, -0.78, 0.12]].map(([x, z, r]) => part(ico(r, 0), rim, { p: [x, 0.03, z], s: [1, 0.45, 1] })),
  ], jelly).renderOrder = 2;

  // What it caught: a sentry's helmet, skull and ribs
  const relic = joint(mass, 0, 0.6, 0.28);
  attach(relic, [
    part(taper(0.26, 0.2, 0.2, 0.27, 0.24), bone, { p: [0, 0, 0] }),
    part(taper(0.15, 0.11, 0.09, 0.17, 0.14), bone, { p: [0, -0.13, 0.05] }),
    ...[-1, 1].map((s) => part(box(0.075, 0.07, 0.05), '#1b1522', { p: [s * 0.064, 0, 0.125], ao: 0 })),
    part(box(0.035, 0.04, 0.03), '#1b1522', { p: [0, -0.055, 0.128], ao: 0 }),
    part(taper(0.2, 0.36, 0.15, 0.22, 0.38), iron, { p: [0, 0.16, -0.01] }),
    part(taper(0.38, 0.38, 0.04, 0.4, 0.4), rust, { p: [0, 0.09, 0] }),
    part(cone(0.045, 0.16, 4), iron, { p: [0, 0.29, 0] }),
  ], solid);
  const eye = lamp(light, 2.6);
  lights(relic, [-1, 1].map((s) => part(octa(0.034), '#fff', { p: [s * 0.064, 0, 0.155] })), eye);
  const bones = joint(mass, 0, 0.3, -0.04);
  attach(bones, [
    ...[0, 1, 2].map((i) => part(torus(0.17 - i * 0.02, 0.02, 8, Math.PI * 1.5), bone, { p: [-0.18, -0.06 + i * 0.09, 0.05], r: [Math.PI / 2 + 0.3, 0.2, 0.6] })),
    limb([0.12, -0.12, 0.26], [0.44, 0.14, 0.08], 0.026, 0.02, bone),
    part(ico(0.04), bone, { p: [0.45, 0.15, 0.08] }),
    // Hilt of a swallowed sword
    limb([0.2, 0.0, -0.3], [-0.24, 0.42, -0.34], 0.03, 0.022, iron, { seg: 4 }),
    part(box(0.22, 0.05, 0.06), rust, { p: [0.13, 0.07, -0.31], r: [0, 0, 0.8] }),
  ], solid);

  const arms = [-1, 1].map((s) => {
    const arm = joint(mass, s * 0.46, 0.5, 0.36);
    const m = attach(arm, [
      part(rough(cyl(0.12, 0.23, 0.5, 7), 0.015, 14 + s), rim, { p: [0, 0.22, 0], ao: 0 }),
      part(rough(ico(0.2, 1), 0.02, 17 + s), lump, { p: [0, 0.54, 0], ao: 0 }),
    ], jelly);
    m.renderOrder = 4;
    return { s, arm };
  });
  const bubbles = [0, 1, 2, 3, 4].map((i) => {
    const b = new THREE.Mesh(bake([part(ico(0.07 + (i % 3) * 0.025, 1), lump, { ao: 0 })]), jelly);
    b.renderOrder = 5;
    mass.add(b);
    return b;
  });

  const worn = dress(adorn, {
    head: { j: mass, p: [0, 1.15, 0.05], r: 0.3 }, back: { j: mass, p: [0, 0.75, -0.55], size: 0.8 },
    spine: { j: mass, pts: [[0, 1.08, -0.2, -0.4, 0, 0.8], [-0.42, 0.88, -0.2, -0.3, 0.7, 0.75], [0.42, 0.88, -0.2, -0.3, -0.7, 0.75], [0, 0.72, -0.62, -1.1, 0, 0.75]] }, waist: { j: mass, p: [0, 0.35, 0], r: [0.92, 0.92], tilt: 0.12, hang: 0.3 },
  }, lookFrom(palette, { metal: '#a0673f', cloth: '#31606a', dark: '#1d4650', glow: light }), solid);

  return {
    object, materials: [solid, jelly], height: 1.2, radius: 0.88,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      eye.level((1 - death) * (1 + wind));
      worn(pose);
      const live = 1 - death;
      const wob = Math.sin(time * 2.6) * live;
      const tall = 1 + wob * 0.045 - wind * 0.3 + strike * (heavy ? 0.35 : 0.12) + cast * 0.24 - guard * 0.26 - hit * 0.2 - death * 0.82;
      const wide = 1 / Math.sqrt(Math.max(0.3, tall)) + death * 0.05;
      mass.scale.set(wide * (1 + hit * 0.1), tall, wide * (1 + strike * 0.24));
      mass.position.x = tremble(time, wind);
      mass.rotation.set(wind * -0.22 + strike * 0.42 - hit * 0.32 - cast * 0.1, 0, Math.sin(time * 1.7) * 0.03 * live);
      relic.position.set(Math.sin(time * 0.9) * 0.05, 0.6 + Math.sin(time * 1.3) * 0.03 + cast * 0.08, 0.28 + strike * 0.16 - hit * 0.16);
      relic.rotation.set(0.08 + Math.sin(time * 0.8) * 0.1 - strike * 0.2, Math.sin(time * 0.6) * 0.25, Math.sin(time * 0.7) * 0.14 + death * 0.7);
      relic.scale.set(1 / wide, 1 / Math.max(0.35, tall), 1 / wide);
      bones.rotation.set(0, Math.sin(time * 0.5) * 0.3, Math.sin(time * 0.75) * 0.08);
      for (const { s, arm } of arms) {
        const out = Math.max(0.001, Math.max(wind * 1.45, strike * 1.3, cast * 1.0, guard * 0.85) * live);
        arm.scale.setScalar(out);
        arm.rotation.set(-0.3 * wind + strike * 1.45 + cast * 0.12 + guard * 0.7, 0, -s * (0.5 * wind + 0.75 * cast - guard * 0.45 - strike * 0.08));
      }
      bubbles.forEach((b, i) => {
        const k = (time * 0.32 + i * 0.21) % 1;
        const a = i * 2.4;
        b.position.set(Math.sin(a) * 0.32, 0.25 + k * (0.75 + cast * 0.75), Math.cos(a) * 0.3);
        b.scale.setScalar(Math.max(0.001, Math.sin(k * Math.PI) * (0.75 + cast * 1.1) * live));
      });
    },
  };
}

export function colossus({ palette, adorn } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.94, metalness: 0 });
  const { rock, rock2, pale, moss, iron, light } = tones(palette, {
    rock: ['#76748a', 'main'], rock2: ['#565468', 'dark'], pale: ['#a3a0ad', 'accent'], moss: ['#5c6b4a', 'dark', 1.12], iron: ['#43414f', 'dark', 0.6], light: ['#ff8a3c', 'glow'],
  });
  const glow = lamp(light, 2.1);
  /** A headstone: rounded slab with a lintel line and an engraved mark. */
  const grave = (w, h, color, o) => {
    const top = Array.from({ length: 6 }, (_, i) => [Math.cos((i / 5) * Math.PI) * w * 0.5, h - w * 0.5 + Math.sin((i / 5) * Math.PI) * w * 0.5]);
    return part(rough(plate([[-w / 2, 0], [w / 2, 0], ...top], w * 0.28), w * 0.018, Math.round(w * 1000 + h * 100)), color, { ao: 0.42, vary: 0.07, ...o });
  };

  const torso = joint(object, 0, 1.72, 0);
  attach(torso, [
    stone(0.78, rock, 101, { p: [0, 0.22, 0], s: [1.25, 0.95, 0.9] }),
    stone(0.5, rock2, 102, { p: [0.08, -0.5, 0], s: [1.15, 0.8, 0.95] }),
    stone(0.42, rock2, 103, { p: [-0.62, 0.52, -0.1], s: [1.1, 0.9, 1] }),
    stone(0.4, pale, 104, { p: [0.62, 0.55, -0.12], s: [1.1, 0.85, 1] }),
    // The dead it was built over: headstones along the back and shoulders
    grave(0.42, 0.78, pale, { p: [-0.5, 0.72, -0.34], r: [-0.4, 0.2, 0.34] }),
    grave(0.5, 0.98, rock, { p: [0.02, 0.72, -0.5], r: [-0.42, 0, -0.04] }),
    grave(0.4, 0.72, pale, { p: [0.54, 0.74, -0.32], r: [-0.36, -0.2, -0.38] }),
    grave(0.3, 0.5, rock2, { p: [-0.88, 0.62, -0.16], r: [-0.2, 0.3, 0.7] }),
    grave(0.3, 0.52, rock2, { p: [0.92, 0.6, -0.16], r: [-0.2, -0.3, -0.75] }),
    // One set upright in the chest
    grave(0.62, 0.86, pale, { p: [0, -0.3, 0.62], r: [0.08, 0, 0.03] }),
    part(rough(dodeca(0.36), 0.05, 105), moss, { p: [-0.6, 0.78, -0.02], s: [1.25, 0.38, 1] }),
    part(rough(dodeca(0.3), 0.05, 106), moss, { p: [0.45, 0.8, 0.12], s: [1.3, 0.34, 1] }),
    part(rough(dodeca(0.2), 0.04, 107), moss, { p: [0.3, -0.2, 0.6], s: [1, 0.5, 0.6] }),
  ], solid);
  // A cross cut in the chest stone, seams, and fire between the shoulder stones that shows from above
  lights(torso, [
    part(plate([[-0.04, 0.22], [0.04, 0.22], [0.04, 0.09], [0.15, 0.09], [0.15, 0.01], [0.04, 0.01], [0.055, -0.26], [0, -0.34], [-0.055, -0.26], [-0.04, 0.01], [-0.15, 0.01], [-0.15, 0.09], [-0.04, 0.09]], 0.03), '#fff', { p: [0, 0.2, 0.745], r: [0.08, 0, 0.03] }),
    part(plate([[0, 0.3], [0.05, 0.1], [0.02, 0.09], [0.09, -0.22], [-0.015, 0.02], [0.012, 0.03], [-0.04, 0.17]], 0.03), '#fff', { p: [-0.52, 0.18, 0.55], r: [0, -0.55, 0.35] }),
    part(plate([[0, 0.26], [0.045, 0.08], [0.02, 0.07], [0.08, -0.22], [-0.015, 0.02], [0.01, 0.03], [-0.035, 0.15]], 0.03), '#fff', { p: [0.56, 0.12, 0.55], r: [0, 0.55, -0.4] }),
    part(octa(0.16), '#fff', { p: [0, -0.2, 0.32] }),
    ...[[-0.86, 0.82, 0.16, 0.13], [0.88, 0.82, 0.14, 0.13], [0, 0.95, 0.0, 0.13]].map(([x, y, z, k]) => part(octa(k), '#fff', { p: [x, y, z] })),
  ], glow);

  const head = joint(torso, 0, 0.86, 0.42);
  attach(head, [
    grave(0.52, 0.66, pale, { p: [0, -0.2, 0], r: [0.12, 0, 0] }),
    part(rough(taper(0.6, 0.56, 0.12, 0.26, 0.24), 0.02, 111), rock2, { p: [0, 0.2, 0.09], r: [0.2, 0, 0.03] }),
    part(rough(taper(0.44, 0.3, 0.2, 0.26, 0.2), 0.02, 112), rock, { p: [0, -0.24, 0.07] }),
    part(rough(dodeca(0.16), 0.03, 113), moss, { p: [0.12, 0.43, -0.02], s: [1.3, 0.4, 0.8] }),
  ], solid);
  lights(head, [-1, 1].map((s) => part(plate(mirror([[-0.07, 0.025], [0.07, 0.045], [0.05, -0.035], [-0.05, -0.03]], s), 0.03), '#fff', { p: [s * 0.12, 0.09, 0.105], r: [0.12, 0, 0] })), glow);

  const arms = [-1, 1].map((s) => {
    const upper = joint(torso, s * 1.08, 0.42, 0);
    attach(upper, [
      stone(0.4, rock, 120 + s, { p: [s * 0.05, 0, 0], s: [1, 1, 1.05] }),
      stone(0.27, rock2, 124 + s, { p: [s * 0.08, -0.46, 0], s: [1, 1.15, 1] }),
      part(torus(0.3, 0.045, 8), iron, { p: [s * 0.08, -0.44, 0], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.3] }),
    ], solid);
    const fore = joint(upper, s * 0.1, -0.78, 0);
    attach(fore, [
      stone(0.34, pale, 128 + s, { p: [0, -0.12, 0], s: [1, 1.1, 1] }),
      grave(0.36, 0.66, rock2, { p: [s * 0.27, -0.42, 0], r: [0, s * Math.PI / 2, 0] }),
      stone(0.42, rock, 132 + s, { p: [0, -0.62, 0.05], s: [1.05, 0.9, 1.1] }),
      ...[-0.22, 0, 0.22].map((x) => part(rough(box(0.19, 0.24, 0.22), 0.02, 140 + x * 10), rock2, { p: [x, -0.76, 0.36], r: [0.35, 0, x * 0.4] })),
    ], solid);
    const orb = lightbit(upper, octa(0.12), glow, [s * 0.1, -0.74, 0.04]);
    return { s, upper, fore, orb };
  });
  const legs = [-1, 1].map((s) => {
    const leg = joint(object, s * 0.45, 0.98, 0);
    attach(leg, [
      stone(0.34, rock2, 150 + s, { p: [0, -0.12, 0], s: [1, 1.1, 1] }),
      stone(0.36, rock, 154 + s, { p: [s * 0.04, -0.52, 0.02], s: [1.05, 0.9, 1.05] }),
      part(rough(taper(0.6, 0.76, 0.3, 0.68, 0.9), 0.035, 158 + s), rock2, { p: [s * 0.05, -0.83, 0.06] }),
      part(rough(dodeca(0.17), 0.03, 160 + s), moss, { p: [s * 0.12, -0.67, 0.3], s: [1.4, 0.4, 1] }),
    ], solid);
    return { s, leg };
  });
  // Loose stones that circle while it gathers strength
  const loose = [0, 1, 2, 3].map((i) => attach(object, [stone(0.12 + (i % 3) * 0.035, i % 2 ? rock : pale, 170 + i)], solid));

  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.44, 0], r: 0.33 }, back: { j: torso, p: [0, 0.8, -0.6], size: 1.55 },
    spine: { j: torso, pts: [[-0.85, 0.85, 0.05, 0.1, 0.55, 1.15], [0.85, 0.85, 0.05, 0.1, -0.55, 1.15], [-0.4, 0.95, 0.12, 0.2, 0.2, 0.9], [0.42, 0.95, 0.12, 0.2, -0.2, 0.9], [0, 0.4, -0.72, -1.2, 0, 1.2]] }, waist: { j: torso, p: [0, 0.12, 0.02], r: [1.0, 0.78], tilt: 0.42, hang: 0.9 },
  }, lookFrom(palette, { metal: '#a08a6a', cloth: '#5b2b36', dark: rock2, glow: light }), solid);

  return {
    object, materials: [solid], height: 3.55, radius: 1.35,
    animate(pose) {
      const { time, attack, heavy, cast, guard, hit, death } = pose;
      const [wind, strike] = swing(attack);
      worn(pose);
      const live = 1 - death;
      const sway = Math.sin(time * 1.1) * live;
      const k = heavy ? 1 : 0.7;
      torso.position.set(sway * 0.03 + tremble(time, wind), lerp(1.72 + sway * 0.035 + wind * 0.12 * k - strike * 0.32 * k - guard * 0.3 + cast * 0.12, 0.62, death), strike * 0.22 - hit * 0.2);
      torso.rotation.set(0.08 - wind * 0.34 * k + strike * 0.52 * k - hit * 0.22 + guard * 0.24 - cast * 0.14 + death * 0.3, heavy ? 0 : wind * 0.5 - strike * 0.4, sway * 0.015 + hit * 0.08 - death * 0.25);
      head.position.set(-death * 0.3, 0.86 + sway * 0.02 - guard * 0.14 - death * 0.62, 0.42 + strike * 0.06 + death * 0.55);
      head.rotation.set(-0.06 + wind * 0.3 - strike * 0.35 + hit * 0.3 - cast * 0.3 + death * 0.6, 0, death * -0.7);
      for (const { s, upper, fore, orb } of arms) {
        const lead = heavy ? 1 : s < 0 ? 1 : 0.15;
        upper.position.set(s * (1.08 + cast * 0.12 + death * 0.18), 0.42 + sway * 0.03 - death * 0.35, death * s * -0.3);
        upper.rotation.set(-0.12 - wind * 2.75 * lead - strike * 1.0 * lead - guard * 1.3 - cast * 1.5 + hit * 0.3 - death * 0.7, -s * guard * 0.45, s * (0.1 + cast * 0.7 + wind * 0.1 - guard * 0.42 - strike * 0.18 * lead + death * 0.35));
        fore.position.set(s * 0.1, -0.78 - strike * 0.08 * lead + death * 0.25, 0);
        fore.rotation.set(-0.3 - wind * 0.45 * lead + strike * 0.2 * lead - guard * 0.85 - cast * 0.25, 0, -s * guard * 0.4);
        orb.rotation.y = time * 0.7;
        orb.scale.setScalar(1 + wind * 0.5);
      }
      for (const { s, leg } of legs) {
        leg.position.set(s * (0.45 + death * 0.25), 0.98 - death * 0.1, death * s * 0.2);
        leg.rotation.set(strike * s * 0.12 - wind * s * 0.08, 0, s * death * 0.3);
      }
      const gather = Math.max(cast, guard, heavy ? wind : 0);
      loose.forEach((m, i) => {
        const a = time * 0.5 + (i / loose.length) * Math.PI * 2;
        const r = 1.55 - guard * 0.35 + death * 0.4;
        m.position.set(Math.cos(a) * r, lerp(0.12 + (0.5 + 0.35 * Math.sin(time * 0.9 + i * 1.7)) * (0.35 + gather * 2.4), 0.1, death), Math.sin(a) * r * 0.85);
        m.rotation.set(time * 0.5 + i, time * 0.3, i);
      });
      glow.level((0.9 + Math.sin(time * 1.8) * 0.1 + wind * 0.8 + cast * 0.4) * live);
    },
  };
}
