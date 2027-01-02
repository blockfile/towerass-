import * as THREE from 'three';
import { compactScene } from '../lib/graphics.js';
import { PAVING, Prop, TAU, arch, banner, brazier, column, gateRing, shade } from './arenaKit.js';
import { votives } from './vaultFire.js';
import { box, cyl, ico, octa, seeded, torus } from './kit.js';

const stone = '#35354b', gold = '#ac7943', light = '#78dbff';
const fires = [-1.48, -1.02, -.49, .49, 1.02, 1.48, 2.04, -2.04];

// Draw the brasswork once. It shares one draw call across all the individual
// tiles and sits below the feet, target markers and attack tells.
function marquetry(site, size) {
  const board = document.createElement('canvas');
  board.width = board.height = size;
  const c = board.getContext('2d');
  c.translate(size/2, size/2);
  c.scale(size/24, size/24);
  const brass = '#c4976497', deep = '#070e1e75', gilt = '#ffe8b295';
  const line = (points, width, color, fill) => {
    c.beginPath();
    for (const [x,y] of points) c.lineTo(x,y);
    if (fill) { c.fillStyle = fill; c.fill(); }
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const ring = (r, width, color) => {
    c.beginPath();
    c.arc(0,0,r,0,TAU);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  };
  const many = (n, draw) => {
    c.save();
    for (let i=0; i<n; i++) { draw(i); c.rotate(TAU/n); }
    c.restore();
  };
  const diamond = (y,w,h,fill,edge) => line([[0,y+h],[w,y],[0,y-h],[-w,y],[0,y+h]],.032,edge,fill);
  ring(10.8,1.45,deep);
  ring(6.7,.49,deep);
  ring(2.8,.78,deep);
  ring(1.25,2.45,'#11173170');
  for (const r of [1.53,2.44,3.2,6.53,6.9,10.14,11.52]) {
    ring(r,.107,'#09182ca6');
    ring(r,.048,brass);
    ring(r-.08,.019,gilt);
  }
  many(144, i => {
    line([[0,10.25],[0,10.25+(i%3 ? .14 : .28)]],.031,gilt);
    line([[0,11.16],[0,11.39]],.024,brass);
    if (!(i%2)) line([[0,6.59],[0,6.81]],.035,gilt);
  });
  many(24, i => {
    diamond(10.85,.38,.34,deep,brass);
    diamond(10.85,.11,.19,'#acebf4ca','#78ede7aa');
    diamond(2.83,.15,.26,deep,gilt);
    if (i%3) return;
    const reach = i%6 ? 8.15 : 9.65;
    line([[-2.54,6.02],[0,reach],[2.54,6.02]],.036,brass);
    line([[-2.54,6.02],[0,3.3],[2.54,6.02]],.033,'#c8a67d77');
    line([[-.66,3.2],[0,6.32],[.66,3.2]],.04,brass,'#b8855c28');
    line([[0,3.2],[0,6.26]],.055,brass);
    diamond(reach-.72,.23,.59,deep,gilt);
    diamond(2,.36,.41,'#c5894e66',brass);
  });
  // A keyhole in the inlaid lock, pointing towards the way back down.
  ring(.47,.14,brass);
  line([[-.12,.49],[-.32,1.17],[.32,1.17],[.12,.49]],.074,gilt,deep);
  // Incised knots and a narrow sunburst around the old brass lock.
  many(48, i=>{
    line([[-.08,3.25],[0,i%3 ? 3.63 : 4.46],[.08,3.25]],.026,brass,'#ffd68c35');
    line([[-.22,10.02],[0,9.73],[.22,10.02]],.023,gilt);
    if (i%3) return;
    c.beginPath();
    c.moveTo(0,9.61);
    c.bezierCurveTo(-1.91,8.54,-1.01,7.94,0,7.03);
    c.bezierCurveTo(1.01,7.94,1.91,8.54,0,9.61);
    c.strokeStyle='#c6b07e89';c.lineWidth=.04;c.stroke();
    diamond(8.41,.29,.65,'#0b2b4466',brass);
  });
  // The same lacquer has worn through in uneven patches. Keep the
  // abrasion under the light pools so the floor carries their colours.
  const rand=seeded(1158);
  c.globalCompositeOperation='destination-out';
  for(let i=0;i<(size<2048 ? 1450 : 4700);i++) {
    const x=24*rand()-12,y=24*rand()-12;
    c.fillStyle=i%4 ? '#0006' : '#000a';
    c.beginPath();
    c.ellipse(x,y,.018+rand()*.39,.011+rand()*.044,rand()*2.7,0,TAU);
    c.fill();
  }
  c.globalCompositeOperation='source-over';
  const edge=c.createRadialGradient(0,0,6,0,0,12);
  edge.addColorStop(0,'#04101c00'); edge.addColorStop(.66,'#02091815'); edge.addColorStop(1,'#020512bf');
  c.fillStyle=edge;c.fillRect(-12,-12,24,24);
  for (const a of fires) {
    const x = Math.sin(a)*12.3, y = -Math.cos(a)*12.3;
    const pool = c.createRadialGradient(x,y,0,x,y,4.15);
    pool.addColorStop(0,'#ffc67fe0');
    pool.addColorStop(.37,'#ff74295e');
    pool.addColorStop(1,'#ff612000');
    c.fillStyle = pool;
    c.fillRect(x-4.4,y-4.4,8.8,8.8);
  }
  const map = new THREE.CanvasTexture(board);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map, transparent:true, depthWrite:false });
  mat.addEventListener('dispose', () => map.dispose());
  const dial = new THREE.Mesh(new THREE.CircleGeometry(11.98, 128), mat);
  dial.rotation.x = -Math.PI/2;
  dial.position.y = .019;
  dial.renderOrder = -3;
  site.add(dial);
}

