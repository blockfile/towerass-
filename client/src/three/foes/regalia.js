import { blend } from '../floorStyle.js';
import { guardianLook } from '../guardianLooks.js';
import { creature, lit, octa, part, plate, torus, tube } from './kit.js';

const pairs = [-1, 1];
const ivory = '#ffe6ad';

// Local coordinates run from the spine (0,0) to the outer tip (1,0).
// Each half is a separate joint. Bosses can fold the silhouette in for a
// windup and throw it open on contact without scaling the head or weapon.
function panel(rig, pivot, side, look) {
  const { form, accent, lamp, floor, propertyLevel } = look;
  const mid = blend('#111329', accent, .35);
  const deep = blend('#091025', accent, .085);
  const metal = blend(ivory, accent, .35);
  const physical = [], fire = [];
  const at = ([x,y,z=0]) => [x*side,y,z];
  const shard = (color, p, w,h,tilt=0, glow=false) => {
    const options={p:at(p),s:[w,h,w*.74],r:[-.1,0,-side*tilt]};
    if (glow) fire.push(lit(octa(1),color,options));
    else physical.push(part(octa(1),color,options));
  };
  const shell = (color, pts, z=0) => physical.push(part(
    plate(pts.map(([x,y])=>[side*x,y]),.036),color,{p:[0,0,z]}));
  const rib = (color, pts, width, end=width) => physical.push(part(
    tube(pts.map(at),t=>width+(end-width)*t,{sides:4,steps:pts.length+1}),color));
  const hoop = (p,r,n=12) => physical.push(part(torus(r,.026,n),metal,{p:at(p)}));
  const gem = (p,r=.055) => shard(lamp,p,r,r*1.43,0,true);
  const crest = (p,r) => {
    hoop(p,r,6);
    gem([p[0],p[1],(p[2]||0)+.025],r*.57);
  };
  const count = 3+Math.min(2,propertyLevel-1);
  switch (form) {
    case 'quills': case 'seraph': case 'fans': case 'mane': {
      const full = form==='seraph', spread = form==='fans' ? 2.46 : 1.67;
      const n=full ? 8 : count+2;
      for(let i=n-1;i>=0;i--) {
        const a=.39-spread/2+spread*i/(n-1);
        const x=Math.cos(a), y=Math.sin(a);
        const l=(form==='mane' ? .68 : .76)-.13*Math.abs(i/(n-1)-.5);
        const cx=.23+x*l*.55, cy=y*l*.55;
        const tilt=Math.PI/2-a;
        shard(i%2?mid:accent,[cx,cy,-i*.023],.126,l*.61,tilt);
        shard(full?ivory:metal,[cx+x*.09,cy+y*.09,.024-i*.023],.043,l*.43,tilt);
        if(i%2===0) gem([cx+x*l*.43,cy+y*l*.43,.05-i*.023],.031);
      }
      crest([.43,0,.15],.17);
      break;
    }
    case 'sails': case 'drake': case 'web': case 'fins': {
      const high = form==='fins'?.36:.69;
      const tip = form==='drake' ? -.24 : .04;
      const spar = [[.06,-.13],[.55,high*.87],[.78,high],[1.07,tip]];
      shell(mid,[...spar,[.89,tip+.07],[.78,-.16],[.63,-.07],[.55,-.27],[.39,-.22],[.21,-.44]]);
      rib(metal,spar,.045,.016);
      for(let i=0;i<4;i++){
        const x=.25+.25*i, y=tip-.26+.08*i;
        rib(accent,[[.63,high*.91,.034],[x,.14,.048],[x+.045,y,.032]],.025,.009);
      }
      if(form==='web'||form==='sails') {
        for(let i=0;i<3;i++){
          const y=.31-i*.18;
          rib(metal,[[.36,y,.06],[.53,y-.12,.06],[.72,y-.07,.06],[.97,y,.06]],.013);
        }
      } else shard(accent,[.83,high-.014,.05],.099,.37,.78);
      gem([.72,high,.06],.071);
      break;
    }
    case 'leaves': case 'boughs': case 'coral': {
      const branches=[[.15,-.19],[.55,.01],[.81,.28],[.86,.64]];
      rib(deep,branches,.118,.022);
      rib(accent,branches.map(([x,y])=>[x,y,.068]),.028,.012);
      for(let i=0;i<5;i++){
        const x=.48+.086*i,y=.035+i*.086,d=i%2 ? -1:1;
        const p=[x+.21*d,y+.21,.03];
        rib(mid,[[x,y,0],[p[0],y+.09,0],p],.053,.02);
        if(form==='leaves') shard(i%2?accent:mid,p,.125,.269,d*.71);
        else if(form==='coral') hoop(p,.065);
        gem(p,.04);
      }
      break;
    }
    case 'scrolls': case 'standards': case 'mantle': case 'torn': {
      const torn = form==='torn', cloth=form==='scrolls' ? ivory : accent;
      const x=form==='mantle'?.84:1;
      shell(deep,[[.11,.22],[x,.5],[x-.02,-.59],[.76,-.38],[.66,-.69],[.48,-.41],[.26,-.55]]);
      shell(cloth,[[.32,.21],[x-.04,.422],[x-.07,-.49],[.72,-.32],[.62,torn?-.63:-.32],[.46,-.29]],.047);
      rib(metal,[[.12,-.24,.04],[.44,.36,.08],[x+.06,.55,.04]],.048,.026);
      shard(mid,[.71,.111,.1],.138,.227,.12);
      gem([.71,.12,.145]);
      if(form==='scrolls') {
        for(let i=0;i<3;i++)rib(deep,[[.59,-.13-i*.05,.096],[.84,-.09-i*.05,.096]],.012);
      } else shard(metal,[.95,.48,0],.071,.227,.57);
      break;
    }
    case 'tendrils': case 'embers': case 'ribs': case 'spines': {
      const flames=form==='embers', curling=form==='tendrils';
      for(let i=0;i<count;i++) {
        const x=.51+.115*i, h=.79-.092*i;
        const path=[[.04,-.18],[x*.65,-.31+i*.09],[x,.11],[x-.15,h*.69],[x+(curling?.16:-.27),h]];
        if(curling)for(const p of path)p[1]*=-.86;
        rib(i%2?mid:metal,path,.096,.006);
        const tip=path.at(-1);
        if(flames||curling)shard(lamp,tip,.036,.15,.27,true);
        else shard(accent,[x-.06,.33,.025],.087,.251,-.38);
      }
      break;
    }
    case 'lanterns': case 'scales': case 'bells': case 'pipes': {
      rib(metal,[[.06,.01],[.41,.37],[.72,.51],[1,.41]],.061,.019);
      for(let i=0;i<3;i++) {
        const x=.49+.22*i, y=.065+.127*Math.sin(i*1.9+floor);
        const base=form==='pipes' ? -.37 : y;
        rib(metal,[[x,.46],[x,base]],form==='pipes'?.083:.015);
        if(form==='scales'){
          rib(accent,[[x-.13,y-.14],[x,y],[x+.13,y-.14]],.012);
          shell(metal,[[x-.14,y-.14],[x,y-.23],[x+.14,y-.14]]);
        } else if(form==='bells') {
          shell(mid,[[x-.055,y+.1],[x+.055,y+.1],[x+.11,y-.13],[x-.11,y-.13]]);
          gem([x,y-.15,.02],.045);
        } else {
          shard(deep,[x,y,.05],.132,.22);
          gem([x,y,.13],.083);
          shard(metal,[x,y-.23,.04],.033,.098);
        }
      }
      break;
    }
    case 'gears': case 'orrery': case 'stars': {
      const p=[.67,.06,.01];
      hoop(p,.318,form==='stars'?6:20);
      hoop(p,.173,form==='orrery'?16:8);
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        const x=.67+.33*Math.sin(a), y=.06+.33*Math.cos(a);
        shard(i%2?mid:accent,[x,y,.019],.069,form==='gears'?.114:.223,a);
        if(!(i%2)) gem([x,y,.08],.033);
      }
      gem([.67,.06,.04],.104);
      break;
    }
    case 'glass': case 'stones': case 'tridents': case 'blades': {
      const broad=form==='stones', steel=form==='blades'||form==='tridents';
      for(let i=0;i<count;i++) {
        const x=.39+.61*i/(count-1), y=.4-.17*i, angle=.13+.19*i;
        const l=steel?.45:broad?.16:.31;
        shard(i%2?accent:mid,[x,y,-.06*i],broad?.21:.093,l,angle);
        shard(steel?metal:lamp,[x,y,.04-.06*i],.022,l*.89,angle,!steel);
        if(steel) {
          const a=x-l*Math.sin(angle), b=y-l*Math.cos(angle);
          shard(metal,[a,b,.02-.06*i],.042,.165,angle+Math.PI/2);
          gem([a,b,.072-.06*i],.035);
        }
      }
      break;
    }
    default: throw new Error('No model for '+form);
  }
  // Give each mantle a second pivot. Gemstones and ribs bend together
  // because they use the same weights in the two existing draw batches.
  const tip = rig.joint(pivot,side*.42,0,0);
  const flex = x => {
    const t=Math.max(0,Math.min(1,(Math.abs(x)-.31)*1.84));
    const k=t*t*(3-2*t);
    return [[pivot,1-k],[tip,k]];
  };
  // Boss-specific roots hold the hinged fronds, fins or relics together.
  // Stagger the individual setting above the local surface of each panel.
  const organic = ['grove','lagoon'].includes(look.place);
  const astral = ['void','summit','observatory'].includes(look.place);
  const mount=organic?.38:.345;
  if (astral) {
    hoop([mount,0,.16],.111,8);
    for(let i=0;i<4;i++) {
      const a=i*Math.PI*.5;
      gem([mount+.13*Math.cos(a),.13*Math.sin(a),.163],.022);
    }
  } else if (organic) {
    for (const d of pairs) {
      rib(metal,[[.09,0,.085],[.25,.106*d,.103],[.39,.05*d,.126],[.47,0,.155]],.022,.009);
    }
  } else {
    shell(metal,[[.16,0],[mount,.158],[.46,0],[mount,-.158]],.121);
    shell(deep,[[.21,0],[mount,.118],[.428,0],[mount,-.118]],.153);
  }
  gem([mount,0,.182],.052);
  rig.soft(pivot,physical,flex);
  rig.soft(pivot,fire,flex,rig.glow);
  return tip;
}

