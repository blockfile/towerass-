import assert from 'node:assert/strict';
import test from 'node:test';
import { FLOORS } from '@ascension/shared';
import { guardianLook } from '../src/three/guardianLooks.js';
import { PerspectiveCamera, Vector3 } from 'three';
import { arrivalHeight, frameBoss, strikeEffect, revealBoss, revealPhase, updateArrival } from '../src/fight/threshold.js';

function setup(width = 1280, height = 720) {
  const camera = new PerspectiveCamera(40, width/height, .1, 100);
  const me = { x:0, z:5 };
  const home = new Vector3(0,20,16);
  const boss = { x:0, z:-3.5, view:{enemyId:'gatekeeper'} };
  const event = { at:12, wake:14.4 };
  const reset = () => {
    camera.position.copy(home);
    camera.lookAt(0,.4,0);
  };
  const game = { camera, me, size:{width,height}, boss };
  reset();
  return { game, boss, home, event, reset };
}

test('entrance lands on the server clock and the full battle framing is restored before wake', () => {
  for (const [w,h] of [[1280,720],[844,390],[390,844]]) {
    const { game, boss, home, event, reset } = setup(w,h);
    boss.arrival = { start:event.at, end:event.wake, x:0, z:5 };
    const normal = game.camera.quaternion.clone();
    assert.ok(arrivalHeight(revealPhase(boss.arrival,11)) > 1);
    assert.equal(arrivalHeight(revealPhase(boss.arrival,12.7)),0);
    frameBoss(game,boss,12.85,0,0);
    assert.ok(game.camera.position.distanceTo(home) > 1);
    game.camera.updateMatrixWorld();
    const visor = new Vector3(0,3.3,boss.z).project(game.camera);
    assert.ok(Math.abs(visor.x)<.6 && Math.abs(visor.y)<.58);
    reset();
    frameBoss(game,boss,14.32,0,0);
    assert.ok(game.camera.position.equals(home));
    assert.ok(game.camera.quaternion.equals(normal));
  }
});

test('movement exits the reveal early and coming back does not restart it', () => {
  const { game, boss, home, reset } = setup();
  boss.arrival = { start:12, end:14.4, x:0, z:5 };
  game.me.x=1;
  frameBoss(game,boss,12.12,0,0);
  game.me.x=0;
  reset();
  frameBoss(game,boss,12.5,0,0);
  assert.ok(game.camera.position.equals(home));
});

test('late spawn, reduced motion and a missing wake time cannot start an entrance', () => {
  const { game, boss, event } = setup();
  revealBoss(game,boss,event,13);
  revealBoss(game,boss,{at:event.at},12);
  game.calm=true;
  revealBoss(game,boss,event,12);
  strikeEffect(game,{s:{k:'circle'}},new Vector3());
  assert.equal(boss.arrival,undefined);
});

test('the key trail stops at the arena edge even when the thrust travels farther', () => {
  const tips=[];
  const glass=[];
  const game={ground:{edge:()=>3},vfx:{beam:(_,to)=>tips.push(to),emit(){},arc(){},chunks:at=>glass.push(at.clone())}};
  strikeEffect(game,{foe:{view:{enemyId:'gatekeeper'}},s:{k:'line',x:0,z:9,yaw:0,len:13}},new Vector3(0,.1,9));
  assert.deepEqual(glass,tips);
  assert.deepEqual(tips[0].toArray(),[0,.1,12]);
});

test('one landing on a running clock, none on a late return to a suspended tab', () => {
  const { game, boss, event } = setup();
  let jolts = 0;
  game.jolt = () => jolts++;
  game.vfx = { ring(){}, emit(){}, glow(){}, puff(){}, pillar(){} };
  boss.actor = { object: { position:new Vector3() } };
  revealBoss(game,boss,event,12);
  for (const now of [12.21,12.7,12.8,14.4]) updateArrival(game,boss,now);
  assert.equal(jolts,1);
  assert.equal(boss.actor.object.position.y,0);
  assert.equal(boss.arrival,undefined);
  revealBoss(game,boss,event,12);
  updateArrival(game,boss,25);
  assert.equal(jolts,1);
  assert.equal(boss.arrival,undefined);
});

test('all 100 guardians have a distinct design and complete their entrances before combat', () => {
  const designs = new Set();
  const styles = new Set();
  for (const { id, boss:enemyId } of FLOORS) {
    const look = guardianLook(id);
    assert.equal(look.boss,enemyId);
    assert.match(look.accent,/^#[0-9a-f]{6}$/i);
    assert.ok(look.span>0 && look.level>0 && look.level<1);
    designs.add([look.place,look.form,look.motif,look.arrival,look.accent].join('/'));
    styles.add(look.arrival);
    for (const [w,h] of [[1440,900],[844,390],[390,844]]) {
      const { game, boss, event, home, reset } = setup(w,h);
      const position = new Vector3(boss.x,0,boss.z);
      boss.actor = { height:4.5, object:{position}, at:()=>position.clone() };
      boss.view.enemyId=enemyId;
      let landings=0;
      game.jolt=()=>{};
      game.vfx={
        glow(){landings++;}, ring(){}, emit(){}, pillar(){}, spikes(){}, chunks(){},
        sweep(){}, arc(){}, puff(){}, rubble(){}, beam(){},
      };
      revealBoss(game,boss,event,event.at);
      assert.equal(boss.arrival.look,look);
      for (const t of [0,.13,.31,.38,.67,.94,1]) {
        reset();
        const now = event.at + t*(event.wake-event.at);
        updateArrival(game,boss,now);
        if (boss.arrival) frameBoss(game,boss,now,0,0);
        assert.ok([...position.toArray(), ...game.camera.position.toArray()].every(Number.isFinite));
        if (t>.3) assert.deepEqual(position.toArray(),[0,0,boss.z]);
        if (t>.93) assert.ok(game.camera.position.equals(home));
      }
      assert.equal(boss.arrival,undefined);
      assert.equal(landings,1);
      strikeEffect(game,{foe:boss,s:{k:'circle',r:2}},position);
    }
  }
  assert.equal(designs.size,100);
  assert.equal(styles.size,7);
});
