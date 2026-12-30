import * as THREE from 'three';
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
  const area = ['zone','leap'].includes(s.kind);
  const weapon = ['blade','blunt'].includes(s.element);
  const shot = s.kind === 'shot';
  const center = area ? c.spot : c.at;
  const radius = area ? Math.min(2.8, s.r ?? 1.6) * .78 : aid ? .94 : shot ? .53 : weapon ? 1.22 : 1;
  const life = aid ? .8 : shot ? .24 : weapon ? .29 : .53;
  const count = v.calm || v.thrift < .7 || shot || (weapon && !area) ? 1 : 3;
  // Elemental accents occupy the sides and crown of a stroke, leaving
  // its centre clear. Reuse the ordinary particle and beam pools.
  if (!v.calm && v.thrift >= .7 && !shot && !weapon) {
    const at = new THREE.Vector3(center.x, area ? .37 : .88, center.z);
    if (s.element === 'lightning') {
      for (const side of [-1,1]) {
        const a = yaw + side * 1.12;
        let prev = at;
        for (let j=1; j<=4; j++) {
          const d = radius*j*.28;
          const tip = new THREE.Vector3(at.x + Math.sin(a)*d, at.y + .27*j + (j%2)*.47, at.z + Math.cos(a)*d);
          v.beam(prev, tip, j%2 ? spark : color, { width:.068, power:1.6, life:.19, delay:j*.016 });
          prev = tip;
        }
      }
    } else if (s.element === 'ice' && !aid) {
      v.chunks(at, spark, {n:7, size:.064, long:3.7, speed:2.4, up:2.5, spread:.37, life:.47, power:1.35});
    } else if (s.element === 'fire') {
      v.emit({at, color:'#ffd16a', n:21, speed:1.9, up:3.2, life:.65, gravity:2, size:.033, spread:radius*.47});
    } else if (s.element === 'poison' || s.element === 'shadow') {
      v.puff(at, color, { n:4, r:.47, spread:radius*.72, life:.66, rise:.67, opacity:.28 });
    } else if (aid || s.element === 'light') {
      v.emit({at, color:spark, n:12, speed:1.36, up:1, gravity:-.8, life:.82, size:.047, spread:radius*.66});
    }
  }
  const x = center.x, z = center.z;
  for (let i = 0; i < count; i++) {
    const offset = yaw + 2 * Math.PI * i / count;
    const tilt = shot ? 1.4 : weapon ? -.24 : s.element === 'ice' ? 1.15 : .28 * Math.sin(offset);
    const twist = s.element === 'shadow' ? -1 : 1;
    v.brushes.add({ at: center, color: i === 1 ? spark : color, power: (v.calm ? .47 : .94) * v.gain,
      life, delay: .033 * i, step(o, k) {
        const u = 1 - (1 - k)**2;
        const r = radius * (aid ? 1.06 - .53 * k : .45 + .62 * u);
        const rise = aid ? .2 + 1.84 * k : area ? .3 + k * .9 : .92 + k * .23;
        const push = shot ? .45 + 1.13 * u : 0;
        o.p.set(x + Math.sin(yaw) * push, rise, z + Math.cos(yaw) * push);
        o.s.set(r, (weapon ? .54 : 1.22) * r, r);
        o.q.setFromEuler(rotation.set(tilt, offset + (shot ? 0 : twist * (u - .5) * (weapon ? 1.98 : 4)), shot ? k * 3 : 0));
        o.fade = (1 - k*k) * Math.min(1, k * 9);
      } });
  }
}