// Add ornaments before the existing skin is batched. The material and bone
// palette are shared with the boss, including its hit flash and fall.
function regalia(look, rig, height, size) {
  const root = rig.joints[0];
  const rest = root?.userData.rest;
  const torso = rest && Math.abs(rest.x)<.1 ? root : null;
  const y=look.level*height-(torso ? rest.y : 0);
  const z=-Math.min(.89,height*.26)-(torso ? rest.z : 0);
  const span=look.span/size;
  const panels=pairs.map(side=>{
    const joint=rig.joint(torso,0,y,z);
    return { joint, tip:panel(rig,joint,side,look) };
  });
  const wing=['drake','fins','quills','seraph','web'].includes(look.form);
  const flowing=['torn','tendrils','scrolls','mantle','fins','leaves','embers'].includes(look.form);
  const flexible=flowing || wing;
  const frequency=wing ? 2.66 : flowing ? 2.07 : 1.64;
  return a=>{
    const phase=a.time*frequency+look.floor*.46;
    const wave=Math.sin(phase);
    for(let i=0;i<2;i++){
      const side=pairs[i], {joint:j,tip}=panels[i];
      // Cloth and wings drag behind a turn. Heavy metal catches up
      // quickly, then settles after the strike.
      const lag=Math.sin(phase-1.13+(flowing?.18*side:0));
      const recoil=a.burst*Math.sin(a.past*11)*Math.exp(-3*a.past);
      tip.rotation.y=side*((flexible?.245:.056)*lag+.21*a.tense-.31*recoil);
      tip.rotation.z=side*((flowing?.18:.048)*lag-.095*a.hit+.115*recoil);
      tip.rotation.x=(wing?.18:.046)*lag+.12*a.go;
      j.scale.setScalar(Math.max(.001,span*(1-.14*a.tense+.08*a.burst)*a.live*a.live));
      j.rotation.y=side*((wing?.19:.055)*wave+.33*a.tense-.24*a.burst+.13*a.go);
      j.rotation.z=side*(wave*.046+.13*a.draw-.14*a.hit+.12*a.burst);
      j.rotation.x=-.15+.053*a.breath;
      j.position.y+=.052*wave+.14*a.tense;
    }
  };
}

export function buildGuardian(build, enemy) {
  const look=guardianLook(enemy.floorId);
  if (look.form==='key') return build();
  const decorate=(rig,h,size)=>regalia(look,rig,h,size);
  return build(decorate);
}
