import { Vector3 } from 'three';
import { footfall } from '../monsters/rig.js';
import { ease } from '../kit.js';
import {
  SIDES, TAU, above, arm, box, creature, eyes, folds, fourLegs, glance, grade, hand, hull, ico, inStep, lerp, part, pose, rough, shade, slab, spray, stretch, swing, taper, tube, turned, twoLegs,
} from './kit.js';

const SNOW = '#fdf6e8';
const COLD = '#8c9acb';
const INK = '#17142a';
const GOLD = '#f0b84e';
const PAPER = '#fff3d6';

/** Four strokes and one across, on a curved coat: laid flat first, then bent round the body at radius r(y). */
function five(x, y, k, r) {
  const at = (u, v) => {
    const a = (x + u * k) / r(y);
    const h = y + v * k;
    return [Math.sin(a) * (r(h) + 0.02), h, Math.cos(a) * (r(h) + 0.02)];
  };
  return [...[-0.15, -0.05, 0.05, 0.15].map((u, i) => part(tube([at(u, -0.17), at(u + 0.01, 0), at(u - 0.005 * i, 0.17)], 0.024 * k, { sides: 4, steps: 2 }), INK, { ao: 0 })), part(tube([at(-0.23, -0.1), at(0, 0), at(0.23, 0.11)], 0.026 * k, { sides: 4, steps: 3 }), '#d2392f', { ao: 0 })];
}

/**
 * He writes down everybody who comes past, and strikes out what he does not care to have read. That is nearly all of it.
 * What he strikes it out with is as long as he is. The first thing he struck out was his own face.
 */
