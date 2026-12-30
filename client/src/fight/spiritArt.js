import * as THREE from 'three';
import { SPHERE_LIMIT } from '@ascension/shared';

// One instanced draw for all charges, including other players. The replicated
// status is authoritative so a reconnect needs no replay of earlier hits.
export function spiritArt(root) {
  let beads, body, wing, plumage;
  const point = new THREE.Matrix4();
  const mist = new THREE.Color('#80edff').multiplyScalar(1.8);
  const flame = new THREE.Color('#ff9536').multiplyScalar(1.9);
  const flights = [];
  function orbit(units, time, calm) {
    let n = 0;
    for (const u of units.values()) {
      if (u.view?.classId !== 'monk' || u.down || !u.actor.object.visible) continue;
      const count = Math.min(SPHERE_LIMIT, u.value('spiritOrbs'));
      if (!count) continue;
      if (!beads) {
        beads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.09,1),
          new THREE.MeshBasicMaterial({toneMapped:false}), SPHERE_LIMIT * 16);
        beads.frustumCulled = false;
        root.add(beads);
      }
      const p = u.actor.object.position;
      const color = u.has('fury') ? flame : mist;
      for (let i=0; i<count && n<beads.instanceMatrix.count; i++) {
        const a = i * Math.PI * 2 / count + (calm ? 0 : time * 1.7);
        point.makeTranslation(p.x + Math.cos(a)*.66, p.y + 1.16 + Math.sin(2*a)*.16, p.z + Math.sin(a)*.66);
        beads.setMatrixAt(n, point);
        beads.setColorAt(n++, color);
      }
    }
    if (!beads) return;
    beads.count = n;
    beads.visible = n > 0;
    if (n) {
      beads.instanceMatrix.needsUpdate = true;
      beads.instanceColor.needsUpdate = true;
    }
  }

  function swoop(target, yaw) {
    if (!body) {
      body = new THREE.IcosahedronGeometry(.16,1).scale(.86,1,2.54);
      wing = new THREE.BufferGeometry();
      wing.setAttribute('position', new THREE.Float32BufferAttribute([
        .04,0,.21, .45,.12,.16, .86,0,-.17,
        .04,0,.21, .86,0,-.17, .37,.04,-.16,
        .04,0,.21, .37,.04,-.16, .04,0,-.23,
        .12,0,-.14, .42,.03,-.12, .65,-.04,-.36,
        .08,0,-.1, .27,.05,-.14, .36,0,-.39,
        .04,0,-.13, .04,0,-.58, .23,0,-.57,
      ],3));
      plumage = new THREE.MeshBasicMaterial({color:'#ffd976',side:THREE.DoubleSide,toneMapped:false});
    }
    const bird = new THREE.Group();
    const wings = [1,-1].map(side => {
      const w = new THREE.Mesh(wing,plumage);
      w.scale.x = side;
      return w;
    });
    bird.add(new THREE.Mesh(body,plumage),...wings);
    bird.rotation.order = 'YXZ';
    bird.rotation.y = yaw;
    root.add(bird);
    flights.push({bird,wings,target,age:0});
  }
  function update(units, dt, time, calm) {
    orbit(units, time, calm);
    for (let i=flights.length-1; i>=0; i--) {
      const flight = flights[i];
      const { bird, wings, target } = flight;
      const t = (flight.age += dt) / .58;
      if (t >= 1) { root.remove(bird); flights.splice(i,1); continue; }
      const d = (t-.43)*4.6;
      bird.position.copy(target);
      bird.position.x += Math.sin(bird.rotation.y)*d;
      bird.position.z += Math.cos(bird.rotation.y)*d;
      bird.position.y += .38*d*d;
      bird.rotation.x = -Math.atan(.76*d);
      bird.scale.setScalar(Math.min(1, (1-t)*4, t*8));
      wings[0].rotation.z = .22 + Math.sin(t*10)*.48;
      wings[1].rotation.z = -wings[0].rotation.z;
    }
  }
  function dispose() {
    if (beads) {
      root.remove(beads);
      beads.geometry.dispose();
      beads.material.dispose();
      beads.dispose();
    }
    for (const f of flights) root.remove(f.bird);
    body?.dispose();
    wing?.dispose();
    plumage?.dispose();
  }
  return { update, swoop, dispose };
}
