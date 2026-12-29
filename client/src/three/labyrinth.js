import * as THREE from 'three';
import { PAVING, Prop, Site, arch, banner, brazier, column, mix, shade } from './arenaKit.js';
import { box, cyl, octa, torus } from './kit.js';
import { STAIR } from './stair.js';
import { WAY } from '@ascension/shared';

export const LOOKS = {
  entrance: { stone: '#7a7280', accent: '#978a92', wall: '#5c5566', bed: 'courses', deep: '#171127' },
  forest: { stone: '#76805f', accent: '#a3a97c', wall: '#4d5a42', bed: 'hex', deep: '#10190f' },
  wastes: { stone: '#b7806d', accent: '#eec09d', wall: '#814d44', bed: 'hex', deep: '#241310' },
  frost: { stone: '#98b3c9', accent: '#d9fbff', wall: '#637a93', bed: 'hex', deep: '#10172d' },
  celestial: { stone: '#a5a1af', accent: '#f6d884', wall: '#696580', bed: 'rings', deep: '#171b39' },
  kings: { stone: '#8e7466', accent: '#dab676', wall: '#704b49', bed: 'courses', deep: '#1d0f19' },
  unknown: { stone: '#726494', accent: '#b2a7ed', wall: '#4b436b', bed: 'rings', deep: '#120c25' },
  abyss: { stone: '#5a7380', accent: '#8fb0ad', wall: '#3f5563', bed: 'rings', deep: '#0c1a2a' },
};
const off = (c, x, z) => { const [dx, dz] = [c.bx - c.ax, c.bz - c.az]; const l = dx * dx + dz * dz; const t = l ? Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / l)) : 0; return Math.sqrt((x - c.ax - dx * t) ** 2 + (z - c.az - dz * t) ** 2) - c.r; };
export function buildLab(lab, floorId, look, signs, taken) {
  const s = new Site(floorId + 500);
  const all = [...new Set([...lab.legs.flat(), ...lab.stops.flat().flatMap((r) => [r.cell, ...r.in, ...r.out])])];
  const rooms = all.filter((c) => c.k === 'room' || c.k === 'stair' || c.k === 'nook');
  const rock = (x, z, but) => { let d = 99; for (const c of all) if (c !== but) d = Math.min(d, off(c, x, z)); return d; };
  const shift = (from, x, z) => { const p = s.ground.pos; for (let i = from; i < p.length; i += 3) { p[i] += x; p[i + 2] += z; } };
  // One bed of flagstones under all passages and halls; its ragged rim lies under the walls.
  const [x0, x1] = [Math.min(...all.map((c) => Math.min(c.ax, c.bx) - c.r)) - 1, Math.max(...all.map((c) => Math.max(c.ax, c.bx) + c.r)) + 1];
  const [z0, z1] = [lab.stair.az - lab.stair.r - 1, WAY.z + 1];
  for (let z = z0; z < z1; z += 1.06) for (let x = x0 + s.rand(); x < x1;) {
    const w = s.range(1.1, 2.1);
    const d = rock(x + w / 2, z + 0.5);
    if (d < 0.55 && !rooms.some((r) => off(r, x + w / 2, z + 0.5) < -0.2)) {
      const k = s.range(0.68, 0.92);
      const y = -0.01 - s.rand() * 0.02;
      s.ground.face([[x + 0.03, z + 0.03], [x + w - 0.03, z + 0.03], [x + w - 0.03, z + 1.03], [x + 0.03, z + 1.03]], y, () => shade(look.stone, k));
      s.ground.face([[x, z], [x + w, z], [x + w, z + 1.06], [x, z + 1.06]], -0.09, () => shade(look.stone, 0.3));
    }
    x += w;
  }
  for (const r of rooms) for (const [cx, cz] of r.ax === r.bx ? [[r.ax, r.az]] : [[(r.ax + r.bx) / 2, (r.az + r.bz) / 2]]) {
    const from = s.ground.pos.length;
    const R = r.r + Math.abs(r.bx - r.ax) / 2;
    s.pave(PAVING[r.k === 'stair' ? 'rings' : r.ax === r.bx ? look.bed : 'courses'](s.rand, {}), { tint: (x, z, i) => (i % 5 ? look.stone : mix(look.stone, look.accent, 0.4)), r: R, skip: 0 });
    shift(from, cx, cz);
  }
  // A wall is as high as the rock behind it is deep, divided by 1.6: so none ever hides the ground behind it.
  const block = (x, z, ry) => {
    let deep = 0.4;
    while (deep < 5 && rock(x, z - deep) > 0) deep += 0.3;
    const top = Math.max(0.6, Math.min(3, (deep - 0.4) / 1.6)) * s.range(0.88, 1.08);
    for (let y = 0; y < top; y += 0.62) s.all.add(box(1.28, Math.min(0.6, top - y + 0.12), 0.85 * s.range(0.9, 1.1)), shade(look.wall, s.range(0.8, 1.15)), { p: [x, y + 0.3, z], r: [0, ry + s.range(-0.04, 0.04), 0], ao: 0.3 });
    s.all.add(box(1.34, 3, 0.8), shade(look.wall, 0.5), { p: [x, -1.52, z], r: [0, ry, 0], ao: 0.6 });
  };
  const open = (x, z) => Math.abs(x - lab.stair.ax) < 2.6 && z < lab.stair.az - lab.stair.r + 1.2;
  const put = (c, x, z, ry) => { if (rock(x, z, c) > 0.25 && !open(x, z)) block(x, z, ry); };
  for (const c of all) {
    const long = Math.sqrt((c.bx - c.ax) ** 2 + (c.bz - c.az) ** 2);
    const R = c.r + 0.5;
    const [ux, uz] = long ? [(c.bx - c.ax) / long, (c.bz - c.az) / long] : [0, 1];
    for (let u = 0.6; u < long; u += 1.3) for (const v of [-R, R]) put(c, c.ax + ux * u - uz * v, c.az + uz * u + ux * v, Math.atan2(-uz, ux));
    const n = Math.round((Math.PI * 2 * R) / 1.3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const [dx, dz] = [Math.sin(a), Math.cos(a)];
      const first = dx * ux + dz * uz < 0 || !long;
      put(c, (first ? c.ax : c.bx) + dx * R, (first ? c.az : c.bz) + dz * R, a);
    }
  }
  // The side passage ends in a recessed chamber overlooking the shaft.
  for (const { x, z } of lab.jars) {
    for (const sign of [-1, 1]) s.put(brazier(s, { size: .7 }), { at: [x + sign * 2.35, 0, z - 2.9] });
    s.put(arch(s, { w: 3.6, h: 2.75, depth: .7, pier: .6, tint: look.wall, trim: look.accent }), { at: [x, 0, z - 3.5] });
  }
  // A pair of warm lights frame the entrance and the stair.
  for (const t of [lab.start, lab.stair]) for (const side of [-1, 1]) {
    s.put(brazier(s, { size: 1 }), { at: [t.ax + side * t.r * 0.64, 0, t.az - t.r * 0.64] });
  }
  // Gates and what hangs over them.
  const gates = [];
  const SIGNS = { heart: '#ff7d8a', purse: '#ffd36a', swords: '#ffb0a0' };
  lab.stops.forEach((pair, i) => pair.forEach((room, k) => room.gates.forEach((g, end) => {
    const [ux, uz] = [Math.sin(g.yaw), Math.cos(g.yaw)];
    const ry = g.yaw + Math.PI;
    const s0 = end ? 0.3 : -0.3;
    const at = [g.x + ux * s0, 0, g.z + uz * s0];
    // The gate one comes in by lies between the room and the camera: posts and low bars. Only the gate on, up the screen, has an arch.
    if (end) s.put(arch(s, { w: 4.4, h: 3, depth: 0.9, pier: 0.8, tint: look.wall, trim: look.accent }), { at, ry });
    else for (const v of [-1, 1]) s.put(new Prop().add(box(0.75, 1.5, 0.75), look.wall, { p: [0, 0.75, 0] }).add(box(0.95, 0.25, 0.95), look.accent, { p: [0, 1.6, 0] }), { at: [at[0] - uz * v * 2.45, 0, at[2] + ux * v * 2.45] });
    const tall = end ? 2.5 : 1;
    const bars = new Prop();
    for (let v = -1.8; v <= 1.81; v += 0.45) bars.add(box(0.13, tall, 0.13), '#3c3a4e', { p: [v, tall / 2, 0] });
    bars.lit(box(4, 0.09, 0.09), '#ff5a4a', 1.5, { p: [0, 0.95, 0.1] });
    const gate = { stop: i, room: k, end, shut: false };
    s.mover(bars, { at, ry }, (o) => (o.visible = gate.shut));
    gates.push(gate);
    if (!end) {
      const kind = signs[i]?.[k];
      const p = new Prop();
      if (kind === 'crown') {
        for (const x of [-0.46, 0, 0.46]) p.lit(cyl(0, 0.24, 0.82, 4), '#ffc051', 1.3, { p: [x, 0.22, 0] });
        p.lit(box(1.4, 0.27, 0.2), '#ffe597', 1.3, { p: [0, -0.24, 0] });
      } else if (kind === 'purse') for (const [x, y] of [[-0.35, 0], [0.35, 0], [0, 0.45]]) p.lit(cyl(0.34, 0.34, 0.12, 12), SIGNS.purse, 1.3, { p: [x, y, 0], r: [Math.PI / 2, 0, 0] });
      else if (kind === 'heart') { for (const x of [-0.27, 0.27]) p.lit(box(0.55, 0.85, 0.16), SIGNS.heart, 1.2, { p: [x, 0.1, 0], r: [0, 0, x * 2.7] }); } else for (const r of [-0.7, 0.7]) p.lit(box(0.16, 1.4, 0.1), SIGNS.swords, 0.9, { p: [0, 0.15, 0], r: [0, 0, r] });
      if (room.sign) {
        s.put(new Prop().add(box(1.9, 1.7, 0.16), shade(look.wall, 0.55), { p: [0, 0, 0] }), { at: [room.sign.x, 1.35, room.sign.z + 0.12] });
        s.put(p, { at: [room.sign.x, 1.25, room.sign.z + 0.35] });
      }
    }
    for (const v of [-1, 1]) s.put(brazier(s, { size: 0.7 }), { at: [g.x - ux * 1.3 - uz * v * 1.75, 0, g.z - uz * 1.3 + ux * v * 1.75] });
  })));
  lab.jars.forEach((j, i) => s.mover(new Prop().add(cyl(0.42, 0.3, 0.9, 8), '#b98a5a', { p: [0, 0.5, 0] }).add(cyl(0.26, 0.4, 0.28, 8), '#d9ab74', { p: [0, 1.06, 0] }).lit(cyl(0.2, 0.2, 0.06, 8), '#7ff0e0', 2, { p: [0, 1.22, 0] }), { at: [j.x, 0, j.z], k: 1.3 }, (o) => { o.visible = !taken.includes(i); }));
  // Landmarks stand on the rock, where one looks but never walks.
  for (const m of lab.marks) s.put(new Prop().add(cyl(0.6, 0.8, 1.2, 6), look.wall, { p: [0, 0.6, 0] }).add(cyl(0.4, 0.5, 1.2, 6), look.accent, { p: [0, 1.7, 0] }).lit(cyl(0.05, 0.3, 0.7, 5), '#8fd0ff', 1.8, { p: [0, 2.7, 0] }), { at: [m.x, 0, m.z] });
  buildStair(s, lab.stair, look);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(200, 300).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: look.deep, roughness: 1 }));
  deep.position.set(0, -2.6, -140);
  s.add(deep);
  return { site: s.finish(), gates };
}

