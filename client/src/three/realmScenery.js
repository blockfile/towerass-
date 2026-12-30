import * as THREE from 'three';
import { bake, box, cone, cyl, ico, octa, part, plate, rough, seeded } from './kit.js';
import { treeShape } from './grove.js';

// All shapes here grow outside the playable trail. A whole stand of one
// species is a single instanced mesh, including trim and crown details.
const TAU = Math.PI*2;
const stone = '#a49c88', gold = '#f8b756', marble = '#ffefd2';

function ruin(add, alt, n, tint) {
  const h = alt ? 3.8 + n%4 : 6.2;
  const capital = (x) => {
    add(cyl(.93,1.05,1,8),stone,[x,.06,0]);
    add(cyl(.56,.74,h,12),tint,[x,h/2,0]);
    for (const y of [.7,h-.44,h-.1]) add(cyl(.79,.8,.23,10),stone,[x,y,0]);
    add(box(1.88,.4,1.82),marble,[x,h+.18,0]);
  };
  capital(-1.45);
  if (alt) {
    add(cyl(.82,1.08,2.38,10),stone,[1.22,.61,0],[.07,0,-.23]);
    add(rough(ico(1.02),.12,n),tint,[.23,.05,.26]);
  } else {
    capital(1.45);
    for (let i=0;i<9;i++) {
      const a = Math.PI*(i-4)/9;
      add(box(.64,.74,1.19),i===4 ? gold : tint,[1.5*Math.sin(a),h+.52+1.5*Math.cos(a),0],[0,0,-a]);
    }
    add(box(.085,.88,.085),gold,[0,h+1.31,0]);
    add(octa(.38),'#ffa541',[0,h+.61,0],null,[1,1.78,1]);
  }
}

function hoodoo(add, alt, n) {
  const bands=['#4c2e40','#914533','#d16436','#f6a457','#b75133','#823337'];
  const h=alt ? 1.45 : .93;
  // Vary the ledges and widths along a continuous sandstone stack.
  let y=-1, radius=1.96;
  for (let j=0;j<9;j++) {
    const rise=(j===2 || j===6 ? .18 : .92)*h;
    const top = j===8 ? 1.56 : 1.47+.49*Math.cos(j*1.63+n*.4);
    add(cyl(top,radius,rise,9),bands[(j+n)%bands.length],[0,y+rise/2,0]);
    radius=top; y+=rise;
  }
  add(cyl(1.88,2.09,.65,9),'#ffab6c',[0,y+.21,0]);
  if (alt) add(cyl(.54,1,2.45,7),'#802c2a',[.37,y+1.61,0]);
  else add(ico(1,1),'#b74627',[.26,y+.65,0],null,[1.3,.64,1.27]);
}

function reef(add, alt, n, light) {
  const color=alt ? '#fc8875' : '#52e7e5';
  // Each branching fan sways with one phase across the whole colony.
  const stem=(x,y,len,r,a,depth)=>{
    const dx=Math.sin(a)*len, dy=Math.cos(a)*len;
    add(cyl(.54*r,r,len,light ? 5 : 7),depth ? '#216a8a' : color,
      [x+dx*.5,y+dy*.5,0],[0,0,-a]);
    if (depth) for (const sign of [-1,1])
      stem(x+dx,y+dy,len*.67,r*.66,a*.63+sign*(.41+.11*Math.sin(y+n)),depth-1);
    else add(ico(.25),color,[x+dx,y+dy,0],null,[1,1.55,.87]);
  };
  add(ico(1.48,1),'#255773',[0,.24,0],null,[1.39,.71,1]);
  stem(0,.33,2.37,.42,.18*Math.sin(n),3);
  for (let i=-1;i<=1;i++) {
    add(cyl(.38,.65,1.84,8),'#6154a3',[i*1.13,1,.7],[0,0,-i*.27]);
    add(cyl(.46,.48,.17,8),'#c8faf3',[i*1.37,1.91,.7],[0,0,-i*.27]);
  }
}

