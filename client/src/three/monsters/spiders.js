/** The weaver and, enlarged and crowned, the Mother of Threads. */
import * as THREE from 'three';
import { attach, cone, dodeca, ico, joint, lerp, octa, part, plate, solidMaterial, taper, torus } from '../foes/forms.js';
import { dress, grade, lamp, lights, limb, lookFrom, rough, shade, swing, tones, tremble } from './common.js';

const LIT = '#ffffff';
const small = 0.001;

function arachnid(c, { k = 1, eyeCount = 6, mother = false, headdress = [] } = {}) {
  const object = new THREE.Group();
  const solid = solidMaterial({ roughness: 0.62 });
  const glow = lamp(c.light, 2.3);
  const silk = lamp(c.silk, 1.8);
  const h = 0.52 * k;
  const scaled = (pts, sx = 1) => pts.map(([x, y]) => [x * k * sx, y * k]);
  const body = joint(object, 0, h, 0);
  attach(body, [
    part(rough(ico(0.27 * k, 1), 0.02 * k, 3), grade(c.shell2, c.shell, -0.15 * k, 0.2 * k), { p: [0, 0, 0.06 * k], s: [1.05, 0.78, 1.18] }),
    part(rough(dodeca(0.14 * k), 0.012 * k, 4), c.shell2, { p: [0, 0.03 * k, -0.24 * k] }),
    part(plate(scaled([[0, 0.17], [0.1, 0.06], [0.06, -0.16], [-0.06, -0.16], [-0.1, 0.06]]), 0.03 * k), c.mark, { p: [0, 0.205 * k, 0.06 * k], r: [-Math.PI / 2, 0, 0], ao: 0 }),
  ], solid);

  const abdomen = joint(body, 0, 0.08 * k, -0.3 * k);
  const big = mother ? 1.18 : 1;
  attach(abdomen, [
    part(rough(ico(0.42 * k * big, 1), 0.03 * k, 7), grade(c.shell2, c.shell, -0.1 * k, 0.45 * k), { p: [0, 0.16 * k, -0.36 * k], s: [1, 0.92, 1.18], r: [0.3, 0, 0] }),
    // Pale silk pattern, stepped down the back
    ...[0, 1, 2, 3].map((i) => part(plate(scaled([[0, 0.1], [0.13 - i * 0.02, 0], [0, -0.06], [-0.13 + i * 0.02, 0]], big), 0.03 * k), c.mark, { p: [0, (0.56 * big - i * i * 0.028 - (mother ? 0.02 : 0)) * k, (-0.2 - i * 0.17) * k * big], r: [-Math.PI / 2 - 0.05 - i * 0.24, 0, 0], ao: 0 })),
    ...[-1, 1].map((s) => part(plate(scaled([[0, 0.12], [0.05, 0], [0, -0.12], [-0.05, 0]]), 0.03 * k), c.belly, { p: [s * 0.36 * k * big, 0.26 * k, -0.4 * k], r: [-0.2, s * 1.25, s * 0.4], ao: 0 })),
    part(cone(0.07 * k, 0.2 * k, 5), c.belly, { p: [0, 0.12 * k, -0.88 * k * big], r: [-1.9, 0, 0] }),
  ], solid);
  const spinner = joint(abdomen, 0, 0.1 * k, -0.98 * k * big);
  lights(spinner, [part(octa(0.05 * k), LIT)], silk);

  const head = joint(body, 0, 0, 0.33 * k);
  attach(head, [
    part(rough(taper(0.26 * k, 0.3 * k, 0.2 * k, 0.17 * k, 0.24 * k), 0.012 * k, 9), c.shell2, { p: [0, 0.02 * k, 0.05 * k] }),
    part(taper(0.3 * k, 0.24 * k, 0.05 * k, 0.12 * k, 0.12 * k), c.shell, { p: [0, 0.125 * k, 0.08 * k], r: [0.35, 0, 0] }),
    ...headdress,
  ], solid);
  const spots = [[0.055, 0.055, 0.036], [0.12, 0.05, 0.026], [0.04, 0.115, 0.022], [0.1, 0.105, 0.018]].slice(0, Math.ceil(eyeCount / 2));
  lights(head, [-1, 1].flatMap((s) => spots.map(([x, y, r]) => part(octa(r * k), LIT, { p: [s * x * k, (y - 0.02) * k, 0.17 * k] }))), glow);
  const fangs = [-1, 1].map((s) => {
    const f = joint(head, s * 0.065 * k, -0.06 * k, 0.14 * k);
    attach(f, [part(taper(0.08 * k, 0.07 * k, 0.12 * k, 0.09 * k, 0.08 * k), c.shell, { p: [0, -0.03 * k, 0] }), part(cone(0.028 * k, 0.17 * k, 4), c.tip, { p: [0, -0.15 * k, 0.01 * k], r: [Math.PI - 0.15, 0, 0] })], solid);
    return { s, f };
  });

  // Four legs a side: the hip turns out, the thigh rises, the shin drops to the ground.
  const yaws = [0.95, 0.3, -0.35, -1.0];
  const lift = 0.72;
  const legs = [-1, 1].flatMap((s) => yaws.map((yaw, i) => {
    const hip = joint(body, s * 0.2 * k, 0, (0.22 - i * 0.12) * k);
    hip.rotation.order = 'YZX';
    const len = 0.58 * k * (i === 0 ? 1.08 : i === 3 ? 1.1 : 0.95);
    attach(hip, [limb([0, 0, 0], [s * len, 0, 0], 0.052 * k, 0.04 * k, c.shell2), part(ico(0.052 * k), c.mark, { p: [s * len, 0, 0] }), ...(mother ? [0.35, 0.65].map((f) => part(cone(0.022 * k, 0.12 * k, 4), c.belly, { p: [s * len * f, 0.07 * k, 0] })) : [])], solid);
    const knee = joint(hip, s * len, 0, 0);
    const shin = (h + Math.sin(lift) * len) / Math.cos(0.2);
    attach(knee, [limb([0, 0, 0], [0, -shin * 0.55, 0], 0.036 * k, 0.03 * k, c.leg), limb([0, -shin * 0.55, 0], [0, -shin, 0], 0.028 * k, 0.006 * k, c.tip)], solid);
    return { s, i, yaw, hip, knee };
  }));

  return {
    object, solid, body, abdomen, head,
    animate({ time, attack, heavy, cast, guard, hit, death }) {
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const breath = Math.sin(time * 2) * live;
      glow.level(live * (1 + wind * 0.8 + cast * 0.4));
      silk.level(live * (0.7 + cast));
      const rear = wind * (heavy ? 0.85 : 0.72) - strike * 0.18 + hit * 0.35 - guard * 0.05 - cast * 0.3;
      body.position.set(tremble(time, wind) * k, lerp(h + breath * 0.012 * k + wind * 0.26 * k - strike * 0.07 * k - guard * 0.16 * k + cast * 0.06 * k, 0.36 * k, death), (-wind * 0.15 + strike * 0.22 - hit * 0.14) * k);
      // It dies the way spiders do: on its back, legs folded.
      body.rotation.set(-rear, 0, Math.PI * death + hit * 0.14);
      abdomen.rotation.set(breath * 0.03 + wind * 0.5 + cast * 1.05 - guard * 0.2, 0, Math.sin(time * 1.1) * 0.04 * live);
      abdomen.scale.setScalar(1 + breath * 0.015 + cast * 0.06);
      head.rotation.set(rear * 0.5 + strike * 0.35 + guard * 0.3, Math.sin(time * 0.8) * 0.12 * live, 0);
      for (const { s, f } of fangs) f.rotation.set(-wind * 0.6 + strike * 0.55 - cast * 0.3, 0, s * (0.1 + wind * 0.45 - strike * 0.15 + Math.sin(time * 5) * 0.05 * live));
      for (const { s, i, yaw, hip, knee } of legs) {
        const step = Math.sin(time * 2.3 + i * 1.7 + (s > 0 ? 1.4 : 0)) * 0.035 * live;
        const front = i === 0 ? 1 : i === 1 ? 0.55 : 0;
        const raise = lift + step + front * (wind * 0.5 - strike * 0.7 + guard * 0.35 + cast * 0.1) - (front ? 0 : guard * 0.12) + hit * 0.12;
        const turn = yaw + front * (wind * 0.1 + strike * 0.42 + guard * 0.35);
        hip.rotation.set(0, -s * lerp(turn, yaw * 0.7, death), s * lerp(raise, 0.95, death));
        // Counter the hip so the shin hangs almost straight down; front shins open out into blades.
        knee.rotation.z = s * lerp(-raise + 0.2 + front * (wind * 1.75 + strike * 1.15 - guard * 0.25), -2.35, death);
      }
      spinner.scale.setScalar(Math.max(small, 0.35 + cast * 1.7));
      spinner.rotation.y = time * 3;
    },
  };
}

