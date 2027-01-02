import { seeded } from './kit.js';
import * as THREE from 'three';
import { compactScene } from '../lib/graphics.js';
import { TAU } from './arenaKit.js';

// Original heraldry, drawn in a two-metre square. The symbols are inlaid
// into the stone, never projected like a combat marker.
const seals = {
  gate:'M-.8 .85V-.14Q0-1.62 .8-.14V.85M-.43 .85V0Q0-.87 .43 0V.85M0-.38V.18',
  pool:'M-1 0Q-.5-.7 0 0T1 0M-1 .43Q-.5-.27 0 .43T1 .43M0-.99L.18-.58 0-.4-.18-.58Z',
  banner:'M-.68 .9V-.86L.18-.67 .86-.81 .75 .29 .19 .51-.68 .26M.18-.67V.51',
  cairn:'M-1 .77L-.79 .36 .69 .29 1 .77ZM-.62 .09L-.47-.28 .31-.41 .53 .09ZM-.28-.51L0-.93 .24-.55Z',
  lamp:'M0-.98L.65-.32 .43 .61 0 .94-.43 .61-.65-.32ZM0-.47L.19 .16 0 .53-.19 .16Z',
  spindle:'M-.49-.96L.51 .96M.49-.96L-.51 .96M-.85-.55L.85 .55M.85-.55L-.85 .55M0-.61L.69 0 0 .61-.69 0Z',
  moon:'M.4-.84A.91 .91 0 1 0 .84 .4A.77 .77 0 0 1 .4-.84ZM.57-.57L.68-.32 .57-.18 .46-.32Z',
  ship:'M-.99 .26L-.48 .78H.52L1 .26ZM0 .26V-.98L-.76 .03H0M.14-.8L.76 .03H.14Z',
  tree:'M0 .9V-.8M0 .54Q-.76 .22-.81-.32M0 .54Q.76 .22 .81-.32M0-.13L-.52-.7M0-.13L.52-.7',
  ribs:'M0-.85V.91M-.38 .79Q-1 .06-.49-.5Q0-.89 .49-.5Q1 .06 .38 .79M0-.18L-.76 .19M0-.18L.76 .19M-.55 .59L0 .22 .55 .59',
  kite:'M0-1L.78-.26 0 .75-.78-.26ZM0-1V1M-.78-.26H.78',
  scales:'M0-.99V.87M-1-.59L0-.45 1-.59M-1 .28Q-.68 .84-.35 .28L-.7-.52ZM1 .28Q.68 .84 .35 .28L.7-.52ZM-.45 .89H.45',
  sun:'M0-.52A.52 .52 0 1 0 .01-.52ZM0-.99V-.66M0 .99V.66M-.99 0H-.66M.99 0H.66M-.75-.75L-.46-.46M.75-.75L.46-.46M-.75 .75L-.46 .46M.75 .75L.46 .46',
  pipes:'M-.73 .55V-.37H-.43V.77M-.16 .92V-.91H.16V.92M.43 .77V-.37H.73V.55',
  press:'M-.91-.73H.91V-.38H.21V.07H.7V.38H-.7V.07H-.21V-.38H-.91ZM-.8 .78H.8',
  shell:'M0 .96Q-1.4-.22-.7-.58Q0-1.2 .7-.58Q1.4-.22 0 .96ZM0 .88V-.79M-.61-.55L0 .88 .61-.55',
  harp:'M-.72-.74Q0-.26 .8-.89L.33 .68Q-.48 1.14-.72-.74ZM-.2-.54V.38M.18-.56V.61M.5-.68V.09',
  arc:'M-.9 .52Q0-1.75 .9 .52M-.55 .52Q0-.8 .55 .52M0-.9V.88',
  crystal:'M0-1L.75-.19 0 .98-.75-.19ZM-.75-.19H.75M0-1L.27-.19 0 .98-.27-.19Z',
  mirror:'M0-.93A.63 .69 0 1 0 .01-.93ZM0 .47V.99M-.3-.13L.18-.58M-.08 .08L.33-.32',
  dial:'M0-.91A.91 .91 0 1 0 .01-.91ZM0-.64V0L.61 .26M-.2 .2L.2-.2',
  star:'M0-1L.22-.24 1 0 .22 .24 0 1-.22 .24-1 0-.22-.24Z',
  throne:'M-.42 .44L-.61-.88 0-.54 .61-.88 .42 .44M-.84 .07L-.6 .42V.88M.84 .07L.6 .42V.88M-.6 .42H.6',
  crane:'M-.52 .88V-.79L.8-.53H-.85M.43-.53V.06Q.95 .5 .43 .67Q.17 .71 .17 .4',
  forge:'M-.99-.42H.99Q.79 .08 .36 .07L.64 .61H-.64L-.36 .07Q-.79 .08-.99-.42ZM0-.81V-.43',
  book:'M0-.54Q-.41-.84-.91-.64V.64Q-.41 .43 0 .78Q.41 .43 .91 .64V-.64Q.41-.84 0-.54V.78M.23-.27L.65-.37M-.23-.27L-.65-.37',
  chain:'M-.17-.23L.37-.81Q1.15-.91 .78-.26L.24 .19M.17 .23L-.37 .81Q-1.15 .91-.78 .26L-.24-.19M-.46 .46L.46-.46',
  perch:'M0 .92V-.06L-.47-.65-.97-.86-.8-.25 0 .27 .8-.25 .97-.86 .47-.65 0-.06',
  table:'M-.94-.28H.94V.05H-.94ZM-.61 .05L-.72 .76M.61 .05L.72 .76M0-.28V-.58L-.24-.88H.24L0-.58',
  blades:'M-.69 .77L.47-.57 .83-.84 .67-.38-.5 .61M.69 .77L-.47-.57-.83-.84-.67-.38 .5 .61M-.8 .16L-.21 .77M.8 .16L.21 .77',
  wheels:'M0-.84A.84 .84 0 1 0 .01-.84ZM0-.86V.86M-.86 0H.86M-.62-.62L.62 .62M-.62 .62L.62-.62',
  skull:'M-.39 .77V.39Q-1.38-.7 0-.94Q1.38-.7 .39 .39V.77ZM-.52-.17L-.16 .04M.52-.17L.16 .04M0 .43V.77',
  bust:'M-.42-.6Q0-1.16 .42-.6L.29 .16 .86 .59V.8H-.86V.59L-.29 .16ZM-.34-.21H.34',
  vault:'M-.86 .75V-.72H.86V.75ZM0-.37A.36 .36 0 1 0 .01-.37ZM0-.58V.58M-.58 0H.58',
  bell:'M-.82 .48Q-.5 .18-.5-.35Q0-1.17 .5-.35Q.5 .18 .82 .48ZM-.24 .55Q0 1.09 .24 .55M0-.77V-.99',
  eclipse:'M0-.84A.84 .84 0 1 0 .01-.84ZM-.67 .46Q-.74-.62 .44-.7M-1 0H1',
};