export const censor = creature((rig) => {
  const body = rig.joint(null, 0, 1.3, 0);
  const skirt = rig.joint(body, 0, 0.02, 0);
  const chest = rig.joint(body, 0, 0.1, 0);
  const cape = rig.joint(chest, 0, 0.3, 0);
  const head = rig.joint(chest, 0, 0.98, 0.1);
  const hat = rig.joint(head, 0, 0.3, -0.04);
  const wool = grade(COLD, SNOW, -1.2, 0.1);
  const hem = (y) => lerp(0.98, 0.52, Math.min(1, Math.max(0, (y + 1.14) / 1.3)));

  rig.put(skirt, [
    part(folds(8, [[0.18, 0.5], [-0.35, 0.66], [-1.14, 0.98]], 0.09, 0.16, TAU - 0.16), wool, { ao: 0.05 }),
    part(taper(0.4, 0.6, 1.1, 0.1, 0.1), INK, { p: [0, -0.5, 0.42], r: [-0.28, 0, 0], ao: 0 }),
    part(turned([[-0.02, 0.55], [0.06, 0.59], [0.14, 0.55]], 10), INK, { ao: 0 }), part(box(0.2, 0.18, 0.08), GOLD, { p: [0, 0.06, 0.58], ao: 0 }),
    // Everybody he has counted, in fives.
    ...Array.from({ length: 6 }, (_, i) => five(0.75 + i * 0.72, -0.72, 1.35, hem)).flat(),
  ]);
  rig.put(chest, [
    part(turned([[-0.06, 0.52], [0.4, 0.62], [0.72, 0.5], [0.94, 0.26]], 10), grade(shade(COLD, 1.2), SNOW, -0.1, 0.8)),
    ...[0.1, 0.34].flatMap((y) => SIDES.map((s) => part(ico(0.06, 0), GOLD, { p: [s * 0.16, y, 0.58 + y * 0.12], ao: 0 }))),
  ]);
  const shoulder = (y) => lerp(1.02, 0.42, Math.min(1, Math.max(0, y / 0.56)));
  rig.put(cape, [
    part(rough(turned([[-0.12, 0.92], [0.0, 1.04], [0.2, 0.96], [0.46, 0.6], [0.66, 0.34]], 14), 0.035, 5), grade(shade(COLD, 1.25), SNOW, -0.12, 0.3), { s: [1, 1, 0.86], ao: 0.05 }),
    part(turned([[0.56, 0.36], [0.72, 0.48], [0.9, 0.44], [0.92, 0.3]], 9), INK, { s: [1, 1, 0.9], ao: 0 }),
    ...[1.75, 2.75, 3.75, 4.75].flatMap((x) => five(x * 0.78, 0.24, 1.15, (y) => shoulder(y) * 0.92)),
  ]);
  rig.put(head, [
    part(hull([[-0.26, 0.06, 0.24, 0.3], [0, 0.04, 0.3, 0.34], [0.2, 0, 0.26, 0.3], [0.3, -0.02, 0.18, 0.22]], 8), grade('#a9b2d8', '#efe6e2', -0.3, 0.2)),
    // Under the bar: a chin, and a mouth that has decided.
    part(box(0.24, 0.035, 0.04), '#8a4a5a', { p: [0, -0.17, 0.31], ao: 0 }), part(ico(0.09, 0), '#e8c8c0', { p: [0, -0.02, 0.36], s: [0.7, 1, 1], ao: 0 }),
  ]);
  const bar = rig.joint(head, 0, 0.15, 0.42);
  rig.put(bar, [part(box(1.36, 0.32, 0.14), INK, { ao: 0 })]);
  rig.put(hat, [
    part(rough(turned([[-0.06, 0.36], [0.02, 0.45], [0.36, 0.48], [0.78, 0.54], [0.94, 0.5]], 11), 0.035, 9), grade(shade(COLD, 1.25), SNOW, -0.05, 0.6), { ao: 0.05 }),
    part(turned([[0.88, 0.47], [0.98, 0.44], [1.04, 0.2], [1.05, 0]], 9), GOLD, { ao: 0 }), part(ico(0.1, 0), INK, { p: [0, 1.06, 0], s: [1, 0.6, 1], ao: 0 }),
    part(turned([[0, 0.17], [0.07, 0.13]], 8), GOLD, { p: [0, 0.4, 0.44], r: [Math.PI / 2 - 0.1, 0, 0], ao: 0 }),
  ]);

  const limbs = SIDES.map((s) => arm(rig, { s, from: chest, shoulder: [0.62, 0.58, 0.02], hand: s > 0 ? [1.02, 0.02, 0.36] : [0.72, 0.1, 0.74], r: [0.24, 0.23, 0.25], color: SNOW, sleeve: shade(SNOW, 0.93), bend: [0.2, -0.16, -0.1] }));
  for (const { s, hand: j } of limbs) rig.put(j, [part(turned([[-0.08, 0.24], [0.06, 0.29], [0.14, 0.26]], 8), INK, { r: [0.4, 0, 0], ao: 0 }), ...hand(s, '#3a3458', { r: 0.17, long: 0.8, curl: -0.4 })]);
  const [left, right] = limbs.map((l) => l.hand);
  // The long bar. One edge of it has been used so often that it shines.
  const blade = rig.joint(right, 0, 0, 0.12);
  rig.put(blade, [
    part(slab([[-0.2, 0.42], [0.2, 0.42], [0.2, 2.75], [-0.2, 2.75]], 0.2, 0.03), INK, { ao: 0 }), part(box(0.07, 2.28, 0.12), '#dfe6f5', { p: [0.225, 1.58, 0], ao: 0 }),
    part(turned([[-0.44, 0.09], [0.4, 0.08]], 7), '#c9a25a', { ao: 0 }), part(box(0.56, 0.12, 0.26), GOLD, { p: [0, 0.42, 0], ao: 0 }), part(ico(0.13, 0), GOLD, { p: [0, -0.48, 0], ao: 0 }),
  ]);
  // The list, as he hands it in.
  const list = rig.joint(left, 0.04, 0.12, 0.2);

  const lines = [[0, 0.3, 0.52], [-0.08, 0.14, 0.36], [0.02, -0.02, 0.5], [-0.1, -0.18, 0.3]];

  const page = rig.joint(list, 0, 0, 0);
  rig.put(page, [
    part(slab([[-0.36, -0.44], [0.36, -0.44], [0.36, 0.48], [-0.36, 0.48]], 0.05, 0.01), PAPER, { ao: 0 }), ...lines.map(([x, y, w]) => part(box(w, 0.1, 0.05), INK, { p: [x, y, 0.035], ao: 0 })),
    part(box(0.3, 0.09, 0.1), GOLD, { p: [0, 0.48, 0.02], ao: 0 }),
  ]);

  // In the end somebody strikes him out as well.
  const covers = [[-0.62, 2.1, 0.1], [0.72, 2.4, -0.07], [0.05, 2.7, 0.06], [0.42, 1.9, -0.16]].map(([z, w, turn], i) => {
    const j = rig.joint(null, (i % 2 ? 0.1 : -0.08), 0, z);
    rig.hidden.add(j.userData.bone);
    rig.stay.push(j);
    rig.put(j, [part(slab([[-w / 2, -0.23], [w / 2, -0.23], [w / 2, 0.23], [-w / 2, 0.23]], 0.16, 0.02), INK, { r: [Math.PI / 2, 0, 0], ao: 0 })]);
    return (a) => {
      const k = Math.min(1, Math.max(0, (a.death - 0.18 - i * 0.12) / 0.26));
      j.scale.setScalar(k > 0 ? 1 : 0.001);
      j.position.y += k > 0 ? lerp(3.6, 0.78 + (i > 1 ? 0.17 : 0), k * k) : 0;
      j.rotation.y += turn;
      j.rotation.z += (1 - k) * 0.4 * (i % 2 ? 1 : -1);
    };
  });
  const boot = (s) => part(taper(0.24, 0.32, 0.3, 0.3, 0.58), '#3a3458', { p: [0, 0.15, 0.1], ao: 0 });
  return [
    twoLegs(rig, { body, hip: [0.24, -0.3, 0], foot: [0.28, 0.06], shoe: boot, leg: [0.2, 0.18, 0.15], color: '#3a3458', step: 0.95, lift: 0.2, bob: 0.06, roll: 0.05, rear: 0.16, push: 0.3, twist: 0.5, fall: 'none', bend: [0, 0, 0.12] }),
    inStep(skirt, [0.05, 0.12, 0]), stretch(skirt, { burst: [0.1, 0], death: [0.35, -0.35] }), pose(skirt, { go: [0.06] }),
    pose(body, { death: [0, 0.2, 0, 0, -1.0] }),
    pose(chest, { wind: [-0.15, 0.4], strike: [0.35, -0.5], rise: [-0.3], slam: [0.62], draw: [-0.2, -0.35], loose: [0.25, 0.25], hit: [-0.25, 0.2], guard: [0.2], death: [0.2, 0, 0, 0, -0.15] }), stretch(chest, { death: [0.15, -0.55] }), swing(chest, [0.015, 0, 0.01, 0, 0.015], 1.6),
    pose(cape, { tense: [0, 0, 0, 0, 0.05], death: [0, 0, 0, 0, -0.1] }),
    pose(head, { rest: [-0.3, 0, 0, 0, 0.02, 0.1], wind: [0.1, -0.35], strike: [-0.15, 0.4], rise: [0.15], slam: [-0.4], draw: [-0.1, 0.3], hit: [-0.35, 0, 0.2], guard: [0.3], death: [0.5, 0.2, 0.25, 0, -0.75, 0.2] }), glance(head, { wide: 0.35, jerky: true, speed: 0.35 }),
    // It falls off him and rolls away: everybody can see that there was nothing much under it.
    pose(hat, { hit: [-0.15], death: [1.1, 0, 0.9, -0.95, 0.35, 0.9] }), inStep(hat, [0.04, 0, 0.04], { lag: 1 }),
    pose(bar, { strike: [0, 0, 0, 0, 0, 0.1], hit: [0, 0, 0.3, 0, 0.08, 0.1], death: [0.3, 0, 0.3, 0, -0.2, 0.2] }),
    pose(right, { wind: [0, 0, 0, -0.05, 0.75, -0.5], strike: [0, 0, 0, -0.75, -0.02, 0.6], rise: [0, 0, 0, -0.7, 1.25, -0.2], slam: [0, 0, 0, -0.95, -0.45, 0.85], draw: [0, 0, 0, 0.15, -0.1, -0.3], loose: [0, 0, 0, 0.1, 0, -0.1], guard: [0, 0, 0, -0.75, 0.5, 0.35], hit: [0, 0, 0, 0.1, 0.1, -0.2], death: [0, 0, 0, 0.3, -0.3, 0.2] }), swing(right, [0, 0, 0, 0, 0.03], 1.6, 1),
    // Up and outwards when he waits; back over the shoulder; then through everything from right to left.
    pose(blade, { rest: [0.25, 0, -0.5], wind: [-0.95, 0, -0.75], strike: [1.45, 0, 1.5], rise: [-1.05, 0, 0.45], slam: [1.5, 0, 0.5], draw: [0.2, 0, -0.3], loose: [0.1, 0, 0], guard: [-0.1, 0, 1.75], death: [1.1, 0, -0.4] }), above(blade, [0, 2.75, 0], 0.16), above(blade, [0, -0.5, 0], 0.14),
    pose(left, { wind: [0, 0, 0, 0.1, -0.1, -0.2], strike: [0, 0, 0, -0.35, 0.1, -0.5], rise: [0, 0, 0, 0.75, 1.1, -0.75], slam: [0, 0, 0, 0.7, -0.4, 0.15], draw: [0, 0, 0, 0.05, 1.15, 0.05], loose: [0, 0, 0, 0.1, 0.35, 0.35], guard: [0, 0, 0, 0.3, 0.4, -0.2], death: [0, 0, 0, -0.2, -0.3, 0.1] }), swing(left, [0, 0, 0, 0, 0.03], 1.6),
    pose(page, { rest: [-0.75, 0, 0.08], draw: [-0.2, 0, 0, 0, 0.2, 0, 0.45], loose: [0.5, 0, 0, 0, 0, 0.2, 0.2], rise: [0.6, 0, 0, 0, 0, 0, -0.6], slam: [0.6, 0, 0, 0, 0, 0, -0.6], death: [-0.6] }),
    covers,
    eyes(rig, bar, [0.25, 0, 0.075], { look: 'slit', r: 0.18, color: '#ffe08a', socket: INK, turn: 0, tilt: 0 }),
    // What he has struck out flies off the page.
    spray(rig, [-0.55, -0.28, 0, 0.28, 0.55].map((k, i) => part(box(0.62, 0.13, 0.09), INK, { p: [Math.sin(k) * 1.0, (i % 2) * 0.22, Math.cos(k) * 1.0], r: [0.2, k, 0.1 * (i - 2)], ao: 0 })), { at: [-0.3, 1.5, 0.7], to: [0, -0.3, 1.1] }),
  ];
}, { size: 0.98, light: 1.5, rough: 0.85, height: 3.75, throws: { tint: '#ffe08a', spark: '#fff6dc', size: 1.1, trail: 2, mouth: [1.9, 1.1] } });

