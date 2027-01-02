import { MathUtils, Vector3 } from 'three';
import { ENEMIES } from '@ascension/shared';
import { guardianLook } from '../three/guardianLooks.js';

const ice = '#52dcff', amber = '#ffd080';
const landing = .29;
const point = new Vector3();

// Use the two server timestamps throughout, including after a tab switch.
// The camera is completely free before the boss can start the first tell.
export function revealPhase(arrival, now) {
  const { start, end } = arrival;
  return end > start ? MathUtils.clamp((now-start)/(end-start),0,1) : 1;
}

function profile(foe) {
  return guardianLook(ENEMIES[foe.view.enemyId].floorId);
}

export function arrivalHeight(t, style='drop') {
  if (t >= landing) return 0;
  const k = t/landing;
  switch (style) {
    case 'breach': return -2.85*(1-k)**4 + .78*Math.sin(k*Math.PI);
    case 'veil': return 1.22*(1-MathUtils.smoothstep(k,0,1));
    case 'grow': return -3.02*(1-k)**2;
    case 'pounce': return 1.57*Math.sin(k*Math.PI);
    case 'march': return .084*Math.sin(k*Math.PI*2)**2;
    case 'forge': return -1.72*(1-k)**3;
    default: return 1.84*(1-k*k);
  }
}

function approach(t, style) {
  const d = style==='march' ? 1.49 : style==='pounce' ? 3.15 : 0;
  return d*(1-MathUtils.smoothstep(t,0,landing));
}

export function revealBoss(game, foe, event, now) {
  const { at:start, wake:end } = event;
  const { vfx, me } = game;
  const arrival = { start, end, x:me?.x, z:me?.z };
  if (!me || game.calm || revealPhase(arrival, now) >= landing) return;
  const look = profile(foe);
  arrival.look = look;
  foe.arrival = arrival;
  const at = new Vector3(foe.x,.07,foe.z);
  const life = start + (end-start)*landing - now;
  const signal = look.floor===1 ? ice : look.lamp;
  if (look.arrival === 'veil') vfx.pillar(at,look.accent,{height:6,radius:1.67,life,power:.84});
  vfx.ring(at, signal, { from:3.1, to:.79, life, width:.055 });
  vfx.emit({ at, n:26, inward:true, color:signal, spread:2, up:3, life, size:.053 });
}