function glacier(add, alt, n) {
  for (let j=-2;j<=2;j++) {
    const h=9.4-Math.abs(j)*2+Math.cos(j*3+n);
    const a=-j*.18, x=j*.73;
    const azure=alt ? '#3f8dcc' : '#646ecd';
    add(cyl(.64,1.26,h,6),azure,[x,h*.47,j*.42],[0,j,a]);
    add(cone(.64,2.3,6),'#d1ffff',[x-Math.sin(a)*(h*.5+1.12),h*.47+Math.cos(a)*(h*.5+1.12),j*.42],[0,j,a]);
  }
  add(ico(2.12,1),'#ddfaff',[0,.66,0],null,[1.57,.73,1.18]);
}

function bastion(add,alt,n) {
  const h=6.8+n%4;
  const wall=alt ? '#a06a66' : '#d6ad89';
  add(cyl(1.34,1.85,h+1,12),wall,[0,(h-1)/2,0]);
  for (const y of [1,h-2,h-.1]) add(cyl(1.61,1.81,.35,12),stone,[0,y,0]);
  add(cyl(1.84,1.56,.47,12),gold,[0,h+.17,0]);
  for (let i=0;i<8;i++) {
    const a=TAU*i/8;
    const at=(r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
    add(box(.27,1.13,.12),'#493454',at(1.39,h-1),[0,a,0]);
    if (alt) add(box(.61,.95,.48),marble,at(1.5,h+.75),[0,a,0]);
    if (i%2===0) {
      add(plate([[-.56,0],[.56,0],[.56,-2.4],[0,-3],[-.56,-2.4]],.08),'#b52542',at(1.72,h-2.16),[0,a,0]);
      add(octa(.29),gold,at(1.78,h-3.37),[0,a,0],[1,1.83,.48]);
    }
  }
  if (!alt) {
    add(cone(1.92,3.85,12),'#574679',[0,h+2.22,0]);
    add(octa(.33),gold,[0,h+4.23,0],null,[.78,2.14,.78]);
  }
}

function fracture(add,alt,n) {
  const accent=alt?'#61ffdf':'#f59fff';
  if (alt) {
    // Broken door suspended around a vacant centre.
    for (let j=0;j<3;j++) {
      const angle=TAU*j/3 + n;
      add(new THREE.TorusGeometry(2.91,.48,6,8,1.81),'#553389',[0,4.6,0],[0,0,angle]);
      add(new THREE.TorusGeometry(2.39,.069,4,8,1.81),accent,[0,4.6,0],[0,0,angle]);
      const a=angle-.14;
      add(octa(.41),accent,[2.74*Math.cos(a),4.6+2.74*Math.sin(a),0],[0,0,a],[2,1,1]);
    }
    return;
  }
  for (let i=-1;i<=1;i++) {
    const h=i ? 2.2+.61*Math.sin(n+i) : 4.05;
    const x=i*1.62, y=5.2+1.25*Math.sin(n+i), a=i*.42+.2;
    add(octa(1),'#351651',[x,y,i*.33],[0,n,a],[.94,h,.95]);
    add(octa(1),accent,[x+.36,y+.44,i*.33+.23],[0,n,a],[.41,h*.74,.57]);
    add(octa(.31),accent,[x*1.4,y+h+.72,i*.92],[0,n,.18*i],[1,2.1,1]);
  }
  add(new THREE.TorusGeometry(2.17,.085,4,19),accent,[0,4.35,0],[1,0,.5]);
}

function orrery(add,alt,n,light) {
  const height=5.7+Math.cos(n)*1.37;
  const tint=marble, rim=gold;
  const h=height+(alt?1.7:0);
  add(cone(1.83,3.17,8),tint,[0,h-2.72,0],[Math.PI,0,0]);
  add(cyl(1.86,1.62,.34,8),rim,[0,h-1.15,0]);
  add(octa(1.08),'#ffab55',[0,h+.67,0],null,[.79,1.58,.79]);
  for (let j=0; j<2; j++) {
    add(new THREE.TorusGeometry(1.97+.52*j,j ? .088 : .15,5,light?18:28, alt?5.48:TAU),
      rim,[0,h+.67,0],[j ? .88 : .35,j ? -1 : 0,n]);
  }
  for (let j=0;j<5;j++) {
    const a=TAU*j/5;
    add(octa(.37),tint,[1.72*Math.cos(a),h-3.6+.77*Math.sin(n+j),1.72*Math.sin(a)],null,[1,2.69,1]);
  }
}

// Small colonies on the verge provide a close-up cue in each region. Large
// silhouettes stay further away so there is room to see incoming attacks.
function verge(add, region, seed) {
  if (region==='celestial') {
    add(cyl(.39,.54,.43,8),marble,[0,.14,0]);
    add(new THREE.TorusGeometry(.56,.075,4,11,4.75),gold,[0,.53,0],[.22,0,-.21]);
    add(octa(.19),'#ffa639',[.07,.61,0],null,[1,1.6,1]);
  } else if (region==='kings') {
    // Fallen shields marking the old road.
    const tilt=[-.35,0,.18];
    add(cyl(.43,.47,.14,8),gold,[0,.43,0],[1.21,0,.18]);
    add(cyl(.38,.38,.16,8),'#a21d3d',[0,.43,0],[1.21,0,.18]);
    add(octa(.16),gold,[0,.43,0],tilt,[1,1.66,1.1]);
    add(ico(.32),stone,[.33,.11,-.14]);
  } else if (region==='unknown') {
    for (let i=0;i<5;i++) {
      const a=TAU*i/5 + seed;
      add(octa(.16),i%2 ? '#7d56c5' : '#7af6ea',
        [.37*Math.cos(a),.52+.34*Math.sin(a+seed),.31*Math.sin(a)],[.34,a,a],[1,1.86,.5]);
    }
  } else for (let i=-1;i<=1;i++) {
    const h=.78+Math.cos(i*5+seed)*.29;
    const a=-i*(region==='wastes' ? .1 : .39);
    const at=y=>[i*.31-Math.sin(a)*y,Math.cos(a)*y,Math.sin(i+seed)*.19];
    const rot=[0,0,a];
    if (region==='wastes') {
      add(cyl(.17,.25,h,5),'#4e2932',at(h*.4),rot);
      add(cyl(.16,.17,.065,5),'#ff8131',at(h*.9),rot);
      add(cyl(.13,.17,.18,5),'#321d2a',at(h*.9+.12),rot);
    } else if (region==='abyss') {
      add(cyl(.17,.12,h,6),i ? '#e0629e' : '#f09366',at(h*.42),rot);
      add(cyl(.21,.16,.1,6),'#ffbb8a',at(h*.92),rot);
      add(cyl(.132,.13,.02,6),'#792057',at(h*.92+.051),rot);
    } else {
      add(cyl(.17,.26,h,5),'#4690c8',at(h*.42),rot);
      add(cone(.17,.47,5),'#dbffff',at(h*.92+.23),rot);
    }
  }
}

export function landmarkShape(p,seed,alt,light,small=false) {
  const { region }=p;
  if (!small && region==='forest') return treeShape(p,seed,!light);
  const pieces=[];
  const add=(g,c,position,r,s)=>pieces.push(part(g,c,{p:position,r:r??[0,0,0],s,ao:.29,vary:.035}));
  if (small) verge(add,region,seed);
  else if (region==='entrance') ruin(add,alt,seed,'#d3ba8b');
  else if (region==='wastes') hoodoo(add,alt,seed);
  else if (region==='abyss') reef(add,alt,seed,light);
  else if (region==='frost') glacier(add,alt,seed);
  else if (region==='kings') bastion(add,alt,seed);
  else if (region==='celestial') orrery(add,alt,seed,light);
  else fracture(add,alt,seed);
  const g=bake(pieces);
  const {position,normal,color}=g.attributes;
  const flex=new Float32Array(position.count);
  const sun=new THREE.Vector3(-.48,.79,.38).normalize();
  const n=new THREE.Vector3(), rng=seeded(seed);
  for (let i=0;i<position.count;i+=3) {
    const lit=.68+.42*n.fromBufferAttribute(normal,i).dot(sun)+rng()*.052;
    for (let v=i; v<i+3; v++) {
      color.setXYZ(v,color.getX(v)*lit,color.getY(v)*lit,color.getZ(v)*lit);
      if (region==='abyss') flex[v]=Math.max(0,position.getY(v))*.023;
    }
  }
  g.setAttribute('flex',new THREE.BufferAttribute(flex,1));
  g.userData.rock = region!=='abyss';
  g.userData.floating = region==='unknown' || (!small && region==='celestial');
  g.computeBoundingSphere();
  if (g.userData.floating) g.boundingSphere.radius+=.62;
  return g;
}
