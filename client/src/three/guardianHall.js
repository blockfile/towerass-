import { compactScene } from '../lib/graphics.js';
import { votives } from './vaultFire.js';
import { Prop, TAU, banner, brazier, color, column, crystal, mix, shade } from './arenaKit.js';
import { box, cyl, ico, octa, torus } from './kit.js';
import { tube } from './shapes.js';
import { layMosaic } from './guardianMosaic.js';

const sides = [-1, 1];

// Forked trunks frame the skyline. The hanging lights are the ends of
// the branches in the grove and a trail of pearls on the reef.
function branches(p, look, stone, side) {
  const { place, lamp, accent, cover } = look;
  const reef = place === 'lagoon';
  const bark = reef ? mix(stone,accent,.59) : stone;
  const stem = (points, width, tint) => p.add(tube(points,t=>width*(1-.87*t),{steps:7,sides:6}),tint);
  stem([[0,-.2,0],[.39*side,1.6,0],[0,3,.11],[-.7*side,4.8,0],[0,6.4,0]],.59,bark);
  for (let i=0;i<6;i++) {
    const d=sides[i%2], y=1.24+i*.74;
    const x=d*(1.52+.68*Math.sin(i*.9)), z=i%3*.46-.29;
    stem([[side*(.47-.22*i),y,0],[x*.71,y+.32,z],[x,y+1.18,z],[x-d*.14,y+2.3,z]],.25,bark);
    if (reef) {
      stem([[x*.83,y+.59,z],[x+d*.56,y+.78,z],[x+d*.67,y+1.56,z]],.18,accent);
      for (let k=0;k<3;k++) p.lit(ico(.12-k*.032),lamp,1.3,{p:[x+d*(.63-.11*k),y+1.61+k*.34,z]});
    } else {
      for (let k=0;k<3;k++) p.add(ico(.83,1),mix(cover,accent,.12+.22*k),{
        p:[x+.48*d*k,y+2.06-k*.18,z-.27*k],s:[1.64,.86,.93],r:[.12,.46*k,-d*.27],
      });
      p.add(cyl(.024,.024,1.58,4),accent,{p:[x,y+1,z+.39]});
      p.lit(octa(.13),lamp,1.25,{p:[x,y+.21,z+.39],s:[1,2,1]});
    }
  }
}

function sanctuary(s, p, look, stone, trim) {
  const { lamp, accent, place, floor }=look;
  for (const side of sides) {
    const x=side*1.32;
    p.merge(column(s,{h:5.7,r:.31,tint:stone,band:trim}),{at:[x,0,0]});
    p.add(cyl(.02,.53,2.3,8),trim,{p:[x,6.84,0]});
  }
  if (place==='citadel') {
    p.add(box(3.94,.33,.55),trim,{p:[0,5.36,0]});
    p.merge(banner(s,{w:2.08,h:3.98+floor%3*.41,tint:accent,emblem:trim}),{at:[0,5.17,.35]});
    for (let i=-1;i<=1;i++) p.add(octa(.32),trim,{p:[i*.6,5.86,0],s:[1,1.92,1]});
    return;
  }
  p.add(box(2.56,4.2,.44),stone,{p:[0,2.1,0]});
  for(let i=-2;i<=2;i++) {
    const h=4.85-Math.abs(i)*.47;
    p.lit(box(.38,h,.09),i%2 ? lamp : accent,.73,{p:[i*.46,.36+h*.5,.25]});
    p.lit(octa(.25),i%2 ? lamp : accent,.73,{p:[i*.46,h+.35,.25],s:[1,2.8,.17]});
    p.add(torus(.29,.045,4),trim,{p:[i*.46,2.35,.37],s:[1,3.8,1]});
  }
  for (const d of sides) p.add(tube([[d*1.25,2.7,.29],[d*1.17,4.67,.29],[0,6.28,.29]],.12),trim);
  p.add(torus(.76,.11,20),trim,{p:[0,4.07,.49]});
  p.add(torus(.58,.055,4),stone,{p:[0,4.07,.49]});
}