const WOOD = '#e8a548';
const CUT = '#ffe3ae';
const RED = '#e2402f';

/**
 * Four travellers, and the fifth one across. It has been counting on this wall for so long that it got up to look where
 * the next one stays.
 */
export const tally = creature((rig) => {
  const posts = [[-0.6, 1.66], [-0.2, 1.84], [0.2, 1.74], [0.6, 1.56]].map(([x, high], i) => {
    const j = rig.joint(null, x, 0, (i % 2) * 0.05);
    rig.put(j, [
      part(rough(turned([[0, 0.09], [0.1, 0.135], [high * 0.5, 0.115], [high - 0.1, 0.135]], 6), 0.014, i + 2), grade('#8a4a2c', WOOD, 0, 0.7), { ao: 0 }),
      part(turned([[high - 0.11, 0.135], [high - 0.02, 0.115], [high, 0.0]], 6), CUT, { ao: 0 }),
    ]);
    return { j, x, i, high };
  });
  const slant = rig.joint(null, 0, 0.74, 0.24);
  const stick = rig.joint(slant);
  const angle = 0.5;
  rig.put(stick, [
    part(rough(turned([[-1.1, 0.09], [-1.0, 0.14], [0, 0.13], [0.95, 0.16], [1.08, 0.13]], 6), 0.014, 9), grade(shade(RED, 0.6), RED, -0.5, 0.2), { r: [0, 0, -Math.PI / 2 + angle], ao: 0 }),
    part(turned([[1.06, 0.13], [1.12, 0.0]], 6), '#ffb09a', { r: [0, 0, -Math.PI / 2 + angle], ao: 0 }), part(turned([[-1.12, 0.0], [-1.08, 0.1]], 6), '#ffb09a', { r: [0, 0, -Math.PI / 2 + angle], ao: 0 }),
  ]);
  return [
    (a) => {
      a.turns = a.stride / 0.8;
      a.sway = Math.sin(a.turns * TAU) * a.go;
      const lean = (a.wind * 0.3 + a.rise * 0.35 + a.draw * 0.3 + a.crouch * 0.2 + a.hit * 0.3) - (a.strike * 0.3 + a.slam * 0.4 + a.loose * 0.55);
      for (const { j, i, high } of posts) {
        // One, two, three, four.
        const [ahead, up] = footfall(a.turns - i * 0.22, 0.42, 0.52);
        const tap = Math.max(0, Math.sin(a.time * 2.6 - i * 0.75)) ** 10 * 0.12 * a.calm;
        const s = i - 1.5;
        j.position.z += ahead * a.go + (a.strike + a.loose * 0.8 - a.tense * 0.7 - a.hit) * 0.16 + (i % 2 ? 1 : -1) * a.loose * 0.12;
        j.position.y += up * 0.2 * a.go + tap;
        j.position.x += s * (a.draw * 0.2 + a.loose * 0.24 - a.wind * 0.05 - a.guard * 0.1) + a.shake;
        j.rotation.x += (-lean + (up - 0.4) * 0.12 * a.go) * a.live;
        j.rotation.z += -s * (a.draw * 0.16 + a.loose * 0.2) * a.live + Math.sin(a.time * 1.3 + i * 2) * 0.03 * a.calm;
        // In the end they lie as they fall, like spillikins.
        const k = Math.min(1, a.death * (1.35 + (i % 3) * 0.25)) ** 2.2;
        const way = [2.2, -0.7, 0.75, -2.5][i];
        j.rotation.x += Math.cos(way) * 1.5 * k;
        j.rotation.z -= Math.sin(way) * 1.5 * k;
        j.position.y += k * (0.13 + i * 0.05);
        j.position.x -= Math.sin(way) * high * 0.35 * k;
        j.position.z -= Math.cos(way) * high * 0.35 * k;
      }
      const k = Math.min(1, a.death * 1.25) ** 2.2;
      slant.position.y += -lean * 0.12 - k * 0.24 + a.breath * 0.015;
      slant.position.z += -lean * 0.75 * a.live + k * 0.3 + a.sway * 0.02;
      slant.rotation.x += -k * 1.25;
      slant.rotation.y += k * 0.5;
      slant.rotation.z += a.sway * 0.12;
    },
    // The fifth does the hitting: up and back over its shoulder, and across.
    pose(stick, { wind: [-0.5, 1.15, 0.55, 0.25, 0.75, -0.25], strike: [0.45, -1.35, -0.42, -0.15, 0.06, 0.95], draw: [-0.2, 0, -angle, 0, 0.85, -0.1], loose: [0.5, 0, -angle, 0, -0.35, 0.95], guard: [0, 0, -angle, 0, 0.35, 0.1], hit: [0, 0.3, 0.2, 0, 0.1, 0.1] }),
    above(stick, [-1.0, -0.45, 0], 0.14), above(stick, [1.0, 0.45, 0], 0.14),
    posts.slice(0, 2).map(({ j }) => eyes(rig, j, [0, 1.36, 0.13], { look: 'wide', r: 0.105, color: '#ffe9a0', socket: '#4a1f2c', one: true, tilt: -0.35 })),
  ];
}, { size: 1.05, light: 0.95, rough: 0.85, height: 1.9, throws: { tint: '#ffb27a', spark: CUT, size: 1, trail: 1, mouth: [1, 0.4] } });

