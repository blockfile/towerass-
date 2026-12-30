/** A bone mask and ribbed tabard remain recognisable under both promotion mantles. */
import * as THREE from 'three';
import { fit, form, oval } from './atelier.js';
import { attach, cone, cyl, ease, joint, octa, part, plate, taper, torus } from './kit.js';
import { lamp, lights } from './monsters/common.js';

const BONE = '#e4d6b5';
const IVORY = '#fff0cf';
const INK = '#0e1124';
const SIDES = [-1, 1];
const soul = job => job === 'harbinger' ? '#f592ef' : '#68ffdb';

const GOLD = '#efbb62';
const BRONZE = '#a76333';

export function necromancerChest(c, trim, plateColor) {
  return [
    form([[-.04,.174,.116],[.076,.156,.117],[.22,.171,.129],[.368,.226,.146],[.44,.221,.125],[.484,.145,.089]],c.cloth,{n:16}),
    part(plate([[-.18,.43],[.18,.43],[.093,.12],[0,.028],[-.093,.12]],.025),c.cloth2,{p:[0,0,.137]}),
    form([[.39,.292,.198],[.419,.311,.212],[.472,.237,.179],[.525,.135,.131]],c.cloth2,{n:16}),
    form([[.397,.306,.207],[.413,.315,.219]],GOLD,{n:16}),
    ...SIDES.flatMap(d=>[
      form([[.368,.115,.116],[.453,.153,.172],[.51,.108,.146],[.548,.016,.074]],plateColor,{p:[d*.283,0,-.012]}),
      form([[.382,.133,.141],[.411,.149,.164]],trim,{p:[d*.283,0,-.012]}),
      ...[0,1,2].flatMap(i=>{
        const z = .103 - i*.13;
        return [
          form([[.436,.047,.061,z,d*.348],[.51,.059,.055,z-.018,d*.403],
            [.588,.033,.045,z-.048,d*.461],[.641-i*.021,.004,.005,z-.117,d*.478]],BONE,{n:7}),
          part(octa(.049),GOLD,{p:[d*.356,.458,z+.042],s:[.96,1.3,.85]})
        ];
      }),
      ...[0,1,2,3].map(i=>part(plate([[0,0],[d*(.171-i*.023),.076-i*.005],[d*(.123-i*.021),.032-i*.004],[0,-.017]],.024),
        i===0?GOLD:BONE,{p:[d*.016,.292-i*.057,.163]})),
    ]),
    part(octa(.095),GOLD,{p:[0,.396,.219],s:[.88,1.34,.47]}),
    part(octa(.069),INK,{p:[0,.396,.248],s:[.82,1.29,.49]}),
    part(octa(.02),BRONZE,{p:[0,.187,.169],s:[.89,3.4,.96]})
  ];
}

function coronet(j, metal, gem, glows) {
  // A separate bone keeps the diadem free of the hood when the head turns.
  const crown = j.crown = joint(j.head,0,.54,-.025);
  const jewels = [];
  const band = [
    form([[-.028,.171],[.005,.184],[.042,.191]],BRONZE,{n:24}),
    part(torus(.185,.014,24),GOLD,{p:[0,.027,0],r:[Math.PI/2,0,0]}),
    part(torus(.17,.011,24),IVORY,{p:[0,-.021,0],r:[Math.PI/2,0,0]})
  ];
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5;
    const h=i % 2 ? .094 : .169;
    const rim = (w,rise,at) => plate([[-w,.017],[-w*.53,.058],[0,rise],[w*.53,.058],[w,.017],[0,-.045]],.023)
      .rotateX(.31).translate(0,0,at).rotateY(a);
    band.push(part(rim(.068,h,.178),i%2?GOLD:IVORY),part(rim(.041,h*.78,.194),GOLD));
    if(!(i%2)) jewels.push(part(octa(.028),'#fff',{p:[.214*Math.sin(a),.041,.214*Math.cos(a)],s:[.68,1.6,.68]}));
  }
  fit(crown,band,metal);
  glows.push(lights(crown,jewels,gem));
}

