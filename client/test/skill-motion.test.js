import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3, PerspectiveCamera } from 'three';
import { SKILLS, channelDuration, skillAt } from '@ascension/shared';
import { articulate, gesture, motionFor, motionTime, sampleMotion } from '../src/three/skillMotion.js';
import { SkillTrails } from '../src/three/skillTrails.js';
import { arrowShape } from '../src/three/vfx.js';

const clip = { at:.4, dur:.87 };
const wind = .26;
const bones = 'body hips legL legR shinL shinR chest head armL armR foreL foreR handL handR'.split(' ');
const rig = () => Object.fromEntries(bones.map(name => [name, new Group()]));
const close = (x,y) => assert.ok(Math.abs(x-y)<1e-6, x+' != '+y);

test('every active skill and follow-up loads and settles without residual joint motion', () => {
  const styles = new Set();
  for (const def of Object.values(SKILLS)) {
    if (!def.clip) continue;
    const s = skillAt(def.id, def.max);
    for (const step of [s,s.again].filter(Boolean)) {
      const hit = 10 + step.wind, until = hit + channelDuration(step);
      const m = motionFor(step,{at:10,hit,channelUntil:until});
      styles.add(m.style);
      close(motionTime(m,clip,hit,wind),clip.at);
      for (const now of [10, hit-.01, hit, until+.074, until+clip.dur-clip.at]) {
        const t = motionTime(m,clip,now,wind);
        sampleMotion(m,clip,t,now);
        const j = rig();
        articulate(j,m,.28);
        for (const bone of Object.values(j)) {
          assert.ok([...bone.position.toArray(),...bone.quaternion.toArray()].every(Number.isFinite),def.id);
          if (now>until+.4) {
            close(bone.position.length(),0);
            close(bone.quaternion.w,1);
          }
        }
      }
    }
  }
  assert.ok(styles.size >= 30);
  assert.notEqual(gesture(SKILLS.pinningShot),gesture(SKILLS.quickArrow));
  assert.notEqual(gesture(SKILLS.skyfallVolley),gesture(SKILLS.horizonShot));
  assert.equal(gesture(SKILLS.lent_bellPalm),gesture(SKILLS.bellPalm));
});

test('channel poses release on the first hit, cycle during the channel and resume at the current pulse', () => {
  for (const s of Object.values(SKILLS).filter(s=>s.channel)) {
    const hit = 202.7;
    const end = hit + channelDuration(s);
    const event = {at:201,hit,channelUntil:end};
    const m = motionFor(s,event);
    for (let t=201; t<end; t+=1/120) {
      const pos = motionTime(m,clip,t,wind);
      assert.ok(pos>=0 && pos<clip.dur,s.id);
    }
    for (let i=0; i<s.hits; i++) {
      const now = hit+i*s.every;
      const fresh = motionFor(s,event);
      const pos = motionTime(m,clip,now,wind);
      close(motionTime(fresh,clip,now,wind),pos);
      sampleMotion(m,clip,pos,now);
      close(m.drive,1);
      close(pos,clip.at);
    }
    close(motionTime(m,clip,end+.47,wind),clip.dur);
  }
});

test('charging light tracks the rig, stops on interruption, and projectile strips stay bounded', () => {
  const scene = new Group(), trails = new SkillTrails(scene), object = new Group();
  const joints = rig();
  object.add(joints.handR);
  scene.add(object);
  const actor = { object, model:{joints}, motion:motionFor(SKILLS.fireball,{at:1,hit:2}) };
  sampleMotion(actor.motion,clip,.26,1.6);
  trails.watch(actor,{color:'#98aabb',spark:'#abc'},true);
  const geo = trails.mesh.geometry;
  trails.update(.01,false,1);
  assert.ok(trails.mesh.visible);
  const x = geo.attributes.position.getX(0);
  object.position.x += 3;
  trails.update(.01,false,1);
  close(geo.attributes.position.getX(0),x+3);
  actor.motion = null;
  trails.update(.01,false,1);
  assert.equal(trails.mesh.visible,false);
  assert.equal(trails.active.size,0);
  const camera = new PerspectiveCamera();
  const shot = {vx:10,vz:1,meshMagic:true,color:{r:1,g:1,b:1},r:.2,own:true};
  for (let i=0; i<350; i++) trails.wake(shot,object.position,.4,camera,false);
  trails.update(.01,false,1);
  assert.ok(geo.drawRange.count>0 && geo.drawRange.count<=geo.index.count);
  for (const a of Object.values(geo.attributes)) assert.ok(a.array.every(Number.isFinite));
  trails.dispose();
  assert.ok(!scene.children.includes(trails.mesh));
});

test('the arrow is a shaft and head aligned with the positive flight axis', () => {
  const shape = arrowShape();
  shape.computeBoundingBox();
  const size = shape.boundingBox.getSize(new Vector3());
  assert.ok(size.y > size.x*5 && size.y > size.z*5);
  assert.ok(shape.boundingBox.max.y > -shape.boundingBox.min.y);
  assert.equal(shape.attributes.position.count,shape.attributes.color.count);
  shape.dispose();
});
