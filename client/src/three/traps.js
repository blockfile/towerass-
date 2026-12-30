import { Prop, TAU } from './arenaKit.js';
import { box, cone, cyl, ico, octa, torus } from './kit.js';
import { tube } from './shapes.js';

const flat = [Math.PI / 2, 0, 0];
const iron = '#313044', bronze = '#ac6435', gold = '#efb859', silver = '#ccdae2';
const colors = {
  spike:'#ffd995', press:'#ffba42', fire:'#ff7b23', frost:'#83deff',
  web:'#b4fff5', tide:'#47e1ff', arc:'#bf88ff', eclipse:'#f99756',
};
const polar = (angle, radius, height) => [radius*Math.sin(angle), height, radius*Math.cos(angle)];
function each(n, fn) {
  for (let i=0; i<n; i++) fn(i*TAU/n, i);
}
const wire = (points, width, steps = 7) => tube(points, width, { sides: 4, steps });

// All parts are built in local space. Only x/z follow the footprint of the
// plate. The height of a piston or a jet remains in world metres.
function press(base, ram, piston) {
  base.add(cyl(.68,.73,.1,12), iron);
  base.add(cyl(.49,.53,.066,12), bronze, {p:[0,.063,0]});
  base.add(torus(.43,.027,24), gold, {r:flat,p:[0,.11,0]});
  for (const side of [-1,1]) {
    const x = side*.74;
    base.add(cyl(.088,.108,1.55,10),iron,{p:[x,.77,0]});
    for (const y of [.12,1.42]) base.add(cyl(.13,.145,.21,10),bronze,{p:[x,y,0]});
    base.add(cone(.136,.25,10),gold,{p:[x,1.65,0]});
    ram.add(cyl(.147,.14,.4,10),gold,{p:[x,.08,0]});
    ram.add(box(.26,.16,.17),iron,{p:[x*.86,.08,0]});
    piston.add(cyl(.098,.1,1,10),silver,{p:[x,.5,0]});
  }
  // Open centre so the hero can still be seen from above.
  ram.add(torus(.51,.12,24),iron,{r:flat});
  ram.add(torus(.5,.046,24),gold,{p:[0,.105,0],r:flat});
  each(10,a=>{
    ram.add(box(.138,.2,.18),bronze,{p:polar(a,.51,-.113),r:[0,a,0]});
    ram.lit(octa(.048),colors.press,1.35,{p:polar(a,.505,.157)});
  });
}

function spikes(base, inner, outer) {
  base.add(cyl(.81,.88,.11,12),iron);
  base.add(torus(.77,.036,24),bronze,{r:flat,p:[0,.054,0]});
  const spear = (joint,p,h) => {
    const [x,,z]=p;
    base.add(cyl(.115,.129,.077,8),bronze,{p});
    base.add(cyl(.084,.084,.015,8),'#131426',{p:[x,.109,z]});
    joint.add(cyl(.042,.077,h*.68,7),silver,{p:[x,h*.34,z]});
    joint.add(cyl(.083,.057,.085,7),gold,{p:[x,h*.67,z]});
    joint.add(cone(.085,h*.35,7),'#eaf7ff',{p:[x,h*.855,z]});
  };
  spear(inner,[0,.069,0],1.72);
  each(4,a=>spear(inner,polar(a+.4,.325,.069),1.42));
  each(8,(a,i)=>spear(outer,polar(a,.61,.069),i%2 ? 1.17 : 1.33));
}

function silk(base, net, beads) {
  each(8,a=>{
    base.add(wire([polar(a,.83,0),polar(a,.795,.26),polar(a,.728,.32)],t=>.065-.048*t,4), '#675370');
    base.lit(ico(.043),colors.web,1.1,{p:polar(a,.77,.29)});
    net.lit(wire([polar(a,.75,.08),polar(a,.41,.38),polar(a,.18,1.03),[0,1.47,0]],.01), '#a0d2e2',1.14);
    for (const r of [.28,.47,.67]) {
      const y=1.56*(1-r)**2+.068;
      net.lit(wire([polar(a,r,y),polar(a+TAU/16,r*.82,y-.063),polar(a+TAU/8,r,y)],.009,3),
        colors.web,1.09);
      beads.lit(ico(.021), '#ffffff',1.32,{p:polar(a,r,y)});
    }
  });
}