export function spider({ palette, adorn } = {}) {
  const c = tones(palette, {
    shell: ['#5c5470', 'main'], shell2: ['#38324c', 'dark'], belly: ['#8d7fa6', 'accent', 0.75], mark: ['#cfd6e6', 'accent'], leg: ['#574e6b', 'main', 0.7], tip: ['#a49bbb', 'accent', 0.8],
    silk: ['#dff7ff', 'glow', 1.4], light: ['#7fe6ff', 'glow'],
  });
  const a = arachnid(c);
  const worn = dress(adorn, {
    head: { j: a.head, p: [0, 0.16, 0.03], r: 0.17 }, back: { j: a.body, p: [0, 0.18, -0.1], size: 0.72 },
    spine: { j: a.abdomen, pts: [[0, 0.52, -0.2, -0.2, 0, 0.7], [-0.26, 0.42, -0.38, -0.3, 0.7, 0.6], [0.26, 0.42, -0.38, -0.3, -0.7, 0.6], [0, 0.44, -0.62, -0.8, 0, 0.6]] }, waist: { j: a.abdomen, p: [0, 0.16, -0.36], r: [0.45, 0.52], tilt: 0.15, hang: 0.3 },
  }, lookFrom(palette, { metal: c.mark, cloth: c.belly, dark: c.shell2, glow: c.light }), a.solid);
  return {
    object: a.object, materials: [a.solid], height: 1.25, radius: 0.85,
    animate(p) {
      a.animate(p);
      worn(p);
    },
  };
}