// Trigger the landing once, while the shot is still on screen. A suspended
// tab can skip the whole intro, in which case no old flash should fire.
export function updateArrival(game, foe, now) {
  const t = revealPhase(foe.arrival, now);
  const { look } = foe.arrival;
  const position = foe.actor.object.position;
  position.y = arrivalHeight(t, look.arrival);
  position.z = foe.z - approach(t, look.arrival);
  if (t >= 1) {
    foe.arrival = undefined;
    return;
  }
  if (t >= landing && t < .42 && !foe.arrival.landed && !game.calm && !foe.gone) {
    foe.arrival.landed = true;
    const { vfx } = game;
    const at = new Vector3(foe.x, .07, foe.z);
    if (look.floor!==1) {
      arrivalEffect(game, at, look);
      return;
    }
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

function arrivalEffect(game, at, { arrival, lamp, accent, light, propertyLevel }) {
  const { vfx } = game;
  const soft = arrival==='veil' || arrival==='grow';
  if (!soft) game.jolt(arrival==='march' ? .32 : .64);
  vfx.glow(at,lamp,14);
  vfx.ring(at,light,{to:3.54,width:.074,life:.48});
  vfx.emit({at,color:lamp,n:22,spread:1.34,speed:3,up:5,gravity:6,life:.74,size:.057});
  switch (arrival) {
    case 'pounce': case 'march':
      vfx.puff(at,accent,{n:6,r:.71,spread:1.36,life:.53,rise:.57,opacity:.49});
      for (const turn of [-1,1]) {
        vfx.sweep(at,lamp,{yaw:turn*1.56,r:2.3,arc:2.47,turn,tilt:.13,life:.42});
      }
      break;
    case 'breach':
      vfx.ring(at,accent,{from:1.22,to:4.7,life:.65,width:.061});
      vfx.chunks(at,light,{n:22,size:.07,speed:4,up:5,spread:1.42,life:.66,long:2.1});
      break;
    case 'forge':
      vfx.rubble(at,12,1.68);
      vfx.emit({at,n:31,spread:.82,color:accent,speed:5,up:6,gravity:12,life:.73,size:.061});
      break;
    case 'grow':
      vfx.spikes(at,accent,{n:10,radius:2,height:1.38,life:.73});
      break;
    case 'veil':
      vfx.puff(at,accent,{n:6,r:.82,spread:1.41,life:.68,rise:1.8,opacity:.48});
      vfx.ring(point.copy(at).setY(1.92),lamp,{vertical:true,from:.7,to:2.71,width:.055,life:.68});
      break;
    case 'drop':
      for (let i=0; i<6+propertyLevel; i++) {
        const a=2*Math.PI*i/(6+propertyLevel);
        point.set(at.x+2.19*Math.cos(a),.06,at.z+2.19*Math.sin(a));
        vfx.pillar(point,i%2 ? lamp : accent,{radius:.13,height:2.72,life:.56,power:.84});
      }
      break;
  }
}

// Blend the look target as well as the eye. The normal combat view keeps
// tracking the hero underneath the reveal, ready if the hero moves early.
export function frameBoss(game, boss, now, x, z) {
  const { camera, me, size } = game;
  const arrival = boss.arrival;
  const t = revealPhase(arrival, now);
  const moved = me && Math.hypot(me.x-arrival.x, me.z-arrival.z);
  if (moved > .25) arrival.departure ??= now;
  const exit = arrival.departure == null ? 0 : MathUtils.smoothstep(now-arrival.departure,0,.32);
  const weight = (1-exit)*(1-MathUtils.smoothstep(t,.41,.93));
  if (game.calm || !weight) return;
  const look = arrival.look ?? profile(boss);
  const portrait = look.floor===1 ? .82 : Math.max(.96,look.span*.39);
  const back = Math.max(size.height < 540 ? 1.23 : 1, portrait*size.height/size.width);
  const pan = (1.54 - t*2.7)*(look.floor%2 ? 1 : -1);
  const y = Math.max(0,arrivalHeight(t,look.arrival))*.8;
  const h = look.floor===1 ? 4.61 : MathUtils.clamp(boss.actor.height,3.1,4.76);
  const zoom = Math.max(h/4.47,look.span/3.54,.78);
  const eye = look.arrival==='veil' ? 3.08 : look.arrival==='pounce' ? 1.95 : 2.64;
  const target = boss.z - approach(t,look.arrival)*.72;
  camera.position.lerp(point.set(boss.x+pan, eye*zoom+y+1.95*t, target+(8.27+2.8*t)*back*zoom),weight);
  camera.lookAt(MathUtils.lerp(x,boss.x,weight), MathUtils.lerp(.4,(size.height < 540 ? 2.78 : 2.4)*h/4.47+y,weight), MathUtils.lerp(z,target,weight));
}

// The physical parry/dodge colour stays on the tell. Light from the key
// only traces the strike on release.
function keyStrike(game, mark, at) {
  if (game.calm) return;
  const { s } = mark, { vfx } = game;
  if (s.k === 'line') {
    const dx = Math.sin(s.yaw), dz = Math.cos(s.yaw);
    const distance = Math.min(s.len,game.ground.edge(s.x,s.z,dx,dz));
    const tip = at.clone().addScaledVector(point.set(dx,0,dz),distance);
    vfx.beam(at,tip,ice,{width:.2,life:.28});
    // The key scores the paving, scattering glass at the end of the cut.
    vfx.chunks(tip,ice,{n:9,size:.066,speed:2.3,up:3.1,life:.41,long:2.5});
    for (let d=1; d<distance; d+=1.55) {
      point.set(s.x+dx*d,.18,s.z+dz*d);
      vfx.arc(point,ice,{size:.66,life:.2,roll:Math.sin(d)*1.19});
      vfx.emit({at:point,color:amber,n:4,size:.043,up:3,life:.38,speed:1.35});
    }
  } else if (s.k === 'circle') {
    vfx.sweep(at,ice,{r:s.r,arc:Math.PI*2,life:.32});
    vfx.emit({at,n:19,color:amber,spread:.62,up:4.75,gravity:13,life:.55,size:.065});
    vfx.chunks(at,ice,{n:12,speed:5.7,up:4.4,life:.53,size:.075,long:2.7});
    game.jolt(.49);
  } else if (s.k === 'cone') {
    vfx.sweep(at.clone().setY(.42),amber,{r:s.r*.71,arc:s.arc,yaw:s.yaw,tilt:.15,life:.32});
    vfx.sweep(at.clone().setY(.6),ice,{r:s.r*.88,arc:s.arc,yaw:s.yaw,tilt:.09,life:.23});
  }
}

// Keep the boss's secondary colour close to the caster. The attack school
// still controls the impact on the ground, including mixed-element attacks.
export function strikeEffect(game, mark, at) {
  if (game.calm) return;
  const { foe, s } = mark;
  const look = profile(foe);
  if (look.floor===1) {
    if (s) keyStrike(game,mark,at);
    return;
  }
  const { vfx } = game;
  const origin = foe.actor.at(.48);
  const { accent, lamp, arrival } = look;
  if (arrival==='forge' || arrival==='drop') {
    vfx.chunks(origin,accent,{n:6,size:.079,speed:3.9,up:1.6,life:.34,long:2});
  } else if (arrival==='veil' || arrival==='grow') {
    vfx.ring(origin,accent,{vertical:true,from:.28,to:1.48,width:.046,life:.3});
  } else {
    vfx.arc(origin,accent,{size:1.15,life:.23,roll:arrival==='march' ? -.86 : .62});
  }
  vfx.emit({at:origin,color:lamp,n:7,life:.28,spread:.52,up:1.36,speed:3.74,size:.054});
}
