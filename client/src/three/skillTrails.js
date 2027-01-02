import * as THREE from 'three';
import { AFTER_HERO } from './swarm.js';

// A single bounded strip mesh for all weapon edges, spell filaments and
// projectile wakes. Positions are in world space, sampled after the pose.
const LIMIT = 1024;
const HISTORY = 20;
const p = new THREE.Vector3(), q = new THREE.Vector3();
const grip = new THREE.Vector3(), tip = new THREE.Vector3();
const shade = new THREE.Color();
const strokes = new Set(['cut','lunge','skewer','rotate','flurry','crush','land','palm','fist','uppercut','scatter','toss']);
const reach = { warrior: 1.32, assassin: .71, cleric: .97, monk: .21 };
const cold = new THREE.Color('#deffff');

function edge(actor, side) {
  const rig = actor.model;
  const weapon = rig.weapons?.[side];
  const anchor = weapon ?? (side ? rig.joints.handL : rig.joints.handR);
  anchor.updateWorldMatrix(true, false);
  grip.set(0,0,0).applyMatrix4(anchor.matrixWorld);
  const outline = weapon?.userData.edge;
  let y = reach[actor.kind] ?? .34;
  if (outline?.length) {
    y = 0;
    for (const pt of outline) y = Math.max(y, pt[1]);
    y = THREE.MathUtils.clamp(y, .21, 1.85);
  }
  tip.set(0,y,0).applyMatrix4(anchor.matrixWorld);
  grip.lerp(tip, actor.kind === 'monk' ? .03 : .26);
}

// The same point launches a projectile and attracts the casting strands.
export function focusOf(actor, out) {
  const rig = actor.model;
  const source = rig.orb ?? rig.weapon?.userData.orb ?? rig.joints?.handR;
  if (!source) return actor.at(.61, out);
  source.getWorldPosition(out);
  if (actor.kind === 'archer' && rig.weapon?.userData.draw) {
    rig.weapon.updateWorldMatrix(true, false);
    out.set(.16, .01, .042).applyMatrix4(rig.weapon.matrixWorld);
  }
  return out;
}

function history() {
  return { head: 0, length: 0, samples: Array.from({length:HISTORY},
    () => ({ a:new THREE.Vector3(), b:new THREE.Vector3(), t:0 })) };
}

export class SkillTrails {
  constructor(root) {
    const geometry = new THREE.BufferGeometry();
    for (const name of ['position','color']) geometry.setAttribute(name,
      new THREE.BufferAttribute(new Float32Array(LIMIT * 9),3).setUsage(THREE.DynamicDrawUsage));
    const indices = [];
    for (let i = 3; i < LIMIT*3; i+=3) {
      for (const j of [i,i+1]) indices.push(j-3,j-2,j,j,j-2,j+1);
    }
    geometry.setIndex(indices);
    const material = new THREE.MeshBasicMaterial({ vertexColors:true, side:THREE.DoubleSide,
      transparent:true, blending:THREE.AdditiveBlending, toneMapped:false, depthWrite:false, forceSinglePass:true });
    this.mesh = new THREE.Mesh(geometry,material);
    this.mesh.renderOrder = AFTER_HERO;
    this.mesh.visible = this.mesh.frustumCulled = false;
    root.add(this.mesh);
    this.used = 0;
    this.active = new Map();
    this.clock = 0;
  }

  watch(actor, fx, own) {
    const motion = actor.motion;
    if (!motion || !actor.model.joints) return;
    const melee = strokes.has(motion.style) && reach[actor.kind];
    let cast = this.active.get(actor);
    if (!cast) {
      if (this.active.size >= 24 && !own) return;
      cast = { edges:[], color:new THREE.Color(), spark:new THREE.Color() };
      this.active.set(actor,cast);
    }
    cast.own = own;
    cast.motion = motion;
    cast.color.set(fx.color);
    cast.spark.set(fx.spark);
    cast.sides = melee ? actor.model.weapons?.length ?? 1 : 0;
    for (let i=0; i<cast.sides; i++) {
      const track = cast.edges[i] ??= history();
      track.head = track.length = 0;
    }
  }

  // The first and last cross sections of each strip are black, separating
  // adjacent strips in additive blending without restarting the draw.
  row(a,b,color,gain,mid=.76) {
    const {position, color: tint} = this.mesh.geometry.attributes;
    const i = 3 * this.used++;
    position.setXYZ(i,a.x,a.y,a.z);
    position.setXYZ(i+1,a.x+(b.x-a.x)*mid,a.y+(b.y-a.y)*mid,a.z+(b.z-a.z)*mid);
    position.setXYZ(i+2,b.x,b.y,b.z);
    tint.setXYZ(i,0,0,0);
    tint.setXYZ(i+1,color.r*gain,color.g*gain,color.b*gain);
    tint.setXYZ(i+2,0,0,0);
  }

