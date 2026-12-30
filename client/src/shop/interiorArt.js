/**
 * Lastlight's cutaway shops. All the fixed carpentry and stock share one solid
 * mesh, one emissive mesh and a floor. The open apron faces the camera (+Z).
 */
import * as THREE from 'three';
import { Prop, Site, color, shade } from '../three/arenaKit.js';
import { box, cyl, octa, taper } from '../three/kit.js';
import { motes } from '../three/sky.js';
import { BRASS, DARK, IRON, WOOD, beam, lantern, pane, symbol } from '../three/townKit.js';
import { furnish } from './shopStock.js';

const rooms = {
  market: { emblem: 'scales', floor: '#986650', wall: '#b28062', cloth: '#197a77', glass: '#ffc77d', accent: '#ffba56' },
  forge: { emblem: 'anvil', floor: '#676376', wall: '#66576a', cloth: '#942e31', glass: '#ff7045', accent: '#ff4e16' },
  still: { emblem: 'flask', floor: '#68566b', wall: '#695779', cloth: '#583689', glass: '#7dcced', accent: '#30ffd5' },
};
const sides = [-1, 1];
const gold = '#f0bc68';

function flooring(s, room, stone) {
  const floor = s.ground;
  const rect = (x, z, w, d, y, tint) => floor.face([[x - w, z - d], [x + w, z - d], [x + w, z + d], [x - w, z + d]], y, tint);
  // A floor of staggered planks or stone flags, shaded under the furniture.
  rect(0, 0, 6.6, 5.56, -0.04, () => color('#261b28'));
  const dz = 11 / (stone ? 13 : 22);
  for (let row = 0; row * dz < 10.99; row++) {
    const z = -5.5 + (row + 0.5) * dz;
    let start = -6.5;
    while (start < 6.5) {
      let end = start + (stone ? s.range(1.05, 1.65) : s.range(1.7, 3.3));
      if (end > 6.1) end = 6.5;
      const tint = shade(room.floor, s.range(0.78, 1.08));
      const joint = stone ? 0.018 : 0.009;
      rect((start + end) / 2, z, (end - start) / 2 - joint, dz / 2 - joint, 0, (x, v) => {
        const edge = Math.max(0, Math.abs(x) - 3.8, -v - 3.2, v - 3.5);
        return shade(tint, (0.95 + s.stain(x, v) * 0.16) / (1 + edge * edge * 0.65));
      });
      start = end;
    }
  }
  // Woven runner. The central pattern stays quiet underneath the two actors.
  const dye = (tint) => () => color(tint);
  const diamond = (x, z, w, d, y, tint) => floor.face([[x, z - d], [x + w, z], [x, z + d], [x - w, z]], y, dye(tint));
  rect(0, 2, 1.37, 3.5, 0.004, dye(shade(room.cloth, 0.45)));
  rect(0, 2, 1.25, 3.5, 0.008, dye(room.cloth));
  for (const sign of sides) {
    for (const [x, w] of [[1.32, 0.022], [1.09, 0.015], [1.02, 0.009]]) rect(sign * x, 2, w, 3.5, 0.012, dye('#dcab62'));
    for (let i = 0; i < 16; i++) diamond(sign * 1.2, i * 0.4 - 0.6, 0.067, 0.106, 0.013, '#dfb065');
    for (let i = 0; i < 19; i++) rect(sign * 1.4, i * 0.33 - 0.55, 0.045, 0.07, 0.006, dye(shade(room.cloth, 0.72)));
  }
  for (const z of [0.47, 1.88, 3.62, 5.05]) {
    const exit = z === 3.62;
    diamond(0, z, 0.94, 0.68, 0.012, exit ? gold : shade(room.cloth, 1.55));
    diamond(0, z, 0.85, 0.61, 0.016, shade(room.cloth, exit ? 0.42 : 1.05));
    if (!exit) diamond(0, z, 0.22, 0.17, 0.02, shade(room.cloth, 1.48));
  }
  for (const sign of sides) for (const z of [3.39, 3.63]) {
    floor.face([[0, z + 0.23], [sign * 0.32, z], [sign * 0.32, z + 0.12], [0, z + 0.35]], 0.021, dye('#ffe29b'));
  }
}

