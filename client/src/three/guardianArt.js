import { Prop, TAU } from './arenaKit.js';
import { cone, cyl, ico, octa, torus } from './kit.js';
import { tube } from './shapes.js';

// Roadside sculptures share a silhouette with the outer wall of the boss
// chamber. Merge copies into existing scenery batches. None are hazards.
export function guardianArt({ property, lamp }, { wall, trim, stone, cloth }) {
  const p = new Prop();
  const arc = (points, width) => tube(points,width,{sides:5,steps:9});
  const flat = [Math.PI/2,0,0];
  const sides = [-1,1];
  const plinth = () => {
    p.add(cyl(.74,1.1,1.05,10),wall,{p:[0,.39,0]});
    p.add(cyl(.94,.8,.14,10),trim,{p:[0,.94,0]});
  };
  switch (property) {
    case 'poison':
      // Broad, spotted caps and luminous gills.
      for (const [x,h,k] of [[.25,2.46,1],[-.84,1.37,.58],[.91,.88,.41]]) {
        p.add(arc([[x,0,0],[x-.28,h*.5,.16],[x,h,0]],t=>k*(.38-.18*t)),stone);
        p.lit(ico(k,1),lamp,1.1,{p:[x,h,0],s:[1.1,.18,1.1]});
        p.add(ico(k,1),'#893679',{p:[x,h+.3*k,0],s:[1.21,.56,1.21]});
        for (let i=0;i<5;i++) p.lit(ico(.124*k),lamp,1.1,{p:[x+.8*k*Math.sin(i*1.26),h+.68*k,.8*k*Math.cos(i*1.26)]});
      }
      break;
    case 'fire':
    case 'ice':
      for (const d of [-1,0,1]) {
        const fire = property==='fire';
        const x=d*.87,h=d?2.41:3.9, tilt=[0,d*.22,-d*.31];
        p.add(cyl(.27,.59,h*.72,7),fire?'#472939':'#447fbc',{p:[x,.31*h,0],r:tilt});
        p.lit(cone(.29,h*.37,7),lamp,1.17,{p:[1.23*x,.82*h,0],r:tilt});
        if (fire) for (const y of [.31,.47]) p.lit(cyl(.46,.48,.082,7),lamp,1.42,{p:[x,y*h,0],r:tilt});
        else p.add(octa(.47),'#b3efff',{p:[x*.67,.65,.43],s:[.87,2.3,1],r:tilt});
      }
      break;
    case 'water':
      for (const d of sides) {
        p.add(arc([[0,0,0],[.32*d,1,.17],[1.12*d,2.21,0],[d,3.34,-.1],[.55*d,3.62,0]],t=>.4-.33*t),trim);
        p.lit(arc([[0,.4,0],[.83*d,1.15,.67],[1.22*d,1.94,.43],[1.46*d,1.98,0]],t=>.15-.11*t),lamp,1.23);
      }
      p.lit(ico(.61,2),'#d3ffff',1.24,{p:[0,2.51,0]});
      break;
    case 'undead':
      for (const d of sides) for (let i=0;i<3;i++) {
        const k=1-i*.16,z=i*.56-.63;
        p.add(arc([[d*.67,-.12,z],[d*1.36*k,1.45*k,z],[d*1.11*k,2.74*k,z],[d*.18,3.51*k,z]],t=>.31-.28*t),'#d2c1a7');
      }
      p.lit(octa(.43),lamp,1.48,{p:[0,1.65,0],s:[1,1.81,1]});
      break;
    case 'earth':
    case 'neutral':
      for (let i=0;i<5;i++) {
        const k=1.49-i*.2;
        p.add(ico(k,1),i%2 ? stone : wall,{p:[.14*Math.sin(i*4),.33+i*.62,0],s:[1,.41,.92],r:[.09,i*.6,.075]});
      }
      p.lit(octa(.33),lamp,1.23,{p:[0,3.38,0],s:[1,1.52,1]});
      break;
    case 'wind':
      plinth();
      for (let i=0;i<3;i++) p.add(torus(.84+.14*i,.092,21,5.44),i===1 ? stone : trim,
        {p:[0,1.52+i*.89,0],r:[1.02,i*2.1,.1,'YXZ']});
      p.lit(arc([[0,1,0],[.37,1.76,.21],[-.38,2.74,.31],[0,3.75,0]],t=>.16-t*.13),lamp,1.41);
      break;
    case 'ghost':
      plinth();
      for(const d of sides) {
        p.add(arc([[.65*d,.89,0],[1.05*d,2.3,.03],[.72*d,3.42,0],[0,3.97,0]],.135),stone);
        p.lit(arc([[.68*d,.89,0],[.89*d,2.26,.03],[.66*d,3.3,0],[0,3.66,0]],.049),lamp,1.21);
      }
      p.add(ico(.77,2),cloth,{p:[0,2.28,0],s:[1,1.71,.17]});
      p.lit(octa(.26),lamp,1.36,{p:[0,2.32,.18],s:[1,1.92,.39]});
      break;
    case 'holy':
    case 'shadow': {
      plinth();
      const halo = property==='holy';
      p.add(torus(.82,.07,22),trim,{p:[0,2.62,0]});
      p.add(ico(.6,1),halo?'#fbdf9b':'#1a1028',{p:[0,2.62,0]});
      p.lit(torus(.64,.059,22),lamp,1.44,{p:[0,2.62,.22]});
      for (let i=0;i<12;i++) {
        const a=TAU*i/12;
        p.add(octa(.15),i%2 ? trim : stone,{p:[1.12*Math.sin(a),2.62+1.12*Math.cos(a),0],s:[1,i%2?1.54:3.45,1],r:[0,0,-a]});
      }
      p.lit(torus(.68,.036,18),lamp,1.16,{p:[0,1.08,0],r:flat});
      break;
    }
  }
  return p;
}