const WOOL = '#fff1d8';
const PLUM = '#3c2847';

const PLACE = new Vector3();
/** Moves a joint towards a place in the creature's own space, whatever its parents (from the root on) are doing. */
function sendTo(parents, j, [x, y, z], t) {
  PLACE.set(x, y, z);
  for (const p of parents) PLACE.sub(p.position).applyQuaternion(p.quaternion.clone().invert());
  j.position.lerp(PLACE, t);
}

/** One. Two. Three. Everybody who has counted them that far has been found asleep. */
export const countedSheep = creature((rig) => {
  const body = rig.joint(null, 0, 0.66, 0);
  const sizes = [1.06, 0.94, 0.84];
  const flock = [];
  sizes.forEach((k, n) => {
    const black = n === 1;
    const j = n ? rig.joint(flock[n - 1].j, 0, 0.36 * sizes[n - 1] + 0.42 * k, 0) : body;
    const fleece = black ? grade('#2f2142', '#6d5688', -0.25, 0.3) : grade('#b3a2c8', WOOL, -0.3, 0.12);
    const skin = black ? grade('#cbb0b8', '#ffe9d0', -0.1, 0.15) : grade(PLUM, '#5d4068', -0.1, 0.2);
    const puff = (x, y, z, r, i) => part(rough(ico(r * k, r > 0.23 ? 1 : 0), 0.02, i + n * 7), fleece, { p: [x * k, y * k, z * k], ao: 0 });
    rig.put(j, [
      puff(0, 0, 0, 0.37, 1), ...Array.from({ length: 7 }, (_, i) => puff(Math.sin(((i + 0.5) / 7) * TAU) * 0.3, 0.02 + (i % 2) * 0.05, Math.cos(((i + 0.5) / 7) * TAU) * 0.3, 0.22, i + 2)), puff(0, 0.24, -0.05, 0.24, 9),
      // Painted on, so that nobody is counted twice.
      ...Array.from({ length: n + 1 }, (_, i) => {
        const x = (i - n / 2) * 0.16;
        return part(tube([[x, 0.42, -0.24], [x, 0.3, -0.45], [x, 0.08, -0.52]].map((p) => p.map((v) => v * k)), 0.05, { sides: 4, steps: 3 }), black ? '#ffd46a' : RED, { ao: 0 });
      }),
    ]);
    const head = rig.joint(j, 0, 0.12 * k, 0.4 * k);
    rig.put(head, [
      part(hull([[-0.12, 0.04, 0.17, 0.18], [0.1, 0.04, 0.2, 0.19], [0.34, -0.04, 0.15, 0.13], [0.45, -0.06, 0.09, 0.08]].map((r) => r.map((v) => v * k)), 8), skin, { ao: 0 }),
      part(rough(ico(0.15 * k, 1), 0.015, 8), fleece, { p: [0, 0.23 * k, -0.07], s: [1.15, 0.65, 0.9], ao: 0 }),
      ...SIDES.map((s) => part(hull([[0, 0, 0.06, 0.035], [0.18, 0, 0.09, 0.045], [0.36, -0.04, 0.02, 0.02]].map((r) => r.map((v) => v * k)), 5), skin, { p: [s * 0.15 * k, 0.12 * k, -0.02], r: [0.15, s * 1.45, 0], ao: 0 })),
    ]);
    // Two and three stand on the wool of the one below.
    if (n) rig.put(j, SIDES.flatMap((s) => SIDES.map((f) => part(taper(0.12, 0.09, 0.34, 0.12, 0.1), skin, { p: [s * 0.17 * k, -0.42 * k, f * 0.17 * k], r: [f * -0.1, 0, s * 0.14], ao: 0 }))));
    flock.push({ j, head, k, n });
  });
  const hoof = () => part(taper(0.13, 0.17, 0.13, 0.14, 0.19), '#2a1c34', { p: [0, 0.065, 0.02], ao: 0 });
  return [
    fourLegs(rig, { body, gait: 'trot', step: 0.42, bob: 0.05, roll: 0.05, lift: 0.14, rear: 0.1, push: 0.22, sink: 0.12, fall: 'none', shoe: hoof, leg: [0.1, 0.085, 0.075], color: PLUM, front: { hip: [0.2, -0.22, 0.2], foot: [0.23, 0.24] }, back: { hip: [0.2, -0.22, -0.2], foot: [0.23, -0.24] }, bend: [0.02, 0, 0.04] }),
    (a) => {
      flock.forEach(({ j, head, n, k }) => {
        if (n) {
          // Each of them balances a moment later than the one below.
          j.rotation.z += Math.sin(a.time * 1.9 - n * 0.9) * 0.1 * a.live + Math.sin(a.turns * TAU - n) * 0.12 * a.go;
          j.rotation.x += Math.sin(a.time * 1.4 - n) * 0.04 * a.live - 0.17 * a.live - a.go * 0.02 - (a.wind + a.rise * 1.15 + a.draw * 0.5 + a.crouch * 0.5) * 0.3 + (a.strike + a.slam) * 0.72 + a.loose * 0.2 + a.fly * 0.42 - a.hit * 0.22;
          j.position.y -= (a.guard + a.crouch * 0.8) * 0.12 - a.draw * 0.06;
          j.position.z += (a.strike + a.slam) * 0.16;
          // One rolls to the left, one to the right.
          const t = Math.min(1, a.death * 1.5);
          const s = n === 1 ? 1 : -1;
          const turn = s * ease(t) * (n === 1 ? 1.9 : 3.4);
          j.rotation.z -= turn;
          j.rotation.x += t * 0.4 * s;
        } else {
          j.rotation.z += ease(Math.min(1, a.death * 1.3)) * 1.5;
        }
        head.rotation.x += -0.34 * a.live + Math.sin(a.time * 1.5 + n * 2) * 0.08 * a.calm + (a.strike + a.slam) * -0.35 + a.crouch * 0.4 - a.draw * 0.3 + a.loose * 0.3;
        head.rotation.y += Math.sin(a.time * 0.7 + n * 1.9) * 0.5 * a.calm;
        head.position.z += (a.burst - a.tense * 0.4) * 0.06 * k;
      });
    },
    // They do not fall on each other but beside each other.
    (a) => {
      if (!a.death) return;
      const t = Math.min(1, a.death * 1.5);
      const up = Math.sin(t * Math.PI) * 0.5;
      sendTo([body], flock[1].j, [0.95, 0.5 + up, 0.3], t);
      sendTo([body, flock[1].j], flock[2].j, [-0.8, 0.36 + up, 0.55], t);
    },
    flock.map(({ head, k }) => above(head, [0, -0.05, 0.4 * k], 0.14)),
    flock.map(({ head, k }) => eyes(rig, head, [0.13 * k, 0.12 * k, 0.17 * k], { look: 'round', r: 0.08 * k, color: '#ffe07a', socket: '#1e1228', turn: 0.65, tilt: -0.6 })),
  ];
}, { size: 1, light: 1.25, rough: 0.95, height: 2.35, throws: { tint: '#fff0d0', spark: '#ffffff', size: 1.25, trail: 1, mouth: [0.9, 0.7], lands: 'spores' } });
