/** What only the bard wears: a cape over one shoulder, a hat with a turned-up brim, a plume. */
import * as THREE from 'three';
import { attach, joint, part, plate } from './kit.js';

/** Short cape over the left shoulder: its hem falls from the right hip to the left knee. Lined, so it flashes when it swings. */
export function halfCape(chest, color, lining, solid) {
  const rows = [[[-0.19, 0.03], [0.22, 0]], [[-0.23, -0.24], [0.28, -0.26]], [[-0.17, -0.44], [0.31, -0.54]], [[0.06, -0.58], [0.31, -0.9]]];
  const root = joint(chest, 0.03, 0.47, -0.17);
  root.rotation.y = 0.22;
  const segs = [];
  let parent = root;
  let drop = 0;
  for (let i = 0; i < 3; i++) {
    const [[a, b], [d, c]] = [rows[i], rows[i + 1]].map((row) => row.map(([x, y]) => [x, y - drop]));
    attach(parent, [part(plate([a, d, c, b], 0.02), color, { p: [0, 0, -0.008], vary: 0.06, ao: 0.12 }), part(plate([a, d, c, b], 0.016), lining, { p: [0, 0, 0.012], vary: 0.04 })], solid);
    segs.push(parent);
    const next = -0.25 - i * 0.24;
    parent = joint(parent, 0, next - drop, 0);
    drop = next;
  }
  return segs;
}

/** Hat brim as a bent ring: lift(angle) is how far the edge rises, angle 0 in front and PI / 2 on the left. */
export function brim(n, inner, outer, lift, thick = 0.025) {
  const at = (i, r, dy) => {
    const a = (i / n) * Math.PI * 2;
    const l = r === outer ? lift(a) : 0;
    return [Math.sin(a) * (r - Math.max(0, l) * 0.55), l + dy, Math.cos(a) * (r - Math.max(0, l) * 0.55)];
  };
  const v = [];
  const quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...c, ...b, ...d);
  for (let i = 0; i < n; i++) {
    quad(at(i, inner, thick), at(i, outer, thick), at(i + 1, inner, thick), at(i + 1, outer, thick));
    quad(at(i + 1, inner, 0), at(i + 1, outer, 0), at(i, inner, 0), at(i, outer, 0));
    quad(at(i, outer, thick), at(i, outer, 0), at(i + 1, outer, thick), at(i + 1, outer, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}

/** A long plume, bending over backwards from its quill: two rows of barbs folded like a roof. Returns the joints that sway. */
export function plume(parent, solid, { p, turn, k = 1, from = '#fff3da', to = '#e8684a' }) {
  const a = new THREE.Color(from);
  const b = new THREE.Color(to);
  const tint = new THREE.Color();
  const widths = [0.05, 0.1, 0.13, 0.14, 0.12, 0.07, 0.01];
  const h = 0.13 * k;
  const segs = [];
  let g = joint(parent, ...p);
  g.rotation.order = 'YXZ';
  g.rotation.y = turn;
  for (let i = 0; i < 3; i++) {
    attach(g, [0, 1].flatMap((n) => {
      const at = i * 2 + n;
      const [w0, w1] = [widths[at] * k, widths[at + 1] * k];
      const c = `#${tint.copy(a).lerp(b, (at / 5) ** 2).getHexString()}`;
      return [-1, 1].map((s) => part(plate([[0, -0.01], [s * w0 * 0.75, -h * 0.05], [s * w1 * 1.1, h * 0.75], [s * w1 * 0.7, h * 1.02], [0, h * 1.05]], 0.018), c, { p: [0, n * h, 0], r: [0, s * 0.5, 0], ao: 0.14, vary: 0.05 }));
    }), solid);
    segs.push(g);
    g = joint(g, 0, h * 2, 0);
  }
  return segs;
}