function vent(base, plume, core, fire) {
  const color = fire ? colors.fire : colors.tide;
  base.add(cyl(.57,.65,.1,16),fire ? '#3f212e' : '#1c445b');
  base.add(cyl(.35,.43,.12,16),iron,{p:[0,.084,0]});
  base.lit(cyl(.29,.29,.019,20),color,1.24,{p:[0,.152,0]});
  each(8,a=>{
    base.add(cyl(.079,.131,.22,6),fire ? bronze : '#509b9e',{p:polar(a,.49,.12),r:[.32,a,0,'YXZ']});
    base.lit(octa(.052),color,1.16,{p:polar(a,.49,.24)});
  });
  if (fire) {
    each(7,(a,i)=>{
      const h=1.27+.3*Math.sin(i*4);
      const tongue = tube([polar(a,.24,0),polar(a+.3,.34,h*.35),polar(a+.65,.29,h*.69),
        polar(a+1,.42,h)],t=>.13*(1-t*t)+.003,{steps:7,sides:6});
      plume.lit(tongue,i%2 ? '#ff5323' : '#ff8c16',1.45);
    });
    each(3,a=>core.lit(tube([polar(a,.11,0),polar(a+.66,.16,.55),polar(a+1.6,.12,1.25),
      polar(a+2.2,.26,1.93)],t=>.174*(1-t)+.004,{steps:9,sides:6}),'#ffdc57',1.56));
  } else {
    each(7,(a,i)=>{
      const h=1.15+.28*Math.cos(i*5);
      plume.lit(tube([polar(a,.14,0),polar(a,.25,h*.73),polar(a,.47,h),polar(a,.66,h*.8),
        polar(a,.77,.07)],t=>.086*(1-t)+.013,{steps:10,sides:6}),i%2 ? '#44abff' : '#46ede8',1.22);
      core.lit(ico(.076,1),'#deffff',1.47,{p:polar(a,.466,h),s:[1,1.52,1]});
    });
    core.lit(tube([[0,0,0],[.06,1,0],[-.04,1.55,.05],[0,1.86,-.04]],t=>.18-.15*t,
      {steps:7,sides:8}),'#8cebff',1.22);
  }
}

function frost(base, crags, needles) {
  base.add(cyl(.54,.68,.119,6),'#39658a');
  each(6,(a,i)=>{
    const h=i%2 ? 1.18 : 1.64;
    crags.add(cyl(.086,.155,h*.73,5),'#689cca',{p:polar(a,.414,h*.35),r:[.32,a,0,'YXZ']});
    crags.lit(cone(.088,h*.38,5),colors.frost,1.38,{p:polar(a,.414+h*.164,h*.875),r:[.32,a,0,'YXZ']});
    needles.lit(octa(.089),'#e4ffff',1.44,{p:polar(a+.4,.261,.55),r:[.21,a+.4,0,'YXZ'],s:[1,6.98,1]});
  });
  crags.lit(octa(.213),'#4bc7fe',1.25,{p:[0,.88,0],s:[1,5.45,1]});
}

function coils(base, bolts, heart) {
  each(4,(a,i)=>{
    base.add(cyl(.038,.1,.63,8),iron,{p:polar(a,.64,.31)});
    for (const y of [.25,.36,.47]) base.add(cyl(.098,.092,.054,10),gold,{p:polar(a,.64,y)});
    base.add(ico(.122,1),bronze,{p:polar(a,.64,.665)});
    base.lit(ico(.069),colors.arc,1.31,{p:polar(a,.64,.754)});
    const nodes=[polar(a,.64,.74),polar(a+.18,.5,1.26),polar(a-.18,.46,.96),
      polar(a+.05,.29,1.53),polar(a+.3,.34,1.23),[0,1.82,0]];
    bolts.lit(wire(nodes,.024,14),i%2 ? '#b17dff' : '#ffcfff',1.95);
  });
  heart.lit(ico(.126,1),'#fff9ff',1.85);
  heart.lit(torus(.205,.014,18),colors.arc,1.82,{r:[.33,.2,.5]});
  heart.lit(torus(.222,.014,18),colors.arc,1.82,{r:[1.18,.5,-.8]});
}

function eclipse(base, sun, orbit) {
  base.add(cyl(.635,.7,.136,20),'#241632');
  each(8,a=>base.add(cone(.081,.34,5),bronze,{p:polar(a,.696,.15),r:[.32,a,0,'YXZ']}));
  sun.add(ico(.295,2),'#130d22',{s:[1,1.64,1]});
  sun.lit(torus(.318,.029,32),colors.eclipse,1.62,{r:[-.56,0,0],s:[1,1.37,1]});
  orbit.lit(torus(.482,.017,28,5.32),'#fa91ff',1.4,{r:[1.2,0,.17]});
  each(7,a=>{
    orbit.lit(octa(.075),colors.eclipse,1.46,{p:polar(a,.64,.28*Math.cos(a)),r:[0,a,.45],s:[.52,2.89,1]});
  });
}

const mechanisms = {
  press, spike:spikes, web:silk, eclipse, frost, arc:coils,
  tide:(base,head,drive)=>vent(base,head,drive,false),
  fire:(base,head,drive)=>vent(base,head,drive,true),
};