function roseWindow(site) {
  const at = [0,4.65,-14.1];
  const frame = gateRing(site, { r:4.36, w:.76, depth:1.2, tint:stone, n:32, gap:.02, glow:light });
  frame.add(cyl(4.1,4.1,.15,64),'#10254b',{ r:[Math.PI/2,0,0] });
  for (const r of [3.54,4.02,4.66]) frame.add(torus(r,.067,64),gold,{ p:[0,0,.64] });
  // Each petal is a solid rib over coloured panes. The inner dial rotates
  // independently, so the silhouette of the rose stays still in combat.
  for (let i=0;i<16;i++) {
    const a=i*TAU/16;
    const place = (d,z) => ({ p:[-Math.sin(a)*d,Math.cos(a)*d,z], r:[0,0,a] });
    frame.lit(octa(1), i%2 ? '#264273' : '#126583',.87,{ ...place(2.85,.23), s:[.55,1.16,.07] });
    frame.add(torus(1,.055,20),gold,{ ...place(2.75,.42),s:[.56,1.19,1] });
    frame.lit(octa(.155),light,1.36,place(3.48,.46));
    frame.add(box(.095,1.48,.17),gold,place(1.12,.24));
  }
  site.put(frame,{at});
  const wheel = new Prop();
  for (const r of [1.42,1.68,3.79]) wheel.lit(torus(r,.027,64),light,1.39);
  for(let i=0;i<32;i++) {
    const a=i*TAU/32;
    wheel.lit(octa(1),i%4 ? '#60dfe9' : '#ffd47e',1.7,{
      p:[Math.cos(a)*1.82,Math.sin(a)*1.82,0],r:[0,0,a],s:[i%4 ? .09 : .48,.055,.05],
    });
  }
  site.mover(wheel,{at:[0,4.65,-13.35]},(group,t)=>{ group.rotation.z = t*.073; });
  const crest = new Prop();
  crest.lit(torus(.43,.09,32),'#ffd285',1.21,{p:[0,.34,.9]});
  crest.lit(cyl(.1,.32,.93,8),'#ffd285',1.21,{p:[0,-.52,.9]});
  site.put(crest,{at});
}