export function necromancerHood(j, c, job, trim, crest, solid, glows, metal, gender) {
  const lich = job === 'lich';
  const omen = job === 'harbinger';
  const tint = soul(job);
  const gem = lamp(tint,1.7);
  const hood = [
    form([[-.052,.081],[.14,.077]],INK),
    form([[-.016,.189,.174,-.024],[.036,.237,.219,-.047],[.19,.238,.241,-.032],
      [.302,.206,.211,-.029],[.38,.128,.162,-.083],[.427,.058,.082,-.153],[.448,.006,.006,-.21]],c.cloth,{n:20}),
    // The mask sits inside a recessed, gold-piped arch.
    ...[[.206,.389,.17,BRONZE],[.193,.373,.184,GOLD],[.179,.354,.195,c.cloth2],[.165,.335,.209,INK]].map(([w,h,z,color]) =>
      form([[-.018,.056,.019],[.041,w*.86,.031],[.159,w,.035],[.26,w*.87,.033],[h-.041,w*.46,.029],[h,.002,.005]],color,{p:[0,0,z],n:14})),
    form([[.091,.055,.026,.241],[.128,.08,.035,.244],[.169,.124,.044,.239],[.242,.131,.048,.235],
      [.283,.091,.034,.239],[.311,.024,.02,.236]],BONE,{n:16}),
    part(plate([[0,.163],[.021,.12],[0,.128],[-.021,.12]],.013),INK,{p:[0,0,.291]}),
    ...[-2,-1,0,1,2].map(i=>oval(IVORY,[i*.026,.098+Math.abs(i)*.005,.263],[.012,.026,.014],null,6)),
    ...SIDES.flatMap(d=>[
      form([[-.06,.005,.01,.18,d*.211],[.082,.044,.082,.111,d*.188],[.226,.046,.08,.085,d*.192],
        [.296,.034,.057,.07,d*.153],[.368,.014,.021,.061,d*.089]],c.cloth),
      oval(INK,[d*.062,.197,.277],[.056,.044,.023],[0,d*.21,d*.31]),
      oval(IVORY,[d*.062,.242,.275],[.061,.016,.015],[0,d*.21,d*.32]),
      part(octa(.039),trim,{p:[d*.183,.106,.205],s:[.86,1.44,.73]}),
      part(octa(.024),IVORY,{p:[d*.187,.044,.209],s:[.62,1.99,.82]}),
    ]),
    part(octa(.042),GOLD,{p:[0,.348,.217],s:[.96,1.49,.5]}),
  ];
  // The hood hides the hairline. Silver braids leave the mask readable.
  if (gender === 'female') for (const d of SIDES) {
    for (let i=0; i<8; i++) {
      const y=.208-i*.054;
      hood.push(oval(i%2 ? '#adb6ce' : '#e4e6fd',
        [d*(.19+.019*Math.sin(i*2)),y,.166+.032*Math.sin(i*.42)],
        [.036,.048,.037],[0,0,d*(i%2 ? .54 : -.54)],8));
    }
    hood.push(part(octa(.044),tint,{p:[d*.194,-.229,.16],s:[.58,1.64,.56]}));
  }
  if (lich) {
    coronet(j,metal,gem,glows);
    const halo = [part(torus(.352,.013,32),GOLD),part(torus(.327,.006,32),IVORY)];
    for(let i=0;i<12;i++){
      const a = i*Math.PI/6;
      halo.push(part(octa(.031),GOLD,{p:[.367*Math.sin(a),.367*Math.cos(a),0],s:[.51,i%3?1.4:2.8,.46],r:[0,0,-a]}));
    }
    fit(j.head,halo,metal).position.set(0,.192,-.28);
    glows.push(lights(j.head,Array.from({length:12},(_,i)=>{
      const a=i*Math.PI/6;
      return part(octa(.014),'#fff',{p:[.35*Math.sin(a),.192+.35*Math.cos(a),-.257]});
    }),gem));
  } else if (omen) {
    // Hooked horns and paired fans of dark feathers, edged in foxfire.
    const fans = [];
    for (const d of SIDES) {
      hood.push(part(cyl(.054,.083,.22,6), BONE, { p:[.23*d,.33,-.036], r:[-.2,0,-.98*d] }),
        part(cone(.063,.251,6), IVORY, { p:[.31*d,.493,-.066], r:[-.19,0,d*.121] }));
      for (let i=0;i<4;i++) {
        const p = [d*(.381+i*.048),.657-i*.103,-.206];
        const r = [-.43,0,-d*(.68+.318*i)];
        fans.push(part(taper(.012,.16,.57-i*.037,.052,.092), i%2 ? c.cloth : c.cloth2, {p,r}),
          part(taper(.01,.039,.52-i*.037,.015,.019), tint, {p:[p[0],p[1],p[2]+.051],r}));
      }
    }
    attach(j.chest, fans, solid);
  } else if (crest > 0) {
    for (const d of SIDES) hood.push(part(cone(.056,.12+.032*crest,5), BONE, {p:[d*.201,.369,-.036],r:[-.39,0,-d*.33]}));
  }
  j.gaze = joint(j.head,0,.196,.301);
  glows.push(lights(j.gaze, SIDES.map(d => part(octa(.029), '#fff',
    { p:[d*.062,0,0], s:[1.14,.48,.49], r:[0,0,d*.23] })), gem));
  glows.push(lights(j.head, [part(octa(.026), '#fff', { p:[0,.348,.238], s:[.76,1.19,.69] })], gem));
  glows.push(lights(j.chest,[part(octa(.033), '#fff', {p:[0,.396,.287],s:[.8,1.4,.6]})],gem));
  return hood;
}

