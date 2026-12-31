import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera, Vector3 } from 'three';
import { arrivalHeight, frameKnight, keyStrike, revealKnight, revealPhase, updateArrival } from '../src/fight/threshold.js';

function setup(width = 1280, height = 720) {
  const camera = new PerspectiveCamera(40, width/height, .1, 100);
  const me = { x:0, z:5 };
  const home = new Vector3(0,20,16);
  const boss = { x:0, z:-3.5 };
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
    frameKnight(game,boss,12.85,0,0);
    assert.ok(game.camera.position.distanceTo(home) > 1);
    game.camera.updateMatrixWorld();
    const visor = new Vector3(0,3.3,boss.z).project(game.camera);
    assert.ok(Math.abs(visor.x)<.6 && Math.abs(visor.y)<.58);
    reset();
    frameKnight(game,boss,14.32,0,0);
    assert.ok(game.camera.position.equals(home));
    assert.ok(game.camera.quaternion.equals(normal));
  }
});

test('movement exits the reveal early and coming back does not restart it', () => {
  const { game, boss, home, reset } = setup();
  boss.arrival = { start:12, end:14.4, x:0, z:5 };
  game.me.x=1;
  frameKnight(game,boss,12.12,0,0);
  game.me.x=0;
  reset();
  frameKnight(game,boss,12.5,0,0);
  assert.ok(game.camera.position.equals(home));
});

test('late spawn, reduced motion and a missing wake time cannot start an entrance', () => {
  const { game, boss, event } = setup();
  revealKnight(game,boss,event,13);
  revealKnight(game,boss,{at:event.at},12);
  game.calm=true;
  revealKnight(game,boss,event,12);
  keyStrike(game,{s:{k:'circle'}},new Vector3());
  assert.equal(boss.arrival,undefined);
});

test('the key trail stops at the arena edge even when the thrust travels farther', () => {
  const tips=[];
  const game={ground:{edge:()=>3},vfx:{beam:(_,to)=>tips.push(to),emit:()=>{}}};
  keyStrike(game,{s:{k:'line',x:0,z:9,yaw:0,len:13}},new Vector3(0,.1,9));
  assert.deepEqual(tips[0].toArray(),[0,.1,12]);
});

test('one landing on a running clock, none on a late return to a suspended tab', () => {
  const { game, boss, event } = setup();
  let jolts = 0;
  game.jolt = () => jolts++;
  game.vfx = { ring(){}, emit(){}, glow(){}, puff(){}, pillar(){} };
  boss.actor = { object: { position:new Vector3() } };
  revealKnight(game,boss,event,12);
  for (const now of [12.21,12.7,12.8,14.4]) updateArrival(game,boss,now);
  assert.equal(jolts,1);
  assert.equal(boss.actor.object.position.y,0);
  assert.equal(boss.arrival,undefined);
  revealKnight(game,boss,event,12);
  updateArrival(game,boss,25);
  assert.equal(jolts,1);
  assert.equal(boss.arrival,undefined);
});
