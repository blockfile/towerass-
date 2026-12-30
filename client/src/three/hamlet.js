import * as THREE from 'three';
import { Prop, shade } from './arenaKit.js';
import { box, cyl, lerp, taper } from './kit.js';

// The same village lines the hills outside Lastlight and the Tower approach.
export function cottage(s, roofs, x, z, w, h, d, k) {
  const fractAt = (a,b) => .5+.5*Math.sin(a*5.23+b);
  // A short tiled catslide, a timbered gable and recessed leaded windows.
  // The houses sit below the travelling camera, so keep both sides detailed.
  const color = s.pick(['#d5ab87','#baa098','#f3cd9e']);
  const slate = s.pick(roofs), oak = '#563c3b', trim = '#a47751';
  const q = new Prop().add(taper(w,w*.95,h+3,d,d*.97),color,{p:[0,h/2-1.5,0],finish:'plaster'});
  const rise = w*(.47+.21*fractAt(x,z));
  const zFace = d/2;
  const peak = w*(.13*fractAt(z,x)-.065);
  for (const side of [-1,1]) {
    // Three separate overlapping courses with an upswept lip.
    const cornice = side*w*.62;
    for (let i=0; i<3; i++) {
      const edge = u => [lerp(cornice,peak,u), h+rise*u**1.46];
      const [a,low] = edge(i/3), [b,high] = edge(Math.min(1,(i+1.08)/3));
      q.add(box(Math.hypot(b-a,high-low)+.08,.105,d*1.18), shade(slate,.88+i*.12),
        {p:[(a+b)/2,(low+high)/2+.055,0],r:[0,0,Math.atan2(high-low,b-a)],finish:'slate'});
    }
    const eave = zFace*side;
    const gable = new THREE.ShapeGeometry(new THREE.Shape([[-w*.5,0],[w*.5,0],
      [w*.31,.25*rise],[side*peak,rise],[-w*.31,.25*rise]]
      .map(v=>new THREE.Vector2(...v))));
    q.add(gable,color,{p:[0,h,eave],r:[0,side<0 ? Math.PI : 0,0],ao:.38,finish:'plaster'});
    q.add(box(w+.17,.17,d*.05),oak,{p:[0,h,eave],finish:'beam'});
    q.add(box(.13,rise,.15),oak,{p:[peak,h+rise*.48,eave]});
    for (const u of [-.45,0,.45]) q.add(box(.13,h+.2,.15),oak,{p:[u*w,h*.5,eave],finish:'timber'});
    q.add(box(.14,.22,d+.22),trim,{p:[side*w*.52,h-.12,0],finish:'beam'});
    q.lit(new THREE.CircleGeometry(.215*k,10),'#ffc475',1.35,
      {p:[peak,h+.35*rise,eave+side*.09],r:[0,side<0 ? Math.PI : 0,0]});
    for (const u of [-.225,.225]) {
      const shape = new THREE.Shape();
      shape.moveTo(-.31,-.43).lineTo(.31,-.43).lineTo(.31,.11)
        .quadraticCurveTo(.31,.46,0,.54).quadraticCurveTo(-.31,.46,-.31,.11);
      const glass = new THREE.ShapeGeometry(shape,3);
      const pos = [u*w,h*.59,eave+side*.034];
      const options = {p:pos,r:[0,side<0 ? Math.PI : 0,0],s:k};
      if (s.rand() < .78) q.lit(glass, s.pick(['#ffb352','#ffe196']),s.range(.98,1.52),options);
      else q.add(glass,'#3c3248',options);
      q.add(box(.052,.85*k,.08),oak,{p:[pos[0],pos[1],eave+side*.08]});
      q.add(box(.8*k,.1,.27),trim,{p:[pos[0],pos[1]-.44*k,eave+side*.06]});
    }
  }
  q.add(cyl(.115,.155,d*1.24,7),trim,{p:[peak,h+rise+.05,0],r:[Math.PI*.5,0,0]});
  q.add(taper(.4*k,.61*k,w*.66,.47*k,.66*k),'#955f53',{p:[w*.29,h+w*.32,d*.23],finish:'brick'});
  q.add(box(.64*k,.15,.63*k),oak,{p:[w*.29,h+w*.64,d*.23]});
  return q;
}