// The sceptre is part of the Lich's spell animation. Its grimoire remains equipped.
function phantomStaff(chest,tint) {
  const root = joint(chest);
  const pieces = [
    part(cyl(.021,.012,1.386,9),BRONZE,{p:[0,-.239,0]}),
    part(octa(.05),GOLD,{p:[0,-.86,0],s:[.74,2.65,.74]}),
    ...[-.71,-.52,-.22,.144,.22,.31,.427].map(y=>part(cyl(.031,.036,.027,9),IVORY,{p:[0,y,0]})),
    part(torus(.118,.014,22),GOLD,{p:[0,.619,0]}),
    ...SIDES.map(d=>form([[.327,.014,.023,0,0],[.48,.054,.041,0,d*.07],
      [.552,.035,.027,0,d*.137],[.697,.019,.026,0,d*.166],[.786,.002,.002,0,d*.134]],IVORY,{n:8})),
    part(octa(.062),GOLD,{p:[0,.435,.029],s:[.79,1.59,.53]})
  ];
  fit(root,pieces,new THREE.MeshStandardMaterial({vertexColors:true,metalness:.43,roughness:.28}));
  const crystal = lights(root,[part(octa(.078),'#fff',{s:[.79,1.43,.79]}),
    ...SIDES.map(d=>part(octa(.019),'#fff',{p:[d*.117,0,0]}))],lamp(tint,1.82));
  root.userData.crystal = crystal;
  return root;
}

export const necromancerStance = {
  chest: [.025,.14,-.025], head: [.05,-.12,.015],
  armR: [-.33,0,-.66], foreR: [-1.19,.18,-.16], handR: [1.57,0,.4],
  armL: [-.13,0,.48], foreL: [-.71,0,.19], handL: [.51,.22,-.18],
  legR: [.09,0,-.062], legL: [-.16,0,.071], shinL: [.153,0,0],
};