export function broodmother({ palette, adorn } = {}) {
  const c = tones(palette, {
    shell: ['#63405c', 'main'], shell2: ['#3a2740', 'dark'], belly: ['#c4849c', 'accent', 0.8], mark: ['#d9c7bd', 'accent', 1.1], leg: ['#4c3350', 'main', 0.65], tip: ['#e6dcc8', 'accent', 1.1],
    bone: ['#ece0c8', 'accent', 1.2], egg: ['#b9cdbb', 'glow', 0.95], silk: ['#dff7ff', 'glow', 1.4], light: ['#9ff0e0', 'glow'],
  });
  // Crown of bone spires, bound with silk
  const headdress = [
    ...[-3, -2, -1, 0, 1, 2, 3].map((i) => part(cone(0.055, 0.74 - Math.abs(i) * 0.1, 4), c.bone, { p: [i * 0.1, 0.54 - Math.abs(i) * 0.05, -0.02 - Math.abs(i) * 0.02], r: [-0.28, 0, -i * 0.19] })),
    part(torus(0.3, 0.035, 9, Math.PI), c.belly, { p: [0, 0.24, 0.02], r: [-0.25, 0, 0] }),
    part(plate([[-0.2, 0.12], [0, 0.2], [0.2, 0.12], [0.13, -0.02], [0, 0.04], [-0.13, -0.02]], 0.06), c.bone, { p: [0, 0.2, 0.28], r: [-0.3, 0, 0] }),
  ];
  const a = arachnid(c, { k: 1.95, eyeCount: 8, mother: true, headdress });
  const { solid, abdomen, head } = a;
  // Egg sacs on the back, faintly lit from inside
  const sac = solidMaterial({ emissive: shade(c.light, 0.45), emissiveIntensity: 0.5, roughness: 0.5 });
  const eggs = joint(abdomen, 0, 0.9, -0.8);
  attach(eggs, [[0.42, 0.08, 0.38, 0.2], [-0.42, 0.1, 0.28, 0.23], [0.14, 0.18, -0.25, 0.24], [-0.32, -0.04, -0.38, 0.18], [0.48, -0.08, -0.22, 0.19]].map(([x, y, z, r], i) => part(rough(ico(r, 1), 0.015, 50 + i), c.egg, { p: [x, y, z], s: [1, 1.2, 1] })), sac);
  const threads = joint(abdomen, 0, 0.32, -0.7);
  attach(threads, [-1, 1].flatMap((s) => [[0.55, 0.5, 0.5], [0.6, 0.15, 0.62], [0.58, -0.25, 0.5], [0.43, -0.6, 0.6]].map(([x, z, len], i) => part(taper(0.05, 0.02, len, 0.014, 0.01), i % 2 ? c.mark : c.bone, { p: [s * x, -len / 2, z], ao: 0 }))), solid);
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.32, 0.02], r: 0.34 }, back: { j: a.body, p: [0, 0.38, -0.15], size: 1.5 },
    spine: { j: abdomen, pts: [[0, 1.18, -0.35, -0.15, 0, 1.25], [-0.6, 0.85, -0.7, -0.2, 0.8, 1.1], [0.6, 0.85, -0.7, -0.2, -0.8, 1.1], [0, 0.95, -1.35, -0.8, 0, 1.2]] }, waist: { j: abdomen, p: [0, 0.32, -0.75], r: [1.02, 1.2], tilt: 0.15, hang: 0.6 },
  }, lookFrom(palette, { metal: c.bone, cloth: c.belly, dark: c.shell2, glow: c.light }), solid);

  return {
    object: a.object, materials: [solid, sac], height: 2.65, radius: 1.6,
    animate(p) {
      a.animate(p);
      worn(p);
      eggs.scale.setScalar((1 + Math.sin(p.time * 2.4) * 0.03 + p.cast * 0.16 * Math.abs(Math.sin(p.time * 9))) * (1 - p.death * 0.3));
threads.rotation.set(Math.sin(p.time * 1.2) * 0.1 - Math.max(0, -p.attack) * 0.4 - p.cast * 1.0, 0, 0);
      threads.scale.y = 1 - p.death * 1.8;
    },
  };
}
