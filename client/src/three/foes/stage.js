/**
 * Small sculpture tools for the upper floors. The origin is the hip on walkers, the ground
 * on hoppers and statues, the centre on floaters. Measurements in hundredths of a unit,
 * angles in degrees. Each hinge gets a local origin and its own wind-up and follow-through.
 */
import * as THREE from 'three';
import { jewel } from './forms.js';
import { compactScene } from '../../lib/graphics.js';
import {
  SIDES, TAU, above, box, creature, cyl, eyes, float, fourLegs, hop, ico, limb, lit,
  manyLegs, march, part, pose, shade, swing, torus, twoLegs,
} from './kit.js';

const paints = {
  ink: '#32243f', pitch: '#191c35', plum: '#71325e', wine: '#9f304a', red: '#e14740',
  coral: '#ff8463', pink: '#ffadc4', rose: '#ec5590', blush: '#f2ad80', rust: '#b95528',
  orange: '#f88724', gold: '#e9a434', sun: '#ffdb64', straw: '#e8c280', brass: '#ad6a22',
  oak: '#a0653a', bark: '#633d35', ivory: '#ffedc6', milk: '#fff9ee', stone: '#aca3a4',
  steel: '#7998ae', silver: '#caddea', navy: '#29466a', blue: '#4269d7', sky: '#68d1fc',
  cyan: '#6fffe8', teal: '#16858a', pine: '#215857', fern: '#52a456', lime: '#b9e957',
  mint: '#89ecb3', iris: '#7752bf', lilac: '#c099fc', ice: '#d3fffb', fire: '#ff541e',
};
const gestures = {
  axe: { wind: [-0.87, 0.36, -0.2, 0, 0.22], strike: [1.03, -0.47, 0, 0, 0, 0.32], death: [1.35], sway: [0.08] },
  jab: { wind: [-0.58, 0, 0, 0, 0.12, -0.26], strike: [0.2, 0, 0, 0, 0, 0.48], death: [0.72], sway: [0.08] },
  lid: { wind: [-0.95], strike: [0.3], death: [-1.7], sway: [0.11] },
  jaw: { wind: [0.78], strike: [-0.36], death: [1.1], sway: [0.13], speed: 3 },
  pulse: { wind: [0, 0, 0, 0, 0.15, 0, 0.38], strike: [0, 0, 0, 0, 0, 0.28, -0.32], death: [0, 0, 0, 0, 0, 0, -1], sway: [0, 0, 0, 0, 0.06] },
  turn: { wind: [0, -0.78], strike: [0, 1.24], death: [0, 0.5, 1.1], sway: [0, 0.15] },
  chime: { wind: [0.8, 0, 0.22], strike: [-0.69, 0, -0.31], death: [-1.5], sway: [0.19, 0, 0.24] },
  nod: { wind: [-0.48, 0.3, 0, 0, 0.08], strike: [0.41, -0.2, 0, 0, 0, 0.22], death: [0.75, 0, -0.5], sway: [0.07, 0.18] },
  flare: (s) => ({ wind: [0, 0, s * 0.8], strike: [0, -s * 0.8, -s * 0.44], death: [0, 0, -s * 1.3], sway: [0, 0, s * 0.12] }),
  flap: (s) => ({ wind: [0, 0, s * 0.92], strike: [0, -s * 0.74, -s * 0.43], death: [0, s * 1.35], sway: [0, 0, s * 0.37], speed: 6 }),
  claw: (s) => ({ wind: [-0.63, s * 0.6, s * 0.52], strike: [0.24, -s * 0.47, 0, 0, 0, 0.26], death: [0.8, s * 0.45], sway: [0.12, s * 0.09] }),
  tail: { wind: [0.84, 0.7], strike: [-0.2, -1.4], death: [-0.5], sway: [0.08, 0.36], speed: 4 },
  lift: { wind: [-0.3, 0, 0, 0, 0.46], strike: [0.42, 0, 0, 0, -0.24, 0.16], death: [0, 0, 0, 0, -0.45], sway: [0, 0, 0, 0, 0.06] },
};

function color(name) {
  if (!Object.hasOwn(paints, name)) throw new Error(`Unknown paint ${name}`);
  return paints[name];
}

const rad = Math.PI / 180;
const point = (x, y, z) => [x / 100, y / 100, z / 100];

function motion(rig, gait, paint, fall) {
  const grounded = gait === 'hop' || gait === 'march';
  const hovering = gait === 'drift' || gait === 'soar';
  const height = { stride: 0.92, run: 0.68, bound: 0.66, trot: 0.72, crawl: 0.59, drift: 1.06, soar: 1.32 };
  const body = rig.joint(null, 0, height[gait] ?? 0, 0);
  if (grounded) {
    const move = gait === 'hop' ? hop : march;
    return { body, move: move(rig, { base: body, w: 0.94, d: 0.92, fall }) };
  }
  if (hovering) return { body, move: float(rig, { body, fall, rear: 0.31, sink: 0.14 }) };

  const wide = gait === 'trot' || gait === 'stride';
  const toe = wide ? 0.17 : 0.12;
  const shoe = (s) => part(ico(toe), shade(paint, 0.72), {
    p: [0, toe * 0.62, 0.055], s: [1.12, 0.74, 1.6], r: [0, 0.12 * s, 0],
  });
  const feet = { body, shoe, color: paint, shin: shade(paint, 0.82), fall, rear: 0.24, sink: 0.09, leg: [toe, toe * 0.81, toe * 0.76] };
  if (gait === 'stride' || gait === 'run') {
    return { body, move: twoLegs(rig, { ...feet, hip: [0.18, 0, 0], foot: [0.24, 0], twist: 0.24 }) };
  }
  if (gait === 'crawl') return { body, move: manyLegs(rig, { ...feet, ring: 6, hip: [0.24, 0], foot: 0.74, bend: [0.19, 0.28], rear: 0.14 }) };
  return { body, move: fourLegs(rig, {
    ...feet, gait, front: { hip: [0.24, 0, 0.3], foot: [0.34, 0.37] },
    back: { hip: [0.24, 0, -0.3], foot: [0.34, -0.37] }, bend: [0.03, 0, 0.12, -1],
  }) };
}

