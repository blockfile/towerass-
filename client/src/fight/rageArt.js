import * as THREE from 'three';
import { ENEMIES, RAGE_SECONDS } from '@ascension/shared';
import { softDot } from '../three/textures.js';
import { ATTACK_STYLE } from './attackStyle.js';

const TAU = 2 * Math.PI;
const clamp = v => Math.max(0, Math.min(1, v));

/** All permanent changes are attached to the actor or its actual skeleton.
 * Sample the fight clock so a reconnect can join halfway through the change. */
export function rageArt(unit, game) {
  const { actor, view } = unit;
  const rageAt = unit.miniRageAt ?? unit.rageAt;
  const { property, floorId } = ENEMIES[view.enemyId];
  const { color, light } = ATTACK_STYLE[property];
  const { vfx, calm } = game;
  const height = actor.height, width = Math.max(.85, unit.radius);
  const model = actor.model.object;
  const root = new THREE.Group();
  actor.object.add(root);
  const glow = (color, opacity) => new THREE.SpriteMaterial({
    map: softDot(), color, transparent: true, opacity, blending: THREE.AdditiveBlending,
    depthWrite: false, toneMapped: false,
  });
  const aura = new THREE.Sprite(glow(color, .45));
  aura.position.y = height * .51;
  root.add(aura);
  const eyes = [];
  const eyeLight = glow('#ff422b', .94);
  const mounts = [];
  let core;
  model.traverse(j => {
    if (j.userData.eye) mounts.push(j);
    if (j.userData.core) core = j;
  });
  // A sprite follows each animated lid, including single-eyed creatures.
  for (const lid of mounts) {
    const halo = new THREE.Sprite(eyeLight);
    halo.position.z = .044;
    halo.scale.setScalar(lid.userData.eye * 5);
    lid.add(halo);
    eyes.push(halo);
  }

  // One draw for the orbiting sparks, crystal shards or wing feathers.
  const wings = !view.miniboss && floorId === 100;
  const ice = view.miniboss ? property === 'ice' : floorId === 31;
  const fire = view.miniboss ? property === 'fire' : floorId === 20;
  const count = wings ? 30 : ice ? 22 : calm ? 6 : 14;
  const flakes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({
    transparent: true, opacity: wings ? .87 : .8, toneMapped: false, depthWrite: false,
  }), count);
  flakes.frustumCulled = false;
  const point = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    flakes.setColorAt(i, new THREE.Color(wings ? ['#ffcf77', '#fffbdd', '#91ffff'][i%3]
      : i%3 ? light : color));
  }
  root.add(flakes);
  let heart;
  if (core) {
    heart = new THREE.Group();
    const stone = new THREE.Mesh(new THREE.OctahedronGeometry(.34), new THREE.MeshBasicMaterial({ color: '#fff1aa' }));
    heart.position.set(0, 1.21, .51);
    heart.add(stone);
    // Fissures branch out from the open cairn.
    const veins = [];
    for (let i = 0; i < 7; i++) {
      const x = Math.sin(i*TAU/7), y = Math.cos(i*TAU/7);
      const elbow = [.32*x-.09*y, .32*y+.09*x, .06];
      veins.push(0,0,0, ...elbow, ...elbow, .74*x,.65*y,-.15);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(veins,3));
    heart.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color:'#ff9526' })));
    core.add(heart);
  }
  const originals = actor.base.map(b => [b.color.clone(), b.power]);
  const tint = new THREE.Color(color).lerp(new THREE.Color('#ff2421'), .42);
  const at = new THREE.Vector3();
  let emitAt = 0, burst = false;
  return {
    update(now, dt) {
      root.visible = !unit.gone;
      if (heart) heart.visible = !unit.gone;
      if (unit.gone) { eyeLight.opacity = 0; return; }
      const t = now - rageAt, k = clamp(1 + t / RAGE_SECONDS);
      const pulse = calm ? .5 : .5 + .5 * Math.sin(now * (t < 0 ? 7 : 3));
      const strength = k * (.72 + .28*pulse);
      model.userData.rage = strength;
      aura.scale.setScalar(height * (1.1 + strength * .5));
      aura.material.opacity = .16 + .25 * strength;
      eyeLight.opacity = .23 + .62 * strength;
      if (heart) heart.scale.setScalar(.05 + strength);
      for (let i = 0; i < actor.base.length; i++) {
        const b = actor.base[i];
        b.color.copy(originals[i][0]).lerp(tint, k);
        b.power = originals[i][1] + strength * .125;
      }
      actor.applyFlash();
      const time = calm ? 0 : now;
      for (let i = 0; i < count; i++) {
        const a = TAU*i/count, side = i%2 ? -1 : 1;
        if (wings) {
          const n = Math.floor(i/2)/14, open = clamp(k*1.35-.13);
          const angle = .9 - n*1.24 + .07*Math.sin(time*2.4+n);
          const span = height * (.19 + .35*open) * (1 - .47*n);
          point.position.set(side*(width*.33 + span*Math.cos(angle)), height*.55 + span*Math.sin(angle), -width*(.8+n*.3));
          point.rotation.set(.03, side*.24, side*(angle - Math.PI/2));
          point.scale.set(height*.041*open, span*.94, height*.03*open);
        } else if (ice && t < .9 && !calm) {
          const s = clamp((t+.4)/1.3), r = width*(.74+s*1.35);
          point.position.set(Math.sin(a)*r, height*(.47+.16*(i%3)+.5*s-1.5*s*s), Math.cos(a)*r);
          point.rotation.set(a + s*5, a, .8*side + i*s);
          point.scale.set(.12,.36,.08).multiplyScalar(k*height*.42*(1-s));
        } else {
          const p = (i*.618 + time*.54) % 1;
          const r = width*(.8 + .26*p), angle = a + time*.58;
          point.position.set(Math.sin(angle)*r, height*(.1 + p*.9), Math.cos(angle)*r);
          point.rotation.set(.1,a,.24*side);
          point.scale.set(.016,fire ? .15 : .064,.016).multiplyScalar(height*k*Math.sin(p*Math.PI));
        }
        point.updateMatrix();
        flakes.setMatrixAt(i, point.matrix);
      }
      flakes.instanceMatrix.needsUpdate = true;
      if (!burst && t >= 0) {
        burst = true;
        if (t < .3 && !calm) {
          actor.at(.52, at);
          vfx.emit({ at, color:light, n:32, up:4, speed:4, gravity:11, life:.72, size:.1, spread:width });
          vfx.flare(at, light, height*1.25, .38);
        }
      }
      if (fire && !calm && now >= emitAt && dt > 0) {
        emitAt = now+.14;
        vfx.blaze(actor.at(.05, at), { n:4, reach:width*.83, tall:height*.7, life:.52 });
      }
    },
    dispose() {
      root.removeFromParent();
      flakes.dispose();
      flakes.geometry.dispose();
      flakes.material.dispose();
      aura.material.dispose();
      for (const halo of eyes) halo.removeFromParent();
      eyeLight.dispose();
      if (heart) {
        heart.removeFromParent();
        for (const m of heart.children) { m.geometry.dispose(); m.material.dispose(); }
      }
      delete model.userData.rage;
      actor.base.forEach((b,i) => { b.color.copy(originals[i][0]); b.power = originals[i][1]; });
    },
  };
}