function instrument(s, p, look, trim, stone, at, side) {
  const { lamp, accent, place, floor }=look;
  const summit=place==='summit';
  const dial=new Prop();
  p.add(cyl(.41,.97,2.75,8),stone,{p:[0,1.27,0]});
  p.add(torus(2.15,.157,36),trim,{p:[0,4.07,0]});
  const n=summit ? 32 : 10+floor%5;
  for (let i=0;i<n;i++) {
    const a=i*TAU/n, r=summit ? 2.64 : 1.68;
    const o={p:[r*Math.sin(a),r*Math.cos(a),0],r:[0,0,-a],s:[1,summit ? (i%2 ? 5 : 9) : 2.23,.84]};
    dial.lit(octa(.16),i%2 ? lamp : accent,i%2 ? 1.12 : .85,o);
  }
  for (const d of sides) dial.lit(torus(1.49,.044,29),lamp,1.13,{r:[.51,d*.83,0]});
  dial.lit(ico(.41,1),accent,1.3);
  s.mover(dial,{at:[at[0],4.07,at[2]],ry:-side*.36},(g,t)=>{ g.rotation.z=side*t*(summit?.08:.21); });
}

function backdrop(s, look, stone, trim, side) {
  const { place, floor, lamp, accent, propertyLevel }=look;
  const p=new Prop();
  const at=[side*(4.89+floor%4*.54),0,-12.92];
  s.foot(at[0],at[2],stone,1.64);
  p.add(cyl(1.71,1.86,.46,10),stone,{p:[0,.05,0]});
  p.add(cyl(1.73,1.73,.083,10),trim,{p:[0,.2,0]});
  switch(place) {
    case 'grove': case 'lagoon':
      branches(p,look,stone,side);
      break;
    case 'citadel': case 'chapel':
      sanctuary(s,p,look,stone,trim);
      break;
    case 'canyon':
      for (let i=0;i<3;i++) {
        const x=side*(i-1)*.78, h=5.3+1.18*i;
        const path=[[x,0,0],[x+side*.52,h*.47,-.41],[x,h*.81,-.58],[x-side*1.86,h,-.3]];
        p.add(tube(path,t=>.47*(1-t*t),{steps:10,sides:7}),mix('#efe2bd',trim,i*.28));
        for(let j=1;j<=3;j++) p.add(cyl(.52,.52,.094,7),trim,{p:[x+.48*side,h*(.24+j*.08),-.29]});
      }
      for(let i=0;i<4;i++) p.add(ico(.89),mix(stone,accent,i*.13),{p:[0,.41+i*.65,.68],s:[1.49-i*.21,.6,.81],r:[0,i,.14]});
      break;
    case 'foundry':
      for (let i=-1;i<=1;i++) {
        const h=i ? 3.06+side*i*.73 : 5.22+floor%3*.48, x=i*1.21;
        p.add(cyl(.58,.72,h,9),stone,{p:[x,h/2,0]});
        for (const y of [.21,h*.63,h-.14]) p.add(cyl(.72,.75,.25,9),trim,{p:[x,y,0]});
        for (let j=-1;j<=1;j++) p.lit(box(.11,h*.41,.1),lamp,1.4,{p:[x+j*.26,h*.36,.62-.06*Math.abs(j)]});
        p.flame([x,h,0],i ? 1.4 : 2.1);
      }
      break;
    case 'glacier':
      p.merge(crystal(s,{n:8,h:6.9,r:.78,tint:accent,tip:look.light,glow:1.4,spread:1.45}));
      for (let i=0;i<3;i++) p.lit(torus(1.89-.33*i,.046,6),lamp,1.17,{p:[0,1.46+i*.53,.44],r:[1.28,.06*i,.11*i]});
      break;
    case 'void': {
      const debris=new Prop();
      for (let i=0;i<9;i++) {
        const a=i*TAU/9;
        const o={p:[Math.sin(a)*1.69,Math.cos(a)*2.69,.42*Math.sin(3*a)],r:[.23*i,i*.67,-a]};
        debris.add(ico(.49+i%3*.17),mix(stone,accent,.18),o);
        debris.lit(torus(.68,.042,6),lamp,1.2,o);
      }
      s.mover(debris,{at:[at[0],3.6,at[2]]},(g,t)=>{
        g.position.y=3.73+.36*Math.sin(t+side);
        g.rotation.y=.42*Math.sin(t*.63+side);
        g.rotation.z=.27*Math.cos(t*.58)*side;
      });
      p.lit(octa(.62),accent,1.23,{p:[0,3.6,0],s:[1,2.32,1]});
      break;
    }
    case 'observatory': case 'summit':
      instrument(s,p,look,trim,stone,at,side);
      break;
  }
  for (let i=0;i<propertyLevel;i++) {
    p.lit(octa(.127),lamp,1.4,{p:[(i-(propertyLevel-1)*.5)*.42,.11,1.69]});
  }
  s.put(p,{at,ry:-side*.36});
}