export function sculpture({ gait, size, legs = 'ink', glow = 'sun', fall }, build) {
  const light = color(glow);
  return creature((rig) => {
    const { body, move } = motion(rig, gait, color(legs), fall);
    const moves = [move];
    let joint = body;
    function add(g, paint, x, y, z, rx = 0, ry = 0, rz = 0, scale) {
      const placement = { p: point(x, y, z), r: [rx * rad, ry * rad, rz * rad], s: scale };
      if (paint === 'light') rig.shine(joint, [lit(g, light, placement)]);
      else rig.put(joint, [part(g, color(paint), placement)]);
    }
    const p = {
      flare: gestures.flare, flap: gestures.flap, claw: gestures.claw,
      pair(fn) { for (const s of SIDES) fn(s); },
      oval(c, x, y, z, w, h = w, d = w, rx, ry, rz) {
        const size = w+h+d;
        const detail = size >= 84 && !compactScene() ? 2 : size >= 28 ? 1 : 0;
        add(new THREE.IcosahedronGeometry(1,detail), c, x, y, z, rx, ry, rz, point(w, h, d));
      },
      gem(c, x, y, z, w, h = w, d = w, rx, ry, rz) {
        add(jewel(), c, x, y, z, rx, ry, rz, point(w, h, d));
      },
      box(c, x, y, z, w, h, d, rx, ry, rz) {
        add(box(w / 100, h / 100, d / 100), c, x, y, z, rx, ry, rz);
      },
      drum(c, x, y, z, top, bottom, h, rx, ry, rz) {
        add(cyl(top / 100, bottom / 100, h / 100, 9), c, x, y, z, rx, ry, rz);
      },
      hoop(c, x, y, z, r, tube, rx, ry, rz) {
        add(torus(r / 100, tube / 100, 14), c, x, y, z, rx, ry, rz);
      },
      rod(c, x, y, z, u, v, w, start, end = start) {
        rig.put(joint, [limb(point(x, y, z), point(u, v, w), start / 100, end / 100, color(c))]);
      },
      eyes(x, y, z, r, look = 'round', tilt = -27) {
        moves.push(eyes(rig, joint, point(x, y, z), { r: r / 100, look, one: x === 0, tilt: tilt * rad, color: light }));
      },
      // Hinges use kit.js pose vectors in native units and radians.
      hinge(x, y, z, action, draw) {
        const parent = joint;
        joint = rig.joint(parent, ...point(x, y, z));
        const { sway, speed, spin, ...moments } = typeof action === 'string' ? gestures[action] : action;
        if (sway) moves.push(swing(joint, sway, speed));
        if (spin) {
          const rotor = joint;
          moves.push((a) => { rotor.rotation[spin[0]] += a.time * spin[1] + spin[1] * (a.burst - a.tense) * 0.7; });
        }
        moves.push(pose(joint, moments));
        draw();
        joint = parent;
      },
      floor(x, y, z, radius) { moves.push(above(joint, point(x, y, z), radius / 100)); },
      pose(moments) { moves.push(pose(joint, moments)); },
      spin(axis, speed) {
        return { spin: [axis, speed], wind: [0, 0, 0, 0, 0.13, 0, -0.18], strike: [0, 0, 0, 0, 0, 0, 0.16], death: [0.7] };
      },
      // Repeated details in the XY plane (a dial) or XZ plane (a carousel).
      circle(count, draw, offset = 0) {
        for (let i = 0; i < count; i++) {
          const a = (i / count) * TAU + offset * rad;
          draw(Math.sin(a), Math.cos(a), a / rad, i);
        }
      },
      crown(c, x, y, z, r) {
        p.drum(c, x, y, z, r, r * 0.88, r * 0.45);
        p.circle(6, (u, v) => p.rod(c, x + r * u * 0.86, y, z + r * v * 0.86, x + r * u * 1.14, y + r * 0.95, z + r * v * 1.14, r * 0.34, 0));
        p.gem('red', x, y + r * 0.18, z + r, r * 0.23, r * 0.35, r * 0.2);
      },
      bloom(c, x, y, z, r) {
        p.circle(5, (u, v, a) => p.oval(c, x + u * r * 0.55, y + v * r * 0.47, z - v * r * 0.31, r * 0.43, r * 0.51, r * 0.32, -32, 0, -a));
        p.oval('sun', x, y + r * 0.15, z + r * 0.2, r * 0.4);
      },
      wing(c, s, reach, feathers = 4) {
        for (let i = 0; i < feathers; i++) {
          const k = i / feathers;
          p.rod(c, 0, 0, -k * 18, s * reach * (1 - k * 0.58), reach * (0.34 - k * 0.38), reach * (0.18 - k * 1.1), reach * 0.19, 2);
        }
      },
    };
    build(p);
    return moves;
  }, { size, hardFloor: true, light: 1.45, throws: { tint: light, spark: '#fff5d5', size: 1, trail: 2, mouth: [1.1, 0.42] } });
}