export function layMosaic(site, look, lights) {
  const { floor, lamp, accent, place, motif, propertyLevel } = look;
  const canvas=document.createElement('canvas');
  const res=compactScene()?1024:1536;
  canvas.width=canvas.height=res;
  const c=canvas.getContext('2d');
  c.translate(res/2,res/2);
  c.scale(res/24,res/24);
  const ink='#090f258a', gilt=look.light+'9a';
  const mark=(path,width,color,fill)=>{
    const shape=typeof path==='string'?new Path2D(path):path;
    if(fill) { c.fillStyle=fill; c.fill(shape); }
    c.lineWidth=width; c.strokeStyle=color; c.stroke(shape);
  };
  const ring=(r,w,col)=>{
    const p=new Path2D();
    p.arc(0,0,r,0,TAU);
    mark(p,w,col);
  };
  const repeat=(n,fn)=>{
    c.save();
    for(let i=0;i<n;i++){fn(i);c.rotate(TAU/n);}
    c.restore();
  };
  const n=6+(floor%5)*2, r=2.22+propertyLevel*.19;
  const wash=c.createRadialGradient(0,0,0,0,0,12);
  wash.addColorStop(0,ink);
  wash.addColorStop(.32,'#10193128');
  wash.addColorStop(.75,accent+'17');
  wash.addColorStop(1,'#0b102b9a');
  c.fillStyle=wash;c.fillRect(-12,-12,24,24);
  ring(10.75,1.62,ink);
  ring(r,.38,ink);
  for(const a of [r-.21,r+.21,9.94,11.54]){
    ring(a,.102,ink); ring(a,.048,gilt); ring(a-.103,.021,lamp+'98');
  }
  repeat(n*12,i=>mark('M0 11.06V'+(i%3?11.32:11.46),.032,gilt));
  const natural=['lagoon','grove'].includes(place);
  const sharp=['glacier','canyon','foundry'].includes(place);
  const star=['void','summit','observatory'].includes(place);
  repeat(n,i=>{
    const x=i%2?.78:1.16;
    const y=7.2+(i%2?0:propertyLevel*.49);
    const path=natural ? 'M0 3Q'+(x*2)+' 6 0 '+y+'Q-'+(x*2)+' 6 0 3Z'
      : sharp ? 'M0 9.6L'+x+' 6 0 '+y+' -'+x+' 6Z'
      : star ? 'M0 3L'+x+' 6 0 '+y+' -'+x+' 6Z'
      : 'M-.9 9V7.2Q0 4.8 .9 7.2V9L0 9.66Z';
    mark(path,.041,look.light+'62','#090f2525');
    mark('M0 10.1L.56 10.55 0 11.03-.56 10.55Z',.046,gilt,accent+'6d');
    mark('M0 10.29L.16 10.54 0 10.83-.16 10.54Z',.028,lamp,lamp+'b0');
    if (natural || star) mark('M0 3.3V'+y,.026,gilt);
  });
  repeat(n*2,()=>mark('M-.13 '+r+'l.13-.15 .13 .15-.13 .15Z',.019,gilt,lamp+'89'));
  c.save();
  c.scale(1.77,1.77);
  mark(seals[motif],.136,ink);
  mark(seals[motif],.061,look.light+'c5');
  c.restore();
  // Cut a different ornamental band round each seal. These strokes
  // are baked once and can never cover a telegraph.
  repeat(n*2,i=>{
    const span = (i%2 ? 1.55 : 1.05) * 8/n;
    if (natural) {
      mark('M0 9.82Q'+span+' 8.81 0 8.09Q-'+span+' 8.81 0 9.82Z',.028,gilt);
      mark('M0 9.56V8.54',.026,lamp+'78');
    } else if (sharp) {
      mark('M-.46 9.74L0 9.21 .46 9.74M-.25 9.65L0 9.38 .25 9.65',.033,gilt);
    } else if (star) {
      mark('M-.43 9.47L-.075 9.36 0 8.9 .075 9.36 .43 9.47 .075 9.55 0 9.88-.075 9.55Z',.026,gilt,accent+'4e');
    } else {
      mark('M-.46 9.72Q0 8.77 .46 9.72M-.31 9.64Q0 9.17 .31 9.64',.032,gilt);
    }
  });
  const random=seeded(floor*3821);
  c.save();
  c.globalCompositeOperation='destination-out';
  c.fillStyle='#0006';
  for(let i=0;i<(res>1024 ? 2550 : 1030);i++) {
    c.beginPath();
    c.ellipse(24*random()-12,24*random()-12,.018+.32*random(),.014+.034*random(),random()*3.14,0,TAU);
    c.fill();
  }
  c.restore();
  for (const [x,z] of lights) {
    const pool=c.createRadialGradient(x,z,0,x,z,4.5);
    pool.addColorStop(0,lamp+'b8'); pool.addColorStop(.49,lamp+'39'); pool.addColorStop(1,lamp+'00');
    c.fillStyle=pool; c.fillRect(x-4.5,z-4.5,9,9);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const surface=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false});
  surface.addEventListener('dispose',()=>map.dispose());
  const circle=new THREE.Mesh(new THREE.CircleGeometry(11.94,112),surface);
  circle.name='Inlaid '+motif;
  circle.rotation.x=-Math.PI/2;
  circle.position.y=.019;
  circle.renderOrder=-3;
  site.add(circle);
}