// A recessed eclipse behind the last gate keeps the Ascendant's face
// in silhouette against the dawn, even with glow enabled.
function eclipse(s, trim) {
  const p=new Prop();
  p.add(cyl(4.78,4.78,.44,64),'#241a3c',{r:[Math.PI/2,0,0]});
  for (const r of [3.88,4.51,4.76]) p.add(torus(r,.052,64),trim,{p:[0,0,.24]});
  for (let i=0;i<32;i++) {
    const a=i*TAU/32;
    p.lit(octa(.12),i%2 ? '#ffc361' : '#ffada2',.96,{
      p:[Math.sin(a)*4.2,Math.cos(a)*4.2,.28],r:[0,0,-a],s:[1,i%2 ? 1.8 : 3.7,1],
    });
  }
  s.put(p,{at:[0,3.5,-16.91]});
}

// Only the mosaic crosses the playing field. Illumination comes from
// the existing key and rim lights and painted pools, even on phones.
export function dressHall(s, look, realm) {
  const { accent, lamp, place, floor }=look;
  const stone=mix('#161834',accent,.16), trim=mix(realm.trim,look.light,.46);
  for (const light of s.object.children) {
    if (light.isHemisphereLight) {
      light.intensity *= .82;
      light.color.lerp(color('#acc8e9'),.29);
      light.groundColor.lerp(stone,.28);
    } else if (light.isDirectionalLight) {
      light.color.lerp(color(light.castShadow ? look.light : accent),light.castShadow ? .24 : .52);
      light.intensity *= light.castShadow ? 1.03 : 1.16;
    }
  }
  if (place==='summit') eclipse(s,trim);
  const lights=[], jewels=[];
  if (place==='foundry') s.flameColor=lamp;
  for (const side of sides) {
    backdrop(s,look,stone,trim,side);
    for(const angle of [.27+floor%3*.046,1.03+floor%5*.052,1.86]) {
      const [x,z]=s.at(side*angle,12.61);
      const h=angle>1.5 ? .34 : angle>1 ? 1.01 : .65;
      lights.push([x,z]);
      s.foot(x,z,stone,.55);
      const p=new Prop();
      p.add(cyl(.43,.59,h,8),stone,{p:[0,h*.5,0]});
      p.add(cyl(.58,.51,.13,8),trim,{p:[0,h,0]});
      if (['chapel','citadel','foundry','canyon'].includes(place)) {
        p.merge(brazier(s,{h:.16,tint:trim,size:1.06}),{at:[0,h,0]});
      } else {
        jewels.push([x,h+.54,z,.84]);
        p.lit(octa(.23),lamp,1.31,{p:[0,h+.54,0],s:[1,1.73,1]});
        p.add(torus(.44,.049,6),shade(trim,1.18),{p:[0,h+.54,0]});
      }
      s.put(p,{at:[x,0,z],ry:-side*angle});
    }
  }
  // Batch all the fires, including any supplied by the region, before
  // the site builder would otherwise turn them into solid cones.
  const compact = compactScene();
  const fire = s.all.flames.splice(0).map(({p,size})=>[...p,size]);
  votives(s,fire,compact,s.flameColor);
  votives(s,jewels,compact,lamp,true);
  layMosaic(s,look,lights);
}