export function trapParts(type) {
  const body = new Prop(), head = new Prop(), drive = new Prop(), spray = new Prop();
  const color = colors[type];
  mechanisms[type](body, head, drive);
  // Root the mechanism in the path with a recessed, riveted rim.
  body.add(torus(.804,.036,24),iron,{r:flat,p:[0,.03,0]});
  each(8,a=>{
    body.add(cyl(.05,.073,.117,6),type==='web' ? '#4e5a76' : bronze,{p:polar(a,.804,.055)});
    body.lit(octa(.033),color,1.04,{p:polar(a,.804,.12)});
  });
  // The whole spray is a single draw. Each shard has a different initial
  // velocity. Its scaled offset is linear in time, with gravity on the group.
  each(18,(a,i)=>{
    const drop=type==='tide';
    const h=drop ? .088 : type==='frost' ? .11 : .055;
    spray.lit(drop ? ico(.032) : octa(.032),i%3 ? color : '#fff2d2',1.51,{
      p:polar(a,.52+.37*Math.sin(i*7)**2,1.16+Math.cos(i*4)*.44),
      r:[.63,a,0,'YXZ'],s:[.72,h/.032,1],
    });
  });
  return {body, head, drive, spray};
}

const ramp = (t,a,b) => {
  const u=Math.max(0, Math.min(1, (t-a)/(b-a)));
  return u*u*(3-2*u);
};

// No pre-strike motion. firedAt first appears in the authoritative hit
// snapshot. Every frame, including the first frame after a reconnect, is
// a function of that timestamp rather than a count of received packets.
export function poseTrap(model, marker, now, calm) {
  const [,head,drive,spray]=model.children;
  const {type,r,yaw=0,firedAt}=marker;
  model.rotation.y=yaw;
  model.scale.set(r,1,r);
  const age = firedAt == null ? Infinity : now-firedAt;
  const hit = age >= 0 && age < (calm ? .32 : 1.24);
  const phase = calm ? 0 : now;
  const t = hit ? (calm ? .22 : age) : 1.24;
  const thrust = (1-ramp(t,.24,1.12)) * (.34+.66*ramp(t,0,.095));
  const follow = ramp(t,.032,.186)*(1-ramp(t,.41,1.21));
  const spin = calm ? 0 : thrust;
  spray.visible = !calm && t < .63;
  if (spray.visible) {
    const s=t/.63;
    spray.scale.set(.28+.72*s, .14+2.24*s, .28+.72*s);
    spray.position.y=.07-3.92*s*s;
  }
  switch (type) {
    case 'press': {
      const drop = (1-ramp(t,.22,1.18))*(.67+.33*ramp(t,0,.07));
      head.position.y=1.39-1.07*drop;
      drive.position.y=head.position.y;
      drive.scale.y=1.44-head.position.y;
      break;
    }
    case 'spike':
      head.position.y=drive.position.y=.068;
      head.scale.y=.113+thrust;
      drive.scale.y=.136+follow;
      break;
    case 'web':
      head.position.y=drive.position.y=.146;
      head.scale.y=drive.scale.y=.098+1.05*thrust;
      head.rotation.y=drive.rotation.y=.074*spin*Math.sin(t*16);
      break;
    case 'tide':
    case 'fire': {
      const fire=type==='fire';
      head.position.y=drive.position.y=.16;
      head.scale.y=(fire ? .115 : .19)+thrust*(1.11+.15*Math.sin(phase*23));
      drive.scale.y=fire ? .127+follow*(1.14+.12*Math.cos(phase*16)) : head.scale.y;
      head.rotation.y=phase*(fire ? 1.13 : .62);
      drive.rotation.y=fire ? -phase*1.74 : head.rotation.y;
      break;
    }
    case 'frost':
      head.scale.y=.14+thrust;
      drive.scale.y=.23+1.42*follow;
      break;
    case 'arc':
      head.visible=hit && (calm || t < .73);
      head.scale.y=.59+.42*thrust;
      head.position.y=.74*(1-head.scale.y);
      head.rotation.y=spin*.128*Math.sin(t*39);
      drive.position.y=.15+1.63*thrust;
      drive.rotation.y=phase*1.3;
      drive.scale.setScalar(.5+thrust);
      break;
    case 'eclipse':
      head.position.y=.33+1.13*thrust;
      head.scale.setScalar(.52+.56*thrust);
      head.rotation.y=phase*.48;
      drive.position.y=.29+.98*thrust;
      drive.rotation.y=-phase*.95-2.28*spin;
      drive.rotation.z=.31*spin*Math.sin(t*7);
      break;
  }
}
