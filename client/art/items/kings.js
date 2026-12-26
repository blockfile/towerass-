/** Equipment of the kings: heavy gold, wine-red enamel and velvet. */
import * as THREE from 'three';
import { blade, bone, bowl, box, cloth, cut, cyl, diagonal, fur, gem, gold, group, hand, ico, jewel, lathe, leather, loft, octa, oval, part, put, rough, sheet, slab, solid, steel, stone, strap, taper, torus, tube, wood, wrap } from '../kit.js';
import { lit } from '../light.js';

const GOLD = { tip: '#ffe08c' };
const enamel = () => steel({ metal: 0.2, rough: 0.35, tint: 0.24, sky: 0.8 });
const velvet = (o) => cloth({ inner: '#ff5a5a', innerPower: 0.22, grain: [6, 6, 6], ...o });
/** Both halves of an outline whose right half is given from bottom to top. */
const both = (half) => [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
/** Turns an object so that its +Y points along `up` and its +Z as far as possible to the viewer. */
const aim = (o, up) => {
  const y = new THREE.Vector3(...up).normalize();
  const x = y.clone().cross(new THREE.Vector3(0, 0, 1)).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  return o;
};

export default {
  // An oath is sworn on a sword that stands on its point: then the guard is a crown. A strip of parchment and a seal hold it to its word.
  'ki.sword': (s) => {
    s.look({ fill: 0.92 });
    const [bright, far, c] = [new THREE.Color('#e4d6c4'), new THREE.Color('#7a62b8'), new THREE.Color()];
    const temper = (x) => c.lerpColors(bright, far, THREE.MathUtils.smoothstep(x, -0.03, 0.12));
    const seal = { p: [0.02, 0.5, 0.13] };
    return diagonal(group(
      solid([part(blade([[0, -0.2, 0.2], [1.24, -0.19, 0.19], [1.62, 0, 0]], 0.12, 0.4), temper, { ao: 0, vary: 0.05 })], steel()),
      solid(part(slab([[-0.05, 0.1], [0.05, 0.1], [0.03, 1.16], [0, 1.3], [-0.03, 1.16]], 0.128, 0.012), '#7c0f24', { tip: '#d8384a' }), enamel()),
      solid([
        part(slab(both([[0.36, 0.1], [0.4, -0.02], [0.47, -0.34], [0.28, -0.13], [0.18, -0.38], [0.06, -0.13]]), 0.2, 0.045), '#9a6014', GOLD),
        part(box(0.78, 0.1, 0.26), '#b87a1e', { p: [0, 0.03, 0], ...GOLD }),
        ...[[0.47, -0.37, 0.065], [0.18, -0.41, 0.06]].flatMap(([x, y, r]) => [-1, 1].map((k) => part(octa(r), '#d09a34', { p: [k * x, y, 0], ...GOLD }))),
        part(lathe([[0.05, -0.62], [0.11, -0.66], [0.13, -0.72], [0.1, -0.78]], 8), '#b87a1e', GOLD),
      ], gold()),
      solid([part(cyl(0.062, 0.068, 0.5, 8), '#5e0a20', { p: [0, -0.36, 0], tip: '#a81f34' }), ...wrap(0.068, -0.6, -0.16, 5, '#d09a34', 0.02)], velvet()),
      solid(part(gem(0.14, 0.2, 6).rotateX(Math.PI), '#e0203c', { p: [0, -0.85, 0], tip: '#7c0f24' }), jewel({ inner: '#ff5a6a', innerPower: 0.8 })),
      solid([
        part(strap(0.24, 0.1, 0.17, { lip: 0.012 }), '#b08c58', { p: [0, 0.4, 0], r: [0, 0, -0.22], tip: '#fff0cc', ao: 0.2 }),
        // Both ends hang down past the edge of the blade.
        ...[[0, 0.5, 0.56], [-0.13, 0.4, 0.42]].map(([x, y, l], i) => part(sheet((u, v) => { const w = (u - 0.5) * 0.19; const d = v * l - 0.09 * Math.abs(u - 0.5) * 2 * (v > 0.9 ? -1 : 0); return [x - d * 0.66 + w * 0.75, y + d * 0.75 + w * 0.66, 0.1 - i * 0.03 + 0.045 * Math.sin(v * 7 + i)]; }, 2, 6), i ? '#a37c48' : '#c9a468', { tip: '#fff0cc', ao: 0 })),
      ], cloth()),
      solid([part(rough(cyl(0.17, 0.18, 0.08, 11).rotateX(Math.PI / 2), 0.014, 5), '#8f0f24', { ...seal, tip: '#e8384a' }), part(cyl(0.105, 0.105, 0.1, 10).rotateX(Math.PI / 2), '#6a0a1e', { ...seal, tip: '#c02238' })], enamel()),
    ), { lean: 139, roll: 24 });
  },
  // Two forks for eating before the king does. One has already found something.
  'ki.daggers': (s) => {
    s.look({ fill: 0.92 });
    const head = (tines) => {
      const w = tines === 2 ? 0.3 : 0.36;
      const pitch = (w * 2) / (tines - 0.36);
      const out = [[0.05, 0.02], [0.09, 0.16], [w * 0.92, 0.34]];
      for (let i = tines - 1; i >= 0; i--) {
        const x = -w + i * pitch;
        out.push([x + pitch * 0.64, 0.46], [x + pitch * 0.6, 0.86], [x + pitch * 0.32, 1.12 - Math.abs(i - (tines - 1) / 2) * 0.05], [x + pitch * 0.04, 0.86], [x, 0.46]);
        if (i) out.push([x - pitch * 0.18, 0.4]);
      }
      return [...out, [-w * 0.92, 0.34], [-0.09, 0.16], [-0.05, 0.02]];
    };
    const fork = (tines, tone) => group(
      solid([
        part(slab(head(tines), 0.11, 0.035), tone, GOLD),
        part(slab(both([[0.05, -0.92], [0.13, -0.82], [0.14, -0.66], [0.06, -0.42], [0.05, 0.06]]), 0.13, 0.04), tone, GOLD),
        part(lathe([[0.05, -0.12], [0.1, -0.08], [0.1, 0], [0.05, 0.04]], 8), '#d09a34', GOLD),
      ], gold()),
      solid(part(slab(both([[0.03, -0.84], [0.075, -0.78], [0.08, -0.67], [0.02, -0.46]]), 0.16, 0.02), '#7c0f24', { tip: '#e0384a' }), enamel()),
    );
    const poison = (x, y, k) => put(lit(lathe([[0, -0.13], [0.06, -0.09], [0.07, -0.02], [0, 0.16]], 7), '#6cf03a', 1.5, 0.3), { p: [x, y, 0.1], s: k });
    s.lamp([-0.62, 0.62, 0.6], '#6cf03a', 2.2, 0.9);
    return group(
      put(fork(3, '#a8701c'), { p: [0.24, 0, 0.14], r: [0, 14, -32] }),
      put(fork(2, '#9a5a1c'), { p: [-0.24, 0, -0.14], r: [0, -14, 32] }),
      poison(-0.77, 0.66, 1.25), poison(-0.8, 0.3, 0.9),
    );
  },
  // A rule in both senses: a measuring rod under a set square, and what looks out of it checks the result.
  'ki.staff': (s) => {
    s.look({ fill: 0.94 });
    // The rule carries the book it has to measure up to.
    const W = 0.23;
    const mark = (i) => { const long = i % 2 === 0; return part(slab([[-0.052, 0], [0.052, 0], [0.052, long ? 0.34 : 0.2], [-0.052, long ? 0.34 : 0.2]].map(([x, y]) => [-y, x]), 0.03, 0.006), '#3a1420', { p: [W, -1.3 + i * 0.235, 0.075], ao: 0 }); };
    const T = 0.27;
    const cover = [[-0.46, -0.62], [0.46, -0.62], [0.5, -0.58], [0.5, 0.58], [0.46, 0.62], [-0.46, 0.62]];
    const RED = { tip: '#e8323c', ao: 0, vary: 0.08 };
    const corner = (x, y) => part(slab([[0.03, 0.03], [-0.27, 0.03], [0.03, -0.27]].map(([u, v]) => [u, v * Math.sign(y)]), 0.12, 0.03), '#b87c20', { p: [x, y, T], ...GOLD, ao: 0 });
    const book = group(
      solid([...[T, -T].map((z) => part(slab(cover, 0.1, 0.03), '#6a0a1e', { p: [0, 0, z], ...RED })), part(tube([[-0.45, -0.62, 0], [-0.45, 0, 0], [-0.45, 0.62, 0]], T + 0.05, { sides: 10, steps: 2, squash: 0.6 }), '#5a0818', RED)], leather({ rough: 0.45 })),
      // Pages: leaf upon leaf, paler than anything around them.
      solid(Array.from({ length: 5 }, (_, i) => part(box(0.88, 1.12, 0.085), i % 2 ? '#d8b888' : '#fff2d4', { p: [0.01, 0, -0.176 + i * 0.088], s: [1 - (i % 2) * 0.03, 1 - (i % 2) * 0.02, 1], tip: i % 2 ? '#ecd4a4' : '#ffffff', ao: 0, vary: 0.03 })), bone({ inner: '#ffe8c0', innerPower: 0.4 })),
      solid([
        ...[-0.32, 0.32].map((y) => part(tube([[-0.45, y - 0.05, 0], [-0.45, y + 0.05, 0]], T + 0.085, { sides: 10, steps: 1, squash: 0.62 }), '#b87c20', { ...GOLD, ao: 0 })),
        corner(0.5, 0.62), corner(0.5, -0.62),
        part(slab([[0.02, 0.14], [0.54, 0.14], [0.54, -0.14], [0.02, -0.14], [-0.12, 0]], 0.1, 0.03), '#b87c20', { p: [0, 0, T + 0.05], ...GOLD, ao: 0 }),
        part(slab([[-T - 0.08, 0.14], [T + 0.08, 0.14], [T + 0.08, -0.14], [-T - 0.08, -0.14]], 0.08, 0.03).rotateY(Math.PI / 2), '#b87c20', { p: [0.53, 0, 0], ...GOLD, ao: 0 }),
      ], gold()),
      solid(part(gem(0.1, 0.12, 6).rotateX(Math.PI / 2), '#ffb02a', { p: [0.12, 0, T + 0.11] }), jewel({ inner: '#ffc040', innerPower: 1.2 })),
    );
    const cap = (y, h) => part(slab([[-W - 0.05, y], [W + 0.05, y], [W + 0.05, y + h], [-W - 0.05, y + h]], 0.24, 0.05), '#a8701c', GOLD);
    return diagonal(group(
      solid(part(slab([[-W, -1.5], [W, -1.5], [W, 0.6], [-W, 0.6]], 0.14, 0.04), '#b0854e', { tip: '#fff6dc', vary: 0.06, ao: 0 }), bone()),
      solid(Array.from({ length: 7 }, (_, i) => mark(i)), leather()),
      solid([cap(-1.72, 0.26), cap(0.4, 0.2)], gold()),
      put(book, { p: [0, 1.12, 0.02], r: [22, -40, 0], s: 1.0 }),
    ), { lean: -42, roll: 4 });
  },
  // Forty thousand requests, one stamp. Its face is still wet.
  'ki.mace': (s) => {
    s.look({ fill: 0.92 });
    const crown = [[-0.26, -0.2], [0.26, -0.2], [0.36, 0.2], [0.16, 0.02], [0, 0.3], [-0.16, 0.02], [-0.36, 0.2]];
    const face = (g) => g.rotateX(Math.PI / 2);
    return aim(group(put(group(
      solid([
        part(lathe([[0.5, 0], [0.56, 0.05], [0.56, 0.2], [0.46, 0.28], [0.3, 0.36], [0.16, 0.5], [0.13, 0.6]], 12), '#9a6014', GOLD),
        part(torus(0.5, 0.06, 12).rotateX(Math.PI / 2), '#d09a34', { p: [0, 0.01, 0], ...GOLD }),
        ...Array.from({ length: 8 }, (_, i) => part(octa(0.1), '#d09a34', { p: [Math.sin(i * 0.785 + 0.39) * 0.58, 0.13, Math.cos(i * 0.785 + 0.39) * 0.58], ...GOLD })),
        part(lathe([[0.12, 0.58], [0.19, 0.62], [0.19, 0.7], [0.1, 0.74]], 8), '#d09a34', GOLD),
        part(lathe([[0.1, 1.52], [0.2, 1.56], [0.2, 1.64], [0.1, 1.7]], 8), '#d09a34', GOLD),
      ], gold()),
      solid(part(lathe([[0.1, 0.7], [0.15, 0.86], [0.14, 1.02], [0.1, 1.16], [0.13, 1.34], [0.13, 1.56]], 8), '#4a1424', { tip: '#a83a3c' }), wood()),
      solid(part(lathe([[0.1, 1.68], [0.22, 1.8], [0.24, 1.94], [0.14, 2.08], [0, 2.1]], 8), '#4a1424', { tip: '#c24a48' }), wood()),
      solid(part(lathe([[0, 0], [0.52, 0.001]], 12), '#e0a848', { ao: 0, vary: 0.06 }), gold({ metal: 0.35, rough: 0.5 })),
      solid(part(face(slab(crown, 0.12, 0.03)), '#c01028', { p: [0.09, -0.03, -0.02], s: 1.08, vary: 0.06, ao: 0 }), jewel({ inner: '#ff3a4a', innerPower: 0.35, bump: 0.3 })),
    ), { r: [0, -77, 0] })), [0.62, 0.42, -0.66]);
  },
  // Half gold, half red, a waist like a fiddle, and at its head the cap with three bells.
  'ki.lute': (s) => {
    s.look({ fill: 0.94 });
    const body = both([[0.04, -0.66], [0.28, -0.62], [0.47, -0.42], [0.45, -0.16], [0.3, 0], [0.36, 0.2], [0.28, 0.4], [0.1, 0.5]]);
    const inner = (k) => body.map(([x, y]) => [x * k, (y + 0.08) * k - 0.08]);
    const quarter = (x, y) => cut(cut(part(slab(inner(0.95), 0.07, 0.015), x * y > 0 ? '#c07a1c' : '#7c0f24', { p: [0, 0, 0.03], vary: 0.05, ao: 0, tip: x * y > 0 ? '#ffdc84' : '#c8283c' }), [x, 0, 0]), [0, y, 0], y * 0.02);
    const horn = (points, tone, tip) => part(tube(points, (t) => 0.17 * (1 - t * 0.6), { sides: 7, steps: 7 }), tone, { tip, ao: 0.1 });
    return diagonal(group(
      solid([part(bowl(body, 0.3), '#5e1420', { ao: 0.3, vary: 0.2 }), part(taper(0.13, 0.17, 0.56, 0.1, 0.13), '#35141f', { p: [0, 0.72, 0], tip: '#6b2f38' }), part(box(0.34, 0.07, 0.08), '#35141f', { p: [0, -0.42, 0.09] })], wood()),
      solid([[1, 1], [1, -1], [-1, 1], [-1, -1]].flatMap(([x, y]) => quarter(x, y)), wood({ tint: 0.16 })),
      solid([
        part(tube(body.map(([x, y]) => [x, y, 0.03]), 0.036, { closed: true, steps: 40, sides: 5 }), '#a8701c', { ...GOLD, ao: 0 }),
        part(torus(0.13, 0.035, 12), '#d09a34', { p: [0, 0.02, 0.075], ...GOLD }),
        ...[0.6, 0.74, 0.88].map((y) => part(box(0.17, 0.028, 0.15), '#e0ac48', { p: [0, y, 0] })),
        ...[[-0.56, 0.96, 0.02], [0.56, 0.96, 0.02], [0, 1.6, -0.02]].map((p) => part(ico(0.13, 1), '#d09a34', { p, ...GOLD })),
        part(torus(0.15, 0.05, 9).rotateX(Math.PI / 2), '#d09a34', { p: [0, 1.0, 0], ...GOLD }),
      ], gold()),
      solid([
        horn([[-0.04, 1.02, 0], [-0.18, 1.3, 0], [-0.46, 1.34, 0], [-0.56, 1.04, 0.02]], '#8f1226', '#f0485a'),
        horn([[0.04, 1.02, 0], [0.18, 1.3, 0], [0.46, 1.34, 0], [0.56, 1.04, 0.02]], '#b87a1e', '#ffdc84'),
        horn([[0, 1.02, 0.05], [0, 1.24, 0.08], [0.02, 1.4, 0.04], [0, 1.52, -0.02]], '#5b2f8a', '#a87ae0'),
      ], velvet({ innerPower: 0.1 })),
      solid(part(cyl(0.115, 0.115, 0.02, 12).rotateX(Math.PI / 2), '#1c1020', { p: [0, 0.02, 0.068] }), leather()),
      ...[-0.05, 0, 0.05].map((x) => put(lit(box(0.012, 1.36, 0.012), '#fff0cc', 0.9), { p: [x, 0.27, 0.125] })),
    ), { lean: 40, roll: -24 });
  },
  // A closed crown, far too grand for whoever has it now. The label says whose it is.
  'ki.helmet': (s) => {
    s.look({ fill: 0.92 });
    const at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    const fleuron = both([[0.07, 0], [0.09, 0.1], [0.19, 0.16], [0.17, 0.28], [0.08, 0.27], [0, 0.42]]);
    const arch = (a) => part(tube([at(a, 0.6, 0.2), at(a, 0.72, 0.52), at(a, 0.5, 0.84), at(a, 0.16, 0.8), at(a, 0, 0.74)], 0.065, { steps: 9 }), '#a8701c', { ...GOLD, ao: 0 });
    const turns = [0.12, 1.69, 3.26, 4.83];
    return put(group(
      solid(Array.from({ length: 4 }, (_, i) => part(rough(ico(0.36, 2), 0.02, i + 3), '#6a0a1e', { p: at(turns[i] + 0.785, 0.27, 0.42), s: [1, 1.12, 1], tip: '#e0384a' })), velvet()),
      solid([
        part(lathe([[0.56, -0.12], [0.64, -0.1], [0.62, -0.04], [0.6, 0.12], [0.65, 0.16], [0.63, 0.22], [0.55, 0.22]], 16), '#a8701c', GOLD),
        ...turns.map((a) => part(slab(fleuron, 0.09, 0.03), '#a8701c', { p: at(a, 0.63, 0.18), r: [0.12, a, 0], s: 1.12, ...GOLD })),
        ...turns.map((a) => arch(a + 0.785)),
        part(lathe([[0.1, 0.76], [0.16, 0.8], [0.1, 0.86]], 8), '#a8701c', GOLD),
        part(ico(0.19, 2), '#d09a34', { p: [0, 0.99, 0], ...GOLD }),
      ], gold()),
      solid(part(gem(0.1, 0.12, 6).rotateX(Math.PI / 2), '#d01f3a', { p: [-0.02, 1.0, 0.19], tip: '#ff6a6a' }), jewel({ innerPower: 0.7 })),
      solid(turns.flatMap((a) => [part(gem(0.1, 0.12, 6).rotateX(Math.PI / 2), '#d01f3a', { p: at(a, 0.68, 0.06), r: [0, a, 0] }), ...[-0.42, 0.42].map((d) => part(gem(0.07, 0.09, 6).rotateX(Math.PI / 2), '#3f7be8', { p: at(a + d, 0.65, 0.05), r: [0, a + d, 0] }))]), jewel({ innerPower: 0.5 })),
      solid(part(rough(lathe([[0.52, -0.32], [0.68, -0.31], [0.74, -0.21], [0.68, -0.11], [0.56, -0.1]], 20), 0.016, 4), '#b7a3b4', { tip: '#fffaf0', ao: 0.2 }), fur()),
      solid(Array.from({ length: 9 }, (_, i) => part(slab([[-0.035, 0.07], [0.035, 0.07], [0, -0.08]], 0.05, 0.012), '#1f1220', { p: at(i * 0.698 + 0.3, 0.735, -0.21), r: [0, i * 0.698 + 0.3, 0], s: 1.1, ao: 0 })), leather()),
      // The label hangs from the band on a red cord, turned so that everybody can read whose crown it is.
      put(group(
        solid(part(slab([[-0.2, -0.66], [0.2, -0.66], [0.23, -0.6], [0.23, -0.12], [0.1, 0.02], [-0.1, 0.02], [-0.23, -0.12], [-0.23, -0.6]], 0.06, 0.02), '#e0bc7c', { tip: '#fffdf0', ao: 0 }), cloth({ innerPower: 0.2 })),
        solid(part(rough(cyl(0.125, 0.13, 0.06, 10).rotateX(Math.PI / 2), 0.01, 3), '#a01830', { p: [0, -0.4, 0.045], tip: '#f04450', ao: 0 }), enamel()),
        solid(part(torus(0.062, 0.028, 9), '#a8701c', { p: [0, -0.09, 0.03], ...GOLD }), gold()),
        solid(part(tube([[0, -0.09, 0.05], [-0.03, 0.08, 0.09], [-0.12, 0.24, 0.02], [-0.18, 0.36, -0.08]], 0.034, { steps: 6 }), '#a01830', { ao: 0 }), cloth()),
      ), { p: [0.42, -0.12, 0.74], r: [-10, -8, 16], s: 1.2 }),
    ), { r: [14, -14, 8] });
  },
  // Gold for the chest, ermine for the neck, and a mantle that two pages have to carry.
  'ki.armor': (s) => {
    s.look({ fill: 0.94 });
    s.lamp([0, 0.1, 0.95], '#ff5060', 0.8, 0.7);
    const ring = (w, d, y, z = 0) => oval(w, d, 14, 0.85).map(([x, , v]) => [x, y, v + z]);
    const shell = loft([ring(0.36, 0.26, -0.5), ring(0.37, 0.27, -0.42), ring(0.47, 0.35, -0.12, 0.02), ring(0.53, 0.4, 0.16, 0.03), ring(0.5, 0.34, 0.38), ring(0.34, 0.24, 0.52)]);
    const edge = (u, v) => { const a = (u - 0.5) * 2; return [a * (0.56 + v * 0.34) + Math.sin(v * 3 + u * 9) * 0.02, 0.42 - v * 1.42 - Math.abs(a) * 0.06, -0.3 - 0.1 * (1 - a * a) + 0.07 * Math.sin(u * 22) * v]; };
    const tasset = (i) => { const a = i * 0.6; return part(slab([[-0.16, 0.12], [0.16, 0.12], [0.2, -0.16], [0, -0.34], [-0.2, -0.16]], 0.1, 0.035), '#a8701c', { p: [Math.sin(a) * 0.42, -0.64, Math.cos(a) * 0.32], r: [-0.18 * Math.cos(a), a, Math.sin(a) * 0.22], ...GOLD }); };
    const beam = (i) => part(slab(both([[0.03, 0], [0.09, 0.17], [0, 0.42]]), 0.06, 0.02), '#b87a1e', { p: [Math.sin(i * 0.785) * 0.12, 0.02 + Math.cos(i * 0.785) * 0.12, 0.43], r: [0, 0, -i * 0.785], s: i % 2 ? 0.66 : 0.95, ...GOLD });
    /** Three rounded plates over each shoulder, the largest on top. */
    const shoulder = (k) => [2, 1, 0].flatMap((i) => [
      part(lathe([[0, -0.01], [0.33, 0], [0.27, 0.13], [0.15, 0.22], [0, 0.25]], 10), i % 2 ? '#7c0f24' : '#a8701c', { p: [k * (0.6 + i * 0.1), 0.34 - i * 0.17, 0.06], r: [0.12, 0, -k * (0.42 + i * 0.2)], s: [1.02 - i * 0.12, 1 - i * 0.1, 1.05 - i * 0.12], tip: i % 2 ? '#e0384a' : '#ffe08c' }),
      part(torus(0.32, 0.035, 12).rotateX(Math.PI / 2), '#d09a34', { p: [k * (0.6 + i * 0.1) - k * 0.02, 0.31 - i * 0.17, 0.06], r: [0.12, 0, -k * (0.42 + i * 0.2)], s: [1.02 - i * 0.12, 1, 1.05 - i * 0.12], ...GOLD }),
    ]);
    return put(group(
      solid(part(sheet(edge, 14, 8), '#5a0820', { tip: '#d02a40', ao: 0.1, vary: 0.08 }), velvet()),
      solid(part(tube([[0, 0], [0, 0.5], [0, 1], [0.25, 1], [0.5, 1], [0.75, 1], [1, 1], [1, 0.5], [1, 0]].slice(1, 8).map(([u, v]) => edge(u, v)), 0.075, { steps: 22, sides: 7 }), '#b7a3b4', { tip: '#fffaf0', ao: 0 }), fur()),
      solid([part(shell, '#a8701c', { tip: '#ffe08c', ao: 0.1 }), ...[-1.35, 1.35, -0.55, 0.55].map(tasset), ...Array.from({ length: 8 }, (_, i) => beam(i)), part(torus(0.17, 0.05, 12), '#d09a34', { p: [0, 0.02, 0.47], ...GOLD })], gold({ metal: 0.7 })),
      solid(part(strap(0.37, 0.27, 0.13, { lip: 0.03 }), '#5e0a20', { p: [0, -0.51, 0], tip: '#c22a40' }), enamel()),
      solid(part(slab(both([[0.13, -0.09], [0.15, 0], [0.13, 0.09]]), 0.08, 0.03), '#b87a1e', { p: [0, -0.44, 0.31], ...GOLD }), gold()),
      solid([...shoulder(-1), ...shoulder(1)], gold({ metal: 0.7 })),
      solid(part(gem(0.15, 0.2, 8).rotateX(Math.PI / 2), '#e0203c', { p: [0, 0.02, 0.48] }), jewel({ inner: '#ff5a6a', innerPower: 1 })),
      solid(part(lathe([[0.2, 0.3], [0.28, 0.6]], 12), '#1f0a1c', { s: [1, 1, 0.8] }), leather()),
      solid(part(rough(tube([[0, 0.42, 0.42], [0.26, 0.52, 0.32], [0.4, 0.62, 0.04], [0.26, 0.68, -0.22], [0, 0.7, -0.3], [-0.26, 0.68, -0.22], [-0.4, 0.62, 0.04], [-0.26, 0.52, 0.32]], 0.135, { closed: true, steps: 24, sides: 8, squash: 1.0 }), 0.012, 7), '#a894ac', { tip: '#fffaf0', ao: 0.1 }), fur()),
      solid([[-0.3, 0.52, 0.42, -0.6], [0, 0.44, 0.56, 0], [0.3, 0.52, 0.42, 0.6]].map(([x, y, z, a]) => part(slab([[-0.045, 0.07], [0.045, 0.07], [0, -0.11]], 0.06, 0.012), '#2a1424', { p: [x, y, z], r: [0.1, a, 0], ao: 0 })), leather()),
    ), { r: [10, -20, 0] });
  },
  // Blunt leather, closed for work. The blade on its cuff leaves no doubt what kind of work.
  'ki.gloves': (s) => {
    s.look({ fill: 0.93 });
    const FAT = 1.42;
    const fist = hand('#7a1c30', { curl: [1.0, 1.04, 1.06, 1.08], thumb: 0, spread: 0.12, fat: FAT, cuff: 0.3, vary: 0.08 });
    const ring = (w, d, y) => oval(w, d, 12).map(([x, , z]) => [x, y, z]);
    // A gold plate on the first bone of every finger: what the others see last.
    const plates = fist.bones.filter(([name, joint]) => name !== 'thumb' && joint === 1).map(([, , m, l, w]) => part(slab([[-w * 0.85, 0.02], [w * 0.85, 0.02], [w * 0.7, l * 0.86], [0, l * 1.02], [-w * 0.7, l * 0.86]], 0.06, 0.02), '#a8701c', { ...GOLD, ao: 0 }).translate(0, 0, -w * 1.02).applyMatrix4(m));
    const axe = [[0.04, 0.15], [-0.12, 0.15], [-0.22, 0.46], [-0.4, 0.32], [-0.5, 0.06], [-0.48, -0.22], [-0.26, -0.5], [-0.14, -0.15], [0.04, -0.13]];
    const [bright, far, c] = [new THREE.Color('#ece6ee'), new THREE.Color('#6a5aa0'), new THREE.Color()];
    return put(group(
      solid(fist, leather({ rough: 0.5 })),
      solid(part(loft([ring(0.33, 0.27, -0.74), ring(0.29, 0.23, -0.5), ring(0.22, 0.18, -0.2), ring(0.2, 0.16, -0.06), ring(0.22, 0.17, 0.05)]), '#3a1028', { tip: '#a03a48', vary: 0.12 }), leather()),
      solid([
        part(strap(0.33, 0.27, 0.13, { flare: 0.96, lip: 0.035, n: 12 }), '#a8701c', { p: [0, -0.79, 0], ...GOLD }),
        part(strap(0.215, 0.175, 0.1, { lip: 0.035, n: 12 }), '#a8701c', { p: [0, -0.1, 0], ...GOLD }),
        ...plates,
        part(slab([[-0.12, 0.22], [0.02, 0.26], [0.02, -0.24], [-0.12, -0.18]], 0.26, 0.04), '#a8701c', { p: [-0.23, -0.42, 0.03], ...GOLD }),
        part(slab(both([[0, -0.17], [0.11, 0], [0, 0.17]]), 0.08, 0.025), '#d09a34', { p: [0.03, -0.42, 0.235], r: [0.16, 0, 0], ...GOLD }),
      ], gold()),
      solid(part(slab(axe, 0.11, 0.05), (x) => c.lerpColors(bright, far, THREE.MathUtils.smoothstep(x, -0.56, -0.34)), { p: [-0.26, -0.4, 0.05], r: [-0.25, 0.1, 0], s: 1.15, ao: 0 }), steel()),
    ), { r: [-6, 12, -20] });
  },
  // Shoes cut from a carpet nobody else may walk on. The toe rolls itself up again.
  'ki.boots': (s) => {
    s.look({ fill: 0.93 });
    /** A skin along a path in the plane of the shoe: [x, y, half width, half height]; +X is where the toe points. */
    const along = (path, n = 10) => loft(path.map(([x, y, w, h], i) => {
      const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const [dx, dy] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      return oval(w, h, n, 0.85).map(([u, , v]) => [x - dy * v, y + dx * v, u]);
    }));
    const upright = (rows, n = 10) => loft(rows.map(([y, x, w, d]) => oval(d, w, n, 0.85).map(([u, , v]) => [x + u, y, v])));
    const curl = Array.from({ length: 9 }, (_, i) => { const a = -1.4 + i * 0.66; const q = 0.3 - i * 0.023; return [0.56 + Math.cos(a) * q, 0.38 + Math.sin(a) * q, 0.16 - i * 0.007, 0.09 - i * 0.005]; });
    const foot = [[-0.42, 0.16, 0.1, 0.1], [-0.36, 0.17, 0.18, 0.17], [-0.1, 0.19, 0.2, 0.19], [0.12, 0.17, 0.235, 0.17], [0.32, 0.12, 0.225, 0.13], [0.47, 0.09, 0.19, 0.1], ...curl];
    const diamond = (k) => slab([[0, -k], [k * 0.8, 0], [0, k], [-k * 0.8, 0]], 0.05, 0.015);
    const shoe = () => group(
      solid([part(along(foot), '#6a0a1e', { tip: '#dc3246', vary: 0.08, ao: 0.15 }), part(upright([[0.12, -0.14, 0.17, 0.24], [0.34, -0.17, 0.175, 0.2], [0.62, -0.2, 0.19, 0.2], [0.98, -0.22, 0.235, 0.245]]), '#7c0f24', { tip: '#e0384a', vary: 0.08, ao: 0.2 })], velvet()),
      solid([
        part(loft([-0.02, 0.05].map((y) => [[-0.46, 0.09], [-0.36, 0.19], [-0.1, 0.2], [0.12, 0.25], [0.34, 0.23], [0.52, 0.17], [0.52, -0.17], [0.34, -0.23], [0.12, -0.25], [-0.1, -0.2], [-0.36, -0.19], [-0.46, -0.09]].map(([x, z]) => [x, y, z]))), '#8a5210', { tip: '#e0ac48' }),
        part(upright([[0.93, -0.22, 0.24, 0.25], [0.97, -0.22, 0.285, 0.295], [1.07, -0.225, 0.29, 0.3], [1.1, -0.225, 0.26, 0.27]]), '#a8701c', GOLD),
        // Fringe, coarse enough to be seen
        ...Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return part(taper(0.15, 0.04, 0.2, 0.05, 0.03), '#a8701c', { p: [-0.22 + Math.cos(a) * 0.275, 0.86, Math.sin(a) * 0.265], r: [0, Math.PI / 2 - a, 0], ...GOLD }); }),
        ...[-1, 1].flatMap((k) => [part(diamond(0.17), '#c98f2c', { p: [-0.18, 0.5, k * 0.2], ...GOLD, ao: 0 }), part(diamond(0.12), '#c98f2c', { p: [0.12, 0.2, k * 0.225], r: [k * -0.35, 0, 0], ...GOLD, ao: 0 })]),
        part(tube(curl.slice(0, 8).map(([x, y]) => [x, y, 0.155]), 0.034, { steps: 14, sides: 5 }), '#c98f2c', { ...GOLD, ao: 0 }),
        part(tube(curl.slice(0, 8).map(([x, y]) => [x, y, -0.155]), 0.034, { steps: 14, sides: 5 }), '#c98f2c', { ...GOLD, ao: 0 }),
      ], gold()),
      solid(part(lathe([[0, 0], [0.235, 0.001]], 10), '#1f0a1c', { p: [-0.225, 1.11, 0], ao: 0 }), leather()),
    );
    return put(group(put(shoe(), { p: [0.12, 0, 0.32], r: [0, 10, 0] }), put(shoe(), { p: [-0.3, 0, -0.34], r: [0, -8, 0] })), { r: [20, 214, 0] });
  },
  // A signet that has stamped nothing but mistakes.
  'ki.ring': (s) => {
    s.look({ fill: 0.9 });
    // The seal of a scribe who was past caring: the crown stands on its head and off its place, a corner is gone, wax still hangs over the rim.
    const flat = (g) => g.rotateX(-Math.PI / 2);
    const plate = (k) => [[-0.32, -0.5], [0.1, -0.5], [0.19, -0.36], [0.35, -0.31], [0.5, -0.14], [0.5, 0.32], [0.32, 0.5], [-0.32, 0.5], [-0.5, 0.32], [-0.5, -0.32]].map(([x, y]) => [x * k, y * k]);
    const crown = both([[0.3, -0.24], [0.33, -0.1], [0.42, 0.24], [0.2, 0.02], [0, 0.3]]);
    const UP = 0.7;
    s.lamp([-0.2, 1.4, 0.5], '#ffb050', 0.7, 0.9);
    const wax = { tip: '#ff5248', ao: 0, vary: 0.05 };
    return put(group(
      solid([
        part(tube(Array.from({ length: 16 }, (_, i) => { const a = Math.PI / 2 + (i / 16) * Math.PI * 2; return [Math.cos(a) * 0.52, Math.sin(a) * 0.54, 0]; }), (t) => 0.135 + 0.13 * Math.abs(t * 2 - 1) ** 3, { closed: true, steps: 32, sides: 8, squash: 1.25 }), '#8a5210', { ...GOLD, ao: 0.1 }),
        part(flat(slab(plate(1.16), 0.3, 0.07)), '#a8701c', { p: [0, UP, 0], ...GOLD, ao: 0 }),
      ], gold()),
      solid(part(flat(slab(plate(0.95), 0.08, 0.02)), '#4a0618', { p: [-0.02, UP + 0.13, -0.02], tip: '#7a0e26', ao: 0 }), enamel()),
      solid([
        part(flat(slab(crown.map(([x, y]) => [-x * 0.98, -y * 0.98]), 0.12, 0.035)), '#b8741a', { p: [0.1, UP + 0.18, -0.12], r: [0, 0.22, 0], tip: '#ffe48a', ao: 0 }),
        ...[[0.42, 0.24], [0, 0.33], [-0.42, 0.24]].map(([x, y]) => part(ico(0.075, 1), '#d89a30', { p: [0.1 + x * 0.98 * Math.cos(0.22) + y * 0.98 * Math.sin(0.22), UP + 0.2, -0.12 + y * 0.98 * Math.cos(0.22) - x * 0.98 * Math.sin(0.22)], tip: '#fff0b0', ao: 0 })),
      ], gold()),
      solid([
        part(rough(ico(0.2, 2), 0.02, 4), '#8a0c20', { p: [-0.32, UP + 0.13, 0.36], s: [1.1, 0.5, 0.95], ...wax }),
        part(tube([[-0.34, UP + 0.14, 0.38], [-0.38, UP + 0.1, 0.54], [-0.39, UP - 0.12, 0.6], [-0.38, UP - 0.34, 0.58]], (t) => 0.12 + 0.045 * t ** 2 - 0.09 * Math.max(0, t - 0.86) / 0.14, { steps: 14, sides: 9 }), '#8a0c20', wax),
      ], enamel()),
    ), { r: [56, -22, 14] });
  },
  // Eleven busts, ten smashed. This one was mended with gold.
  'ki.artifact': (s) => {
    s.look({ fill: 0.92 });
    const ring = (w, d, y, z = 0, q = 0.8) => oval(w, d, 12, q).map(([x, , v]) => [x, y, v + z]);
    const pale = { tip: '#f6ead8', vary: 0.05, ao: 0.1 };
    const H = 1.24;
    const up = (y) => 0.1 + (y - 0.1) * H;
    const skull = (rows) => loft(rows.map(([w, d, y, z, q]) => ring(w * H, d * H, up(y), z * H, q)));
    const on = ([x, y, z]) => [x * H, up(y), z * H];
    const marble = [
      part(loft([ring(0.14, 0.12, -0.56), ring(0.34, 0.22, -0.46), ring(0.64, 0.3, -0.24), ring(0.72, 0.3, -0.06), ring(0.6, 0.27, 0.05), ring(0.27, 0.2, 0.14), ring(0.2, 0.19, 0.24)]), '#8f7f98', pale),
      part(skull([[0.14, 0.14, 0.14, 0.06], [0.25, 0.25, 0.26, 0.03], [0.28, 0.29, 0.46, 0], [0.285, 0.3, 0.66, -0.01], [0.25, 0.26, 0.84, -0.02]]), '#a898ac', pale),
      // Hair to the shoulders, a beard that hides the collar
      part(skull([[0.29, 0.2, 0.82, -0.1], [0.35, 0.24, 0.6, -0.11], [0.38, 0.22, 0.32, -0.11], [0.33, 0.16, 0.1, -0.1], [0.24, 0.1, -0.04, -0.08]]), '#8a7a94', pale),
      part(skull([[0.2, 0.08, 0.36, 0.18], [0.24, 0.12, 0.26, 0.19], [0.2, 0.12, 0.1, 0.22], [0.1, 0.08, -0.06, 0.24]]), '#7a6a88', pale),
      ...[[-0.2, 0.3, 0.2, -0.13, -0.1], [0.2, 0.3, 0.2, 0.13, -0.1], [-0.1, 0.27, 0.29, -0.06, -0.2], [0.1, 0.27, 0.29, 0.06, -0.2], [0, 0.29, 0.33, 0, -0.28]].map(([x, y, z, u, v]) => part(tube([on([x, y, z]), on([x * 1.05, y * 0.4 + v * 0.6, z + 0.05]), on([u * 0.7, v, z + 0.01])], (t) => 0.1 - t * 0.07, { steps: 5, sides: 6 }), '#8a7a96', pale)),
      part(taper(0.055 * H, 0.14 * H, 0.25 * H, 0.05, 0.19), '#b7a8b4', { p: on([0, 0.5, 0.31]), ...pale }),
      ...[-1, 1].flatMap((k) => [
        part(slab([[0.02, -0.04], [0.24, 0.02], [0.25, 0.09], [0.03, 0.07]].map(([x, y]) => [x * k * H, y * H]), 0.17, 0.035), '#b7a8b4', { p: on([0, 0.59, 0.27]), r: [0, k * 0.35, 0], ...pale }),
        part(ico(0.06 * H, 1), '#cfc2c8', { p: on([k * 0.12, 0.535, 0.25]), s: [1.2, 0.62, 0.6], ...pale }),
        part(slab([[0, 0.06], [0.19, -0.03], [0.22, -0.13], [0.04, -0.05]].map(([x, y]) => [x * k * H, y * H]), 0.14, 0.035), '#b7a8b4', { p: on([0, 0.36, 0.32]), r: [0, k * 0.3, 0], ...pale }),
      ]),
      // Folds of a mantle, pinned at one shoulder
      ...[0, 1, 2].map((i) => part(tube([[-0.56 + i * 0.05, 0.02 - i * 0.03, 0.12 + i * 0.04], [-0.42 + i * 0.13, -0.2 - i * 0.01, 0.25], [-0.2 + i * 0.17, -0.36 - i * 0.01, 0.23 - i * 0.02]], (t) => 0.06 + 0.02 * Math.sin(t * 3), { steps: 6 }), '#8a7a96', pale)),
    ];
    // Three cracks filled with gold: the same stone between two planes, a hair thicker.
    const cracks = [[[0.86, 0.5, 0.12], 0.36], [[-0.6, 0.8, 0], 0.16], [[0.95, -0.3, 0], 0.2]];
    const W = 0.024;
    const seams = cracks.flatMap(([n, d], i) => {
      let g = cut(cut(marble, n, d - W), n.map((x) => -x), -d - W);
      if (i === 1) g = cut(g, cracks[0][0].map((x) => -x), -cracks[0][1]);
      if (i === 2) g = cut(g, cracks[1][0].map((x) => -x), -cracks[1][1]);
      return g.filter((x) => x.attributes.position.count);
    });
    for (const g of seams) { const c = g.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, 1, 0.62, 0.16); g.scale(1.022, 1.004, 1.03); }
    const spike = (i) => { const a = (i / 7) * Math.PI * 2; return part(slab([[-0.09, 0], [0.09, 0], [0.12, 0.14], [0, 0.3], [-0.12, 0.14]], 0.06, 0.02), '#a8701c', { p: [Math.sin(a) * 0.35, 1.0, Math.cos(a) * 0.36 - 0.02], s: 1.2, r: [0.14 * Math.cos(a), a, -0.14 * Math.sin(a)], ...GOLD }); };
    return put(group(
      solid(marble, stone({ tint: 0.14, bump: 0.35, inner: '#ffb08a', innerPower: 0.12, rough: 0.6 })),
      solid(seams, gold({ inner: '#ffc040', innerPower: 2.2 })),
      solid([part(lathe([[0.35, 0.86], [0.41, 0.88], [0.41, 1.02], [0.35, 1.04]], 14), '#a8701c', { s: [1, 1, 1.03], ...GOLD }), ...Array.from({ length: 7 }, (_, i) => spike(i)), part(lathe([[0.17, -0.6], [0.23, -0.56], [0.17, -0.52]], 10), '#d09a34', GOLD), part(lathe([[0.42, -0.86], [0.46, -0.81], [0.42, -0.76]], 8), '#c98f2c', GOLD)], gold()),
      solid(part(gem(0.07, 0.1, 6).rotateX(Math.PI / 2), '#e0203c', { p: [0, 0.95, 0.42], s: 1.3 }), jewel()),
      solid(part(lathe([[0.39, -0.78], [0.36, -0.72], [0.22, -0.68], [0.17, -0.6]], 8), '#5e0a20', { tip: '#c22a40' }), stone({ rough: 0.5, tint: 0.3 })),
    ), { r: [4, -26, 0] });
  },
  'ki.necklace': (s) => {
    s.look({ fill: 0.94 });
    // Plates hang on a curve as they would on a chest, the largest next to the medal.
    const curve = new THREE.CatmullRomCurve3([[-0.42, 0.98, -0.3], [-0.72, 0.62, -0.12], [-0.66, 0.16, 0.05], [-0.34, -0.2, 0.14], [0, -0.32, 0.16], [0.34, -0.2, 0.14], [0.66, 0.16, 0.05], [0.72, 0.62, -0.12], [0.42, 0.98, -0.3]].map((p) => new THREE.Vector3(...p)));
    const seats = Array.from({ length: 10 }, (_, i) => {
      const t = (i + 0.5) / 10;
      const [p, d] = [curve.getPointAt(t), curve.getTangentAt(t)];
      return { p: p.toArray(), turn: Math.atan2(d.y, d.x), k: 0.72 + 0.42 * (1 - Math.abs(t * 2 - 1)), red: i % 2 === (i < 5 ? 0 : 1), side: p.x };
    }).filter((x) => Math.abs(x.side) > 0.2);
    const link = (h) => [[-0.13, h * 0.5], [-0.05, h], [0.05, h], [0.13, h * 0.5], [0.13, -h * 0.5], [0.05, -h], [-0.05, -h], [-0.13, -h * 0.5]];
    const at = (x, z = 0) => ({ p: [x.p[0], x.p[1], x.p[2] + z], r: [0, x.side * 0.4, x.turn], s: x.k });
    const joints = Array.from({ length: 9 }, (_, i) => curve.getPointAt((i + 1) / 10)).filter((p) => Math.abs(p.x) > 0.1);
    const crown = [[-0.2, -0.13], [0.2, -0.13], [0.25, 0.12], [0.11, 0.0], [0, 0.18], [-0.11, 0.0], [-0.25, 0.12]];
    const medal = { p: [0, -0.62, 0.2] };
    return put(group(
      solid([
        ...seats.map((x) => part(slab(link(0.15), 0.1, 0.03), '#a8701c', { ...at(x), ...GOLD })),
        ...joints.map((p) => part(torus(0.07, 0.028, 8), '#c98f2c', { p: p.toArray(), r: [0.3, 0.9, 0], ...GOLD })),
        part(cyl(0.47, 0.47, 0.12, 12).rotateX(Math.PI / 2), '#9a6014', { ...medal, tip: '#f2c25a' }),
        part(torus(0.43, 0.065, 12), '#b87a1e', { p: [0, -0.62, 0.25], ...GOLD }),
        ...Array.from({ length: 6 }, (_, i) => part(octa(0.1), '#d09a34', { p: [Math.sin(i * 1.047) * 0.5, -0.62 + Math.cos(i * 1.047) * 0.5, 0.2], ...GOLD })),
        part(slab(crown, 0.1, 0.03), '#c98f2c', { p: [0, -0.61, 0.31], s: 1.02, ...GOLD }),
        part(lathe([[0.06, 0], [0.09, 0.05], [0.06, 0.12]], 8), '#d09a34', { p: [0, -0.2, 0.2] }),
      ], gold()),
      solid([
        ...seats.filter((x) => x.red).map((x) => part(slab(link(0.1).map(([a, b]) => [a * 0.66, b]), 0.05, 0.015), '#7c0f24', { ...at(x, 0.05), tip: '#d8384a' })),
        part(cyl(0.38, 0.38, 0.05, 12).rotateX(Math.PI / 2), '#5e0a20', { p: [0, -0.62, 0.26], tip: '#c22a40' }),
      ], enamel()),
      solid(part(gem(0.07, 0.1, 6).rotateX(Math.PI / 2), '#ffd45a', { p: [0, -0.64, 0.38] }), jewel()),
    ), { r: [4, -16, 0] });
  },
};