/** A gold-edged runner leads through a sunlit arch. The stair and the climb use the same measurements. */
function buildStair(s, t, look) {
  const { n, rise, run } = STAIR;
  const x = t.ax, z = t.az - t.r;
  const top = n * rise, door = z - n * run - 0.8;
  const gold = '#ffbd60';
  const trim = mix(look.accent, gold, 0.45);
  for (let i = 0; i < n; i++) {
    const y = (i + 1) * rise;
    const at = z - (i + 0.5) * run;
    s.all.add(box(5.5, y + 0.5, run + 0.01), shade(look.stone, 0.82), { p: [x, (y - 0.5) / 2, at], ao: 0.3 });
    s.all.add(box(5.45, 0.09, run + 0.08), look.accent, { p: [x, y - 0.045, at] });
    s.all.add(box(3.55, rise + 0.04, run + 0.1), '#9d3548', { p: [x, y - rise / 2, at], ao: 0.1 });
    for (const side of [-1, 1]) {
      s.all.lit(box(0.062, rise + 0.05, run + 0.115), gold, 0.85, { p: [x + side * 1.61, y - rise / 2, at] });
      s.all.add(box(0.64, 0.52, run - 0.015), look.wall, { p: [x + side * 2.52, y + 0.16, at] });
      s.all.add(box(0.68, 0.09, run - 0.012), trim, { p: [x + side * 2.52, y + 0.46, at] });
      if (i === 0 || i === n - 2) s.put(brazier(s, { h: 0.65, size: 0.88 }), { at: [x + side * 2.52, y + 0.51, at] });
    }
  }
  // Frame the landing even when the camera comes down behind the party.
  s.all.add(box(32, 14, 1), shade(look.wall, 0.46), { p: [x, 3.5, door - 1.6] });
  for (const side of [-1, 1]) {
    const bx = x + side * 4.7;
    s.put(banner(s, { w: 1.8, h: 5.2, tint: '#922f47', emblem: gold, bar: trim }), { at: [bx, 6.6, door - 0.55] });
    s.put(column(s, { h: 8, r: 0.72, tint: look.wall, band: trim }), { at: [x + side * 6.6, 0, door] });
    s.all.add(box(3.1, 0.35, 1.1), look.wall, { p: [bx, 0.1, door - 0.5] });
  }
  s.motes({ count: 65, area: [3.1, 2.9, 2.6], center: [x, 3.8, door + 2.8], color: ['#ffe08a', '#ffd9af'], size: 0.11, power: 1.65, rise: 0.72, blink: 2 });
  s.all.add(box(7.1, top + 0.5, 2.6), look.wall, { p: [x, (top - 0.5) / 2, door - 0.5] });
  s.put(arch(s, { w: 4.6, h: 3.5, depth: 1.25, pier: 1, tint: look.wall, trim }), { at: [x, top, door] });
  for (const side of [-1, 1]) {
    s.all.lit(box(0.09, 3.75, 0.09), gold, 2, { p: [x + side * 2.31, top + 1.875, door + 0.65] });
    s.all.lit(octa(0.28), gold, 1.4, { p: [x + side * 2.8, top + 2.2, door + 0.68], s: [1, 2.2, 1] });
  }
  s.all.lit(torus(2.31, 0.055, 20, Math.PI), gold, 2, { p: [x, top + 3.75, door + 0.65] });
  s.all.lit(box(4.75, 3.85, 0.08), '#ffb975', 1.12, { p: [x, top + 1.9, door] });
  s.all.lit(cyl(2.39, 2.39, 0.08, 24), '#ffb975', 1.12, { p: [x, top + 3.75, door - 0.01], r: [Math.PI / 2, 0, 0] });
  s.all.lit(torus(1.08, 0.052, 4), '#fff4cd', 1.65, { p: [x, top + 3.3, door + 0.06], s: [1, 1.42, 1] });
  s.all.lit(octa(0.45), '#fff4cd', 2, { p: [x, top + 3.3, door + 0.08], s: [1, 1.9, 0.5] });
}
