import { MathUtils, Vector3 } from 'three';

const ice = '#52dcff', amber = '#ffd080';
const landing = .29;
const point = new Vector3();

// Use the two server timestamps throughout, including after a tab switch.
// The camera is completely free before the boss can start the first tell.
export function revealPhase(arrival, now) {
  const { start, end } = arrival;
  return end > start ? MathUtils.clamp((now-start)/(end-start),0,1) : 1;
}

export function arrivalHeight(t) {
  return 1.84 * (1 - Math.min(1, t/landing) ** 2);
}

export function revealKnight(game, foe, event, now) {
  const { at:start, wake:end } = event;
  const { vfx, me } = game;
  const arrival = { start, end, x:me?.x, z:me?.z };
  if (!me || game.calm || revealPhase(arrival, now) >= landing) return;
  foe.arrival = arrival;
  const at = new Vector3(foe.x,.07,foe.z);
  const life = start + (end-start)*landing - now;
  vfx.ring(at, ice, { from:3.1, to:.79, life, width:.055 });
  vfx.emit({ at, n:26, inward:true, color:ice, spread:2, up:3, life, size:.053 });
}

// Trigger the landing once, while the shot is still on screen. A suspended
// tab can skip the whole intro, in which case no old flash should fire.
export function updateArrival(game, foe, now) {
  const t = revealPhase(foe.arrival, now);
  foe.actor.object.position.y = arrivalHeight(t);
  if (t >= 1) {
    foe.arrival = undefined;
    return;
  }
  if (t >= landing && t < .42 && !foe.arrival.landed && !game.calm && !foe.gone) {
    foe.arrival.landed = true;
    const { vfx } = game;
    const at = new Vector3(foe.x, .07, foe.z);
    game.jolt(.78);
    vfx.glow(at,ice,14);
    vfx.ring(at,amber,{ to:4.4, width:.075, life:.57 });
    vfx.ring(at,ice,{ to:3, width:.09, life:.45 });
    vfx.emit({ at,n:38,spread:.91,color:amber,speed:4,up:5,gravity:9,life:.82,size:.047 });
    vfx.puff(at,'#719fc4',{n:6,r:.73,spread:1.36,life:.53,rise:.55,opacity:.54});
    for (let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      point.set(at.x+1.98*Math.cos(a),.06,at.z+1.98*Math.sin(a));
      vfx.pillar(point,ice,{radius:.12,height:2.35,life:.55,power:.76});
    }
  }
}

// Blend the look target as well as the eye. The normal combat view keeps
// tracking the hero underneath the reveal, ready if the hero moves early.
export function frameKnight(game, boss, now, x, z) {
  const { camera, me, size } = game;
  const arrival = boss.arrival;
  const t = revealPhase(arrival, now);
  const moved = me && Math.hypot(me.x-arrival.x, me.z-arrival.z);
  if (moved > .25) arrival.departure ??= now;
  const exit = arrival.departure == null ? 0 : MathUtils.smoothstep(now-arrival.departure,0,.32);
  const weight = (1-exit)*(1-MathUtils.smoothstep(t,.41,.93));
  if (game.calm || !weight) return;
  const back = Math.max(size.height < 540 ? 1.23 : 1, .82*size.height/size.width);
  const pan = 1.54 - t*2.7;
  const y = arrivalHeight(t)*.8;
  camera.position.lerp(point.set(boss.x+pan, 2.64+y+1.95*t, boss.z+(8.27+2.8*t)*back),weight);
  camera.lookAt(MathUtils.lerp(x,boss.x,weight), MathUtils.lerp(.4,(size.height < 540 ? 2.78 : 2.4)+y,weight), MathUtils.lerp(z,boss.z,weight));
}

// The physical parry/dodge colour stays on the tell. Light from the key
// only traces the strike on release.
export function keyStrike(game, mark, at) {
  if (game.calm) return;
  const { s } = mark, { vfx } = game;
  if (s.k === 'line') {
    const dx = Math.sin(s.yaw), dz = Math.cos(s.yaw);
    const distance = Math.min(s.len,game.ground.edge(s.x,s.z,dx,dz));
    const tip = at.clone().addScaledVector(point.set(dx,0,dz),distance);
    vfx.beam(at,tip,ice,{width:.2,life:.28});
    for (let d=1; d<distance; d+=1.55) {
      point.set(s.x+dx*d,.18,s.z+dz*d);
      vfx.emit({at:point,color:amber,n:4,size:.043,up:3,life:.38,speed:1.35});
    }
  } else if (s.k === 'circle') {
    vfx.sweep(at,ice,{r:s.r,arc:Math.PI*2,life:.32});
    vfx.emit({at,n:19,color:amber,spread:.62,up:4.75,gravity:13,life:.55,size:.065});
    game.jolt(.49);
  } else if (s.k === 'cone') {
    vfx.sweep(at.clone().setY(.6),ice,{r:s.r*.88,arc:s.arc,yaw:s.yaw,tilt:.09,life:.23});
  }
}