// The right palm steadies the book while the left conducts the spell.
const bolt = { dur:.66, at:.26, invoke:true, keys:{
  chest:[[.14,-.085,.38,.02],[.26,.139,-.25,-.02],[.41,.064,-.18,0]],
  head:[[.14,.13,-.34,.02],[.26,-.04,.17,0]],
  armL:[[.14,-.45,.22,.6],[.26,-1.52,-.21,.034],[.37,-1.43,0,.17]],
  foreL:[[.14,-1.91,.24,-.28],[.26,-.07,0,0],[.41,-.46,.12,.15]],
  armR:[[.14,-.69,0,-.73],[.26,-.49,0,-.85],[.4,-.42,0,-.76]],
}};
const curse = { dur:.88, at:.4, invoke:true, keys:{
  chest:[[.23,-.126,.22,.081],[.4,.125,-.18,-.055],[.59,.07,-.07,0]],
  head:[[.23,.16,-.41,0],[.4,-.07,.112,0]],
  armL:[[.18,-1.04,0,.16],[.3,-1.87,0,.51],[.4,-1.5,0,.47],[.56,-.97,0,.88]],
  foreL:[[.21,-1.49,.18,-.81],[.4,-.16,.11,.16],[.56,-.52,0,.13]],
  armR:[[.22,-.65,0,-.33],[.4,-.83,0,-.71],[.59,-.57,0,-.65]],
}};
const summon = { dur:1.21, at:.7, big:true, invoke:true, keys:{
  body:[[.28,0,-.09,0],[.56,0,.166,0],[.7,0,.19,.032],[.98,0,0,0]],
  chest:[[.28,.23,.11,.037],[.57,-.16,-.17,0],[.7,-.21,0,0],[.95,.155,0,0]],
  head:[[.26,.23,-.17,0],[.56,-.25,.089,0],[.74,-.117,0,0],[.93,.042,0,0]],
  armL:[[.28,-.4,0,.23],[.56,-1.77,.18,.94],[.7,-2.29,0,.77],[.99,-1.06,0,.55]],
  foreL:[[.26,-1.34,.16,-.2],[.54,-.57,0,.3],[.7,-.45,0,.25],[.93,-.2,0,.19]],
  armR:[[.26,-.23,0,-.52],[.58,-.69,0,-.93],[.7,-.97,0,-1.16],[.98,-.35,0,-.66]],
  foreR:[[.26,-1.27,0,-.1],[.57,-.85,0,-.34],[.7,-.59,0,-.4]],
}};
export const necromancerClips = { attack:bolt, staffPulse:bolt, cast:curse, castBig:summon, heavy:summon };

/** The codex follows the palm through the armature, but stays upright during a cast.
 * Work in the body's coordinate frame so turns and dodge rolls carry it with the hero.
 */
export function levitateBook(j, book, job) {
  const inverse = new THREE.Quaternion();
  const tint = lamp(soul(job), 1.4);
  const staff = job === 'lich' ? phantomStaff(j.chest,tint) : null;
  const motes = lights(book, Array.from({length:5},(_,i)=>{
    const a = i * 2 * Math.PI / 5;
    return part(octa(.016), '#fff', {p:[.244*Math.sin(a),.021,.156*Math.cos(a)],s:[1,1.98,1]});
  }), tint);
  const spark = lights(j.handL, [
    part(octa(.067),'#fff',{s:[.85,1.48,.85]}),
    ...SIDES.map(d => part(octa(.023),'#fff',{p:[.058*d,.033,0],r:[0,0,-.4*d],s:[.63,2.2,.63]})),
  ],tint);
  return (time, clip, elapsed, fallen) => {
    const charge = clip?.invoke ? elapsed < clip.at ? ease(elapsed / clip.at) : Math.exp((clip.at-elapsed)*7) : 0;
    const force = charge * (clip?.big ? 1 : .45);
    const still = fallen ? Math.min(1, elapsed / clip.dur) : 0;
    const sway = (1-still) * Math.sin(2.39*time);
    j.gaze.scale.y = (1-still*.95) * (1 + .82*charge + .12*sway);
    inverse.copy(j.hips.quaternion).multiply(j.chest.quaternion).multiply(j.armR.quaternion)
      .multiply(j.foreR.quaternion).multiply(j.handR.quaternion).invert();
    book.position.set(-.125 - .075*force, .409 + .047*sway + .09*force, -.083+.11*charge)
      .multiplyScalar(1-still*.71).applyQuaternion(inverse);
    book.rotation.set(-.36-.53*force, -.18+.12*sway, .087 + .068*sway - .17*force);
    book.quaternion.premultiply(inverse);
    if (staff) {
      staff.visible = !fallen;
      staff.position.set(.761+.05*sway,.068+.054*sway+.162*force,.24-.09*charge);
      staff.rotation.set(-.11+.33*force,.25*Math.sin(time*1.3),-.079-.095*charge);
      staff.userData.crystal.rotation.y = time*1.72;
      staff.userData.crystal.position.y = .616+.028*Math.sin(time*3.75);
      staff.userData.crystal.material.level(1+force);
    }
    motes.visible = !fallen;
    motes.rotation.y = time*1.6 + charge*.9;
    motes.position.y = -.176 + .042*sway;
    spark.visible = !fallen && (!clip || !!clip.invoke);
    spark.position.set(0,-.114,.117);
    spark.scale.setScalar(.58 + .096*sway + 1.21*force);
    tint.level(1 + force);
  };
}
