/** Shapes for the creature rigs. Keep dimensions and origins in the rig's
 * units, including the offset of a tapered piece at its upper joint. */
import * as THREE from 'three';
import * as kit from '../kit.js';
import { compactScene } from '../../lib/graphics.js';

export * from '../kit.js';

export function part(geometry, tint, options) {
  // A shared gradient over the skin keeps individual triangles from
  // alternating between light and dark on curved surfaces.
  return kit.part(geometry, tint, { vary: .014, ...options });
}

// Rounded, lofted cross-sections. The inset end rings roll the edge into
// the cap, while thin plates keep a flatter profile and a readable rim.
export function taper(topW, bottomW, h, topD, bottomD, shiftZ = 0) {
  const w = Math.max(topW,bottomW), d = Math.max(topD,bottomD);
  const small = Math.min(h,w,d);
  if (Math.max(w,h,d) < .075 || small <= .001)
    return kit.taper(topW,bottomW,h,topD,bottomD,shiftZ);
  const plate = small < .25*Math.max(w,h,d);
  const n = plate || compactScene() ? 8 : 12;
  const roll = small * (plate ? .18 : .215);
  const exponent = plate ? .39 : .63;
  const round = a => Math.sign(a)*Math.abs(a)**exponent;
  const norm = round(Math.cos(Math.PI/n));
  const xyz = [], faces = [];
  const profile = [[0,.82],[roll/h,1],[1-roll/h,1],[1,.82]];
  for (const [k,scale] of profile) {
    const halfX = kit.lerp(bottomW,topW,k)/2;
    const halfZ = kit.lerp(bottomD,topD,k)/2;
    const x=halfX-(1-scale)*Math.min(halfX,small*.65);
    const z=halfZ-(1-scale)*Math.min(halfZ,small*.65);
    for (let i=0; i<n; i++) {
      const a = (i+.5)*Math.PI*2/n;
      xyz.push(x*round(Math.sin(a))/norm, (k-.5)*h, z*round(Math.cos(a))/norm+shiftZ*k);
    }
  }
  for (let j=0; j<3; j++) for (let i=0; i<n; i++) {
    const a=j*n+i, b=j*n+(i+1)%n;
    faces.push(a,b,b+n, a,b+n,a+n);
  }
  for (let i=1; i<n-1; i++) faces.push(0,i+1,i, 3*n,3*n+i,3*n+i+1);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  g.setIndex(faces);
  return g;
}

export const box = (w,h,d) => taper(w,w,h,d,d);
export function ico(r,detail=0) {
  const level = r < .105 ? 0 : r < .32 || compactScene() ? 1 : 2;
  return kit.ico(r,Math.max(level,detail));
}

export function cyl(top,bottom,h,n=6) {
  const r=Math.max(top,bottom);
  return kit.cyl(top,bottom,h,Math.max(n,r<.062 ? 5 : r<.18 ? 8 : compactScene() ? 10 : 16));
}
export const cone = (r,h,n=5) => cyl(0,r,h,n);
export function torus(r,tube,n=10,arc=Math.PI*2) {
  if (tube <= .06 || compactScene()) return kit.torus(r,tube,n,arc);
  return new THREE.TorusGeometry(r,tube,6,Math.max(n,r<.16 ? 10 : 18),arc);
}

// Jewel-cut in three sections so the lit belt remains visible from above.
export function jewel() {
  const profile = [[0,-1],[.82,-.14],[1,.14],[.51,.76],[0,1]];
  return new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),6);
}
