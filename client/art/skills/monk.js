import { glint, gold, group, ico, octa, part, put, slab, solid } from '../kit.js';
import { burst, halo, ring, slash } from '../light.js';

const fire = '#ff6736', sun = '#ffca51', aqua = '#43efef', dusk = '#a785ff';
const at = (obj, x, y, k=1, a=0, z=0) => put(obj, { p:[x,y,z], r:[0,0,a], s:k });
const plate = (points, color, p) => part(slab(points,.12,.026),color,{p});
function fist(color) {
  return solid([
    plate([[-.59,.16],[-.41,-.32],[-.4,-.65],[.32,-.67],[.42,-.36],[.55,.24]],color,[0,0,0]),
    ...[-1.5,-.5,.5,1.5].map(i => part(ico(.21,1),'#ffd292',{p:[i*.296,.35-.054*Math.abs(i),.073],s:[.8,1.46,1]})),
    part(ico(.26,1),'#fff1c3',{p:[-.34,.04,.21],s:[1.38,.63,.7],r:[0,0,.27]}),
    plate([[-.44,-.48],[.38,-.36],[.34,-.58],[-.45,-.66]],'#ffda83',[0,0,.08]),
    part(octa(.12), '#fff5ca', {p:[0,-.18,.12]}),
  ],gold());
}
function orb(color) {
  return group(halo(.56,{color}),ring(.26,.034,{color}),glint(.12,.31,color),at(glint(.061,.18,'#fff'),-.12,.12));
}
function petals(color, n=5) {
  return group(...Array.from({length:n},(_,i)=>at(solid([
    plate([[0,0],[-.23,.35],[0,.91],[.22,.37]], i%2 ? '#fff3be' : color,[0,0,0]),
    part(octa(.12),color,{p:[0,.38,.09],s:[.69,2.2,.68]}),
  ],gold()),0,0,1,i*360/n)));
}
function seal(s, color, n) {
  s.add(halo(.94,{color}), ring(.8,.038,{color,gaps:n,ticks:n*3}), burst({n:n*3,inner:.63,outer:1.15,color}));
}
function rosary(s,color,n){
  for(let i=0;i<n;i++) {
    const a = i*2*Math.PI/n;
    s.add(at(group(halo(.25,{color}),solid([part(ico(.132,1),i%2?'#fff1a9':color)],gold())),.72*Math.sin(a),.72*Math.cos(a),1,0,.39));
  }
}
const sweep = color => slash([[-1,-.97,-.1],[-.86,-.37,0],[.54,.65,0]],{color,wide:.31});
export default {
  palmStrike(s){ s.add(sweep(sun), at(fist(fire),.14,.08,1.13,-36)); },
  gatherSpirit(s){ s.add(halo(.88,{color:aqua})); rosary(s,aqua,5); s.add(at(orb(sun),0,0,1.16)); },
  throwSphere(s){ s.add(sweep(aqua),at(sweep(dusk),.18,-.16),at(orb(sun),.36,.32,1.55,0,.2)); },
  ironFists(s){ for (const d of [-1,1]) s.add(at(fist(aqua),.39*d,.04,.83,25*d)); },
  fury(s){ seal(s,fire,8); s.add(at(petals(fire,9),0,0),at(fist('#b31f44'),0,0,1.09,8,.29)); },
  risingPalm(s){ for(let i=0;i<3;i++)s.add(at(fist([dusk,fire,sun][i]),i*.42-.43,i*.3-.32,.61+i*.13,-27,i*.3)); },
  deepBreath(s){ seal(s,dusk,4); s.add(petals(aqua,4),at(orb(aqua),0,0,1,0,.22)); },
  asuraStrike(s){ s.add(burst({n:9,inner:.39,outer:1.05,color:fire})); rosary(s,sun,5); s.add(at(fist('#d54735'),0,.04,.86,-25,.23),at(glint(.21,.56,'#ffe7af'),.44,.4,1,-15,.49)); },
  tigerStep(s){for(let i=-1;i<=1;i++) s.add(at(sweep(i?fire:sun),i*.27,0,1,-15));},
  stoneStance(s){ seal(s,sun,3); s.add(at(petals(sun,3),0,0),at(orb(fire),0,0,.89,0,.21)); },
  rootedFeet(s){ s.add(at(petals(aqua,3),0,-.1,1,180),at(fist(aqua),0,.16,1.05,0,.21)); },
  bellPalm(s){ for(let i=1;i<=2;i++)s.add(at(ring(.29*i,.044,{color:sun}),-.15,.04)); s.add(at(fist(fire),.23,0,.95,-80,.23)); },
  lotusWard(s){ seal(s,aqua,7); s.add(petals(aqua,7),at(orb(dusk),0,0,.97,0,.25)); },
  quietMind(s){ s.add(petals(dusk,5)); rosary(s,dusk,3); s.add(at(orb(aqua),0,0,1.48)); },
  diamondBody(s){ seal(s,sun,4); s.add(at(petals(sun,4),0,0,1,45),at(solid([part(octa(.51),aqua)],gold()),0,0,1,0,.25)); },
};