function shell(s, room) {
  const p = s.all;
  p.add(box(13.65, 0.8, 11.3), '#332639', { p: [0, -0.46, 0] });
  p.add(box(13.6, 5.2, 0.4), room.wall, { finish: 'brick', p: [0, 2.6, -5.56], ao: 0.65 });
  for (const y of [0.32, 1.13, 3.55, 4.9]) p.add(box(13.5, 0.22, 0.26), WOOD, { finish: 'beam', p: [0, y, -5.26] });
  for (const sign of sides) {
    const x = sign * 6.48;
    p.add(box(0.3, 3.6, 11.1), shade(room.wall, 0.75), { p: [x, 1.8, 0], ao: 0.58 });
    p.add(box(0.46, 0.17, 11.2), WOOD, { p: [x, 3.65, 0] });
    for (const z of [-5.22, -2.35, 0.6, 3.49, 5.46]) {
      p.add(box(0.5, 3.88, 0.32), DARK, { p: [x, 1.87, z] });
      for (const y of [0.36, 2.94, 3.54]) p.add(box(0.58, 0.16, 0.38), BRASS, { p: [x, y, z] });
    }
    pane(p, s, { at: [sign * 1.72, 1.74, -5.36], w: 0.92, h: 1.71, bars: [1, 2], light: room.glass, power: 0.86, pointed: true });
    for (const z of [-3.72, -0.87, 2.04]) {
      pane(p, s, { at: [sign * 6.32, 1.75, z], ry: -sign * Math.PI / 2, w: 1.48, h: 1.82, bars: [2, 2], light: room.glass, power: 0.84 });
    }
    for (const dx of [1, 2.48, 5.92]) p.add(box(0.22, 5.2, 0.32), DARK, { p: [dx * sign, 2.6, -5.24] });
    // Timber posts carry the lamps at either end of the counter.
    const post = sign * 2.43;
    p.add(box(0.24, 3.88, 0.26), WOOD, { p: [post, 1.94, -2.52] });
    p.add(taper(0.32, 0.52, 0.62, 0.32, 0.52), IRON, { p: [post, 0.31, -2.52] });
    for (const y of [0.65, 2.11, 2.94, 3.69]) p.add(box(0.35, 0.13, 0.35), BRASS, { p: [post, y, -2.52] });
    beam(p, [post, 2.8, -2.52], [sign * 3.68, 3.65, -2.52], 0.16, WOOD);
    p.add(box(4.46, 0.25, 0.32), DARK, { p: [sign * 4.48, 3.73, -2.52] });
    p.add(box(0.12, 0.13, 1.12), DARK, { p: [post, 2.93, -2.06] });
    beam(p, [post, 2.39, -2.45], [post, 2.92, -1.69], 0.085, BRASS);
    lantern(p, [post, 2.94, -1.55], 1.45, { power: 2.13, drop: 0.21, light: '#ffb54a' });
    lantern(p, [sign * 6.07, 3.03, 0.62], 1.46, { power: 1.93, light: '#ffbe6d' });
    // Low sill and gilded edge at the cutaway entrance.
    p.add(box(5.18, 0.3, 0.44), DARK, { p: [sign * 4.13, 0.09, 5.39] });
    p.add(box(5.21, 0.045, 0.46), WOOD, { p: [sign * 4.13, 0.26, 5.39] });
    p.add(box(5.21, 0.03, 0.054), BRASS, { p: [sign * 4.13, 0.29, 5.33] });
    p.add(box(0.32, 0.35, 0.54), BRASS, { p: [sign * 1.67, 0.14, 5.39] });
  }
  p.add(box(1.73, 4.82, 0.11), shade(room.cloth, 0.39), { p: [0, 2.74, -5.04] });
  for (const sign of sides) p.add(box(0.045, 4.82, 0.04), BRASS, { p: [sign * 0.78, 2.74, -4.96] });
}

