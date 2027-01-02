import * as THREE from 'three';
import { INLAY, PAVING, Prop, Site, arch, banner, brazier, column, mix, shade } from './arenaKit.js';
import { bridgeDeck, entranceSeal, landscape, realms } from './expeditionArt.js';
import { box, cyl, octa, torus } from './kit.js';
import { STAIR } from './stair.js';
import { WAY, regionOf } from '@ascension/shared';
import { wildlands } from './wildlands.js';
import { masonryFor } from './floorStyle.js';
import { weatherStone } from './vaultMaterials.js';
import { buildAtlas } from './atlasLandscape.js';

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
export function buildLab(lab, floorId, look, signs, taken, saver = false) {
  if (lab.atlas) return buildAtlas(lab, floorId, look, regionOf(floorId).id, buildStair, saver);
  const s = new Site(floorId + 500);
  const all = [...new Set([...lab.legs.flat(), ...lab.stops.flat().flatMap((r) => [r.cell, ...r.in, ...r.out])])];
  const rooms = all.filter(c => c.k !== 'lane');
  const region = regionOf(floorId).id;
  const realm = masonryFor(floorId,look,realms[region]);
  look = realm;
  const rock = (x, z, but) => { let d = 99; for (const c of all) if (c !== but) d = Math.min(d, off(c, x, z)); return d; };
  // The backdrop covers the entire walk, including the longest daily route.
  const [x0, x1] = [Math.min(...all.map((c) => Math.min(c.ax, c.bx) - c.r)) - 1, Math.max(...all.map((c) => Math.max(c.ax, c.bx) + c.r)) + 1];
  const [z0, z1] = [lab.stair.az - lab.stair.r - 1, WAY.z + 1];
  const vigil = floorId === 100;
  if (!vigil) all.filter(c => c.k === 'lane').forEach((c, i) => bridgeDeck(s, c, look, region, i));
  for (const r of rooms) {
    const from = s.ground.pos.length;
    const half = Math.abs(r.bx - r.ax) / 2;
    const pattern = r.k === 'room' ? (half && look.bed === 'rings' ? 'herring' : look.bed) : r === lab.start ? look.bed : 'rings';
    s.pave(PAVING[pattern](s.rand, {}), { tint: (x, z, i) => (i % 5 ? look.stone : mix(look.stone, look.accent, .45)), r: r.r });
    if (r === lab.start || r.k === 'stair') {
      entranceSeal(s, floorId, r.r);
    } else if (r.k === 'hall') {
      s.inlay(INLAY.compass(s, 6, r.r - 1.65), { tint: realm.trim, missing: 0 });
    } else if (r.k === 'room') {
      const motif = ['star', 'rings', 'rose'][(floorId + rooms.indexOf(r)) % 3];
      const design = motif === 'rings' ? INLAY.rings(s, [r.r - 1.5, r.r - 1.1])
        : motif === 'rose' ? INLAY.rose(s, 6, r.r - 1.2) : INLAY.star(s, 7, 2, r.r - 1.25);
      s.inlay(design, { tint: mix(look.stone, realm.trim, .58), strength: .85, width: .74 });
    }
    // Stretch only the middle of long galleries, preserving their round ends.
    const p = s.ground.pos;
    for (let i = from; i < p.length; i += 3) {
      p[i] += (r.ax + r.bx) / 2 + half * THREE.MathUtils.clamp(p[i] / (r.r * .45), -1, 1);
      p[i + 2] += r.az;
    }
  }
  // Low rails reveal the chasm and the next island. Only enclosed chambers
  // get tall buttresses, with clearance for the camera on the near edge.
  let stone = 0;
  const block = (c, x, z, ry) => {
    const rot = [0, ry, 0];
    const bridge = c.k === 'lane' || c.k === 'hall';
    const pier = ++stone % 4 === 0;
    s.all.add(box(1.34, 2.84, .82), shade(look.wall, .58), { p: [x, -1.4, z], r: rot, ao: .56 });
    if (bridge) {
      s.all.add(box(1.32, .28, .84), look.wall, { p: [x, .135, z], r: rot });
      s.all.add(box(1.32, .085, .7), mix(look.accent, realm.trim, .51), { p: [x, .315, z], r: rot });
      if (pier) {
        s.all.add(box(.62, 1.25, .88), look.wall, { p: [x, .22, z], r: rot });
        s.all.add(box(.7, .12, .94), realm.trim, { p: [x, .875, z], r: rot });
        s.all.lit(octa(.18), realm.lamp, 1.32, { p: [x, 1.06, z], s: [1, 1.4, 1] });
      }
      return;
    }
    let deep = 0.4;
    while (deep < 5 && rock(x, z - deep) > 0) deep += .3;
    const courses = Math.max(1, Math.floor((deep - .3) * (pier ? 1 : .6)));
    for (let i = 0; i < courses; i++) s.all.add(box(1.28, .58, pier ? 1.02 : .82), shade(look.wall, s.range(.88, 1.16)), { p: [x, i * .6 + .3, z], r: rot, ao: .3 });
    s.all.add(box(1.35, .14, pier ? 1.15 : .9), pier ? realm.trim : look.stone, { p: [x, courses * .6, z], r: rot });
    if (pier && courses >= 3) s.all.lit(octa(.25), realm.lamp, 1.44, { p: [x, courses * .6 + .4, z], s: [1, 2, 1] });
  };
  const open = (x, z) => Math.abs(x - lab.stair.ax) < 2.6 && z < lab.stair.az - lab.stair.r + 1.2;
  const put = (c, x, z, ry) => { if (rock(x, z, c) > .25 && !open(x, z)) block(c, x, z, ry); };
  if (!vigil) for (const c of all) {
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
  for (const m of lab.marks) {
    if (m.bay != null) continue; // Memorials have their own interactive props.
    s.put(new Prop().add(cyl(.6, .8, 1.2, 6), look.wall, { p: [0, .6, 0] })
      .add(cyl(.4, .5, 1.2, 6), look.accent, { p: [0, 1.7, 0] })
      .lit(cyl(.05, .3, .7, 5), realm.lamp, 1.8, { p: [0, 2.7, 0] }), { at: [m.x, 0, m.z] });
  }
  buildStair(s, lab.stair, look, realm);
  const features = landscape(s, region, look, lab, rock, x0, x1, z0, z1);
  const follow = vigil && wildlands(s, lab, floorId, region, rock, [x0,x1,z0,z1], features, saver);
  return { site: s.finish(weatherStone), gates, follow };
}

/** A gold-edged runner leads through a sunlit arch. The stair and the climb use the same measurements. */
function buildStair(s, t, look, realm) {
  const { n, rise, run } = STAIR;
  const x = t.ax, z = t.az - t.r;
  const top = n * rise, door = z - n * run - 0.8;
  const gold = realm.lamp;
  const trim = mix(look.accent, gold, 0.45);
  for (let i = 0; i < n; i++) {
    const y = (i + 1) * rise;
    const at = z - (i + 0.5) * run;
    s.all.add(box(5.5, y + 0.5, run + 0.01), shade(look.stone, 0.82), { p: [x, (y - 0.5) / 2, at], ao: 0.3 });
    s.all.add(box(5.45, 0.09, run + 0.08), look.accent, { p: [x, y - 0.045, at] });
    s.all.add(box(3.55, rise + 0.04, run + 0.1), realm.cloth, { p: [x, y - rise / 2, at], ao: 0.1 });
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
    s.put(banner(s, { w: 1.8, h: 5.2, tint: realm.cloth, emblem: gold, bar: trim }), { at: [bx, 6.6, door - 0.55] });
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