export function threshold(site) {
  const rim = (a, r) => [Math.sin(a)*r, 0, -Math.cos(a)*r];
  const compact = compactScene();
  site.haze('#14253f',14,46);
  const lights=[];
  site.light({
    hemi:['#acccff','#655475',.66],
    key:['#ffe1ac',1.73,[-11,11,4]],
    rim:['#7dcaff',1.36,[3,6,-10]],
  });
  site.lamp('#47baff',39,17,[0,5,-8]);
  site.gloss = .69;
  site.pave(PAVING.rings(site.rand,{width:1.34,size:2.06}),{
    tint:(x,z)=>shade('#52637b',.91+.11*Math.cos(Math.hypot(x,z)*1.9)),
    tone:.124, bevel:.047, gap:.044, chips:.36, stains:.27,
  });
  marquetry(site, compact ? 1024 : 2048);
  site.kerb({tint:stone, h:.19, w:.42, size:1.5});
  site.cliff({tint:'#252439', depth:16});
  site.ledge(stone, { w:10, d:6, depth:15 });
  roseWindow(site);
  for (let i=0;i<36;i++) {
    const a=TAU*i/36;
    const depth=site.range(2.6,11);
    const [x,z]=site.at(a,site.range(17,23));
    const p=new Prop();
    p.add(cyl(1.5,2.3,21,8),'#303557',{p:[x,-depth-10.5,z]});
    p.add(cyl(1.68,1.68,.27,8),stone,{p:[x,-depth,z]});
    p.lit(torus(.73,.032,12),'#669fff',1.05,{p:[x,.16-depth,z],r:[Math.PI/2,0,0]});
    site.put(p);
  }
  // Tall structures are behind the fight. The south edge stays open so a
  // hero dodging along the rim never goes behind a column.
  for (const side of [-1,1]) {
    for (let i=0;i<4;i++) {
      const angle=side*(.22+i*.44);
      site.put(arch(site,{w:7.24,h:11,depth:1.6,pier:1.05,tint:stone,trim:gold,style:'pointed'}),
        {at:rim(angle,19),ry:-angle});
      // A raised sill supports the panes above the chasm.
      const sill = new Prop();
      sill.add(box(8.8,12,2.4),'#272d51',{p:[0,-5.67,0]});
      sill.add(box(8.9,.16,2.55),gold,{p:[0,.42,0]});
      site.put(sill,{at:rim(angle,20),ry:-angle});
      for (let j=-1;j<=1;j++) {
        const a=angle+j*.107;
        const pane = new Prop();
        pane.lit(octa(1), j===0 ? '#25417b':'#174170',.91,{p:[0,7,0],s:[1.14,7,.24]});
        pane.lit(box(.09,12,.12),light,.94,{p:[0,7,.28]});
        for (let y=3;y<12;y+=2) pane.add(torus(.8,.08,4),gold,{p:[0,y,.39],s:[1,1.28,1]});
        site.put(pane,{at:rim(a,21),ry:-a});
      }
    }
    for (let i=0;i<3;i++) {
      const a=side*(.41+i*.42);
      site.foot(...site.at(a,14.6),stone,1.28,18);
      const pillar = column(site,{h:12.6,r:.85,tint:stone,sides:12,band:gold});
      for (const y of [1.25,1.57,6.4,9.4]) pillar.add(cyl(.95,.95,.13,12),gold,{p:[0,y,0]});
      pillar.merge(banner(site,{w:1.85,h:6.5,tint:'#933344',emblem:'#ffcf78',bar:gold}),{at:[0,8.56,1.16]});
      site.put(pillar,{at:rim(a,14.6),ry:-a});
      // A recessed bay of candles, chains and narrow finials. The light
      // sources are all outside the collision circle.
      const bank=new Prop();
      bank.add(box(2.92,2.4,1.56),'#292836',{p:[0,-.73,0]});
      bank.add(box(3.04,.15,1.66),gold,{p:[0,.49,0]});
      for (let j=-3;j<=3;j++) {
        const h=.23+.48*(.5+.5*Math.sin(j*4+i));
        const x=j*.38, z=.4*Math.sin(j*5);
        bank.add(cyl(.086,.119,h,7),'#e9b57e',{p:[x,.55+h*.5,z]});
        bank.add(cyl(.14,.14,.08,7),gold,{p:[x,.61,z]});
        lights.push([Math.sin(a)*(13.33-z)+x*Math.cos(a),.53+h,-Math.cos(a)*(13.33-z)+x*Math.sin(a),.3]);
      }
      site.put(bank,{at:rim(a,13.33),ry:-a});
    }
  }
  for (const a of fires) {
    site.foot(...site.at(a,12.64),stone,.69,13);
    const p = brazier(site,{h:1.14,tint:'#bc7539',size:1.3});
    p.flames.length=0;
    const [x,,z]=rim(a,12.64);
    lights.push([x,1.37,z,1.51]);
    p.add(cyl(.29,.48,.84,9),'#302734',{p:[0,.55,0]});
    for(const y of [.26,.39,.97]) p.add(cyl(.47,.5,.068,9),gold,{p:[0,y,0]});
    for(let j=0;j<7;j++){
      const b=TAU*j/7;
      p.add(octa(.102),gold,{p:[.47*Math.cos(b),1.38,.47*Math.sin(b)],s:[1,3.85,1]});
    }
    p.add(cyl(.65,.84,1.7,8),stone,{p:[0,-.76,0]});
    p.add(cyl(.67,.73,.12,8),gold,{p:[0,.12,0]});
    site.put(p,{at:rim(a,12.64),ry:-a});
  }
  votives(site,lights,compact);
  const rng=seeded(277);
  for(let i=0;i<(compact ? 93 : 212);i++) {
    const a=rng()*TAU;
    const [x,z]=site.at(a,11.98-.9*rng()**3);
    site.all.add(ico(.027+rng()*.108),i%4 ? stone : gold,{p:[x,.031,z],s:[1.5,.5,.77],r:[.12,a,.3]});
  }
  site.motes({count:compact ? 80 : 174, area:[14,5,13], size:.063,color:['#ffd18e','#b4faff'], power:2.1,rise:.31,blink:.9});
  site.mist({color:'#599ad5',opacity:.24,radius:[13,19],y:[-1,2],count:6});
}