function counter(s, room) {
  const p = new Prop();
  const wood = '#925035';
  p.add(box(4.02, 0.65, 0.83), DARK, { p: [0, 0.33, 0] });
  p.add(box(4.24, 0.12, 1.04), '#a86440', { p: [0, 0.71, 0] });
  p.add(box(4.14, 0.05, 1), BRASS, { p: [0, 0.63, 0] });
  p.add(box(4.18, 0.11, 0.96), WOOD, { p: [0, 0.07, 0] });
  for (const sign of sides) {
    p.add(box(1.27, 0.35, 0.08), wood, { p: [sign * 1.19, 0.36, 0.4] });
    for (const x of [0.53, 1.92]) {
      p.add(box(0.15, 0.47, 0.94), WOOD, { p: [sign * x, 0.36, 0] });
      p.add(octa(0.083), BRASS, { p: [sign * x, 0.36, 0.485] });
    }
    for (const x of [0.76, 1.19, 1.62]) p.add(box(0.16, 0.16, 0.03), BRASS, { p: [sign * x, 0.36, 0.44], r: [0, 0, Math.PI / 4] });
  }
  for (const [x, w, tint] of [[0, 0.94, room.cloth], [-0.41, 0.03, gold], [0.41, 0.03, gold]]) {
    const offset = x ? 0.006 : 0;
    p.add(box(w, 0.018, 1.08), tint, { p: [x, 0.778 + offset, 0] });
    p.add(box(w, 0.71, 0.02), tint, { p: [x, 0.43, 0.53 + offset] });
  }
  symbol(p, room.emblem, { at: [0, 0.43, 0.55], k: 0.34, tint: '#ffd784' });
  // An open ledger and gilded clasps.
  for (const sign of sides) {
    const x = 0.94 + sign * 0.147;
    p.add(box(0.32, 0.054, 0.43), '#6e2734', { p: [x, 0.795, 0] });
    p.add(box(0.294, 0.044, 0.39), '#ffe8bb', { p: [x, 0.844, 0], r: [0, 0, sign * 0.09] });
    for (let i = 0; i < 5; i++) p.add(box(s.range(0.11, 0.2), 0.008, 0.019), WOOD, { p: [x, 0.868, -0.13 + i * 0.057], r: [0, 0, sign * 0.09] });
  }
  p.add(cyl(0.1, 0.13, 0.17), BRASS, { p: [1.62, 0.85, -0.03] });
  p.add(octa(0.13), '#faf1d0', { p: [1.71, 1.14, -0.03], s: [0.48, 1.95, 0.25], r: [0, 0, -0.4] });
  s.put(p, { at: [0, 0, -1.25] });
}

function lightRoom(s, room) {
  s.background = color('#101021');
  s.add(new THREE.HemisphereLight('#c0cfff', '#b37889', 1.01));
  const key = s.add(new THREE.DirectionalLight('#ffe2bb', 1.98));
  key.position.set(-4, 9, 4);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 0.1, far: 24 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0003;
  const task = s.add(new THREE.PointLight('#ffa555', 12, 5.9));
  task.position.set(1.94, 2.14, -1.15);
  const feature = s.add(new THREE.PointLight(room.accent, 12, 6));
  feature.position.set(-3.42, 2.1, -1.02);
  s.tick((t) => { feature.intensity = 12 + Math.sin(t * 3.18) + 0.55 * Math.sin(t * 9.3); });
  s.live(motes({ count: 64, area: [5.64, 1.8, 4], center: [0, 1.95, 0], color: ['#ffcb7c', room.glass], power: 1.5, size: 0.085, rise: 0.17, blink: 1, keepOut: 1.6 }));
}

export function buildInterior(place) {
  const s = new Site(405);
  const room = rooms[place];
  flooring(s, room, place === 'forge');
  shell(s, room);
  counter(s, room);
  furnish(s, place);
  lightRoom(s, room);
  return s.finish();
}
