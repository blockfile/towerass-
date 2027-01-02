import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { form } from './atelier.js';
import { joint, part } from './kit.js';

// Bind in the resting pose before the actor is placed in the world. Weapons,
// armour plates and jewellery still follow their individual attachment points.
export function bindGarments(rig, material, sections) {
  const root = rig.object;
  root.updateMatrixWorld(true);
  const bones = [...new Set(sections.flatMap(s => s.bones))];
  const pieces = sections.map(({ geometry, bones: chain, weight }) => {
    const p = geometry.attributes.position;
    const index = new Uint16Array(p.count * 4);
    const blend = new Float32Array(p.count * 4);
    const ids = chain.map(node => bones.indexOf(node));
    for (let i = 0; i < p.count; i++) {
      const w = THREE.MathUtils.clamp(weight(p.getX(i), p.getY(i), p.getZ(i)), 0, chain.length - 1);
      const k = Math.min(chain.length - 2, Math.floor(w));
      index[i * 4] = ids[k];
      index[i * 4 + 1] = ids[k + 1];
      blend[i * 4] = 1 - (w - k);
      blend[i * 4 + 1] = w - k;
    }
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(blend, 4));
    return geometry.applyMatrix4(chain[0].matrixWorld);
  });
  const mesh = new THREE.SkinnedMesh(mergeGeometries(pieces), material);
  mesh.castShadow = true;
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.75);
  root.add(mesh);
  mesh.bind(new THREE.Skeleton(bones));
  return mesh;
}

// Continuous fabric runs over each joint. The bands on either side of the
// elbow and knee share both bones so a bent limb keeps its silhouette.
export function sleeve(upper, fore, hand, side, sleeveColor, gloveColor) {
  const cloth = new THREE.Color(sleeveColor);
  const glove = new THREE.Color(gloveColor);
  const geometry = form([
    [-.573,.033,.039,.01],[-.54,.042,.046,.01],[-.49,.046,.049],
    [-.425,.056,.059],[-.37,.063,.067],[-.335,.064,.069],[-.30,.056,.058],
    [-.286,.055,.062],[-.27,.058,.066,-.009],[-.252,.061,.063],
    [-.23,.065,.072],[-.196,.074,.081,.004],[-.151,.078,.086,.008],
    [-.108,.076,.084],[-.061,.086,.095],[-.008,.092,.102,0,-side*.013],
    [.038,.084,.085,0,-side*.037],[.067,.046,.047,0,-side*.049],[.074,.01,.014,0,-side*.058],
  ], (x,y,z) => (y < -.311 ? glove : cloth).clone()
    .multiplyScalar(.91 + .06*Math.cos(y*101 + x*31 + z*17)), { n: 14, ao: .15 });
  return {
    geometry, bones: [upper, fore, hand],
    weight: (x,y,z) => THREE.MathUtils.smoothstep(-y, .21 + z*.36, .33 - z*.36)
      + THREE.MathUtils.smoothstep(-y, .49, .56),
  };
}

export function leggings(thigh, shin, color, boot) {
  const hose = new THREE.Color(color);
  const hide = new THREE.Color(boot);
  const geometry = form([
    [-.782,.054,.059],[-.729,.059,.069],[-.668,.053,.062],[-.60,.064,.074,-.01],
    [-.548,.076,.087,-.017],[-.49,.079,.087,-.021],[-.453,.069,.075,-.008],
    [-.428,.063,.071],[-.401,.069,.079,.009],[-.377,.068,.075,.006],
    [-.349,.073,.08],[-.32,.08,.092],[-.258,.089,.105,.008],
    [-.186,.094,.11,.005],[-.115,.105,.122,-.007],[-.044,.109,.124,-.015],
    [.002,.098,.102,-.014],[.036,.074,.087],
  ], (x,y) => y > -.498 ? hose : hide, { n: 14 });
  return { geometry, bones: [thigh, shin], weight: (x,y,z) =>
    THREE.MathUtils.smoothstep(-y, .324 - z*.39, .476 + z*.39) };
}

// Symmetric embroidery on the existing 24 × 16 cloth grid. The crest
// follows the same folds as the lining without a decal or another mesh.
const STITCHES = {
  warrior: ['#######', '#.....#', '#..#..#', '#..#..#', '.#.#.#.', '..###..', '...#...'],
  mage:    ['...#...', '..#.#..', '.#.#.#.', '#.###.#', '.#.#.#.', '..#.#..', '...#...'],
  cleric:  ['....#....', '#...#...#', '.#######.', '..#.#.#..', '....#....', '...###...', '....#....'],
  necromancer: ['..###..', '.#...#.', '#.#.#.#', '#..#..#', '.#...#.', '..###..', '..#.#..'],
  assassin: ['#.....#', '.#...#.', '..#.#..', '...#...', '.#...#.', '..#.#..', '...#...'],
};

// One pleated surface from the shoulder seam to the pointed tails. Each
// control bone bends a little later than the one above it.
export function mantle(garments, chest, role, cloth, lining, edge, width, length, y = .44) {
  const top = joint(chest, 0, y, -.186);
  const mid = joint(top, 0, -length / 3);
  const tail = joint(mid, 0, -length / 3);
  const bones = [top, mid, tail];
  const clothMesh = new THREE.BoxGeometry(1, 1, .012, 24, 16, 1);
  const p = clothMesh.attributes.position;
  const point = (u, t) => {
    const wave = .5 + .5*Math.cos(3*u*Math.PI);
    return [
      width*.5*u*(1 + .58*Math.sin(t*1.93)),
      -length*t*(1 - t**5 * (.125*(1-wave) + .086*Math.abs(u))),
      -.048 - .044*Math.sin(t*2.4) + .085*u*u + width*(wave-.5)*(.09+.12*t),
    ];
  };
  const shades = [];
  const crest = STITCHES[role];
  const thread = role === 'assassin' ? '#9fbad6' : role === 'necromancer' ? '#6be6c4' : '#f3cb76';
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i)*2, t = .5 - p.getY(i), dz = p.getZ(i);
    const [x,h,z] = point(u, t);
    p.setXYZ(i, x, h, z + dz);
    const border = Math.abs(u) > .91 || t >= .99;
    const row = crest[Math.round(t * 16) - 3];
    const stitch = row?.[Math.round(u * 6 + (row.length - 1) / 2)] === '#';
    const color = new THREE.Color(border ? edge : dz > 0 ? lining : stitch ? thread : cloth);
    shades.push(color.multiplyScalar(.78 + .17*Math.cos(3*u*Math.PI)));
  }
  clothMesh.computeVertexNormals();
  const geometry = part(clothMesh, cloth, { vary: 0 });
  geometry.setAttribute('normal', clothMesh.toNonIndexed().attributes.normal);
  const colors = geometry.attributes.color;
  for (let i = 0; i < colors.count; i++) {
    const c = shades[clothMesh.index.getX(i)];
    colors.setXYZ(i,c.r,c.g,c.b);
  }
  garments.push({ geometry, bones, weight: (x,h) => -3*h/length });
  return bones;
}
