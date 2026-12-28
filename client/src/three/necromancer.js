/** A bone mask and ribbed tabard remain recognisable under both promotion mantles. */
import * as THREE from 'three';
import { attach, box, cone, cyl, dodeca, ease, octa, part, plate, taper, torus } from './kit.js';
import { lamp, lights } from './monsters/common.js';

const BONE = '#e4d6b5';
const IVORY = '#fff0cf';
const INK = '#0e1124';
const SIDES = [-1, 1];
const soul = job => job === 'harbinger' ? '#f592ef' : '#68ffdb';

export function necromancerRobe(hips, c, trim, solid) {
  const panels = [
    part(cyl(.19, .36, .69, 10), c.cloth2, { p: [0, -.285, 0], s: [1, 1, .84] }),
    part(cyl(.215, .22, .082, 10), c.leather, { p: [0, .058, 0], s: [1,.99,.9] }),
    part(cyl(.214, .22, .02, 10), trim, { p: [0, .1, 0], s: [1,1,.91] }),
    part(octa(.07), BONE, { p: [0,.052,.196], s: [1,1.18,.46] }),
    part(octa(.042), '#1d675f', { p: [0,.052,.222], s: [1,1.3,.53] }),
  ];
  // Staggered points at the hem, with the brightest embroidery down the front.
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    const front = !i;
    const length = i % 2 ? .67 : .775;
    const panel = plate([[-.066,0],[.066,0],[.117,-.563],[0,-length],[-.117,-.563]], .024);
    const place = (shape, color, offset) => {
      shape.rotateX(-.22).translate(0, 0, .198 + offset).rotateY(a).scale(1, 1, .89);
      panels.push(part(shape, color, { ao: .34 }));
    };
    place(panel, front ? '#216561' : i % 2 ? c.cloth : c.cloth2, 0);
    if (!front) continue;
    place(plate([[0,-.06],[.075,-.22],[.046,-.51],[0,-.675],[-.046,-.51],[-.075,-.22]],.01), c.cloth2, .023);
    place(plate([[0,-.14],[.033,-.235],[0,-.49],[-.033,-.235]],.009), BONE, .036);
  }
  attach(hips, panels, solid);
}

export function necromancerChest(c, trim, plateColor) {
  return [
    part(taper(.42,.31,.43,.26,.23), c.cloth, { p: [0,.27,0] }),
    part(plate([[-.18,.43],[.18,.43],[.1,.12],[0,.028],[-.1,.12]],.035), c.cloth2, { p: [0,0,.14] }),
    part(cyl(.225,.305,.125,8), c.cloth2, { p: [0,.466,0], s:[1.07,1,.82] }),
    part(cyl(.293,.308,.031,8), trim, { p: [0,.409,0], s:[1.1,1,.82] }),
    ...SIDES.flatMap(d => [
      part(taper(.135,.23,.14,.22,.29), plateColor, { p:[d*.28,.438,-.015], r:[0,0,-d*.33] }),
      part(cone(.073,.235,5), BONE, { p:[d*.365,.514,-.045], r:[-.36,0,-d*.7] }),
      ...[0,1,2].map(n => part(taper(.032,.018,.205-n*.032,.035,.025), BONE,
        { p:[d*(.105-.013*n),.333-.075*n,.164], r:[0,0,-d*(1.11-.085*n)] })),
    ]),
    part(octa(.073), BONE, { p:[0,.406,.244], s:[.96,1.38,.45] }),
    part(octa(.047), INK, { p:[0,.406,.266], s:[.88,1.42,.44] }),
  ];
}