  blade(actor, cast, side, live, intensity) {
    const track = cast.edges[side];
    const {samples} = track;
    if (live) {
      edge(actor,side);
      const prev = samples[(track.head + HISTORY - 1) % HISTORY];
      // Never bridge a teleport or a missed frame across the battlefield.
      if (tip.distanceToSquared(prev.b) > 10 || this.clock-prev.t > .095) track.length = 0;
      const point = samples[track.head];
      point.a.copy(grip);
      point.b.copy(tip);
      point.t = this.clock;
      track.head = (track.head + 1) % HISTORY;
      track.length = Math.min(track.length+1,HISTORY);
    }
    if (track.length < 2 || this.used+track.length+1 > LIMIT) return;
    const life = .105 + cast.motion.power*.052;
    let last;
    for (let i = track.length; i>0; i--) {
      const pt = samples[(track.head+HISTORY-i)%HISTORY];
      const t = 1-(this.clock-pt.t)/life;
      if (t <= 0) continue;
      this.row(pt.a,pt.b,cast.color,last ? intensity*t*t*1.34 : 0);
      last = pt;
    }
    if (last) this.row(last.a,last.b,cast.color,0);
  }

  gather(actor,cast,intensity,low) {
    const { time, drive, power, load, pulse } = cast.motion;
    const amp = Math.min(1,load+.6*drive+.35*Math.abs(pulse));
    if (amp < .04) return;
    const anchor = focusOf(actor,tip);
    const steps = low ? 9 : 15;
    const streams = low ? 1 : 2;
    const radius = (.18 + .28*power) * (.28 + .72*load);
    const reverse = cast.motion.style === 'drain' || cast.motion.style === 'summon' ? -1 : 1;
    for (let side=0; side<streams; side++) {
      if (this.used + steps+1 > LIMIT) return;
      for (let i=0; i<=steps; i++) {
        const f = i/steps;
        const k = reverse*(time*5.9 + f*5.2) + Math.PI*side;
        const r = radius*(1.16-f*.95);
        const y = anchor.y + radius*(f-.67)*1.64 + .09*Math.sin(2*k);
        const width = radius*(low ? .21 : .32);
        p.set(anchor.x + Math.cos(k)*r,y,anchor.z + Math.sin(k)*r);
        q.set(p.x+width*Math.cos(k),y+width,p.z+width*Math.sin(k));
        this.row(p,q,side ? cast.spark : cast.color,i===0 || i===steps ? 0 :
          Math.sin(f*Math.PI)*intensity*amp*1.48,.57);
      }
    }
  }

  // Shots submit their latest positions before update(). Reconstruct a
  // tapered wake analytically, so a low frame rate doesn't leave gaps.
  wake(shot, head, age, camera, low) {
    const speed = Math.hypot(shot.vx,shot.vz);
    if (!speed || age <= .002) return;
    const magical = shot.meshMagic;
    const n = magical && !low ? 10 : 4;
    // Reserve space for the players' own weapon trails.
    if (this.used+n+1 > LIMIT*.54) return;
    const tail = Math.min(age,(magical ? 2.15 : 1.45)/speed);
    const dx = shot.vz/speed, dz = -shot.vx/speed;
    const size = Math.min(.24,shot.r*(magical ? .7 : shot.fx === 'knives' ? .13 : .24));
    shade.copy(shot.color).lerp(cold,.14);
    const power = (shot.own ? .98 : .39) * (shot.fx === 'knives' ? .41 : 1);
    for (let i=0; i<=n; i++) {
      const f = i/n;
      const wiggle = magical ? Math.sin(age*24 - f*4.6)*f*size : 0;
      const width = size*(1.12-f);
      p.set(head.x-shot.vx*f*tail + dx*wiggle,head.y + wiggle,head.z-shot.vz*f*tail + dz*wiggle);
      q.set(width,0,0).applyQuaternion(camera.quaternion);
      // Keep the wake broadside even if it flies horizontally on screen.
      if (Math.abs(q.x*dx+q.z*dz) < width*.45) q.set(0,width,0).applyQuaternion(camera.quaternion);
      q.add(p);
      p.multiplyScalar(2).sub(q);
      this.row(p,q,shade,i===0 || i===n ? 0 : power*(1-f),.5);
    }
  }

  update(dt,calm,scale) {
    this.clock += dt;
    for (const [actor,cast] of this.active) {
      const m = cast.motion;
      const live = actor.motion === m && !actor.dead && !actor.fallen && actor.object.visible && actor.object.parent;
      if (live) cast.seen = this.clock;
      if (!live && (!cast.sides || !cast.seen || this.clock-cast.seen > .17)) {
        this.active.delete(actor);
        continue;
      }
      const low = !cast.own || scale < .75 || calm;
      const intensity = (cast.own ? 1 : .4) * (calm ? .44 : 1);
      if (live && (!cast.sides || m.skill.castTime) && (m.skill.castTime || m.skill.kind==='aid' || m.skill.kind==='song')) {
        this.gather(actor,cast,intensity,low);
      }
      const swing = live && m.time > -.15 && m.time < .22 + Math.min(.51, m.gap*(m.count-1));
      for (let i=0; i<cast.sides; i++) this.blade(actor,cast,i,swing,intensity);
    }
    const g = this.mesh.geometry;
    this.mesh.visible = this.used > 0;
    g.setDrawRange(0,Math.max(0,this.used-1)*12);
    if (this.used) for (const attr of [g.attributes.position,g.attributes.color]) {
      attr.clearUpdateRanges();
      attr.addUpdateRange(0,this.used*9);
      attr.needsUpdate = true;
    }
    this.used = 0;
  }
  clear() {
    this.active.clear();
    this.mesh.visible = false;
    this.used = 0;
  }
  dispose() {
    this.clear();
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
