// Run with node client/art/architecture.mjs. These are linear data textures.
// Each channel holds an independent repeating pattern, with bevel lighting
// baked in so a whole facade needs one lookup even on a small phone.
import { crc32, deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';
import { seeded } from '../src/three/kit.js';

function texture(name, n, paint) {
  const u32 = value => { const b = Buffer.alloc(4); b.writeUInt32BE(value); return b; };
  const chunk = (id, data) => {
    const bytes = Buffer.concat([Buffer.from(id), data]);
    return Buffer.concat([u32(data.length), bytes, u32(crc32(bytes))]);
  };
  const pixels = Buffer.alloc(n * (n * 3 + 1));
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const sample = paint((i+.5)/n, 1-(j+.5)/n);
    for (let c = 0; c < 3; c++)
      pixels[j*(n*3+1)+1+3*i+c] = Math.round(255*clamp(sample[c]));
  }
  const header = Buffer.concat([u32(n),u32(n),Buffer.from([8,2,0,0,0])]);
  writeFileSync(new URL('../src/assets/landscape/'+name+'.png',import.meta.url),Buffer.concat([
    Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',header),
    chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))
  ]));
}

const rand = seeded(7147), tau = 2*Math.PI;
const clamp = t => Math.max(0,Math.min(1,t));
const fract = t => t-Math.floor(t);
const noise = (x,y) => fract(Math.sin(x*192.35+y*784.22)*791.65);
const ridge = (x,w) => Math.exp(-((x/w)**2));
texture('craft',512,(u,v)=>{
  const speckle = (rand()-.5)*.068;
  // Staggered round-ended slate. Project the lower course into the gaps.
  const row = Math.floor(v*8);
  let slate;
  for (let j = row; j >= row-1; j--) {
    const col = u*8 + (j%2)*.5;
    const x = fract(col)-.5;
    const k = noise((Math.floor(col)+8)%8,(j+8)%8);
    const y = v*8-j-.09-.06*k-.31*(1-Math.sqrt(1-4*x*x));
    if (y < 0) continue;
    const edge = Math.min(.5-Math.abs(x),y);
    slate = .53+.19*(k-.5)-.14*y+.19*ridge(edge-.045,.025)-.31*ridge(edge,.021);
    slate += .025*Math.sin(56*x+4*Math.sin(y*3));
    break;
  }
  const knot = Math.hypot(4*(u-.51),v-.36);
  const veins = u*40+Math.sin(v*tau*2)*.2+.6*Math.cos(v*tau+u*tau*3)+2.3*ridge(knot,.16);
  const grain = .5+.09*Math.sin(veins*tau)+.042*Math.cos(veins*5*tau)+.06*Math.sin(veins*tau/4)
    -.2*ridge(knot,.07)-.15*ridge(knot-.13,.018);
  const h = v*8+.025*Math.sin(u*4*tau);
  const w = u*4+.5*(Math.floor(h)%2)+.014*Math.sin(v*9*tau);
  const x = fract(w), y = fract(h);
  const d = Math.min(x*2,2-x*2,y,1-y)+speckle*.38;
  const stone = .47+.17*noise(Math.floor(w)%4,Math.floor(h)%8)-.28*ridge(d,.046)
    + .13*ridge(d-.068,.039)*(y>.5 || x<.06 ? 1:-.48);
  return [slate+speckle,grain+speckle,stone+speckle];
});

// A fan of leaves with individual ribs. Red is coverage, green is light.
// Pairs of crossed and bent sprays break the silhouette of each crown.
const leaves = [];
for (let i=0;i<88;i++) {
  const a = rand()*tau, d = Math.sqrt(rand())*.34;
  const angle = a+(rand()-.5)*1.9;
  leaves.push([Math.cos(a)*d,Math.sin(a)*d,Math.cos(angle),Math.sin(angle),
    .082+rand()*.076,.033+rand()*.049,.28+rand()*.58]);
}
texture('leaf-fan',256,(u,v)=>{
  let k = 0;
  for (const [x,y,c,s,length,width,tint] of leaves) {
    const a = u-.5-x, b = v-.5-y;
    const t = (a*c+b*s)/length;
    if (Math.abs(t)>1) continue;
    const q = (b*c-a*s)/width+.23*t*t;
    if (Math.abs(q)>1-t*t) continue;
    k = tint*(.88+.14*t+.08*Math.sin(q*4)+.21*ridge(q,.036))+.04*rand();
  }
  return [k ? 1 : 0,k,0];
});