export function necromancerHood(j, c, job, trim, crest, solid, glows) {
  const lich = job === 'lich';
  const omen = job === 'harbinger';
  const tint = soul(job);
  const gem = lamp(tint, 1.5);
  const hood = [
    part(cyl(.066,.074,.12,6), INK),
    part(dodeca(.262), c.cloth, { p:[0,.208,-.045], s:[1.01,1.06,1.16] }),
    part(taper(.082,.395,.178,.19,.46,-.108), c.cloth, { p:[0,.366,-.035] }),
    part(plate([[-.21,.06],[-.18,.32],[0,.405],[.18,.32],[.21,.06],[0,-.039]],.11), c.cloth2, { p:[0,0,.133] }),
    part(plate([[-.167,.06],[-.14,.284],[0,.356],[.14,.284],[.167,.06],[0,.005]],.066), INK, { p:[0,0,.172] }),
    // Carved forehead, hollow eye sockets and a short, uneven row of teeth.
    part(plate([[-.144,.21],[-.117,.288],[0,.323],[.117,.288],[.144,.21],[.112,.135],[.07,.102],[-.07,.102],[-.112,.135]],.05), BONE, { p:[0,0,.208] }),
    part(plate([[0,.16],[.024,.112],[-.024,.112]],.018), INK, { p:[0,0,.235] }),
    ...[-2,-1,0,1,2].map(i => part(taper(.027,.021,.057,.039,.026), IVORY, { p:[i*.03,.102+Math.abs(i)*.007,.211] })),
    ...SIDES.flatMap(d => [
      part(taper(.068,.107,.306,.148,.177), c.cloth, { p:[d*.201,.164,.084], r:[-.14,0,d*.14] }),
      part(taper(.052,.026,.201,.052,.044), trim, { p:[d*.094,.352,.192], r:[0,0,d*.97] }),
      part(octa(.069), INK, { p:[d*.073,.199,.235], s:[.95,.71,.32], r:[0,0,d*.23] }),
      part(octa(.031), BONE, { p:[d*.19,.064,.176], s:[.8,2,.82] }),
    ]),
    part(octa(.04), trim, { p:[0,.371,.197], s:[1,1.3,.78] }),
  ];
  if (lich) {
    // A high, five-pronged crown and a broken sun behind the hood.
    for (let i = -2; i <= 2; i++) {
      const h = .296 - Math.abs(i)*.055;
      const p = [i*.101,.376+h/2-Math.abs(i)*.035,.133-.036*Math.abs(i)];
      hood.push(part(taper(.01,.1,h,.03,.092), IVORY, { p, r:[-.32,0,-i*.228] }),
        part(octa(.048), '#b5863f', { p:[p[0],p[1]-.05,p[2]+.038], s:[.65,2.04,.65] }));
    }
    hood.push(part(torus(.334,.019,18), '#e5ba65', { p:[0,.236,-.266] }));
    glows.push(lights(j.head, Array.from({length: 10}, (_, i) => {
      const a = i * Math.PI / 5;
      return part(octa(.035), '#fff', { p:[Math.sin(a)*.371,.236+Math.cos(a)*.371,-.268], r:[0,0,-a], s:[.65,1.6,.55] });
    }), gem));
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
  glows.push(lights(j.head, [
    ...SIDES.map(d => part(octa(.036), '#fff', { p:[d*.073,.198,.259], s:[1.14,.47,.36], r:[0,0,d*.23] })),
    part(octa(.026), '#fff', { p:[0,.371,.22], s:[.76,1.19,.69] }),
  ], gem));
  glows.push(lights(j.chest,[part(octa(.033), '#fff', {p:[0,.406,.28],s:[.8,1.4,.6]})],gem));
  return hood;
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
    inverse.copy(j.hips.quaternion).multiply(j.chest.quaternion).multiply(j.armR.quaternion)
      .multiply(j.foreR.quaternion).multiply(j.handR.quaternion).invert();
    book.position.set(-.125 - .075*force, .409 + .047*sway + .09*force, -.083+.11*charge)
      .multiplyScalar(1-still*.71).applyQuaternion(inverse);
    book.rotation.set(-.36-.53*force, -.18+.12*sway, .087 + .068*sway - .17*force);
    book.quaternion.premultiply(inverse);
    motes.visible = !fallen;
    motes.rotation.y = time*1.6 + charge*.9;
    motes.position.y = -.176 + .042*sway;
    spark.visible = !fallen && (!clip || !!clip.invoke);
    spark.position.set(0,-.114,.117);
    spark.scale.setScalar(.58 + .096*sway + 1.21*force);
    tint.level(1 + force);
  };
}
