/** One relic from each guardian: the richest things there are to find. */
import * as THREE from 'three';
import { bark, blade, bone, box, chain, cloth, cone, coral, cut, cyl, diagonal, fur, gem, glass, glint, gold, group, hand, ice, ico, jewel, lathe, leather, loft, mirrored, moss, octa, oval, part, put, rough, sheet, slab, solid, steel, stone, strap, surface, torus, tube, wood } from '../kit.js';
import { lit, star } from '../light.js';

/** Both halves of an outline from its right one, bottom to top. */
const both = (half) => [...half, ...half.filter(([x]) => x).map(([x, y]) => [-x, y]).reverse()];
/** A slab with an opening. */
function pierced(outline, hole, depth, bevel) {
  const path = (points) => points.map(([x, y]) => new THREE.Vector2(x, y));
  const shape = new THREE.Shape(path(outline));
  shape.holes.push(new THREE.Path(path(hole)));
  return new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1 }).translate(0, 0, -depth / 2 + bevel);
}

/**
 * A boot seen from its side, its toe towards -X, from rows of [height, middle, half length, half width].
 * `skin` is all of it, `band(from, to, more)` a belt that lies `more` above the skin between two heights.
 */
function bootShape(rows) {
  const at = (y) => {
    const i = rows.findIndex((r) => r[0] >= y);
    if (i < 1) return rows.at(i);
    const [a, b] = [rows[i - 1], rows[i]];
    return a.map((v, k) => v + ((b[k] - v) * (y - a[0])) / (b[0] - a[0]));
  };
  const ring = (y, more = 0) => {
    const [, x, l, w] = at(y);
    return Array.from({ length: 14 }, (_, i) => { const a = ((i + 0.5) / 14) * Math.PI * 2; return [x + Math.cos(a) * (l + more), y, Math.sin(a) * (w + more) * (1 - 0.3 * Math.max(0, -Math.cos(a)) ** 3)]; });
  };
  const band = (from, to, more) => {
    const d = (to - from) * 0.2;
    return loft([ring(from, more * 0.3), ring(from + d, more), ring(to - d, more), ring(to, more * 0.3)]);
  };
  return { skin: () => loft(rows.map(([y]) => ring(y))), band };
}

