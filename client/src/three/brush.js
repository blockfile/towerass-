import * as THREE from 'three';
import { releaseEffect } from './skillEffects.js';
import { Swarm } from './swarm.js';

// A twisted, tapered strip with a fine secondary stroke and a bright spine.
// Two strokes share one geometry, and all players share the same draw call.
export function brushPool(parent) {
  const points = [], colors = [], faces = [];
  for (const second of [false, true]) {
    for (let i = 0; i <= 32; i++) {
      const t = i / 32, a = (t - .5) * 2.76;
      const tip = Math.pow(Math.sin(Math.PI * t), .7);
      const wick = (second ? .13 : .54) * tip * (.35 + t);
      const base = points.length / 3;
      for (const j of [-1, 0, 1]) {
        const r = (second ? .84 : 1) + Math.cos(t * 4.6) * .11 + j * wick * .23;
        points.push(Math.sin(a) * r, t - .5 + j * wick * .5 + (second ? -.16 : 0), Math.cos(a) * r);
        const light = tip * (j === 0 ? 1.65 : j < 0 ? .06 : .65);
        colors.push(light, light, light);
      }
      if (i) for (const j of [base, base+1]) faces.push(j-3, j-2, j, j, j-2, j+1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(faces);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false, forceSinglePass: true });
  return new Swarm(parent, geo, mat, 48);
}

const rotation = new THREE.Euler(0,0,0,'YXZ');

// Use the cast location, including redirected support casts, never a guessed
// target. Only one flourish per volley. Keep danger indicators visible.
export function brushCast(v, c) {
  if (c.i || !v.brushes) return;
  const { s, yaw, color, spark } = c;
  const aid = ['aid','song','summon'].includes(s.kind);
  const area = ['zone','leap','field'].includes(s.kind);
  const weapon = ['blade','blunt'].includes(s.element);
  const shot = s.kind === 'shot';
  const center = area ? c.spot : c.at;
  releaseEffect(v, c);
  const radius = area ? Math.min(2.8, s.r ?? 1.6) * .78 : aid ? .94 : shot ? .26 : weapon ? .91 : 1;
  const life = aid ? .8 : shot ? .24 : weapon ? .29 : .53;
  const count = v.calm || v.thrift < .7 || shot || aid || weapon ? 1 : 2;
  for (let i = 0; i < count; i++) {
    const offset = yaw + 2 * Math.PI * i / count;
    const tilt = shot ? 1.4 : weapon ? -.24 : s.element === 'ice' ? 1.15 : .28 * Math.sin(offset);
    const twist = s.element === 'shadow' ? -1 : 1;
    v.brushes.add({ at: center, color: i === 1 ? spark : color, power: (v.calm ? .24 : shot || weapon || aid ? .36 : .69) * v.gain,
      life, delay: .033 * i, step(o, k) {
        const u = 1 - (1 - k)**2;
        const r = radius * (aid ? 1.06 - .53 * k : .45 + .62 * u);
        const rise = aid ? .2 + 1.84 * k : area ? .3 + k * .9 : .92 + k * .23;
        const push = shot ? .51 + .47*u : 0;
        const origin = aid && c.a ? c.a.object.position : center;
        o.p.set(origin.x + Math.sin(yaw)*push, rise, origin.z + Math.cos(yaw)*push);
        o.s.set(r, (weapon ? .54 : 1.22) * r, r);
        o.q.setFromEuler(rotation.set(tilt, offset + (shot ? 0 : twist * (u - .5) * (weapon ? 1.98 : 4)), shot ? k * 3 : 0));
        o.fade = (1 - k*k) * Math.min(1, k * 9);
      } });
  }
}
