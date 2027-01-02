import { Quaternion, Vector3 } from 'three';
import { gesture } from './skillMotion.js';

const TAU = Math.PI*2;
const up = new Vector3(0,1,0), tangent = new Vector3();
const at = (a, yaw, radius, y) => new Vector3(a.x+Math.sin(yaw)*radius, y, a.z+Math.cos(yaw)*radius);

// Sparks start on the facing side of the struck surface, not inside the
// enemy. Only a confirmed strike may emit the hot fragments.
export function contact(v, source, target, effect, color) {
  const dir = target.at().sub(source.at()).setY(0).normalize();
  const point = target.at(.55).addScaledVector(dir,-Math.min(.72,target.radius*.63));
  if (!v.calm && v.thrift >= .65 && ['slash','impact','quake','rend','skysplit','execute','rupture','arrow','knives','holy'].includes(effect)) {
    const axis = dir.clone().negate();
    const count = v.particleScale < .75 ? 2 : 4;
    for (let i=0; i<count; i++) {
      const velocity = axis.clone().applyAxisAngle(up,(i%2===0 ? 1 : -1)*(.45+Math.random()*.92));
      velocity.y = Math.random()*1.16-.24;
      velocity.multiplyScalar(2.8+Math.random()*2.7);
      v.gems.add({ at:point, color:i===0 ? '#fff7de' : color, power:1.9*v.gain, life:.18+i*.038,
        step(o,f) {
          const t = o.age;
          o.p.copy(point).addScaledVector(velocity,t*(1-.34*t));
          o.p.y -= 6*t*t;
          if (o.p.y<.04) o.gone = true;
          o.q.setFromUnitVectors(up,tangent.copy(velocity).setY(velocity.y-12*t).normalize());
          o.s.set(.022,.16,.022).multiplyScalar(1-f*f);
        } });
    }
  }
  dir.y = .1;
  return { at:point, dir };
}

function branches(v, center, yaw, color, radius) {
  for (const side of [-1,1]) {
    let from = at(center,yaw,0,.17);
    const axis = yaw+side*1.39;
    for (let i=1; i<=4; i++) {
      const to = at(center,axis+side*(i%2 ? .22 : -.13),radius*i*.22,.12+.22*(i%2));
      v.beam(from,to,color,{width:.053, life:.14, delay:.013*i, power:1.3});
      from = to;
    }
  }
}

// Erupting ice expands outwards. The tips rise before the powder, then
// break down in reverse order. One instanced pool also carries the thorns.
function eruption(v, center, color, r, thorn) {
  const count = v.particleScale < .75 ? 4 : 8;
  for(let i=0; i<count; i++) {
    const angle = i*2.4;
    const f = Math.sqrt((i+.4)/count);
    const foot = at(center,angle,f*r*.84,.015);
    const h = (.62+Math.sin(i*5)*.25) * Math.min(1.65,r*.67);
    const axis = at({x:0,z:0},angle,thorn ? -.52 : .51,1).normalize();
    v.spears.add({at:foot,color,power:v.gain,delay:f*.16,life:.67+.11*f,step(o,k) {
      const growth = Math.min(1,k*5) * Math.min(1,(1-k)*2.9);
      o.q.setFromUnitVectors(up,axis);
      o.s.set(thorn ? .16 : .28,1,.21).multiplyScalar(h*growth);
    }});
    if (i%2===0) v.puff(foot,thorn ? '#968467' : '#c3e8ff',{n:1,r:.38,spread:.12,rise:.27,life:.44,opacity:.36});
  }
}