export default {
  'b.gatekeeper': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([-0.55, 0.55, 0.75], '#a884ff', 2.2, 1);
    // Its bow is the gate itself: two turrets, a pointed arch, a grating that hangs half raised, light behind it.
    const gate = [[0.13, 0.02], [0.44, 0.06], [0.54, 0.2], [0.5, 0.34], [0.5, 0.64], [0.62, 0.7], [0.62, 0.98], [0.5, 0.98], [0.5, 0.9], [0.4, 0.9], [0.33, 1.08], [0, 1.36]];
    const arch = [[0.31, 0.22], [0.31, 0.62], [0.24, 0.84], [0, 1.08]];
    const bit = [[0.04, -0.6], [0.52, -0.6], [0.52, -0.78], [0.36, -0.78], [0.36, -0.9], [0.52, -0.9], [0.52, -1.22], [0.31, -1.22], [0.31, -1.06], [0.19, -1.06], [0.19, -1.22], [0.04, -1.22]];
    return diagonal(group(
      solid([
        part(pierced(both(gate), both(arch), 0.3, 0.045), '#8f5a26', { tip: '#ffd98c', vary: 0.05 }),
        part(lathe([[0, -1.3], [0.12, -1.28], [0.16, -1.2], [0.13, -1.12], [0.13, -0.56], [0.19, -0.52], [0.19, -0.42], [0.125, -0.38], [0.125, -0.14], [0.2, -0.08], [0.21, 0.02], [0.13, 0.07]], 8), '#8a5426', { tip: '#e9b566' }),
        part(slab(bit.map(([x, y]) => [-x, y]), 0.18, 0.035), '#8a5426', { tip: '#f0c070' }),
        ...[-1, 1].map((side) => part(octa(0.09), '#ffdf98', { p: [side * 0.52, 0.2, 0.06], ao: 0 })),
      ], gold()),
      solid([
        ...[-0.17, 0, 0.17].map((x) => part(slab([[-0.045, 0.45], [0, 0.32], [0.045, 0.45], [0.045, 1.12 - Math.abs(x) * 1.3], [-0.045, 1.12 - Math.abs(x) * 1.3]], 0.08, 0.012), '#1e1a38', { p: [x, 0, 0.03], tip: '#34335c' })),
        ...[0.55, 0.76].map((y) => part(box(0.66, 0.065, 0.07), '#28264a', { p: [0, y, 0.03] })),
      ], steel()),
      put(lit(slab(both(arch), 0.02, 0.004), '#7a3cff', 1.25, 0.12), { p: [0, 0, -0.06] }),
    ), { lean: 43, roll: 20, tilt: 4 });
  },

  'b.lampkeeper': (s) => {
    s.look({ fill: 0.95 });
    s.lamp([0, 0.1, 1], '#6fc8ff', 1.4, 1.2);
    const [deep, mid, hot, c] = ['#0e2cb8', '#2a8cff', '#dcfaff'].map((x) => new THREE.Color(x)).concat(new THREE.Color());
    /** A tongue of fire cut from ice: hot in its heart, deep blue at its rim. */
    const tongue = (points, r) => {
      const line = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))).getSpacedPoints(24);
      const girth = (t) => r * Math.max(0.02, Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14) ** 0.8) ** 0.9);
      const paint = (x, y) => {
        const d = line.map((p, i) => Math.hypot(p.x - x, p.y - y) / (girth(i / 24) + 0.02));
        const k = THREE.MathUtils.clamp(1.12 - Math.min(...d) * 1.15 - Math.max(0, y - 0.35) * 0.35, 0, 1);
        return k < 0.4 ? c.lerpColors(deep, mid, k / 0.4) : c.lerpColors(mid, hot, (k - 0.4) / 0.6);
      };
      return part(tube(points, girth, { sides: 8, steps: 12, squash: 0.7 }), paint, { ao: 0, vary: 0.06 });
    };
    const links = (side) => chain([[side * 0.62, -0.4, 0.05], [side * 0.8, 0.0, 0], [side * 0.72, 0.52, -0.06], [side * 0.36, 1.02, -0.1], [side * 0.02, 1.22, -0.12]], { link: 0.215, thick: 0.058, color: '#9fb0dc' });
    return put(group(
      solid([
        tongue([[0.02, -0.5, 0.0], [-0.1, -0.12, 0.0], [0.12, 0.26, 0.0], [-0.04, 0.62, 0.0], [0.14, 1.0, 0.0]], 0.42),
        tongue([[-0.2, -0.46, 0.16], [-0.4, -0.18, 0.16], [-0.32, 0.12, 0.16], [-0.46, 0.44, 0.14]], 0.2),
        tongue([[0.2, -0.46, 0.18], [0.4, -0.22, 0.18], [0.33, 0.0, 0.18], [0.46, 0.24, 0.16]], 0.18),
      ], jewel({ inner: '#7fd0ff', innerPower: 0.7, bump: 0.1 })),
      solid([
        part(lathe([[0, -0.86], [0.12, -0.84], [0.2, -0.72], [0.44, -0.62], [0.56, -0.46], [0.52, -0.38], [0.42, -0.44], [0, -0.46]], 10), '#46527e', { tip: '#e4ecff' }),
        ...[-1, 1].map((side) => part(torus(0.1, 0.045, 10), '#c4d2f4', { p: [side * 0.6, -0.44, 0.04] })),
        ...links(-1), ...links(1),
      ], steel()),
      // Where wax would run down a candle, this one has icicles.
      solid([[-0.36, 0.34, 0.09], [-0.14, 0.56, 0.11], [0.12, 0.36, 0.09], [0.35, 0.48, 0.1]].map(([x, l, r]) => part(cone(r, l, 5), '#e0f8ff', { p: [x, -0.6 - l * 0.5, 0.26 - Math.abs(x) * 0.3], r: [Math.PI, 0, 0], tip: '#2a78e0', ao: 0 })), ice()),
    ), { r: [6, -12, 0] });
  },

  'b.eldergrove': (s) => {
    s.look({ fill: 0.94 });
    // A breast of living wood. Its grain runs round the knot in which the heart lies.
    const [KX, KY] = [-0.12, 0.12];
    const smooth = THREE.MathUtils.smoothstep;
    const wide = (y) => 0.44 + 0.27 * smooth(y, -0.36, 0.34) + 0.1 * smooth(-y, 0.34, 0.66) - 0.38 * smooth(y, 0.46, 0.78);
    const shell = (a, y) => [Math.sin(a) * wide(y), Math.cos(a) * wide(y) * 0.66 + 0.05 * smooth(y, -0.1, 0.3) * Math.max(0, Math.cos(a))];
    /** How the grain lies at a place on the front: rings near the knot, long lines away from it. */
    const grain = (x, y) => { const d = Math.hypot((x - KX) * 1.15, (y - KY) * 0.8); return Math.sin((x * 1.15 + (x > KX ? 1 : -1) * 0.34 * Math.exp(-((d / 0.42) ** 2) * 0.9) * -1) * 22 + 0.8 * Math.sin(y * 4)); };
    const [deep, wood1, pale, c] = [new THREE.Color('#6a4630'), new THREE.Color('#b98e5c'), new THREE.Color('#fbeabc'), new THREE.Color()];
    const knot = (x, y) => Math.hypot((x - KX) * 1.1, (y - KY) * 0.92);
    const colour = (x, y, z) => {
      const k = 0.5 + 0.5 * grain(x, y);
      c.lerpColors(wood1, pale, smooth(y, -0.75, 0.7) * 0.6 + k * 0.35).lerp(deep, (1 - smooth(k, 0.0, 0.36)) * 0.6);
      if (z > 0.1) c.lerp(new THREE.Color('#2a0c12'), 1 - smooth(knot(x, y), 0.29, 0.36));
      return c;
    };
    const body = sheet((u, v) => {
      const a = (u - 0.5) * Math.PI * 2;
      const y = -0.72 + v * 1.46;
      const [x, z] = shell(a, y);
      if (z < 0) return [x, y, z];
      const d = knot(x, y);
      const lip = 0.09 * Math.exp(-(((d - 0.41) / 0.09) ** 2));
      const hole = -0.3 * (1 - smooth(d, 0.25, 0.38));
      return [x, y, z + 0.022 * grain(x, y) * smooth(d, 0.36, 0.46) + lip + hole];
    }, 90, 54);
    const PALE = { tip: '#ffeec4', vary: 0.1 };
    const limb = (points, r, thin = 0.5, o = {}) => part(tube(points, (t) => r * (1 - t * thin), { steps: 12, sides: 7 }), '#7a5638', { ...PALE, ao: 0.1, ...o });
    const plate = (side, i) => part(slab([[-0.3, 0.12], [0, 0.21], [0.3, 0.1], [0.28, -0.13], [0.02, -0.25], [-0.27, -0.14]], 0.2, 0.07), '#7a5a3c', { p: [side * (0.68 + i * 0.13), 0.52 - i * 0.2, 0.12 - i * 0.02], r: [-0.35, side * 0.5, side * (-0.3 - i * 0.24)], s: 1.14 - i * 0.14, tip: '#f0d8a4' });
    const tasset = (i) => { const a = i * 0.62; return part(slab([[-0.19, 0.16], [0.19, 0.16], [0.2, -0.16], [0.1, -0.34], [0.02, -0.26], [-0.08, -0.4], [-0.2, -0.18]], 0.12, 0.04), '#4a3026', { p: [Math.sin(a) * 0.52, -0.86, Math.cos(a) * 0.36], r: [-0.16 * Math.cos(a), a, Math.sin(a) * 0.16], tip: '#b08a5c' }); };
    const leaf = (p, r, k = 1) => part(sheet((u, v) => { const x = (u - 0.5) * 2; return [x * 0.17 * k * Math.sin(Math.PI * v ** 0.8) ** 0.8, v * 0.5 * k, Math.abs(x) * 0.05 - 0.12 * v * v]; }, 4, 6), '#7a8a18', { p, r, tip: '#fff07a', ao: 0 });
    const twig = (side) => limb([[side * 0.38, 0.58, 0.26], [side * 0.52, 0.68, 0.32], [side * 0.7, 0.62, 0.34], [side * 0.86, 0.42, 0.3]], 0.06, 0.5);
    const heart = both([[0, -0.36], [0.2, -0.16], [0.31, 0.06], [0.28, 0.22], [0.16, 0.29], [0.06, 0.25], [0, 0.16]]);
    s.lamp([KX, KY, 0.95], '#ffb03c', 1.8, 0.8);
    return put(group(
      solid(part(body, colour, { vary: 0.05, ao: 0 }), wood({ grain: [10, 2, 10], tint: 0.2, inner: '#ffc070', innerPower: 0.1 })),
      solid([...[-1, 1].flatMap((side) => [2, 1, 0].map((i) => plate(side, i))), ...[-2, 2, -1, 1, 0].map(tasset)], bark({ bump: 0.8, tint: 0.3 })),
      solid([
        part(tube(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.36, 0.71 - 0.12 * Math.cos(a), Math.cos(a) * 0.27]; }), 0.075, { closed: true, steps: 26, sides: 7 }), '#8a6240', PALE),
        part(tube(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [Math.sin(a) * 0.56, -0.66 - 0.04 * Math.cos(a), Math.cos(a) * 0.4]; }), 0.08, { closed: true, steps: 28, sides: 7 }), '#6a4830', PALE),
        twig(-1), twig(1),
        // Three roots have it by the edge, each from another side.
        limb([[KX - 0.5, KY - 0.2, 0.46], [KX - 0.36, KY - 0.14, 0.62], [KX - 0.22, KY - 0.08, 0.66], [KX - 0.17, KY - 0.02, 0.62]], 0.065, 0.6),
        limb([[KX + 0.3, KY - 0.42, 0.44], [KX + 0.24, KY - 0.3, 0.62], [KX + 0.13, KY - 0.2, 0.67], [KX + 0.06, KY - 0.16, 0.64]], 0.065, 0.6),
        limb([[KX + 0.42, KY + 0.36, 0.42], [KX + 0.34, KY + 0.26, 0.6], [KX + 0.24, KY + 0.16, 0.66], [KX + 0.21, KY + 0.06, 0.62]], 0.065, 0.6),
      ], wood()),
      solid(part(slab(heart, 0.34, 0.13), '#f04a04', { p: [KX, KY, 0.42], tip: '#ffc83a', vary: 0.12, ao: 0 }), jewel({ inner: '#ffb03a', innerPower: 1.8 })),
      put(lit(slab(heart.map(([x, y]) => [x * 0.42, y * 0.42]), 0.04, 0.012), '#ffe488', 2, 0.5), { p: [KX - 0.02, KY + 0.02, 0.6] }),
      solid([-1, 1].flatMap((side) => [leaf([side * 0.8, 0.5, 0.38], [0.1, 0, side * -2.6], 0.8), leaf([side * 0.66, 0.64, 0.42], [0.2, 0, side * -1.9], 0.85), leaf([side * 0.44, 0.66, 0.44], [0.3, 0, side * -1.2], 0.8), leaf([side * 0.56, 0.62, 0.44], [0.3, 0, side * -2.9], 0.75)]), moss({ grain: [5, 5, 5], bump: 0.4, inner: '#fff08a' })),
    ), { r: [6, -14, 0] });
  },

  'b.embermaw': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0.95, -0.7, 0.5], '#ff6a1c', 1.2, 0.7);
    const [ivory, tan, char, c] = ['#fff0cc', '#c08a50', '#1c0a14'].map((x) => new THREE.Color(x)).concat(new THREE.Color());
    const spine = [[-0.62, 0.86, 0], [-0.5, 0.42, 0.02], [-0.2, -0.12, 0.02], [0.28, -0.62, 0], [0.96, -0.86, 0]];
    const girth = (t) => 0.42 * (1 - t) ** 0.62 * (1 - 0.16 * (1 - t) ** 6) + 0.012;
    // Ivory where it grew, scorched where it bit.
    const age = (x, y) => { const t = THREE.MathUtils.clamp((x - y + 1.5) / 3.3, 0, 1); return t < 0.52 ? c.lerpColors(tan, ivory, Math.min(1, t * 2.6)) : c.lerpColors(ivory, char, THREE.MathUtils.smoothstep(t, 0.48, 0.66)); };
    const curve = new THREE.CatmullRomCurve3(spine.map((p) => new THREE.Vector3(...p)));
    const [at, dir] = [curve.getPointAt(0.03), curve.getTangentAt(0.03)];
    const collar = (parts) => put(group(parts), { p: at.toArray(), r: [0, 0, (Math.atan2(dir.y, dir.x) * 180) / Math.PI + 90] });
    const [red, hot] = [new THREE.Color('#c41c04'), new THREE.Color('#ffa030')];
    const glow = (x, y) => { const t = (x - y + 1.5) / 3.3; return t < 0.92 ? c.lerpColors(char, red, THREE.MathUtils.smoothstep(t, 0.76, 0.92)) : c.lerpColors(red, hot, THREE.MathUtils.smoothstep(t, 0.92, 1)); };
    const front = (t, across) => { const p = curve.getPointAt(t); const d = curve.getTangentAt(t); const g = girth(t); return [p.x - d.y * across * g, p.y + d.x * across * g, p.z + g * 0.82 * Math.sqrt(1 - across * across) * 0.97]; };
    const crack = (steps, r) => put(lit(tube(steps.map(([t, a]) => front(t, a)), (t) => r * (1 - t * 0.75), { sides: 4, steps: steps.length * 3 }), '#ff5a08', 1.9, 0.2));
    /** Teeth of the tooth: it was made to saw. */
    const saw = Array.from({ length: 5 }, (_, i) => { const t = 0.34 + i * 0.1; const p = curve.getPointAt(t); const d = curve.getTangentAt(t); const g = girth(t); return part(slab([[-0.12, 0], [0.12, 0], [0.07, 0.17]].map(([x, y]) => [x * (1 - i * 0.1), y * (1 - i * 0.1)]), 0.12, 0.03), age, { p: [p.x - d.y * g * 0.9, p.y + d.x * g * 0.9, 0], r: [0, 0, Math.atan2(d.y, d.x)], ao: 0 }); });
    return put(group(
      solid(part(tube(spine, girth, { sides: 9, steps: 20, squash: 0.82 }), age, { ao: 0, vary: 0.07 }), bone()),
      solid(saw, bone()),
      // The tip still glows, and the glow creeps up through the char.
      solid(part(tube(Array.from({ length: 9 }, (_, i) => curve.getPointAt(0.6 + i * 0.05)), (t) => girth(0.6 + t * 0.4) * 1.04, { sides: 9, steps: 12, squash: 0.82 }), glow, { ao: 0, vary: 0.22 }), surface({ rough: 0.9, tint: 0.5, grain: [9, 9, 9], bump: 0.8, inner: '#ff8a2a', innerPower: 2.6, innerEdge: 0.5 })),
      crack([[0.86, 0.1], [0.8, -0.25], [0.74, 0.2], [0.67, -0.1], [0.6, 0.3], [0.54, 0.15]], 0.05), crack([[0.76, 0.1], [0.7, 0.5], [0.64, 0.55]], 0.036), crack([[0.69, -0.1], [0.62, -0.5], [0.56, -0.45]], 0.034),
      collar([
        solid([part(lathe([[0.4, -0.2], [0.47, -0.17], [0.46, 0.12], [0.4, 0.26], [0.22, 0.36], [0, 0.38]], 9), '#7e3a22', { tip: '#ffb27a', vary: 0.16 }), part(torus(0.46, 0.05, 12).rotateX(Math.PI / 2), '#b8653a', { p: [0, -0.14, 0], tip: '#ffc490' }), part(torus(0.14, 0.05, 10), '#e09058', { p: [0, 0.48, 0], tip: '#ffd0a0' })], gold()),
        solid([0, 1, 2].map((i) => part(torus(0.43 - i * 0.004, 0.042, 12).rotateX(Math.PI / 2), '#5c1420', { p: [0, -0.25 - i * 0.085, 0], r: [0.1, 0, 0.05], tip: '#c2403a', ao: 0 })), leather()),
      ]),
    ), { r: [0, 0, 0] });
  },

  'b.kingBelow': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0.2, 0.0, 1.4], '#c8fff4', 0.9, 1);
    const [BRONZE, WORN, PLUM] = [['#0c342e', '#3f9c80'], ['#946014', '#ffd676'], ['#260a2c', '#5a2050']];
    /** Stands on the band at the angle `a` and leans a little outwards. */
    const stand = (g, a) => g.applyMatrix4(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 0.04, 0.68)).multiply(new THREE.Matrix4().makeRotationX(0.16)));
    const outline = both([[0.4, 0], [0.35, 0.18], [0.2, 0.42], [0.1, 0.74], [0, 0.98]]);
    const inner = both([[0.32, 0.02], [0.27, 0.17], [0.13, 0.4], [0.045, 0.66], [0, 0.76]]);
    const turns = [0, 1, 2, 3, 4].map((i) => 0.24 + (i * Math.PI * 2) / 5);
    const reef = (list, r) => part(tube(list, (t) => r * (1 - t * 0.45), { steps: 8, sides: 7 }), '#b01c30', { tip: '#ff9478', ao: 0.1 });
    const CX = -0.62;
    const pearl = (r, o) => part(ico(r, 2), '#a8c8d8', { tip: '#ffffff', vary: 0.03, ao: 0, ...o });
    return put(group(
      solid(turns.map((a) => stand(part(slab(outline, 0.13, 0.035), WORN[0], { tip: WORN[1], vary: 0.08, ao: 0 }), a)), gold()),
      solid([part(lathe([[0.7, -0.3], [0.755, -0.24], [0.755, 0.06], [0.7, 0.12]], 20), BRONZE[0], { tip: BRONZE[1], vary: 0.09, ao: 0 }), ...turns.map((a) => stand(part(slab(inner, 0.1, 0.02), BRONZE[0], { p: [0, 0, 0.055], tip: BRONZE[1], vary: 0.09, ao: 0 }), a))], steel({ rough: 0.5, metal: 0.4, tint: 0.3, grain: [4, 4, 4] })),
      // Inside it is as dark as where it was found.
      solid([part(lathe([[0.69, 0.12], [0.66, 0.1], [0.64, -0.26], [0, -0.26]], 20), PLUM[0], { tip: PLUM[1], ao: 0 }), ...turns.map((a) => stand(part(slab(inner.map(([x, y]) => [x * 1.08, y * 1.04]), 0.05, 0.015), PLUM[0], { p: [0, 0, -0.06], tip: PLUM[1], ao: 0 }), a))], cloth()),
      solid([
        part(lathe([[0.7, -0.38], [0.82, -0.36], [0.83, -0.26], [0.74, -0.22]], 20), WORN[0], { tip: WORN[1], ao: 0 }),
        part(lathe([[0.7, 0.03], [0.78, 0.05], [0.78, 0.13], [0.69, 0.15]], 20), WORN[0], { tip: WORN[1], ao: 0 }),
        part(lathe([[0.2, -0.05], [0.3, -0.03], [0.3, 0.05], [0.2, 0.07]], 12).rotateX(Math.PI / 2), WORN[0], { p: [0.17, -0.11, 0.77], r: [0, 0.22, 0], tip: WORN[1], ao: 0 }),
      ], gold()),
      solid([...turns.map((a) => stand(pearl(0.145, { p: [0, 1.04, 0] }), a)), pearl(0.23, { p: [0.18, -0.11, 0.84] })], surface({ rough: 0.18, tint: 0.05, bump: 0, puff: 1, inner: '#c4fff4', innerPower: 0.4 })),
      solid([
        reef([[CX, -0.36, 0.56], [CX - 0.06, 0.0, 0.66], [CX + 0.04, 0.34, 0.68], [CX - 0.04, 0.72, 0.66], [CX + 0.04, 1.04, 0.62]], 0.13),
        reef([[CX - 0.04, 0.06, 0.66], [CX - 0.26, 0.24, 0.66], [CX - 0.3, 0.56, 0.62]], 0.1),
        reef([[CX + 0.02, 0.36, 0.68], [CX + 0.2, 0.52, 0.7], [CX + 0.22, 0.78, 0.68]], 0.09),
        reef([[CX - 0.02, 0.6, 0.66], [CX - 0.18, 0.74, 0.64], [CX - 0.2, 0.94, 0.6]], 0.075),
      ], coral()),
    ), { r: [16, -8, 2] });
  },

  'b.winterQueen': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([-0.1, 0.8, 0.7], '#d4ecff', 1.2, 0.9);
    const globe = [0, 0.6, 0];
    const twig = (points, r) => part(tube(points, (t) => r * (1 - t * 0.5), { steps: 6, sides: 5 }), '#cfdcf4', { tip: '#ffffff', ao: 0 });
    const leaves = (x, y, z, r, seed) => part(rough(ico(r, 1), r * 0.18, seed), '#8a0420', { p: [x, y, z], s: [1.15, 0.85, 1], tip: '#ff4a5c', vary: 0.14 });
    const claw = (a) => part(tube([[Math.sin(a) * 0.12, -0.02, Math.cos(a) * 0.12], [Math.sin(a) * 0.46, 0.16, Math.cos(a) * 0.46], [Math.sin(a) * 0.6, 0.48, Math.cos(a) * 0.6], [Math.sin(a) * 0.55, 0.8, Math.cos(a) * 0.55]], (t) => 0.1 * (1 - t * 0.8), { steps: 8 }), '#5468b0', { tip: '#f4f8ff' });
    const crystal = (side, a, l) => part(cone(0.085, l, 5), '#2f6fd8', { p: [side * (0.36 + Math.sin(a) * l * 0.4), -0.18 + Math.cos(a) * l * 0.4, 0.1], r: [0.2, 0, -side * a], tip: '#ecfbff', ao: 0 });
    return put(group(
      solid([
        part(tube(Array.from({ length: 12 }, (_, i) => [Math.sin(i * 0.5236) * 0.5, -0.6 + Math.cos(i * 0.5236) * 0.5, 0]), (t) => 0.11 + 0.05 * Math.abs(t * 2 - 1), { closed: true, steps: 24, sides: 7 }), '#43579c', { tip: '#e4eeff' }),
        part(lathe([[0.1, -0.14], [0.26, -0.06], [0.34, 0.08], [0.3, 0.17], [0, 0.18]], 8), '#5f74b4', { tip: '#e4eeff' }),
        ...[1.0, -1.0, 2.3, -2.3].map(claw),
      ], steel()),
      solid([crystal(-1, 1.0, 0.46), crystal(1, 1.0, 0.46), crystal(-1, 1.7, 0.34), crystal(1, 1.7, 0.34)], ice()),
      // The year stands still under glass: snow on the ground, and the last red leaves have not fallen.
      solid(cut(part(ico(0.485, 3), '#081a62', { p: globe, tip: '#2f74e0', vary: 0.05, ao: 0 }), [0, 0, -1], 0.0), surface({ rough: 1, tint: 0.1, bump: 0, sky: 0.2 })),
      solid(part(rough(lathe([[0, -0.47], [0.2, -0.44], [0.36, -0.32], [0.39, -0.27], [0.24, -0.2], [0, -0.16]], 10), 0.015, 4), '#7fa8e4', { p: globe, tip: '#ffffff' }), bone({ inner: '#bfe0ff' })),
      solid([twig([[0, 0.38, 0.14], [0.03, 0.54, 0.14], [-0.01, 0.74, 0.14]], 0.085), twig([[0.02, 0.52, 0.14], [-0.13, 0.64, 0.16], [-0.2, 0.76, 0.14]], 0.055), twig([[0.02, 0.56, 0.14], [0.13, 0.66, 0.16], [0.2, 0.76, 0.14]], 0.055)], bone({ inner: '#e4f0ff', innerPower: 0.6 })),
      solid([leaves(0.0, 0.87, 0.14, 0.2, 2), leaves(-0.22, 0.8, 0.16, 0.155, 5), leaves(0.22, 0.79, 0.16, 0.155, 9), leaves(-0.1, 0.76, 0.24, 0.13, 13), leaves(0.12, 0.77, 0.24, 0.12, 17)], moss({ inner: '#ff4a5a', innerPower: 0.35, grain: [8, 8, 8], bump: 0.6 })),
      solid(part(ico(0.5, 3), '#a8ccff', { p: globe, ao: 0, vary: 0.02 }), glass({ inner: '#a8d4ff', innerPower: 0.12, clear: 0.02 })),
      put(glint(0.07, 0.2, '#ffffff', 1.2), { p: [-0.27, 0.82, 0.38], r: [-26, -34, -36] }),
    ), { r: [8, -18, 4] });
  },

  'b.regentOfNothing': (s) => {
    s.look({ fill: 0.95 });
    const boot = bootShape([[0, -0.24, 0.52, 0.2], [0.13, -0.25, 0.55, 0.22], [0.27, -0.19, 0.45, 0.21], [0.42, -0.06, 0.3, 0.19], [0.58, 0.0, 0.225, 0.18], [0.85, 0.02, 0.23, 0.19], [1.15, 0.03, 0.29, 0.23]]);
    /** A wing from the ankle: rows of feathers, the longest at the back. `at` 0..1 from the front feather to the last. */
    const feather = (l, w) => slab([[-w * 0.35, 0], [w * 0.35, 0], [w * 0.62, l * 0.55], [w * 0.5, l * 0.84], [0.1 * w, l], [-w * 0.45, l * 0.86], [-w * 0.6, l * 0.5]], 0.06, 0.022);
    const row = (n, from, to, l, w, z, low, high, grow = 0.4) => Array.from({ length: n }, (_, i) => {
      const k = i / (n - 1);
      return part(feather(l * (1 - grow + grow * Math.sin(0.5 + k * 1.5)), w), low, { p: [k * 0.1, 0.02 * i, z - i * 0.018], r: [0.12, -0.15, -(from + (to - from) * k)], tip: high, vary: 0.05, ao: 0 });
    });
    const wing = (dark) => solid([
      ...row(6, 0.42, 1.78, 1.42, 0.25, 0, dark ? '#5a5aa8' : '#7f86cc', dark ? '#c4c8f0' : '#ffffff'),
      ...(dark ? [] : [...row(5, 0.5, 1.72, 0.88, 0.24, 0.06, '#8d8fd0', '#fff6e0'), ...row(4, 0.6, 1.65, 0.5, 0.22, 0.12, '#c08a3a', '#ffe6a0')]),
    ], surface({ rough: 0.8, grain: [14, 3, 14], tint: 0.14, bump: 0.5, puff: 0.5, inner: '#ffffff', innerPower: 0.14 }));
    return put(group(
      put(wing(true), { p: [0.26, 0.6, -0.2], r: [0, -14, 14], s: 0.92 }),
      solid([part(boot.skin(), '#2c2a86', { tip: '#8f9af4', vary: 0.07 })], leather({ warm: 0.2 })),
      solid([
        part(boot.band(-0.02, 0.1, 0.03), '#8a5a1e', { tip: '#ffd884' }),
        part(boot.band(0.5, 0.64, 0.035), '#a8701f', { tip: '#ffe49a' }),
        part(boot.band(1.04, 1.18, 0.04), '#a8701f', { tip: '#ffe49a' }),
        part(slab([[-0.78, 0.0], [-0.84, 0.12], [-0.72, 0.27], [-0.5, 0.36], [-0.46, 0.05]], 0.4, 0.09), '#a8701f', { tip: '#ffe49a' }),
      ], gold()),
      put(wing(false), { p: [0.18, 0.56, 0.25], r: [0, 10, 0], s: 0.88 }),
      solid(part(torus(0.15, 0.05, 10), '#c98f2c', { p: [0.17, 0.57, 0.36], tip: '#ffe49a' }), gold()),
      put(star(0.17, { color: '#fff0b8', power: 2, thin: 0.34 }), { p: [0.17, 0.57, 0.42] }),
    ), { r: [6, -16, 0] });
  },

  'b.kingAsh': (s) => {
    s.look({ fill: 0.94 });
    const FAT = 1.2;
    const [coal, pale, c] = [new THREE.Color('#20121c'), new THREE.Color('#d8c0b8'), new THREE.Color()];
    /** What still burns is a hand of embers; coal lies over it in plates and leaves the joints open. The fingertips are ash already. */
    const ember = hand('#ff6a14', { curl: [0.16, 0.24, 0.3, 0.36], thumb: 0.95, spread: 1, fat: FAT * 0.92, cuff: 0.2, vary: 0.25 });
    const plates = ember.bones.map(([name, joint, m, l, w], i) => {
      const ash = name === 'thumb' ? joint * 0.28 : joint * 0.4;
      const last = joint === 2;
      return part(rough(loft([[0.2, 0.9], [0.32, 1.02], [0.74, 1.0], [last ? 0.96 : 0.84, last ? 0.74 : 0.88], ...(last ? [[1.14, 0.3]] : [])].map(([y, r]) => oval(w * 1.2 * r, w * 1.14 * r, 7).map(([x, , z]) => [x, y * l, z]))), 0.006, i + 2).applyMatrix4(m), () => c.lerpColors(coal, pale, ash), { vary: 0.2, ao: 0.1 });
    });
    const crust = [
      [[-0.2, 0.44], [-0.05, 0.43], [-0.03, 0.31], [-0.1, 0.27], [-0.21, 0.31]], [[-0.01, 0.44], [0.19, 0.42], [0.2, 0.33], [0.1, 0.27], [0.01, 0.3]],
      [[-0.21, 0.26], [-0.11, 0.23], [-0.08, 0.1], [-0.12, 0.02], [-0.17, 0.06]], [[-0.06, 0.25], [0.03, 0.26], [0.06, 0.16], [0.01, 0.02], [-0.07, 0.02]], [[0.09, 0.23], [0.2, 0.28], [0.2, 0.16], [0.12, 0.02], [0.06, 0.03]],
    ].flatMap((points, i) => [1, -1].map((face) => part(rough(slab(points.map(([x, y]) => [x * FAT * 1.03, y]), 0.08, 0.028), 0.008, i + 3), '#20121c', { p: [0, 0, face * 0.085 * FAT], tip: '#4d333c', vary: 0.25 })));
    const cuff = [
      part(strap(0.185, 0.15, 0.13, { lip: 0.05 }), '#9a6218', { p: [0, -0.12, 0], tip: '#ffe49a' }),
      part(strap(0.19, 0.155, 0.36, { flare: 1.4, lip: 0.02 }), '#ffd67c', { p: [0, -0.1, 0], r: [Math.PI, 0, 0], tip: '#8a5414' }),
      part(strap(0.27, 0.22, 0.09, { lip: 0.05 }), '#9a6218', { p: [0, -0.5, 0], tip: '#ffe49a' }),
    ];
    const stones = [1, -1].flatMap((face) => [-0.13, 0, 0.13].map((x) => part(gem(x ? 0.05 : 0.075, 0.09, 6).rotateX((face * Math.PI) / 2), '#b01028', { p: [x, -0.28, face * (0.215 - Math.abs(x) * 0.3)], tip: '#ff7a70' })));
    const make = (side) => group([
      [ember, surface({ rough: 1, tint: 0.3, grain: [6, 6, 6], bump: 0, inner: '#ff8a1c', innerPower: 2.6, innerEdge: 0.5 })],
      [[plates, crust], stone({ bump: 1.2 })], [cuff, gold()], [stones, jewel({ inner: '#ff5a4a' })],
    ].map(([parts, m]) => solid(side > 0 ? parts : mirrored(parts), m)));
    return group(put(make(-1), { p: [-0.34, 0, -0.26], r: [-6, 16, 25], s: 0.98 }), put(make(1), { p: [0.3, -0.12, 0.2], r: [-6, -16, -20], s: 1.04 }));
  },

  'b.kingOfKings': (s) => {
    s.look({ fill: 0.94 });
    const boot = bootShape([[0, -0.2, 0.5, 0.2], [0.1, -0.21, 0.52, 0.215], [0.24, -0.15, 0.42, 0.2], [0.4, -0.03, 0.27, 0.18], [0.56, 0.02, 0.21, 0.17], [0.8, 0.04, 0.225, 0.19], [1.08, 0.04, 0.29, 0.24]]);
    /** A plate over the foot, from one place along it to the next. */
    const lame = (from, to, h0, h1) => {
      const arch = (x, h, w) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [x, 0.03 + Math.sin(a) * h, Math.cos(a) * w]; });
      return part(loft([arch(from, h0, 0.17 + h0 * 0.2), arch(from + 0.03, h0 + 0.03, 0.2 + h0 * 0.2), arch(to, h1 + 0.02, 0.2 + h1 * 0.12)]), '#a89cd0', { tip: '#fffdf4', vary: 0.06 });
    };
    const cushion = [[-0.12, 0.62, 0.42], [-0.04, 0.8, 0.56], [0.08, 0.86, 0.6], [0.18, 0.78, 0.54], [0.24, 0.55, 0.38], [0.24, 0.1, 0.1]].map(([y, w, d]) => oval(w, d, 14, 0.8).map(([x, , z]) => [x, y, z]));
    // The stool is a crown turned upside down: its points are the legs, its velvet is the cushion.
    const leg = (a, k = 1) => part(slab(both([[0, -0.62], [0.08, -0.5], [0.1, -0.3], [0.25, -0.12], [0.25, 0.04]]), 0.12, 0.04), '#8a5414', { p: [Math.sin(a) * 0.68, -0.22, Math.cos(a) * 0.46], r: [0.14 * Math.cos(a), a, 0.14 * Math.sin(a)], s: [1, k, 1], tip: '#ffd884', vary: 0.06 });
    const legs = Array.from({ length: 8 }, (_, i) => i * 0.7854 + 0.2);
    return put(group(
      solid([
        ...legs.map((a) => leg(a)),
        ...legs.map((a) => part(ico(0.11, 1), '#a8701f', { p: [Math.sin(a) * 0.74, -0.84, Math.cos(a) * 0.52], tip: '#ffe8a4' })),
        part(loft([[-0.34, 0.68, 0.46], [-0.31, 0.75, 0.52], [-0.14, 0.77, 0.54], [-0.1, 0.7, 0.48]].map(([y, w, d]) => oval(w, d, 16, 0.85).map(([x, , z]) => [x, y, z]))), '#a8701f', { tip: '#ffe49a', vary: 0.06 }),
      ], gold()),
      solid(legs.map((a) => part(gem(0.075, 0.1, 6).rotateX(Math.PI / 2), '#a01030', { p: [Math.sin(a) * 0.8, -0.22, Math.cos(a) * 0.55], r: [0, a, 0], tip: '#ff6a70' })), jewel({ inner: '#ff4a50', innerPower: 0.6 })),
      solid(part(loft(cushion), '#6e0a20', { tip: '#e8384a', vary: 0.08 }), cloth({ inner: '#ff5a4a', innerPower: 0.2 })),
      put(group(
        solid([part(boot.skin(), '#8478b4', { tip: '#fffaf0', vary: 0.06 }), lame(-0.74, -0.52, 0.12, 0.22), lame(-0.56, -0.34, 0.2, 0.3), lame(-0.38, -0.14, 0.28, 0.42),], leather({ rough: 0.4, tint: 0.14, bump: 0.2, warm: 0.4 })),
        solid([part(boot.band(-0.03, 0.08, 0.035), '#a8701f', { tip: '#ffe49a' }), part(boot.band(0.46, 0.6, 0.04), '#a8701f', { tip: '#ffe8a4' }), ...[-1, 1].map((side) => part(slab([[-0.09, 0.62], [0.12, 0.62], [0.17, 0.94], [-0.15, 0.94]], 0.05, 0.02), '#a8701f', { p: [0.02, 0, side * 0.2], tip: '#ffe8a4' }))], gold()),
        solid([-1, 1].map((side) => part(gem(0.095, 0.12, 6).rotateX((side * Math.PI) / 2), '#a01030', { p: [0.02, 0.79, side * 0.24], tip: '#ff6a70' })), jewel({ inner: '#ff4a50', innerPower: 0.7 })),
        solid([part(rough(boot.band(0.96, 1.22, 0.09), 0.025, 5), '#a89a9c', { tip: '#fffaf0' })], fur()),
      ), { p: [0.06, 0.2, 0.02], r: [0, 24, 0], s: 1.14 }),
    ), { r: [13, -8, 0] });
  },

  'b.firstAscender': (s) => {
    s.look({ fill: 0.95 });
    s.lamp([0, 0.5, 0.95], '#ff6ab4', 1.6, 0.9);
    const almond = (w, h) => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [Math.cos(a) * w, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 1.35 * h]; });
    const eye = [0, 0.42, 0];
    const lash = (i, n) => { const k = i / (n - 1) - 0.5; const l = 0.62 - Math.abs(k) * 0.52; return part(blade([[0, -0.07, 0.07], [l * 0.5, -0.085, 0.085], [l, 0, 0]], 0.1, 0), '#6a4fae', { p: [k * 1.36, 0.42 + 0.36 * Math.cos(k * 2.7) ** 0.9, -0.02], r: [0, 0, -k * 1.75], tip: '#fff2ff', ao: 0 }); };
    const feather = (side, i) => part(slab([[0, 0], [0.11, 0.12], [0.1, 0.34], [0, 0.52], [-0.08, 0.3], [-0.08, 0.1]], 0.08, 0.03), '#4a3a8c', { p: [side * (0.36 + i * 0.05), -0.06 - i * 0.17, 0.05], r: [0, side * 0.3, side * (-0.75 - i * 0.25)], s: 1 - i * 0.16, tip: '#d8c8ff' });
    return put(group(
      solid([
        part(tube(Array.from({ length: 14 }, (_, i) => [Math.sin(i * 0.4488) * 0.52, -0.62 + Math.cos(i * 0.4488) * 0.52, 0]), (t) => 0.1 + 0.055 * Math.abs(t * 2 - 1), { closed: true, steps: 28, sides: 7 }), '#4a3a8c', { tip: '#cdbcf8' }),
        ...[-1, 1].flatMap((side) => [0, 1, 2].map((i) => feather(side, i))),
        part(pierced(almond(0.84, 0.5), almond(0.63, 0.31), 0.3, 0.06), '#5a469c', { p: eye, tip: '#efe4ff' }),
        ...Array.from({ length: 7 }, (_, i) => lash(i, 7)),
      ], steel()),
      // It never closes: she came back down to warn you.
      solid(part(ico(0.66, 2), '#b89cc4', { p: [0, 0.42, -0.12], s: [1, 0.62, 0.42], tip: '#fff6ee', vary: 0.03, ao: 0 }), bone({ inner: '#ffb0d0' })),
      put(lit(cyl(0.255, 0.27, 0.05, 12).rotateX(Math.PI / 2), '#e01878', 1.5, 0.1), { p: [0, 0.43, 0.15] }),
      put(lit(cyl(0.17, 0.17, 0.05, 10).rotateX(Math.PI / 2), '#ff8ac0', 1.6, 0.3), { p: [0, 0.43, 0.165] }),
      solid(part(slab([[0, -0.25], [0.065, 0], [0, 0.25], [-0.065, 0]], 0.05, 0.01), '#1a0620', { p: [0, 0.43, 0.2], ao: 0 }), leather()),
      put(lit(octa(0.055), '#ffffff', 2), { p: [-0.1, 0.55, 0.22] }),
    ), { r: [-4, 20, 0] });
  },

  'b.theAscendant': (s) => {
    s.look({ fill: 0.95, keyPower: 3.4 });
    s.lamp([0, 0.1, 0.05], '#ff5ab8', 4, 1.2);
    s.lamp([0, 0.2, 0.9], '#ff8ad0', 0.8, 0.9);
    const PALE = { tip: '#b49ee6', vary: 0.12 };
    const N = 10;
    /** The wall of a round tower that broke in the middle: every stave ends where it tore, the near ones lower. */
    const wall = (r0, r1, from, to, up) => Array.from({ length: N }, (_, i) => {
      const a = (i / N) * Math.PI * 2 + 0.1;
      const w = (r) => Math.tan(Math.PI / N) * r * 1.03;
      const [p, q] = [s.rand(), s.rand()];
      const near = Math.max(0, Math.cos(a)) * 0.26;
      const flat = up
        ? [[-w(r0), from], [w(r0), from], [w(r1), to - near - 0.04 - p * 0.24], [w(r1) * 0.1, to - near + 0.1 - q * 0.16], [-w(r1), to - near - 0.02 - q * 0.24]]
        : [[-w(r0), from + near * 0.5 + q * 0.2], [w(r0) * 0.2, from + near * 0.5 - 0.1 - p * 0.1], [w(r0), from + near * 0.5 + p * 0.2], [w(r1), to], [-w(r1), to]];
      return part(slab(flat, 0.15, 0.03), '#32265e', { p: [Math.sin(a) * (r0 + r1) * 0.5, 0, Math.cos(a) * (r0 + r1) * 0.5], r: [0, a, 0], ...PALE });
    });
    const merlons = Array.from({ length: 8 }, (_, i) => { const a = i * 0.7854 + 0.2; return part(box(0.27, 0.24, 0.17), '#463878', { p: [Math.sin(a) * 0.72, 1.12, Math.cos(a) * 0.72], r: [0, a, 0], ...PALE }); });
    const window = (a, y) => part(slab(both([[0.075, -0.15], [0.075, 0.05], [0, 0.17]]), 0.06, 0.01), '#160a2a', { p: [Math.sin(a) * 0.66, y, Math.cos(a) * 0.66], r: [0, a, 0], ao: 0 });
    return put(group(
      solid([part(lathe([[0, -1.12], [0.84, -1.12], [0.86, -0.98], [0.74, -0.92], [0.7, -0.8], [0.6, -0.76]], 10), '#32265e', PALE), ...wall(0.6, 0.56, -0.8, 0.08, true)], stone({ warm: 0.5 })),
      solid([window(0.1, -0.52), window(-0.85, -0.45), window(1.0, -0.42)], stone({ tint: 0 })),
      solid([part(lathe([[0.64, -0.8], [0.71, -0.77], [0.7, -0.68], [0.62, -0.66]], 10), '#a8701f', { tip: '#ffe49a' })], gold()),
      put(group(
        solid([...wall(0.55, 0.58, 0.62, 0.86, false), part(lathe([[0.54, 0.8], [0.76, 0.92], [0.78, 1.04], [0.4, 1.06]], 10), '#463878', PALE), ...merlons], stone({ warm: 0.5 })),
        solid([part(lathe([[0.52, 1.02], [0.5, 1.14], [0.24, 1.4], [0, 1.82]], 8), '#a8701f', { tip: '#ffe8a4' })], gold()),
      ), { p: [0.2, 0.18, 0], r: [0, 10, -13] }),
      put(star(0.74, { color: '#ff9ade', power: 2.6, thin: 0.27 }), { p: [0.04, 0.34, 0.6] }),
      put(lit(ico(0.17, 1), '#fff0fa', 3, 0.6), { p: [0.04, 0.34, 0.62] }),
    ), { r: [12, -14, 4] });
  },

  'b.kingRain': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0.1, -0.35, 0.95], '#7fc4ff', 1.6, 1.2);
    const drop = (k) => [[0, -0.74], [0.22, -0.69], [0.4, -0.55], [0.49, -0.34], [0.48, -0.1], [0.37, 0.18], [0.22, 0.42], [0.15, 0.56]].map(([r, y]) => [r * k, y * k]);
    const spike = (i) => part(slab([[-0.1, 0], [0.1, 0], [0.13, 0.15], [0, 0.31], [-0.13, 0.15]], 0.07, 0.02), '#c98a30', { p: [Math.sin(i * 1.257 + 0.3) * 0.23, 0.52, Math.cos(i * 1.257 + 0.3) * 0.23], r: [0.16 * Math.cos(i * 1.257 + 0.3), i * 1.257 + 0.3, 0], tip: '#ffe49a' });
    const falling = [[-0.13, 0.12, 0.2, 1.25], [0.1, 0.24, 0.16, 0.95]].map(([x, y, z, k]) => put(lit(lathe([[0, -0.07], [0.045, -0.05], [0.05, -0.01], [0, 0.13]], 6), '#c8ecff', 1.8), { p: [x, y, z], s: k }));
    const links = (side) => chain([[side * 0.05, 0.8, 0.02], [side * 0.26, 0.97, 0], [side * 0.54, 1.2, -0.04]], { link: 0.17, thick: 0.048, color: '#d9a94e' });
    return put(group(
      // The water stands a little inside the wall, so that its rim of light is the glass itself.
      solid(part(lathe([...drop(0.97).slice(0, 5), [0.445, -0.03], [0, -0.03]], 14), '#0a2a94', { tip: '#2486e6', vary: 0.12 }), jewel({ inner: '#3f9cff', innerPower: 0.45, bump: 0.2, sky: 0.5 })),
      put(lit(lathe([[0, 0], [0.4, 0.001]], 14), '#8fdcff', 1), { p: [0, -0.02, 0] }),
      ...falling,
      solid(part(lathe(drop(1), 14), '#cfe9ff', { vary: 0.05, ao: 0 }), glass({ inner: '#bfe6ff', innerPower: 0.4 })),
      put(lit(sheet((u, v) => { const a = -0.62 + u * 0.2 * Math.sin(Math.PI * v); const y = 0.14 - v * 0.56; const r = 0.4 + 0.1 * Math.min(1, v * 1.6); return [Math.sin(a) * r, y, Math.cos(a) * r]; }, 2, 6), '#eaf8ff', 1.5)),
      solid([
        part(lathe([[0.16, 0.4], [0.28, 0.43], [0.27, 0.56], [0.18, 0.6], [0, 0.62]], 10), '#b87a28', { tip: '#ffdf92' }),
        ...Array.from({ length: 5 }, (_, i) => spike(i)),
        part(torus(0.105, 0.042, 10), '#e7bd62', { p: [0, 0.75, 0], r: [0, 0.4, 0] }),
        ...links(-1), ...links(1),
      ], gold()),
    ), { r: [15, -14, 0] });
  },
};