// Stat and support magic should stay attached when its recipient moves.
function support(v, c, action) {
  const {a, s, spark, color} = c;
  const wind = action==='vault' || action==='aim' || s.aid?.some(effect=>
    effect.grant?.some(g=>['swift','windWalker','trailWind'].includes(g.id)));
  const armor = action==='block' || action==='ward';
  const song = action==='chord' || action==='pluck';
  const soul = action==='summon' || action==='drain' || action==='spirit';
  const count = v.particleScale<.75 ? 3 : song ? 5 : 7;
  const source = c.caster ?? a;
  if (source!==a && !s.thread) {
    const start = source.at(.62);
    v.wisp(start,a.at(.58),spark,{life:.27,size:.077,arc:.42,trail:.024});
  }
  for (let i=0; i<count; i++) {
    const phase = i*TAU/count;
    const pool = song ? v.notes : wind ? v.kites : v.gems;
    pool.add({at:a.at(.35),color:i%2 ? color : spark,power:1.32*v.gain,
      delay:.024*i, life:wind ? .63 : .79, face:song, step(o,k) {
        const angle = phase + (wind ? 5.8 : soul ? -3.7 : 1.32)*k;
        const origin = a.object.position;
        const spread = armor ? .71+.17*Math.sin(k*3.14) : soul ? 1.08-.9*k : .55+.47*k;
        const rise = armor ? .3+.46*Math.sin(Math.PI*k) : .12+k*(wind ? 1.66 : 2.3);
        o.p.set(origin.x+Math.sin(angle)*spread,origin.y+rise+.09*Math.sin(phase*3+k*6),origin.z+Math.cos(angle)*spread);
        const scale = Math.sin(Math.PI*k);
        if (song) o.s.setScalar(.27*scale);
        else if (wind) o.s.set(.056,.31,.041).multiplyScalar(scale);
        else if (armor) o.s.set(.13,.48,.051).multiplyScalar(scale);
        else o.s.set(.046,.137,.046).multiplyScalar(scale);
        if (!song) o.q.setFromAxisAngle(up,angle).multiply(qTilt.setFromAxisAngle(zAxis,wind ? -1.21 : .14));
      }});
  }
}

const zAxis = new Vector3(0,0,1), qTilt = new Quaternion();

export function releaseEffect(v, c) {
  if (v.calm || v.thrift < .7 || c.i || !c.a) return;
  const { s, spark, color, yaw } = c;
  const action = gesture(s);
  if (s.kind==='aid' || s.kind==='song') {
    if (action!=='vanish') support(v,c,action);
    return;
  }
  const area = ['zone','field','leap'].includes(s.kind);
  const center = area ? c.spot : c.at;
  const r = Math.min(s.r ?? 1.5,4);
  const foot = at(center,yaw,0,.12);
  if (s.kind==='shot') return;
  if (action==='snare' || s.id==='thornRain') {
    eruption(v,center,'#92c665',r,true);
  } else if (action==='tempest' || s.element==='lightning') {
    branches(v,center,yaw,spark,r);
  } else if (s.element==='ice' || s.fx==='frost') {
    eruption(v,center,'#86d6ff',r,false);
  } else if (s.element==='fire') {
    v.blaze(foot,{n:4,reach:r*.58,tall:1.46,life:.58});
    v.puff(foot,'#604552',{n:3,r:.6,spread:r*.38,rise:1.4,life:.88,opacity:.31});
  } else if (s.element==='shadow' || action==='vanish') {
    for (const side of [-1,1]) {
      const source = at(center,yaw+side*1.72,r*.69,.08);
      v.wisp(source, action==='drain' ? c.a.at(.62) : at(center,yaw,0,1.43),spark,
        {arc:.41,size:.09,life:.45,trail:.029});
    }
  } else if (s.element==='poison') {
    v.puff(foot,spark,{n:5,r:.51,spread:r*.61,life:.82,opacity:.26,rise:.61});
  } else if (s.element==='sound') {
    v.chime(c.a.at(.67),spark,{n:3,up:1.2,life:.87,speed:1.45});
  } else if (s.element==='light') {
    v.emit({at:foot,n:19,spread:r*.57,color,speed:1,up:3.14,gravity:-.74,size:.033,life:.62});
  } else if (action==='crush' || action==='land' || action==='palm' || action==='lunge') {
    const strike = at(center,yaw,area ? 0 : .46,.07);
    v.puff(strike,'#c0a082',{n:4,r:.48,spread:.51,rise:.33,life:.45,opacity:.37});
    v.chunks(strike,'#b49982',{n:5,spread:.14,speed:2.9,up:2.2,life:.56,size:.056,power:.8});
  }
}
