/**
 * Jointed humanoid used by the heroes, the Hollow sentry, the Gatekeeper and the Antler Priest.
 * Faces +Z; the character's right hand is on -X. Limbs hang along -Y, so a negative X rotation swings them forward.
 */
import { articulate } from './skillMotion.js';
import * as THREE from 'three';
import { attach, box, cone, cyl, dodeca, ease, glowMaterial, ico, joint, lightbit, octa, part, plate, solidMaterial, taper, torus } from './kit.js';
import { bindGarments, leggings, mantle, sleeve } from './skin.js';
import { EMOTE_CLIPS } from './emotes.js';
import { METAL, RARITY_COLOR, TRIM, buildShield, buildWeapon, edgeLight } from './gear.js';
import { brim, halfCape, plume } from './finery.js';
import { reach } from './reach.js';
import { characterLight, cowl, fit, form, glovesOf, oval, portrait, tunic, vestments } from './atelier.js';
import { levitateBook, necromancerChest, necromancerClips, necromancerHood, necromancerStance } from './necromancer.js';
import { player } from './lute.js';
import { dress, lamp, lights, lookFrom, shade, tones } from './monsters/common.js';

const SKIN = { monk: '#c27d55', necromancer: '#c3d9c2', warrior: '#d99c78', assassin: '#c98d6b', mage: '#e0b494', cleric: '#a8704f', bard: '#d39a72', archer: '#c18555' };

const PALETTE = {
  monk: { cloth: '#ee7031', cloth2: '#672135', leather: '#483345', plate: { entrance: '#bc7235', forest: '#bc922e' } },
  necromancer: { cloth: '#48406b', cloth2: '#191931', leather: '#423042', plate: { entrance: '#476169', forest: '#496258' } },
  warrior: { cloth: '#8d3a44', cloth2: '#5f2a38', leather: '#5a4034', plate: { entrance: '#8d97a9', forest: '#7e9880' } },
  assassin: { cloth: '#31556a', cloth2: '#213a4d', leather: '#4a3a40', plate: { entrance: '#5d6377', forest: '#5a7360' } },
  mage: { cloth: '#5a45a8', cloth2: '#3c2e7c', leather: '#584058', plate: { entrance: '#7a6fb8', forest: '#4f8f86' } },
  cleric: { cloth: '#e9dfc8', cloth2: '#4c9c8e', leather: '#8a6646', plate: { entrance: '#cbb98f', forest: '#a9c09a' } },
  archer: { cloth: '#259478', cloth2: '#11494c', leather: '#693a26', plate: { entrance: '#c79347', forest: '#87a964' } },
  bard: { cloth: '#e8992c', cloth2: '#26694a', leather: '#5b3a2c', plate: { entrance: '#a8794f', forest: '#8d9a5c' } },
};

/** Armour colour: the first two regions are hand-picked, later ones tint their metal with the class colour. */
function plateOf(classId, region) {
  const { plate, cloth } = PALETTE[classId];
  return plate[region] ?? `#${new THREE.Color(METAL[region]).lerp(new THREE.Color(cloth), classId === 'warrior' ? 0.12 : 0.3).getHexString()}`;
}

const bare = { rarity: 'common', region: 'entrance', enhance: 0, missing: true };

/** Joints shared by every humanoid. */
function skeleton({ hip = 0.86, shoulder = 0.3, torso = 0.5 } = {}) {
  const object = new THREE.Group();
  const body = joint(object);
  const hips = joint(body, 0, hip, 0);
  const chest = joint(hips, 0, 0.1, 0);
  const head = joint(chest, 0, torso + 0.04, 0);
  const arm = (side) => {
    const upper = joint(chest, side * shoulder, torso - 0.06, 0);
    const fore = joint(upper, 0, -0.27, 0);
    const hand = joint(fore, 0, -0.27, 0.01);
    return { upper, fore, hand };
  };
  const leg = (side) => {
    const thigh = joint(hips, side * 0.12, -0.04, 0);
    const shin = joint(thigh, 0, -0.4, 0);
    return { thigh, shin };
  };
  const R = arm(-1);
  const L = arm(1);
  const legR = leg(-1);
  const legL = leg(1);
  return {
    object,
    joints: { body, hips, chest, head, armR: R.upper, foreR: R.fore, handR: R.hand, armL: L.upper, foreL: L.fore, handL: L.hand, legR: legR.thigh, shinR: legR.shin, legL: legL.thigh, shinL: legL.shin },
  };
}

function cape(chest, color, dark, solid, { width = 0.46, length = 0.95, y = 0.44 } = {}) {
  const segs = [];
  let parent = joint(chest, 0, y, -0.17);
  for (let i = 0; i < 3; i++) {
    const h = length / 3;
    const w0 = width * (1 + i * 0.12);
    const w1 = width * (1 + (i + 1) * 0.12);
    attach(parent, [part(taper(w0, w1, h, 0.025, 0.025), i % 2 ? dark : color, { p: [0, -h / 2, 0], vary: 0.05 })], solid);
    segs.push(parent);
    parent = joint(parent, 0, -h, 0);
  }
  return segs;
}

/** Where adornments sit on a humanoid of a given build. */
const mounts = (j, { r = 0.19, top = 0.36, wide = 0.33, tall = 0.56, girth = 0.27, back = -0.2, size = 0.85 } = {}) => ({
  head: { j: j.head, p: [0, top, -0.01], r },
  back: { j: j.chest, p: [0, tall - 0.12, back], size },
  spine: { j: j.chest, pts: [[-wide, tall, 0, 0, 0.45, 0.8], [wide, tall, 0, 0, -0.45, 0.8], [-wide * 0.55, tall + 0.04, back * 0.8, -0.5, 0.2, 0.75], [wide * 0.55, tall + 0.04, back * 0.8, -0.5, -0.2, 0.75], [0, tall - 0.05, back, -0.8, 0, 1]] },
  waist: { j: j.hips, p: [0, 0.03, 0], r: [girth, girth * 0.85], hang: 0.5 },
});

/** One of the heroes. Bosses that wear a hero's shape pass a palette and adornments. */
const REGALIA = {
  champion: ['#bf3634', '#51203b', '#ffca57', 'rays'],
  ironheart: ['#27838b', '#1d324c', '#ffe5aa', 'tower'],
  lich: ['#204956', '#101c36'],
  harbinger: ['#6b355f', '#2d1c47'],
  sharpshooter: ['#305491', '#142444', '#ffe197', 'falcon'],
  ranger: ['#5b8434', '#163829', '#c8ef75', 'leaves'],
  holdfast: ['#295372', '#152b48', '#badeff', 'tower'],
  reaver: ['#af3132', '#451525', '#ff9a52', 'horns'],
  plaguewright: ['#456c38', '#173930', '#cdff71', 'vials'],
  duskwalker: ['#504276', '#22223d', '#a09aff', 'wings'],
  stormcaller: ['#454ab6', '#272052', '#fff5a1', 'rays'],
  winterwright: ['#4994b2', '#253d6d', '#a8f9ff', 'ice'],
  wellkeeper: ['#4fa28a', '#184456', '#beffe0', 'water'],
  dawnhammer: ['#eee1af', '#9a492e', '#ffc35b', 'sun'],
  warsinger: ['#ad4d21', '#6e1b2b', '#ffcc65', 'flags'],
  gravesinger: ['#573755', '#2b203b', '#e3c7ff', 'moon'],
};

// Heraldry sits on the shoulders and upper back so it reads from the combat camera and leaves the weapon hand free.
function regalia(j, parts, metal, glows) {
  const [, dark, tint, kind] = parts;
  const set = [];
  const lamp = glowMaterial(tint, 1.7);
  for (const d of [-1, 1]) {
    const pin = (geo, x, y, z, angle = 0, color = tint) => set.push(part(geo, color, { p: [x * d, y, z], r: [0, 0, d * angle] }));
    pin(taper(0.19, 0.25, 0.1, 0.3, 0.32), 0.3, 0.44, -0.006, -0.18, dark);
    pin(box(0.21, 0.026, 0.32), 0.3, 0.49, -0.006, -0.18);
    if (kind === 'falcon') {
      // Gold-edged ivory flight feathers, with a longer fan on the bow shoulder.
      for (let k = 0; k < (d < 0 ? 4 : 2); k++) {
        const x = .29 + k * .063, y = .62 - k * .056, tilt = -.48 - .22 * k;
        pin(taper(.01, .105, .39, .035, .08), x, y, -.13, tilt, k % 2 ? tint : '#f9fbff');
        pin(taper(.02, .065, .29, .035, .08), x - .017, y - .05, -.08, tilt, dark);
      }
    }
    if (kind === 'leaves') for (let k = 0; k < 3; k++) {
      pin(plate([[0,.12],[.09,0],[.06,-.09],[0,-.23],[-.08,-.04]], .043),
        .25 + k * .072, .46 + k * .021, .155 - k * .033, .32 + k * .18, ['#8ab745', '#396c38', '#254f31'][k]);
      pin(octa(.034), .26 + k * .072, .48 + k * .021, .182 - k * .033);
    }
    if (kind === 'tower') for (const k of [0, 1, 2]) pin(box(0.055, 0.13, 0.09), 0.3, 0.54, k * 0.115 - 0.115);
    if (kind === 'horns') pin(cone(0.095, 0.39, 6), 0.4, 0.64, -0.05, -0.57);
    if (kind === 'vials') {
      pin(cyl(0.067, 0.06, 0.22, 7), 0.29, 0.36, -0.215, 0.2);
      pin(cyl(0.038, 0.04, 0.055, 7), 0.265, 0.49, -0.215, 0.2, dark);
    }
    if (['rays', 'wings', 'ice'].includes(kind)) for (let k = 0; k < 3; k++) {
      const h = 0.46 - 0.08 * k;
      pin(kind === 'ice' ? cone(0.069, h, 5) : taper(0.015, 0.075, h, 0.05, 0.06), 0.29 + k * 0.092, 0.58 - k * 0.078, -0.23, -(0.47 + k * 0.32), kind === 'wings' && k !== 1 ? dark : tint);
    }
    if (kind === 'flags') {
      pin(box(0.028, 0.74, 0.03), 0.3, 0.52, -0.25, -0.3);
      pin(taper(0.21, 0.085, 0.48, 0.03, 0.02), 0.49, 0.6, -0.25, -0.08, dark);
      pin(box(0.18, 0.045, 0.04), 0.5, 0.785, -0.25);
    }
    if (kind === 'water') pin(torus(0.095, 0.019, 12), 0.31, 0.59, -0.04);
    glows.push(lightbit(j.chest, octa(0.046), lamp, [0.31 * d, 0.505, -0.15]));
  }
  if (kind === 'tower' || kind === 'horns') {
    const guard = kind === 'tower';
    attach(j.head, [-1, 1].flatMap(d => [
      part(plate([[0,-.12],[.077,0],[.063,.12],[-.05,.11]],.052), dark, { p: [d*.144,.246,.18], r: [0,d*.31,0] }),
      part(octa(.04), tint, { p: [d*.16,.285,.206] }),
      ...[0,1,2].map(k => part(guard ? taper(.005,.068,.22,.07,.094) : cone(.069,.26,5),
        k === 1 ? parts[0] : tint, { p: [d*(.19+.03*k),.395-.038*k,-.01-.088*k], r: [guard ? -.52 : -.24,0,-d*(guard ? .4 : .86)] })),
    ]), metal);
    set.push(part(plate([[-.15,.14],[.15,.14],[.13,0],[0,-.13],[-.13,0]],.045), dark, { p: [0,.33,.205] }),
      part(octa(.072), tint, { p: [0,.34,.241], s: [.79,1.4,.54] }));
  }
  if (kind === 'falcon') attach(j.head, [
    part(taper(.29,.43,.085,.32,.45), tint, { p: [0,.337,-.01] }),
    part(plate([[-.23,.055],[0,-.043],[.23,.055],[0,.08]],.046), dark, { p: [0,.27,.204] }),
    part(octa(.069), tint, { p: [0,.305,.238], s: [.77,1.42,.5] }),
    ...[0,1,2].map(i => part(octa(.093), i === 1 ? tint : '#fff4da', { p: [-.2,.47-i*.032,-.08-i*.093], s: [.66,2.55,.45], r: [-.46-i*.34,0,.22] })),
  ], metal);
  if (kind === 'leaves') attach(j.head, [
    part(taper(.12,.48,.23,.26,.44,-.1), parts[0], { p: [0,.42,-.055], r: [-.21,0,0] }),
    part(cone(.14,.36,6), dark, { p: [0,.43,-.24], r: [-1.93,0,0] }),
    ...[-1,1].flatMap(d => [0,1,2].map(k => part(octa(.081), k === 2 ? tint : '#699336',
      { p: [d*(.178 + .03*k),.32 + k*.053,-.03-k*.083], s: [.75,1.59,.39], r: [-1.17+k*.23,0,-d*.52] }))),
  ], metal);
  if (kind === 'sun' || kind === 'moon') {
    glows.push(lightbit(j.chest, torus(0.31, 0.019, 24), lamp, [0, 0.69, -0.32]));
    if (kind === 'sun') for (let k = 0; k < 12; k++) {
      const a = k * Math.PI / 6;
      set.push(part(cone(0.048, 0.17, 5), tint, { p: [0.39 * Math.sin(a), 0.69 + 0.39 * Math.cos(a), -0.32], r: [0, 0, -a] }));
    }
    else set.push(part(torus(0.24, 0.026, 20), tint, { p: [0.07, 0.7, -0.32] }));
  }
  attach(j.chest, set, metal);
}

// Distinguish the shorter silhouettes at combat distance. All these pieces
// are merged into the chest, including the small metal fittings.
function fieldGear(parts, role, colors, trim) {
  if (role === 'archer') {
    for (const t of [-.26, -.19, .218, .304]) {
      const r = .098 + t*.041;
      parts.push(part(cyl(r,r,.021,12), '#ffcf76', {
        p: [.13 + t*Math.sin(.53), .34 + t*Math.cos(.53), -.21], r: [0,0,-.53],
      }));
    }
    parts.push(part(octa(.061), '#f2c369', {p:[.153,.38,-.312], r:[0,0,-.53], s:[1,1.85,.29]}),
      part(octa(.035), '#27c9b9', {p:[.153,.38,-.325], r:[0,0,-.53], s:[1,1.77,.36]}));
  } else if (role === 'monk') {
    // Continue the strand of prayer beads over the shoulders to the knot.
    for (let i = -4; i <= 4; i++) {
      const u = i / 4;
      parts.push(part(ico(.033), i % 2 ? '#632038' : '#ffbc59',
        { p:[u*.21,.321+.128*u*u,-.196+.087*u*u] }));
    }
    parts.push(part(torus(.088,.013,16), '#f6bb5b', { p:[0,.287,-.221] }));
    for (const d of [-1,1]) parts.push(part(plate([[-.026,0],[.026,0],[.034,-.19],[0,-.167],[-.037,-.211]],.011),
      d === 1 ? '#c34232' : '#f6853d', {p:[d*.024,.21,-.186],r:[.11,0,d*.24]}));
  } else if (role === 'bard') {
    // A lyre pinned to the lute strap.
    parts.push(part(torus(.091,.015,16), '#ffd67b', {p:[0,.314,-.22],s:[1,1.31,1]}));
    for (const i of [-1,0,1]) parts.push(part(cyl(.006,.006,.184,5), '#fff0ac', {p:[i*.035,.31,-.237]}));
    for (const d of [-1,1]) parts.push(part(octa(.029),trim,{p:[d*.077,.405,-.219],s:[1,2,1]}));
  } else if (role === 'assassin') {
    for (const d of [-1,1]) {
      const r = [0,0,-d*.57];
      parts.push(part(cyl(.032,.024,.18,8),colors.leather,{p:[d*.171,.398,-.161],r}),
        part(cyl(.071,.071,.024,8),trim,{p:[d*.122,.322,-.161],r,s:[1,1,.63]}),
        part(octa(.042),'#c5e7f9',{p:[d*.223,.48,-.161],r,s:[1,1.5,1]}));
    }
  }
}

export function buildHero(classId, look = {}, { palette, adorn, stowed = false, vault = false } = {}) {
  const colors = !palette && REGALIA[look.job];
  const c = palette ? { cloth: palette.main, cloth2: palette.dark, leather: shade(palette.dark, 0.8) } : colors ? { ...PALETTE[classId], cloth: colors[0], cloth2: colors[1] } : PALETTE[classId];
  const skin = palette ? shade(palette.accent, 0.75) : SKIN[classId];
  const armor = look.armor ?? bare;
  const helmet = look.helmet ?? bare;
  const gloves = look.gloves ?? bare;
  const boots = look.boots ?? bare;
  const necromancer = classId === 'necromancer';
  const fallback = necromancer ? 'en.grimoire' : classId === 'archer' ? 'en.bow' : null;
  const weapon = fallback && !look.weapon?.id ? { ...bare, ...look.weapon, id: fallback } : look.weapon ?? bare;
  const basePlate = palette ? shade(palette.accent, 0.62) : plateOf(classId, armor.region);
  const plateColor = colors ? new THREE.Color(basePlate).lerp(new THREE.Color(c.cloth), 0.6) : basePlate;
  const trim = palette ? palette.accent : TRIM[armor.rarity];
  const solid = solidMaterial({ flatShading:false, roughness:.88, metalness:0 });
  const metal = solidMaterial({ flatShading:false, metalness:.42, roughness:.33 });
  solid.onBeforeCompile = metal.onBeforeCompile = characterLight;
  const robed = necromancer || classId === 'mage' || classId === 'cleric';
  const bard = classId === 'bard';
  const rig = skeleton({ shoulder: classId === 'warrior' ? 0.33 : 0.285 });
  const j = rig.joints;
  // Keep the same joints, weapon reach and collision capsule on both rigs.
  if (look.gender === 'female') {
    j.chest.scale.x = .93;
    j.head.scale.x = 1.04;
  }
  const glows = [];
  if (colors && !necromancer) regalia(j, colors, metal, glows);
  const rank = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4 };

  const garments = [];
  // --- legs
  const boot = boots.missing ? c.leather : TRIM[boots.rarity];
  const knight = classId === 'warrior';
  for (const [thigh, shin] of [[j.legR, j.shinR], [j.legL, j.shinL]]) {
    const hose = thigh === j.legR ? c.cloth2 : c.cloth;
    garments.push(leggings(thigh, shin, robed ? c.cloth2 : bard ? hose : c.leather, knight ? plateColor : c.leather));
    if (bard) fit(thigh, [form([[-.17,.098],[-.113,.118],[-.02,.109]],hose === c.cloth ? c.cloth2 : c.cloth)], solid);
    fit(shin, [
      ...(vault ? [
        form([[-.293,.07,.084],[-.277,.081,.085],[-.26,.073,.083]],trim),
        part(octa(.029),trim,{p:[0,-.102,-.107],s:[1.02,1.5,.52]}),
      ] : []),
      form([[-.421,.073,.128,.048],[-.386,.08,.141,.046],[-.349,.075,.12,.028],[-.295,.062,.068]],boot),
      form([[-.429,.074,.132,.048],[-.401,.08,.14,.049]],'#261b2b'),
      form([[-.265,.066],[-.211,.073,.082]],boot),
      form([[-.12,.083,.097,-.011],[-.083,.089,.1,-.009]],trim),
      ...(knight ? [oval(plateColor,[0,-.011,.072],[.082,.107,.058]),
        part(octa(.042),trim,{p:[0,-.011,.12],s:[.6,1.5,.31]})] : []),
    ],knight ? metal : solid);
  }

  // --- hips and torso
  if (robed) {
    const lining = classId === 'cleric' ? '#f1dcb3' : c.cloth2;
    const accent = necromancer ? (look.job === 'harbinger' ? '#ef9cdd' : '#54e9ca') : classId === 'cleric' ? c.cloth2 : '#ffe4ab';
    vestments(j,c.cloth,lining,accent,necromancer ? '#edba64' : trim,garments,metal);
  } else if (bard) {
    attach(j.hips, [
      part(taper(0.32, 0.31, 0.15, 0.23, 0.23), c.cloth2),
      ...Array.from({ length: 8 }, (_, i) => {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        return part(taper(0.11, 0.17, 0.2, 0.025, 0.02), i % 2 ? c.cloth : c.cloth2, { p: [Math.sin(a) * 0.2, -0.05, Math.cos(a) * 0.16], r: [-Math.cos(a) * 0.35, a, Math.sin(a) * 0.35], ao: 0.3 });
      }),
      part(cyl(0.2, 0.205, 0.06, 8), trim, { p: [0, 0.07, 0], s: [1, 1, 0.78] }),
      part(octa(0.05), plateColor, { p: [0, 0.07, 0.16] }),
      part(taper(0.09, 0.11, 0.13, 0.05, 0.07), c.leather, { p: [0.2, -0.03, -0.06], r: [0, 0, 0.15] }),
    ], solid);
  } else {
    fit(j.hips, [
      form([[-.089,.176,.143],[.011,.194,.148],[.078,.171,.134]],c.leather,{n:18}),
      part(cyl(.187,.192,.06,12), trim, { p: [0, 0.07, 0], s:[1,1,.76] }),
      part(octa(0.05), plateColor, { p: [0, 0.07, 0.14] }),
      form([[-.327,.001,.001,.2],[-.263,.084,.011,.199],[-.074,.102,.018,.167],[.049,.079,.014,.146]],c.cloth,{n:14}),
      part(octa(.032),trim,{p:[0,-.223,.21],s:[.78,1.73,.36]}),
      part(taper(0.2, 0.15, 0.34, 0.03, 0.02), c.cloth2, { p: [0, -0.18, -0.13], r: [0.1, 0, 0] }),
      ...(classId === 'warrior' ? [-1, 1].map((s) => part(taper(0.13, 0.16, 0.2, 0.05, 0.04), plateColor, { p: [s * 0.17, -0.1, 0.03], r: [0, 0, s * 0.18] })) : []),
      ...(classId === 'assassin' ? [part(box(0.07, 0.1, 0.05), c.leather, { p: [0.17, -0.02, 0.1] }), part(box(0.06, 0.09, 0.05), c.leather, { p: [-0.18, -0.02, 0.06] })] : []),
    ], solid);
  }

  const chestParts = {
    monk: () => [
      form([[.04,.155,.12],[.19,.223,.151],[.34,.257,.16],[.45,.245,.148],[.524,.102,.102]], c.cloth, { n: 22 }),
      form([[.09,.2,.145],[.164,.224,.165]], c.cloth2, { n: 20 }),
      part(plate([[-.18,.19],[-.09,.24],[.16,-.13],[.095,-.19]],.022), c.cloth2, { p:[0,.29,.151] }),
      ...Array.from({length:11}, (_,i) => {
        const u=(i-5)/5;
        return oval(i===5 ? '#ffdb78' : '#56283d', [u*.207,.332+u*u*.119,.205-u*u*.098],[.024,.025,.026]);
      }),
    ],
    necromancer: () => necromancerChest(c, trim, plateColor),
    warrior: () => [
      form([[-.035,.172,.123],[.125,.176,.125],[.224,.213,.152],[.356,.264,.175],[.426,.25,.155],[.498,.127,.112]],plateColor,{n:14}),
      ...[0,1,2].map(i=>form([[.063*i,.183+i*.014,.14+i*.009],[.063*i+.045,.176+i*.013,.128+i*.009]],plateColor)),
      form([[.173,.035,.036,.161],[.23,.151,.074,.109],[.33,.237,.118,.074],
        [.417,.229,.116,.061],[.461,.163,.092,.054]],plateColor,{n:24}),
      ...[-1,1].flatMap(d=>[0,1,2].map(i=>form([[.224+i*.052,.011,.011,.197,d*.026],
        [.28+i*.053,.049,.012,.187,d*.112],[.336+i*.039,.013,.006,.148,d*.204]],trim,{n:8}))),
      part(octa(.066),trim,{p:[0,.322,.204],s:[1.04,1.87,.51]}),
      part(octa(.042),c.cloth,{p:[0,.323,.229],s:[1.04,1.87,.51]}),
      form([[.44,.171,.148],[.475,.176,.151],[.507,.133,.127],[.527,.126,.124]],trim,{n:20}),
    ],
    archer: () => [
      form([[-.041,.17,.124],[.132,.151,.113],[.26,.19,.131],[.45,.192,.123]], c.cloth2),
      form([[.194,.179,.14],[.276,.21,.154],[.34,.235,.159],[.422,.244,.153],[.468,.18,.123]],c.cloth,{n:20}),
      part(box(.086, .54, .031), c.leather, { p: [0, .26, .146], r: [0, 0, -.73] }),
      part(octa(.069), plateColor, { p: [.064, .34, .17], s: [1, 1.3, .42] }),
      form([[.369,.244,.173],[.41,.267,.185],[.452,.243,.163],[.514,.137,.137],[.539,.145,.146]],c.cloth,{n:22}),
      form([[.39,.262,.185],[.406,.271,.189]],'#d6953d',{n:22}),
      part(cyl(.105, .08, .61, 8), c.leather, { p: [.13, .34, -.21], r: [0, 0, -.53] }),
      part(cyl(.113, .113, .06, 8), plateColor, { p: [.27, .58, -.21], r: [0, 0, -.53] }),
      ...[-1, 0, 1].flatMap(i => [
        part(cyl(.014, .014, .32, 5), '#dfb072', { p: [.34 + i * .054, .7, -.21], r: [0, 0, -.53 - i * .12] }),
        part(octa(.045), i ? '#ffd46a' : '#fcf6d6', { p: [.413 + i * .076, .82, -.21], s: [1, 2.25, .6], r: [0, 0, -.53 - i * .12] }),
      ]),
    ],
    assassin: () => [
      tunic(c.cloth2),
      part(plate([[-0.18, 0.2], [0.03, 0.2], [0.16, -0.18], [0.02, -0.18]], 0.03), plateColor, { p: [0, 0.27, 0.12] }),
      part(box(0.07, 0.5, 0.26), trim, { p: [0.02, 0.27, 0], r: [0, 0, 0.62] }),
      form([[.383,.201,.166],[.42,.212,.185],[.459,.187,.159],[.49,.192,.18],[.532,.16,.164],[.56,.131,.142]],c.cloth,{n:22}),
      form([[.408,.208,.171],[.43,.221,.189],[.457,.212,.17]],c.cloth2,{n:18,r:[.061,0,.081]}),
    ],
    mage: () => [
      tunic(c.cloth),
      part(plate([[-0.15, 0.11], [0.15, 0.11], [0, -0.16]], 0.03), trim, { p: [0, 0.27, 0.13] }),
      part(plate([[-0.1, 0.11], [0.1, 0.11], [0, -0.08]], 0.045), c.cloth2, { p: [0, 0.27, 0.13] }),
      form([[.364,.248,.163],[.405,.276,.177],[.45,.265,.17],[.481,.219,.156],[.523,.106,.113]],c.cloth2,{n:24}),
      form([[.417,.279,.181],[.432,.277,.181]],trim,{n:24}),
      form([[.464,.253,.164],[.49,.225,.153],[.537,.121,.115]],c.cloth,{n:24}),
      part(octa(.057),'#ffda77',{p:[0,.408,.191],s:[.78,1.46,.68]}),
      part(octa(.035),'#4e2a92',{p:[0,.411,.217],s:[.78,1.48,.59]}),
    ],
    cleric: () => [
      tunic(c.cloth),
      part(plate([[-0.09, 0.22], [0.09, 0.22], [0.08, -0.2], [-0.08, -0.2]], 0.03), c.cloth2, { p: [0, 0.27, 0.14] }),
      part(plate([[-0.02, 0.1], [0.02, 0.1], [0.02, 0.03], [0.07, 0.03], [0.07, -0.01], [0.02, -0.01], [0.02, -0.12], [-0.02, -0.12], [-0.02, -0.01], [-0.07, -0.01], [-0.07, 0.03], [-0.02, 0.03]], 0.03), trim, { p: [0, 0.3, 0.165] }),
      form([[.381,.253,.144],[.422,.268,.159],[.511,.124,.124]],plateColor,{n:14}),
    ],
    bard: () => [
      tunic(c.cloth2),
      part(plate([[-0.16, 0.2], [0.16, 0.2], [0.05, -0.2], [-0.05, -0.2]], 0.03), plateColor, { p: [0, 0.27, 0.125] }),
      part(plate([[-0.1, 0.2], [0.1, 0.2], [0.025, -0.16], [-0.025, -0.16]], 0.045), c.cloth, { p: [0, 0.27, 0.125] }),
      ...[0, 1, 2].map((i) => part(octa(0.022), trim, { p: [0, 0.37 - i * 0.1, 0.155] })),
      // Strap of the lute, collar, and the cape gathered on the left shoulder
      part(box(0.055, 0.58, 0.32), c.leather, { p: [0.0, 0.26, 0], r: [0, 0, -0.66] }),
      part(cyl(0.155, 0.17, 0.07, 8), c.cloth2, { p: [0, 0.505, 0], r: [0.08, 0, 0] }),
      part(cyl(0.165, 0.16, 0.02, 8), plateColor, { p: [0, 0.545, 0.004], r: [0.08, 0, 0] }),
      part(taper(0.2, 0.32, 0.1, 0.2, 0.3), c.cloth, { p: [0.19, 0.46, -0.02], r: [0, 0, -0.42] }),
      part(taper(0.1, 0.16, 0.2, 0.05, 0.05), c.cloth, { p: [0.12, 0.38, 0.13], r: [-0.1, 0, 0.55] }),
      part(octa(0.05), plateColor, { p: [0.1, 0.44, 0.16] }),
    ],
  };
  const breast = chestParts[classId]();
  if (!palette) fieldGear(breast, classId, c, trim);
  if (vault) {
    j.head.scale.multiplyScalar(.93);
    // A braided baldric with a tower insignia. Merge it into
    // the existing chest batch so a full party costs no extra draws.
    for (const side of [-1, 1]) {
      breast.push(
        part(plate([[-.029,.01],[.029,.01],[.03,.315],[-.03,.315]],.014),c.leather,
          {p:[side*.176,.46,-.184],r:[0,0,side*2.32]}),
        part(octa(.032),trim,{p:[side*.131,.419,-.198],s:[1,.8,.45]}));
    }
    breast.push(part(octa(.079),'#caa265',{p:[0,.294,-.201],s:[1,1.31,.39]}),
      part(octa(.052),'#205168',{p:[0,.295,-.22],s:[1,1.31,.38]}));
  }
  fit(j.chest, breast, knight ? metal : solid);
  if (rank[armor.rarity] >= 3) glows.push(lightbit(j.chest, octa(0.055), glowMaterial(RARITY_COLOR[armor.rarity], 2.2), [0, 0.36, classId === 'warrior' ? 0.21 : 0.175]));

  // --- arms
  const glove = gloves.missing ? c.leather : TRIM[gloves.rarity];
  for (const [side, upper, fore, hand] of [[-1, j.armR, j.foreR, j.handR], [1, j.armL, j.foreL, j.handL]]) {
    const fabric = robed ? c.cloth : classId === 'warrior' ? c.leather : c.cloth2;
    const big = classId === 'warrior' ? 1 : 0.68;
    const grand = 1 + rank[armor.rarity] * 0.07;
    garments.push(sleeve(upper, fore, hand, side, fabric, c.leather));
    fit(upper, [
      ...(necromancer ? [oval(plateColor,[side*.025,-.024,0],[.114,.107,.113])]
        : classId === 'mage' ? [
          form([[-.074,.118,.122],[-.027,.108,.12],[.028,.102,.111],[.068,.074,.085],[.079,.045,.051]],c.cloth2,{n:16}),
          form([[-.078,.121,.123],[-.063,.118,.126]],trim,{n:16})
        ]
        : bard ? [
            part(dodeca(0.125), c.cloth, { p: [side * 0.02, -0.03, 0], s: [1, 1.05, 1] }),
            ...[-0.9, 0, 0.9].map((a) => part(taper(0.03, 0.035, 0.2, 0.03, 0.03), c.cloth2, { p: [side * (0.02 + Math.cos(a) * 0.105), -0.03, Math.sin(a) * 0.105], r: [0, -side * a, 0], ao: 0 })),
            part(taper(0.14, 0.13, 0.05, 0.15, 0.14), trim, { p: [0, -0.15, 0] }),
            // Plate on the arm the cape leaves bare
            ...(side < 0 ? [part(taper(0.13, 0.24, 0.12, 0.17, 0.26), plateColor, { p: [-0.045, 0.06, 0], r: [0, 0, 0.35], s: grand }), ...(rank[armor.rarity] >= 2 ? [part(cone(0.045, 0.2, 4), trim, { p: [-0.12, 0.14, 0], r: [0, 0, 0.75] })] : [])] : []),
          ]
        : classId === 'cleric' ? [part(ico(0.11), plateColor, { p: [side * 0.02, 0.01, 0], s: [1.1, 0.8, 1] })]
          : [
              form([[-.065,.15,.146],[-.016,.171,.166],[.068,.146,.153],[.126,.095,.094],[.148,.021]],plateColor,
                {s:[big*grand,big*grand,big*grand],p:[side*.031,0,0],r:[0,0,side*.23]}),
              form([[-.089,.16,.157],[-.06,.169,.166]],trim,{s:[big*grand,big*grand,big*grand],p:[side*.031,0,0],r:[0,0,side*.23]}),
              ...(rank[armor.rarity] >= 2 ? [part(cone(0.045, 0.2, 4), trim, { p: [side * 0.1, 0.16 * big, 0], r: [0, 0, -side * 0.45] })] : []),
            ]),
    ], classId === 'warrior' ? metal : solid);
    fit(fore, [
      ...(robed ? [
        form([[-.229,.103],[-.202,.095],[-.12,.081],[-.052,.078],[.009,.067]],c.cloth,{n:16}),
        form([[-.247,.11],[-.22,.108]],trim,{n:16}),
        form([[-.199,.097],[-.19,.095]],'#ffdf91',{n:16}),
        part(octa(.036),trim,{p:[0,-.184,.093],s:[.7,1.36,.35]})
      ] : [
        form([[-.23,.055],[-.17,.065],[-.085,.078],[-.056,.076]],knight ? plateColor : c.leather),
        ...[-.217,-.075].map(y=>form([[y,y < -.1 ? .061 : .083],[y+.022,y < -.1 ? .063 : .083]],trim))
      ]),
    ],knight ? metal : solid);
    glovesOf(j,hand,side,gloves.missing && robed ? skin : glove,trim,solid);
  }

  // --- head
  const headParts = necromancer ? [] : portrait(j,classId,skin,solid,palette && shade(palette.dark,.72), knight && !helmet.missing, look.gender);
  const helm = TRIM[helmet.rarity];
  const helmPlate = palette ? plateColor : plateOf(classId, helmet.region);
  const crest = rank[helmet.rarity];
  if (necromancer) headParts.push(...necromancerHood(j, c, look.job, helm, crest, solid, glows, metal, look.gender));
  else if (classId === 'warrior') {
    if (!helmet.missing) headParts.push(
      form([[.255,.186,.179],[.314,.179,.174],[.378,.142,.147],[.416,.065,.081],[.419,.02]],helmPlate,{n:16}),
      oval(helmPlate,[0,.22,-.082],[.178,.165,.147]),
      ...[-1, 1].map((s) => form([[.032,.016,.016,.106,s*.134],[.121,.027,.08,.065,s*.159],[.273,.05,.11,.024,s*.14]],helmPlate)),
      form([[.251,.191,.184],[.28,.193,.186]],helm,{n:16}),
      part(plate([[-.036,.028],[0,-.092],[.036,.028],[0,.058]],.027),helm,{p:[0,.221,.179]}),
      ...Array.from({ length: 6 }, (_, i) => {
        const arc = i/5, base = .118 - arc*.239;
        const tip = .521 + crest*.026 - .215*arc*arc;
        return form([[.316 - arc*.081,.036,.06,base],[.394-arc*.11,.039,.069,base-.02-arc*.085],
          [tip-.046,.032,.055,base-.059-arc*.158],[tip,.007,.012,base-.128-arc*.164]],
          colors ? (i%2 ? colors[2] : c.cloth) : i%2 ? '#be2637' : '#e74346',{n:10});
      }),
    );
  } else if (classId === 'monk') {
    headParts.push(oval(c.cloth2,[0,.14,0],[.236,.049,.21]),
      part(octa(.046),trim,{p:[0,.14,.209],s:[.85,1,.55]}));
  } else if (classId === 'archer') {
    headParts.push(
      form([[.244,.211,.198,-.017],[.324,.211,.191,-.03],[.398,.151,.168,-.068],[.465,.083,.091,-.112],[.494,.008,.012,-.148]],c.cloth,{n:14}),
      oval(c.cloth2,[0,.167,-.092],[.194,.203,.161]),
      ...cowl(c.cloth),
      form([[.231,.032,.041,.169],[.258,.166,.113,.096],[.292,.212,.157,.044],[.325,.191,.17,.006]],c.cloth,{n:24}),
      part(octa(.04),'#fed77c',{p:[0,.271,.21],s:[.74,1.18,.67]}),
      form([[.276,.218,.207,-.019],[.307,.217,.204,-.019]],helmet.missing ? c.leather : helmPlate,{n:16}),
      part(octa(.055), '#ffcb63', { p: [-.184, .29, .11] }),
      ...(!colors ? [part(octa(.07), '#ffb439', { p: [-.224, .41, .05], s: [.65, 2.38, .45], r: [-.56, 0, .34] })] : []),
    );
  } else if (classId === 'assassin') {
    if (!helmet.missing) headParts.push(
      form([[.252,.189,.19,-.017],[.334,.175,.172,-.019],[.405,.121,.138,-.063],[.464,.012,.014,-.13]],c.cloth,{n:14}),
      oval(c.cloth,[0,.189,-.096],[.19,.211,.156]),
      ...cowl(c.cloth),
      part(cone(0.08, 0.26, 5), c.cloth2, { p: [0, 0.37, -0.2], r: [-1.75, 0, 0] }),
      part(plate([[-0.14, 0.03], [0, -0.05], [0.14, 0.03], [0, 0.07]], 0.03), helm, { p: [0, 0.29, 0.175], r: [-0.12, 0, 0] }),
    );
  } else if (bard) {
    headParts.push(part(octa(.024),helm,{p:[.165,.11,.075]}));
    if (helmet.missing) headParts.push(
      part(cyl(0.2, 0.17, 0.05, 8), c.cloth2, { p: [-0.02, 0.35, -0.01], r: [0, 0, 0.14] }),
      part(cyl(0.13, 0.25, 0.09, 8), c.cloth, { p: [-0.05, 0.4, -0.03], r: [-0.1, 0, 0.2] }),
      part(octa(0.035), helm, { p: [0.14, 0.36, 0.1] }),
    );
    else headParts.push(
      part(brim(12, 0.17, 0.42, (a) => (a > Math.PI ? 0.24 * Math.max(0, Math.sin(a - Math.PI)) ** 1.5 : -0.05 * Math.sin(a)) - 0.03), c.cloth, { p: [0, 0.335, -0.01], r: [0.02, 0, -0.06], ao: 0 }),
      part(cyl(0.165, 0.2, 0.17, 8), c.cloth, { p: [0, 0.42, -0.01], r: [-0.06, 0, -0.06] }),
      part(cyl(0.1, 0.165, 0.045, 8), c.cloth, { p: [0.006, 0.525, -0.017], r: [-0.06, 0, -0.06] }),
      part(cyl(0.198, 0.208, 0.055, 8), helm, { p: [0, 0.372, -0.01], r: [-0.06, 0, -0.06] }),
      part(octa(0.055), helmPlate, { p: [-0.19, 0.4, 0.06], s: [0.7, 1.1, 1] }),
    );
  } else if (classId === 'mage') {
    if (!helmet.missing) headParts.push(
      part(brim(32,.17,.417,a=>.044*Math.sin(2*a)-.026*Math.cos(a)),c.cloth2,{p:[0,.34,0]}),
      form([[.332,.244],[.413,.213,.214,-.015],[.558,.144,.156,-.057],[.671,.088,.111,-.118,.01],
        [.748,.045,.056,-.202,.044],[.767,.002,.002,-.312,.11]],c.cloth,{n:16}),
      form([[.364,.241],[.398,.231,.233,-.007]],helm,{n:18}),
      ...[-1,1].map(d=>part(octa(.035),'#f8d39c',{p:[.142*d,.39,.182],s:[.7,1.44,.46]})),
      part(octa(.069),'#f6c87a',{p:[0,.403,.221],s:[.78,1.36,.54]}),
      part(octa(.041),'#493799',{p:[0,.409,.25],s:[.78,1.45,.35]}),
    );
  } else {
    if (!helmet.missing) headParts.push(
      oval(c.cloth,[0,.188,-.126],[.188,.212,.138]),
      form([[.307,.181,.177,-.017],[.366,.163,.164,-.029],[.403,.071,.065,-.053]],c.cloth),
      part(plate([[-0.15, 0], [0.15, 0], [0.12, 0.16], [0, 0.26 + crest * 0.02], [-0.12, 0.16]], 0.05), c.cloth, { p: [0, 0.32, 0.13] }),
      part(plate([[-0.155, 0], [0.155, 0], [0.155, 0.045], [-0.155, 0.045]], 0.07), helm, { p: [0, 0.32, 0.13] }),
      part(octa(0.04), helm, { p: [0, 0.44, 0.165] }),
    );
  }
  fit(j.head, headParts, solid);
  const halo = classId === 'cleric' ? lightbit(j.head, torus(0.24, 0.012, 20), lamp('#ffe2a0', 1.7), [0, 0.36, -0.2]) : null;
  if (halo) glows.push(halo);
  if (!necromancer && crest >= 3 && !helmet.missing) glows.push(lightbit(j.head, octa(0.038), glowMaterial(RARITY_COLOR[helmet.rarity], 2.4), bard ? [-0.235, 0.4, 0.06] : [0, classId === 'mage' ? 0.38 : 0.31, classId === 'mage' ? 0.24 : 0.2]));
  let feathers = [];
  if (bard) {
    const at = helmet.missing ? [0.13, 0.37, 0.1] : [-0.165, 0.475, 0.03];
    const tint = palette && { from: shade(palette.accent, 1.35), to: palette.glow };
    feathers = [plume(j.head, solid, { p: at, turn: helmet.missing ? 0.45 : -0.3, k: (helmet.missing ? 0.85 : 1.1) + crest * 0.05, ...tint })];
    if (crest >= 2) feathers.push(plume(j.head, solid, { p: [at[0] - 0.01, at[1] - 0.02, at[2] - 0.06], turn: 0.25, k: 0.85, from: helm, to: shade(helm, 1.4) }));
  }

  // --- cloth
  let capeSegs = [];
  if (knight) capeSegs = mantle(garments, j.chest, classId, c.cloth, c.cloth2, trim, .47, 1.05);
  if (classId === 'assassin') capeSegs = mantle(garments, j.chest, classId, c.cloth, c.cloth2, c.cloth2, .16, .94, .47);
  if (necromancer) capeSegs = mantle(garments, j.chest, classId, c.cloth2, c.cloth, '#d29a5a', .59, 1.26);
  if (bard) capeSegs = halfCape(j.chest, c.cloth, c.cloth2, solid);
  if (classId === 'mage' || classId === 'cleric') capeSegs = mantle(garments, j.chest, classId, c.cloth2, c.cloth, trim, .43, 1.08);
  bindGarments(rig, solid, garments);

  // --- weapons
  const type = { monk: 'knuckles', necromancer: 'grimoire', warrior: 'sword', assassin: 'dagger', mage: 'staff', cleric: 'mace', bard: 'lute', archer: 'bow' }[classId];
  // The lute hangs on its strap; the hands come to it.
  if (bard) j.lute = joint(j.chest, -0.1, 0.07, 0.28);
  const main = buildWeapon(bard ? j.lute : j.handR, type, weapon, bard || necromancer ? solid : metal, type === 'bow' && !stowed);
  if (!bard && !necromancer) {
    main.position.set(0, -0.05, 0.02);
    main.rotation.x = Math.PI / 2;
  }
  if (classId === 'mage') {
    main.rotation.x = 0.15;
    main.position.y = 0.12;
  }
  if (classId === 'archer') main.rotation.set(0, -1.42, 0);
  const weapons = [main];
  if (classId === 'assassin' || classId === 'monk') {
    const off = buildWeapon(j.handL, type, { ...weapon, side: 'L' }, metal);
    off.position.set(0, -0.05, 0.02);
    off.rotation.x = Math.PI / 2;
    weapons.push(off);
  }
  if (classId === 'warrior') {
    const shield = buildShield(j.foreL, armor, metal);
    shield.position.set(0.09, -0.14, 0.04);
    shield.rotation.set(0, Math.PI / 2.4, 0);
  }
  if (palette) glows.push(...[-1, 1].map((e) => lightbit(j.head, octa(0.03), glowMaterial(palette.glow, 3), [e * 0.06, 0.185, 0.15])));
  const tick = adorn?.length ? dress(adorn, mounts(j, { wide: classId === 'warrior' ? 0.4 : 0.31 }), lookFrom(palette, { metal: '#b57a34', cloth: c.cloth, dark: c.cloth2, glow: '#ffd36a' }), solid) : null;
  const built = { ...rig, weapons, weapon: main, flourish: (rank[weapon.rarity] ?? 0) / 4, tick, materials: [solid, metal], glows, capeSegs, feathers, orb: main.userData.orb, height: classId === 'mage' && !helmet.missing ? 2.25 : 1.95, stance: STANCES[classId], clips: CLIPS[classId] ?? {} };
  if (necromancer) return { ...built, height: look.job === 'lich' ? 2.27 : look.job === 'harbinger' ? 2.1 : 1.96, levitate: stowed ? null : levitateBook(j, main, look.job) };
  return bard ? withLute(built, main.userData.strings) : { ...built, surge: surgeOf(classId, j, { weapons, halo, orb: main.userData.orb, tint: palette?.glow }) };
}

/** Let the hands play. Their resting place becomes part of the stance, so clips that move the arms start from there. */
function withLute(rig, strings) {
  const { joints: j, stance } = rig;
  j.lute.rotation.set(...stance.lute);
  const play = player(j, strings);
  play({});
  const rest = Object.fromEntries(['armR', 'foreR', 'armL', 'foreL'].map((name) => [name, j[name].rotation.toArray().slice(0, 3)]));
  return { ...rig, stance: { ...stance, ...rest }, play, drape: 0.6 };
}

/** What a powerful skill lights up on each class, as a function of how far it has built up (0..1). The bard has the strings. */
function surgeOf(classId, j, { weapons, halo, orb, tint }) {
  if (classId === 'cleric') return (k) => {
    halo.scale.setScalar(1 + k * 0.45);
    halo.material.level(1 + k * 0.7);
  };
  if (classId === 'mage') {
    const m = lamp(tint ?? '#cbb0ff', 2);
    const ring = lights(orb, [0, 1, 2, 3].map((i) => part(octa(0.05), '#fff', { p: [Math.sin((i * Math.PI) / 2) * 0.24, 0, Math.cos((i * Math.PI) / 2) * 0.24], s: [0.6, 1.7, 0.6] })), m);
    return (k) => {
      ring.visible = k > 0.02;
      ring.scale.setScalar(Math.max(0.01, k));
      orb.scale.setScalar(1 + k * 0.6);
    };
  }
  const m = lamp(tint ?? (classId === 'warrior' ? '#cfe2ff' : '#7dffd0'), 1.6);
  const bits = [
    ...weapons.map((w) => edgeLight(w, m)),
    ...(classId === 'assassin' ? [-1, 1].map((s) => lightbit(j.head, box(0.045, 0.022, 0.012), m, [s * 0.065, 0.19, 0.152])) : []),
  ];
  return (k) => {
    for (const b of bits) b.visible = k > 0.02;
    m.level(k);
  };
}

// ------------------------------------------------------------------ enemy humanoids

export function buildHollow({ palette, adorn } = {}) {
  const t0 = tones(palette, { bone: ['#cfc3a8'], rust: ['#8a5a45', 'accent', 0.7], iron: ['#5e6272', 'main'], rag: ['#4c3a4a', 'dark', 1.1], rag2: ['#3b2c3d', 'dark', 0.85], eye: ['#6fd8ff', 'glow'] });
  const solid = solidMaterial();
  const metal = solidMaterial({ metalness: 0.4, roughness: 0.55 });
  const rig = skeleton({ shoulder: 0.29 });
  const j = rig.joints;
  const { bone, rust, iron } = t0;
  const eye = glowMaterial(t0.eye, 3);
  for (const [t, s] of [[j.legR, j.shinR], [j.legL, j.shinL]]) {
    attach(t, [part(cyl(0.045, 0.035, 0.38, 5), bone, { p: [0, -0.2, 0] }), part(taper(0.15, 0.17, 0.2, 0.17, 0.18), rust, { p: [0, -0.1, 0] })], solid);
    attach(s, [part(cyl(0.05, 0.035, 0.36, 5), bone, { p: [0, -0.17, 0] }), part(taper(0.13, 0.12, 0.22, 0.13, 0.12), iron, { p: [0, -0.2, 0] }), part(taper(0.1, 0.12, 0.08, 0.12, 0.24, -0.05), iron, { p: [0, -0.38, 0.04] })], metal);
  }
  attach(j.hips, [part(taper(0.26, 0.2, 0.12, 0.18, 0.15), bone), part(taper(0.3, 0.42, 0.36, 0.24, 0.3), t0.rag, { p: [0, -0.18, 0], ao: 0.45 }), part(box(0.32, 0.05, 0.24), rust, { p: [0, 0.02, 0] })], solid);
  attach(j.chest, [
    part(cyl(0.035, 0.035, 0.5, 5), bone, { p: [0, 0.22, -0.06] }),
    ...[0, 1, 2].map((i) => part(torus(0.15 - i * 0.015, 0.018, 8), bone, { p: [0, 0.14 + i * 0.09, 0], r: [Math.PI / 2, 0, 0], s: [1.1, 0.8, 1] })),
    part(taper(0.44, 0.3, 0.3, 0.28, 0.24), iron, { p: [0, 0.34, 0.01] }),
    part(plate([[-0.06, 0.14], [0.16, 0.14], [0.05, -0.16]], 0.03), rust, { p: [0, 0.34, 0.14] }),
  ], metal);
  attach(j.head, [
    part(taper(0.25, 0.2, 0.2, 0.26, 0.24), bone, { p: [0, 0.18, 0] }),
    part(taper(0.15, 0.12, 0.09, 0.18, 0.16), bone, { p: [0, 0.055, 0.03] }),
    ...[-1, 1].map((s) => part(box(0.07, 0.065, 0.04), '#1c1624', { p: [s * 0.06, 0.18, 0.115], ao: 0 })),
    part(taper(0.2, 0.32, 0.13, 0.22, 0.34), iron, { p: [0, 0.31, -0.01] }),
    part(taper(0.34, 0.34, 0.035, 0.36, 0.36), rust, { p: [0, 0.25, 0] }),
    part(cone(0.05, 0.2, 4), iron, { p: [0, 0.44, 0] }),
  ], solid);
  const lights = [-1, 1].map((s) => lightbit(j.head, octa(0.022), eye, [s * 0.06, 0.18, 0.14]));
  for (const [side, u, f, h] of [[-1, j.armR, j.foreR, j.handR], [1, j.armL, j.foreL, j.handL]]) {
    attach(u, [part(cyl(0.04, 0.033, 0.27, 5), bone, { p: [0, -0.13, 0] }), part(dodeca(0.12), iron, { p: [side * 0.03, 0.01, 0], s: [1.1, 0.8, 1] })], metal);
    attach(f, [part(cyl(0.036, 0.03, 0.27, 5), bone, { p: [0, -0.13, 0] }), part(taper(0.1, 0.09, 0.14, 0.11, 0.1), rust, { p: [0, -0.17, 0] })], solid);
    attach(h, [part(box(0.07, 0.09, 0.08), bone, { p: [0, -0.03, 0] })], solid);
  }
  const w = buildWeapon(j.handR, 'sword', { rarity: 'common', region: 'entrance', enhance: 0 }, solidMaterial({ metalness: 0.3, roughness: 0.7, color: '#c9a58c' }));
  w.position.set(0, -0.05, 0.02);
  w.rotation.x = Math.PI / 2;
  const capeSegs = cape(j.chest, t0.rag, t0.rag2, solid, { width: 0.32, length: 0.7 });
  const tick = adorn?.length ? dress(adorn, mounts(j, { top: 0.4 }), lookFrom(palette, { metal: rust, cloth: t0.rag, dark: t0.rag2, glow: t0.eye }), solid) : null;
  return { ...rig, tick, materials: [solid, metal], glows: lights, capeSegs, height: 1.95, stance: STANCES.hollow, clips: {} };
}

export function buildGatekeeper({ palette, adorn } = {}) {
  const t0 = tones(palette, { iron: ['#565a70', 'main', 0.9], deep: ['#3a3850', 'dark'], brass: ['#b57a34', 'accent', 0.85], cloth: ['#5b2b36', 'main', 0.6], cloth2: ['#43202c', 'dark', 0.8], ember: ['#ff8a3c', 'glow'], furnace: ['#ff7a2e', 'glow'] });
  const solid = solidMaterial();
  const metal = solidMaterial({ metalness: 0.45, roughness: 0.5 });
  const rig = skeleton({ hip: 0.92, shoulder: 0.44, torso: 0.6 });
  const j = rig.joints;
  const { iron, deep, brass } = t0;
  const ember = glowMaterial(t0.ember, 3);
  for (const [t, s] of [[j.legR, j.shinR], [j.legL, j.shinL]]) {
    attach(t, [part(taper(0.25, 0.2, 0.42, 0.27, 0.22), deep, { p: [0, -0.2, 0] })], metal);
    attach(s, [part(taper(0.21, 0.19, 0.38, 0.23, 0.2), iron, { p: [0, -0.18, 0] }), part(taper(0.2, 0.25, 0.16, 0.22, 0.38, -0.07), iron, { p: [0, -0.42, 0.06] }), part(octa(0.12), brass, { p: [0, 0.02, 0.1], s: [1, 1.2, 0.6] })], metal);
  }
  attach(j.hips, [part(taper(0.5, 0.46, 0.22, 0.34, 0.32), deep), part(box(0.56, 0.08, 0.4), brass, { p: [0, 0.1, 0] }), ...[-0.18, 0, 0.18].map((x) => part(taper(0.16, 0.19, 0.42, 0.05, 0.04), iron, { p: [x, -0.22, 0.17], r: [-0.12, 0, 0] })), part(taper(0.5, 0.56, 0.44, 0.05, 0.04), t0.cloth, { p: [0, -0.24, -0.18], r: [0.12, 0, 0] })], metal);
  attach(j.chest, [
    part(taper(0.84, 0.52, 0.56, 0.5, 0.38), iron, { p: [0, 0.34, 0] }),
    part(taper(0.56, 0.34, 0.34, 0.1, 0.06), iron, { p: [0, 0.4, 0.25] }),
    // A portcullis set into the breastplate
    ...[-0.15, -0.05, 0.05, 0.15].map((x) => part(box(0.026, 0.42, 0.03), brass, { p: [x, 0.36, 0.3] })),
    ...[0.24, 0.38, 0.52].map((y) => part(box(0.4, 0.026, 0.03), brass, { p: [0, y, 0.305] })),
    part(cyl(0.2, 0.28, 0.14, 7), brass, { p: [0, 0.63, 0] }),
  ], metal);
  const glows = [lightbit(j.chest, box(0.34, 0.36, 0.01), glowMaterial(t0.furnace, 1.5), [0, 0.37, 0.286])];
  attach(j.head, [
    part(taper(0.3, 0.34, 0.36, 0.32, 0.36), iron, { p: [0, 0.2, 0] }),
    part(taper(0.2, 0.32, 0.14, 0.2, 0.34), deep, { p: [0, 0.43, 0] }),
    part(box(0.26, 0.05, 0.03), '#150f1c', { p: [0, 0.24, 0.17], ao: 0 }),
    ...[-0.09, -0.03, 0.03, 0.09].map((x) => part(box(0.022, 0.14, 0.03), brass, { p: [x, 0.1, 0.18] })),
    ...[-1, 1].map((s) => part(cone(0.07, 0.42, 4), brass, { p: [s * 0.24, 0.42, -0.02], r: [0, 0, -s * 0.75] })),
  ], metal);
  glows.push(...[-1, 1].map((s) => lightbit(j.head, box(0.07, 0.028, 0.02), ember, [s * 0.065, 0.24, 0.185])));
  for (const [side, u, f, h] of [[-1, j.armR, j.foreR, j.handR], [1, j.armL, j.foreL, j.handL]]) {
    attach(u, [part(taper(0.2, 0.17, 0.32, 0.21, 0.18), deep, { p: [0, -0.14, 0] }), part(dodeca(0.27), iron, { p: [side * 0.07, 0.07, 0], s: [1.15, 0.85, 1.15] }), part(taper(0.36, 0.42, 0.07, 0.4, 0.46), brass, { p: [side * 0.09, -0.05, 0], r: [0, 0, side * 0.3] }), part(cone(0.07, 0.26, 4), brass, { p: [side * 0.16, 0.28, 0], r: [0, 0, -side * 0.4] })], metal);
    attach(f, [part(taper(0.18, 0.2, 0.3, 0.19, 0.21), iron, { p: [0, -0.14, 0] })], metal);
    attach(h, [part(box(0.16, 0.15, 0.17), deep, { p: [0, -0.04, 0] })], metal);
  }
  const w = buildWeapon(j.handR, 'halberd', { rarity: 'common', region: 'entrance' }, metal);
  w.position.set(0, -0.05, 0.03);
  w.rotation.x = 0.35;
  const capeSegs = cape(j.chest, t0.cloth, t0.cloth2, solid, { width: 0.62, length: 1.15, y: 0.58 });
  for (const s of capeSegs.slice(0, 1)) s.position.z = -0.27;
  const tick = adorn?.length ? dress(adorn, mounts(j, { r: 0.24, top: 0.5, wide: 0.52, tall: 0.72, girth: 0.36, back: -0.3, size: 1.15 }), lookFrom(palette, { metal: brass, cloth: t0.cloth, dark: deep, glow: t0.ember }), solid) : null;
  return { ...rig, tick, materials: [solid, metal], glows, capeSegs, height: 2.2, stance: STANCES.halberd, clips: {} };
}

export function buildPriest({ palette, adorn } = {}) {
  const t0 = tones(palette, { robe: ['#2f3f4f', 'main', 0.85], robe2: ['#22303f', 'dark'], bone: ['#e2d8be', 'accent', 1.1], moon: ['#b8e8ff', 'glow'], moss: ['#5b6a4c', 'main', 0.65], moss2: ['#46543c', 'dark', 0.9] });
  const solid = solidMaterial();
  const rig = skeleton({ hip: 1.0, shoulder: 0.3, torso: 0.58 });
  const j = rig.joints;
  const { robe, robe2, bone } = t0;
  const moon = glowMaterial(t0.moon, 2.4);
  const skirt = [];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    skirt.push(part(taper(0.15, 0.28, 0.98, 0.03, 0.03), i % 2 ? robe : robe2, { p: [Math.sin(a) * 0.29, -0.48, Math.cos(a) * 0.27], r: [-Math.cos(a) * 0.15, a, Math.sin(a) * 0.15], ao: 0.5 }));
  }
  attach(j.hips, [...skirt, part(cyl(0.2, 0.26, 0.2, 8), robe, { p: [0, 0.02, 0] }), part(cyl(0.225, 0.225, 0.05, 8), bone, { p: [0, 0.09, 0] })], solid);
  attach(j.chest, [
    part(taper(0.44, 0.3, 0.5, 0.27, 0.25), robe, { p: [0, 0.3, 0] }),
    part(cyl(0.17, 0.36, 0.2, 8), t0.moss, { p: [0, 0.5, 0], s: [1.05, 1, 0.85] }),
    ...[-0.12, -0.04, 0.04, 0.12].map((x, i) => part(cone(0.022, 0.13, 4), bone, { p: [x, 0.36 - Math.abs(i - 1.5) * -0.02, 0.17], r: [Math.PI, 0, 0] })),
  ], solid);
  // Deer skull mask with a full rack of antlers
  const antler = (s) => [
    part(taper(0.035, 0.05, 0.36, 0.035, 0.05), bone, { p: [s * 0.16, 0.5, -0.03], r: [-0.1, 0, -s * 0.6] }),
    part(taper(0.028, 0.038, 0.4, 0.028, 0.038), bone, { p: [s * 0.33, 0.78, -0.02], r: [0.1, 0, -s * 0.25] }),
    part(cone(0.026, 0.3, 4), bone, { p: [s * 0.38, 1.08, 0.02], r: [0.2, 0, s * 0.1] }),
    part(cone(0.022, 0.24, 4), bone, { p: [s * 0.21, 0.72, 0.05], r: [0.35, 0, s * 0.15] }),
    part(cone(0.022, 0.26, 4), bone, { p: [s * 0.46, 0.86, 0.02], r: [0.1, 0, -s * 0.95] }),
    part(cone(0.018, 0.2, 4), bone, { p: [s * 0.28, 1.0, 0.06], r: [0.3, 0, s * 0.35] }),
  ];
  attach(j.head, [
    part(taper(0.34, 0.36, 0.34, 0.3, 0.32), robe2, { p: [0, 0.2, -0.06] }),
    part(taper(0.22, 0.12, 0.22, 0.2, 0.14), bone, { p: [0, 0.24, 0.09], r: [0.25, 0, 0] }),
    part(taper(0.12, 0.08, 0.26, 0.14, 0.1), bone, { p: [0, 0.08, 0.17], r: [-0.35, 0, 0] }),
    ...[-1, 1].map((s) => part(octa(0.045), '#141019', { p: [s * 0.07, 0.25, 0.185], ao: 0 })),
    ...antler(-1), ...antler(1),
  ], solid);
  const glows = [-1, 1].map((s) => lightbit(j.head, octa(0.02), moon, [s * 0.07, 0.25, 0.215]));
  const crescent = lightbit(j.chest, torus(0.34, 0.022, 18, Math.PI * 1.35), moon, [0, 0.95, -0.34], [0, 0, Math.PI * 1.32]);
  glows.push(crescent);
  for (const [side, u, f, h] of [[-1, j.armR, j.foreR, j.handR], [1, j.armL, j.foreL, j.handL]]) {
    attach(u, [part(taper(0.12, 0.13, 0.3, 0.13, 0.15), robe, { p: [0, -0.13, 0] })], solid);
    attach(f, [part(taper(0.13, 0.27, 0.32, 0.15, 0.27), side < 0 ? robe : robe2, { p: [0, -0.13, 0] })], solid);
    attach(h, [part(box(0.07, 0.1, 0.07), bone, { p: [0, -0.04, 0] }), ...[-0.025, 0, 0.025].map((x) => part(cone(0.012, 0.14, 4), bone, { p: [x, -0.14, 0.01], r: [Math.PI, 0, 0] }))], solid);
  }
  const w = joint(j.handR, 0, -0.03, 0.03);
  attach(w, [part(cyl(0.026, 0.034, 2.1, 6), '#5a4636', { p: [0, 0.2, 0] }), part(cone(0.03, 0.3, 4), bone, { p: [0.1, 1.3, 0], r: [0, 0, -0.6] }), part(cone(0.03, 0.3, 4), bone, { p: [-0.1, 1.3, 0], r: [0, 0, 0.6] })], solid);
  const orb = lightbit(w, octa(0.09), moon, [0, 1.36, 0]);
  w.rotation.x = 0.15;
  const capeSegs = cape(j.chest, t0.moss, t0.moss2, solid, { width: 0.44, length: 1.3, y: 0.5 });
  const tick = adorn?.length ? dress(adorn, mounts(j, { top: 0.42, tall: 0.62, wide: 0.34, girth: 0.3, back: -0.24, size: 1 }), lookFrom(palette, { metal: bone, cloth: robe, dark: robe2, glow: t0.moon }), solid) : null;
  return { ...rig, tick, materials: [solid], glows, capeSegs, orb, height: 2.3, stance: STANCES.priest, clips: { attack: 'cast', heavy: 'castBig' }, floats: 0.12 };
}

// ------------------------------------------------------------------ poses
// Rotations [x, y, z] per joint. `body` in clips is a position offset instead.

const STANCES = {
  monk: { chest:[.09,.36,0], head:[-.06,-.31,0], armR:[-.61,.1,-.39], foreR:[-1.77,0,.58], armL:[-.83,0,.29], foreL:[-1.44,0,-.4], legL:[-.24,.19,.08], legR:[.17,-.29,-.11] },
  necromancer: necromancerStance,
  archer: { chest: [0, .26, 0], head: [0, -.23, 0], armR: [-.45, 0, -.38], foreR: [-.82, 0, 0], handR: [1.25, .55, .25], armL: [-.28, 0, .24], foreL: [-1, 0, -.35], legL: [-.11, .28, .08], legR: [.08, -.14, -.14] },
  warrior: { chest: [0.06, -0.28, 0], head: [0, 0.24, 0], armR: [-0.55, 0, -0.2], foreR: [-0.75, 0, 0], armL: [-0.6, 0.15, 0.2], foreL: [-1.05, 0, 0], legR: [0.08, 0, -0.12], shinR: [0.14, 0, 0], legL: [-0.23, 0, 0.15], shinL: [0.26, 0, 0], handR: [-0.45, 0, 0] },
  assassin: { hips: [0.1, 0, 0], chest: [0.26, 0.2, 0], head: [-0.24, -0.16, 0], armR: [-0.35, 0, -0.42], foreR: [-1.25, 0, 0], armL: [-0.75, 0, 0.35], foreL: [-1.1, 0, 0], legR: [.083, 0, -.16], shinR: [.21, 0, 0], legL: [-.44, 0, .14], shinL: [.41, 0, 0], handR: [0.2, 0, 0.3], handL: [0.1, 0, -0.3] },
  mage: { chest: [0.02, 0.18, 0], head: [0, -0.12, 0], armR: [-0.55, 0, -0.32], foreR: [-0.75, 0, 0], armL: [-0.45, 0, 0.3], foreL: [-1.15, 0, 0], handR: [1.15, 0, 0.25], legR: [0.1, 0, 0], legL: [-0.12, 0, 0], shinL: [0.1, 0, 0] },
  cleric: { chest: [0.02, -0.16, 0], head: [0, 0.14, 0], armR: [-0.4, 0, -0.24], foreR: [-1.0, 0, 0], armL: [-0.65, 0, 0.14], foreL: [-1.0, 0, 0.15], handR: [-0.4, 0, 0], legR: [0.12, 0, 0], legL: [-0.15, 0, 0], shinL: [0.12, 0, 0] },
  bard: { chest: [0.03, -0.14, 0.02], head: [0.02, 0.16, 0.05], lute: [-0.3, -0.22, -1.12], handR: [-0.5, 0, 0.3], handL: [-0.7, 0, 0], legR: [0.1, 0.1, -0.1], shinR: [0.08, 0, 0], legL: [-0.24, 0, 0.1], shinL: [0.2, 0, 0] },
  hollow: { chest: [0.2, 0.15, 0.06], head: [-0.05, -0.1, 0.12], armR: [-0.35, 0, -0.25], foreR: [-0.55, 0, 0], armL: [-0.15, 0, 0.3], foreL: [-0.45, 0, 0], legR: [0.22, 0, -0.06], shinR: [0.22, 0, 0], legL: [-0.26, 0, 0.06], shinL: [0.3, 0, 0], handR: [-0.1, 0, 0] },
  halberd: { chest: [0.08, -0.2, 0], head: [0, 0.18, 0], armR: [-0.6, 0, -0.25], foreR: [-0.85, 0, 0], armL: [-0.25, 0, 0.35], foreL: [-0.55, 0, 0], handR: [1.1, 0, 0.12], legR: [0.2, 0, -0.14], shinR: [0.15, 0, 0], legL: [-0.24, 0, 0.14], shinL: [0.22, 0, 0] },
  priest: { chest: [0.05, 0, 0], head: [0.08, 0, 0], armR: [-0.6, 0, -0.4], foreR: [-0.7, 0, 0], armL: [-0.5, 0, 0.45], foreL: [-0.9, 0, 0], handR: [1.1, 0, 0.3] },
};

/** Keyframes: joint -> [[time, x, y, z], ...]. `at` is the moment of impact, in seconds. During `big` clips the class shows its power. */
const BASE_CLIPS = {
  ...EMOTE_CLIPS,
  attack: { dur: 0.72, at: 0.3, keys: {
    chest: [[0.16, 0, -0.75, 0], [0.3, 0.3, 0.65, 0], [0.5, 0.25, 0.5, 0]],
    armR: [[0.16, -2.7, 0, -0.5], [0.3, -0.9, 0, 0.5], [0.5, -0.5, 0, 0.6]],
    foreR: [[0.16, -1.1, 0, 0], [0.3, -0.15, 0, 0], [0.5, -0.3, 0, 0]],
    handR: [[0.16, -0.5, 0, 0], [0.3, 0.35, 0, 0], [0.5, 0.3, 0, 0]],
    legL: [[0.16, -0.3, 0, 0], [0.3, -0.8, 0, 0], [0.5, -0.7, 0, 0]],
    shinL: [[0.3, 0.6, 0, 0], [0.5, 0.5, 0, 0]],
    legR: [[0.3, 0.6, 0, 0], [0.5, 0.5, 0, 0]],
  } },
  heavy: { dur: 0.95, at: 0.46, big: true, keys: {
    chest: [[0.28, -0.35, -0.5, 0], [0.46, 0.6, 0.35, 0], [0.7, 0.5, 0.3, 0]],
    armR: [[0.28, -3.0, 0, -0.2], [0.46, -0.7, 0, 0.25], [0.7, -0.6, 0, 0.25]],
    armL: [[0.28, -2.6, 0, 0.2], [0.46, -0.8, 0, -0.2], [0.7, -0.6, 0, -0.1]],
    foreR: [[0.28, -0.8, 0, 0], [0.46, -0.1, 0, 0]],
    foreL: [[0.28, -0.8, 0, 0], [0.46, -0.3, 0, 0]],
    handR: [[0.28, -0.3, 0, 0], [0.46, 0.3, 0, 0], [0.7, 0.3, 0, 0]],
    body: [[0.28, 0, 0.12, 0], [0.46, 0, -0.1, 0], [0.7, 0, -0.07, 0]],
    legL: [[0.46, -0.85, 0, 0], [0.7, -0.75, 0, 0]],
    shinL: [[0.46, 0.8, 0, 0], [0.7, 0.7, 0, 0]],
  } },
  flurry: { dur: 0.72, at: 0.18, keys: {
    chest: [[0.08, 0.2, -0.6, 0], [0.18, 0.3, 0.6, 0], [0.28, 0.25, 0.7, 0], [0.4, 0.3, -0.6, 0], [0.52, 0.25, -0.5, 0]],
    armR: [[0.08, -1.9, 0, -0.9], [0.18, -1.3, 0, 0.7], [0.4, -0.5, 0, 0.4]],
    armL: [[0.18, -0.6, 0, 0.3], [0.28, -1.9, 0, 0.9], [0.4, -1.3, 0, -0.7], [0.52, -1.1, 0, -0.6]],
    foreR: [[0.08, -0.9, 0, 0], [0.18, -0.1, 0, 0]],
    foreL: [[0.28, -0.9, 0, 0], [0.4, -0.1, 0, 0]],
  } },
  leap: { dur: 0.95, at: 0.5, big: true, keys: {
    body: [[0.14, 0, -0.16, 0], [0.34, 0, 1.0, 0], [0.5, 0, 0, 0], [0.7, 0, -0.1, 0]],
    chest: [[0.14, 0.4, 0, 0], [0.34, -0.45, 0, 0], [0.5, 0.75, 0.2, 0], [0.7, 0.6, 0.15, 0]],
    armR: [[0.14, 0.4, 0, -0.3], [0.34, -3.0, 0, -0.2], [0.5, -0.8, 0, 0.2], [0.7, -0.7, 0, 0.2]],
    armL: [[0.14, 0.4, 0, 0.3], [0.34, -2.6, 0, 0.3], [0.5, -0.7, 0, 0]],
    foreR: [[0.34, -0.9, 0, 0], [0.5, -0.1, 0, 0]],
    handR: [[0.34, -0.5, 0, 0], [0.5, 0.4, 0, 0], [0.7, 0.4, 0, 0]],
    legL: [[0.14, -0.9, 0, 0], [0.34, -1.1, 0, 0], [0.5, -0.9, 0, 0]],
    shinL: [[0.14, 1.2, 0, 0], [0.34, 1.3, 0, 0], [0.5, 0.9, 0, 0]],
    legR: [[0.14, -0.6, 0, 0], [0.34, 0.5, 0, 0], [0.5, 0.6, 0, 0]],
    shinR: [[0.14, 1.2, 0, 0], [0.34, 1.0, 0, 0]],
  } },
  // Draw both hands across the chest, then cast the fan outwards.
  // The all-around needle attack keeps the turning throw.
  throwFan: { dur: .57, at: .22, keys: {
    chest: [[.145,.18,-.33,.07],[.22,.28,.07,0],[.33,.2,.19,-.05]],
    head: [[.145,-.16,.26,0],[.22,-.23,-.05,0]],
    armL: [[.145,-1.24,-.39,-.24],[.22,-1.62,0,.5],[.32,-1.14,.11,1.27]],
    armR: [[.145,-1.11,.31,.19],[.22,-1.54,0,-.52],[.32,-1.21,-.12,-1.24]],
    foreL: [[.145,-1.34,0,-.8],[.22,-.14,0,.14],[.32,-.24,0,.14]],
    foreR: [[.145,-1.01,0,.76],[.22,-.14,0,-.14],[.32,-.24,0,-.14]],
    body: [[.145,0,-.06,-.04],[.22,0,-.05,.08],[.32,0,-.04,.09]],
  } },
  spin: { dur: 0.85, at: 0.4, spin: 1, big: true, keys: {
    armR: [[0.18, -1.5, 0, -1.2], [0.62, -1.5, 0, -1.2]],
    armL: [[0.18, -1.5, 0, 1.2], [0.62, -1.5, 0, 1.2]],
    foreR: [[0.18, -0.1, 0, 0], [0.62, -0.1, 0, 0]],
    foreL: [[0.18, -0.1, 0, 0], [0.62, -0.1, 0, 0]],
    body: [[0.18, 0, -0.08, 0], [0.4, 0, 0.14, 0], [0.62, 0, 0, 0]],
  } },
  cast: { dur: 0.85, at: 0.4, keys: {
    chest: [[0.22, -0.15, -0.35, 0], [0.4, 0.18, 0.35, 0], [0.62, 0.12, 0.25, 0]],
    armR: [[0.22, -1.9, 0, -0.5], [0.4, -1.7, 0, 0.1], [0.62, -1.5, 0, 0]],
    foreR: [[0.22, -1.0, 0, 0], [0.4, -0.1, 0, 0], [0.62, -0.2, 0, 0]],
    armL: [[0.22, -0.9, 0, 0.6], [0.4, -1.5, 0, 0.1], [0.62, -1.3, 0, 0.2]],
    foreL: [[0.22, -1.6, 0, 0], [0.4, -0.2, 0, 0]],
  } },
  castBig: { dur: 1.2, at: 0.7, big: true, keys: {
    body: [[0.45, 0, 0.22, 0], [0.7, 0, 0.05, 0], [0.9, 0, 0, 0]],
    chest: [[0.45, -0.32, 0, 0], [0.7, 0.32, 0, 0], [0.95, 0.24, 0, 0]],
    head: [[0.45, -0.45, 0, 0], [0.7, 0.1, 0, 0]],
    armR: [[0.45, -2.9, 0, -0.45], [0.7, -1.4, 0, -0.1], [0.95, -1.2, 0, -0.1]],
    armL: [[0.45, -2.9, 0, 0.45], [0.7, -1.4, 0, 0.1], [0.95, -1.2, 0, 0.1]],
    foreR: [[0.45, -0.25, 0, 0], [0.7, -0.1, 0, 0]],
    foreL: [[0.45, -0.25, 0, 0], [0.7, -0.1, 0, 0]],
  } },
  guard: { dur: 0.95, at: 0.32, keys: {
    body: [[0.32, 0, -0.12, 0], [0.7, 0, -0.12, 0]],
    chest: [[0.32, 0.25, 0.3, 0], [0.7, 0.25, 0.3, 0]],
    armL: [[0.32, -1.35, 0, -0.1], [0.7, -1.35, 0, -0.1]],
    foreL: [[0.32, -1.2, 0, 0], [0.7, -1.2, 0, 0]],
    armR: [[0.32, -1.1, 0, 0.2], [0.7, -1.1, 0, 0.2]],
    legL: [[0.32, -0.7, 0, 0], [0.7, -0.7, 0, 0]],
    shinL: [[0.32, 0.9, 0, 0], [0.7, 0.9, 0, 0]],
    legR: [[0.32, 0.1, 0, 0], [0.7, 0.1, 0, 0]],
    shinR: [[0.32, 0.65, 0, 0], [0.7, 0.65, 0, 0]],
  } },
  parry: { dur: 0.42, at: 0.08, keys: {
    chest: [[0.08, 0.1, 0.75, 0], [0.26, 0.1, 0.6, 0]],
    armR: [[0.08, -1.75, 0, 0.75], [0.26, -1.65, 0, 0.7]],
    foreR: [[0.08, -0.7, 0, 0], [0.26, -0.7, 0, 0]],
    handR: [[0.08, -1.1, 0, 0.4], [0.26, -1.0, 0, 0.4]],
    armL: [[0.08, -1.4, 0, -0.2], [0.26, -1.4, 0, -0.2]],
    legL: [[0.08, -0.6, 0, 0], [0.26, -0.6, 0, 0]],
    shinL: [[0.08, 0.5, 0, 0], [0.26, 0.5, 0, 0]],
  } },
  roll: { dur: 0.36, at: 0.1, roll: true, keys: {
    chest: [[0.08, 0.9, 0, 0], [0.26, 0.9, 0, 0]],
    head: [[0.08, 0.5, 0, 0], [0.26, 0.5, 0, 0]],
    armR: [[0.08, -1.2, 0, -0.2], [0.26, -1.2, 0, -0.2]],
    armL: [[0.08, -1.2, 0, 0.2], [0.26, -1.2, 0, 0.2]],
    legR: [[0.08, -1.7, 0, 0], [0.26, -1.7, 0, 0]],
    legL: [[0.08, -1.7, 0, 0], [0.26, -1.7, 0, 0]],
    shinR: [[0.08, 2.1, 0, 0], [0.26, 2.1, 0, 0]],
    shinL: [[0.08, 2.1, 0, 0], [0.26, 2.1, 0, 0]],
  } },
  hit: { dur: 0.42, at: 0, keys: {
    chest: [[0.08, -0.5, 0.25, 0.1], [0.24, -0.25, 0.1, 0.05]],
    head: [[0.08, 0.45, 0, 0], [0.24, 0.2, 0, 0]],
    armR: [[0.08, -0.1, 0, -0.7]],
    armL: [[0.08, -0.1, 0, 0.7]],
    body: [[0.08, 0, 0, -0.18], [0.24, 0, 0, -0.08]],
  } },
  // On the instrument, in seconds: `lute` turns it (its neck rises with z), `pluck` and `fret` lead the wrists over it.
  strum: { dur: 0.62, at: 0.2, strum: 0.5, keys: {
    chest: [[0.12, -0.04, -0.34, 0.03], [0.2, 0.1, 0.06, -0.03], [0.36, 0.07, 0.02, -0.02]],
    head: [[0.12, -0.1, 0.24, 0.05], [0.2, 0.16, 0.06, 0.05], [0.34, 0.05, 0.1, 0.05]],
    lute: [[0.12, -0.3, -0.22, -1.3], [0.2, -0.36, -0.3, -0.92], [0.36, -0.32, -0.25, -1.02]],
    pluck: [[0.12, -0.3, 0.0, 0.14], [0.2, 0.03, -0.04, 0.07], [0.27, 0.24, -0.06, 0.12], [0.4, 0.16, -0.05, 0.14]],
    body: [[0.12, 0, -0.03, -0.02], [0.2, 0, 0.02, 0.03], [0.36, 0, 0, 0.01]],
    legL: [[0.12, -0.2, 0, 0.1], [0.2, -0.5, 0, 0.1], [0.36, -0.42, 0, 0.1]],
    shinL: [[0.2, 0.36, 0, 0], [0.36, 0.3, 0, 0]],
  } },
  strumBig: { dur: 1.15, at: 0.5, strum: 1, big: true, keys: {
    body: [[0.32, 0, 0.05, -0.04], [0.5, 0, -0.12, 0.05], [0.8, 0, -0.08, 0.03]],
    chest: [[0.32, -0.3, -0.5, 0.08], [0.5, 0.26, 0.22, -0.06], [0.62, 0.05, 0.16, -0.05], [0.85, -0.04, 0.1, -0.03]],
    head: [[0.32, -0.2, 0.3, 0.1], [0.5, 0.25, 0, 0], [0.62, -0.25, 0, 0], [0.85, -0.2, 0.04, 0]],
    lute: [[0.32, -0.2, -0.1, -1.5], [0.5, -0.35, -0.35, -0.75], [0.62, -0.4, -0.4, -0.6], [0.85, -0.36, -0.36, -0.7]],
    pluck: [[0.3, -0.8, -0.3, 0.12], [0.4, -0.62, -0.1, 0.32], [0.5, 0.0, -0.04, 0.07], [0.6, 0.38, -0.08, 0.14], [0.85, 0.42, -0.1, 0.2]],
    legL: [[0.32, -0.1, 0, 0.1], [0.5, -0.85, 0, 0.14], [0.8, -0.75, 0, 0.14]],
    shinL: [[0.32, 0.1, 0, 0], [0.5, 0.75, 0, 0], [0.8, 0.65, 0, 0]],
    legR: [[0.32, -0.05, 0.1, -0.1], [0.5, 0.42, 0.1, -0.12], [0.8, 0.36, 0.1, -0.12]],
  } },
  shout: { dur: 0.95, at: 0.34, big: true, keys: {
    body: [[0.18, 0, -0.14, -0.03], [0.34, 0, 0.06, 0.04], [0.68, 0, 0.03, 0.04]],
    chest: [[0.18, 0.42, 0.2, 0], [0.34, -0.42, -0.05, 0], [0.68, -0.34, -0.05, 0]],
    head: [[0.18, 0.3, 0, 0], [0.34, -0.42, 0, 0], [0.46, -0.3, 0.06, 0], [0.57, -0.42, -0.06, 0], [0.68, -0.32, 0, 0]],
    armR: [[0.18, -1.15, 0, 0.55], [0.34, -0.35, 0, -1.25], [0.68, -0.3, 0, -1.15]],
    armL: [[0.18, -1.15, 0, -0.55], [0.34, -0.35, 0, 1.25], [0.68, -0.3, 0, 1.15]],
    foreR: [[0.18, -1.7, 0, 0], [0.34, -0.7, 0, 0], [0.68, -0.8, 0, 0]],
    foreL: [[0.18, -1.7, 0, 0], [0.34, -0.7, 0, 0], [0.68, -0.8, 0, 0]],
    legR: [[0.18, 0.05, 0, -0.1], [0.34, 0.22, 0, -0.26], [0.68, 0.2, 0, -0.26]],
    legL: [[0.18, -0.6, 0, 0.1], [0.34, -0.4, 0, 0.26], [0.68, -0.38, 0, 0.26]],
    shinR: [[0.18, 0.5, 0, 0], [0.34, 0.1, 0, 0]],
    shinL: [[0.18, 0.8, 0, 0], [0.34, 0.3, 0, 0], [0.68, 0.3, 0, 0]],
  } },
  potion: { dur: 0.9, at: 0.4, keys: {
    armL: [[0.3, -2.3, 0, -0.35], [0.65, -2.4, 0, -0.35]],
    foreL: [[0.3, -1.7, 0, 0], [0.65, -1.7, 0, 0]],
    head: [[0.3, -0.5, 0, 0], [0.65, -0.55, 0, 0]],
    chest: [[0.3, -0.15, 0, 0], [0.65, -0.15, 0, 0]],
  } },
  victory: { dur: 2.2, at: 0.4, hold: true, keys: {
    armR: [[0.4, -2.95, 0, -0.25], [2.2, -2.95, 0, -0.25]],
    foreR: [[0.4, -0.1, 0, 0], [2.2, -0.1, 0, 0]],
    chest: [[0.4, -0.18, 0.15, 0], [2.2, -0.18, 0.15, 0]],
    head: [[0.4, -0.25, 0, 0], [2.2, -0.25, 0, 0]],
    handR: [[0.4, 1.4, 0, 0], [2.2, 1.4, 0, 0]],
  } },
  death: { dur: 1.1, at: 0.8, hold: true, keys: {
    body: [[0.35, 0, -0.38, 0], [0.8, 0, -0.72, -0.2], [1.1, 0, -0.72, -0.2]],
    hips: [[0.35, 0.1, 0, 0], [0.8, -1.35, 0, 0.1], [1.1, -1.4, 0, 0.1]],
    chest: [[0.35, 0.4, 0, 0], [0.8, -0.1, 0, 0]],
    head: [[0.35, 0.5, 0, 0], [0.8, -0.2, 0.3, 0]],
    legL: [[0.35, -1.2, 0, 0], [0.8, -0.1, 0, 0]],
    shinL: [[0.35, 1.9, 0, 0], [0.8, 0.35, 0, 0]],
    legR: [[0.35, -0.6, 0, 0], [0.8, -0.35, 0, 0]],
    shinR: [[0.35, 1.7, 0, 0], [0.8, 0.7, 0, 0]],
    armR: [[0.35, 0.2, 0, -0.3], [0.8, -0.4, 0, -1.2]],
    armL: [[0.35, 0.2, 0, 0.3], [0.8, -0.3, 0, 1.2]],
  } },
};
const { guard, parry, shout } = BASE_CLIPS;
/** With a weapon that points forward from the fist, a shout ends with it held high. */
const rally = { ...shout, keys: { ...shout.keys,
  armR: [[0.18, -1.0, 0, 0.2], [0.34, -2.75, 0, -0.5], [0.68, -2.65, 0, -0.5]],
  foreR: [[0.18, -1.6, 0, 0], [0.34, -0.2, 0, 0], [0.68, -0.3, 0, 0]],
  handR: [[0.18, -0.2, 0, 0], [0.34, 1.5, 0, 0], [0.68, 1.45, 0, 0]],
} };
const CLIPS = {
  monk: {
    // Sink into the rear leg, drive the right shoulder through the target,
    // then brake on the leading foot with the fist still extended.
    asura: { dur:.83, at:.32, keys:{
      body:[[.23,0,-.16,-.11],[.32,0,-.07,.08],[.52,0,-.11,.12],[.63,0,-.15,.05]],
      chest:[[.23,-.14,1.04,-.11],[.32,.43,-.71,.09],[.53,.38,-.73,.1],[.66,.24,-.42,.06]],
      head:[[.23,.08,-.82,0],[.32,-.34,.58,0],[.55,-.3,.59,0]],
      armR:[[.23,.76,0,-.6],[.32,-1.97,.05,-.1],[.56,-1.88,.06,-.1]],
      foreR:[[.23,-1.95,0,.61],[.32,-.04,0,.03],[.56,-.09,0,.06]],
      armL:[[.23,-1.39,0,.15],[.32,.49,0,.63],[.56,.31,0,.54]],
      foreL:[[.23,-.54,0,-.21],[.32,-1.61,0,-.5],[.55,-1.73,0,-.5]],
      legL:[[.23,-.93,.18,.1],[.33,.52,.04,.06],[.54,.47,.04,.06]],
      shinL:[[.23,.85,0,0],[.33,.55,0,0],[.54,.23,0,0]],
      legR:[[.23,.32,-.2,-.17],[.34,-.92,-.16,-.14],[.56,-.88,-.13,-.11]],
      shinR:[[.23,.54,0,0],[.34,.94,0,0],[.57,.73,0,0]],
    } },
    attack: { dur:.42, at:.12, keys:{
      chest:[[.06,.03,.56,0],[.13,.16,-.44,0],[.24,.16,-.35,0]],
      armR:[[.06,-.37,0,-.49],[.13,-1.52,.12,-.08],[.23,-1.42,.13,-.09]],
      foreR:[[.06,-1.96,0,.69],[.13,-.08,0,.14],[.23,-.25,0,.14]],
      armL:[[.14,-.42,0,.36]], foreL:[[.14,-2.16,0,-.7]],
    } },
    heavy: { dur:.67, at:.3, keys:{
      chest:[[.22,-.23,.9,-.14],[.3,.28,-.63,.11],[.43,.23,-.52,.06]],
      armR:[[.22,.67,0,-.64],[.3,-1.8,0,-.11],[.44,-1.67,0,-.14]],
      foreR:[[.22,-1.58,0,.5],[.3,-.08,0,.02],[.44,-.11,0,.08]],
      armL:[[.22,-1.29,0,.13],[.3,.16,0,.54]], foreL:[[.22,-.4,0,-.21],[.3,-1.78,0,-.5]],
    } },
  },
  necromancer: necromancerClips,
  archer: {
    draw: { dur: .46, at: .18, keys: {
      chest: [[.13, 0, .83, 0], [.24, 0, .91, 0], [.35, 0, .58, 0]],
      head: [[.14, .04, -.77, 0], [.28, .02, -.81, 0]],
      armR: [[.13, -1.6, 0, -.64], [.25, -1.56, 0, -.68], [.35, -1.18, 0, -.54]],
      foreR: [[.15, -.08, 0, 0], [.25, -.08, 0, 0]],
      handR: [[.13, 1.63, 0, .04], [.26, 1.67, 0, .13]],
      armL: [[.08, -1.1, 0, .24], [.18, -.71, 0, 1.01], [.25, -.36, 0, 1.32]],
      foreL: [[.08, -.75, 0, -.9], [.18, -1.8, 0, -1.66], [.25, -1.9, 0, -1.63]],
    } },
  },
  warrior: {
    shout: rally,
    returnCut: { dur: .65, at: .27, keys: {
      hips: [[.14, .07, .34, 0], [.27, 0, -.15, 0]],
      chest: [[.14, .2, .71, -.1], [.27, -.02, -.18, .06], [.39, -.12, -.63, .16]],
      armR: [[.14, -.82, 0, .89], [.27, -1.46, .15, -.26], [.39, -2.12, .2, -1.2]],
      foreR: [[.14, -.67, .7, .13], [.27, -.12, 0, 0], [.39, -.48, 0, 0]],
      handR: [[.14, .61, .38, .2], [.27, .73, -.38, -.25], [.39, .14, -.69, -.44]],
      armL: [[.1, -.98, .06, .44], [.3, -.46, 0, .64]],
    } },
  },
  mage: {
    potion: { ...BASE_CLIPS.potion },
    staffPulse: { dur: .64, at: .26, keys: {
      chest: [[.15, -.15, -.38, .12], [.26, .17, .34, -.05], [.37, .08, .2, -.04]],
      armR: [[.14, -.78, -.21, -.86], [.26, -1.55, .03, .09], [.4, -1.15, .09, -.17]],
      foreR: [[.14, -1.41, .24, 0], [.26, -.2, 0, 0], [.4, -.65, 0, 0]],
      handR: [[.14, 1.92, -.35, .67], [.26, 2.67, 0, -.04], [.37, 1.82, 0, -.09]],
      armL: [[.13, -.95, 0, .07], [.26, -.36, .24, .95]],
    } },
  },
  cleric: {
    shout: rally,
    attack: { dur: .76, at: .33, keys: {
      body: [[.2, 0, .06, -.07], [.33, 0, -.1, .16], [.47, 0, -.065, .1]],
      chest: [[.2, -.21, -.29, .11], [.33, .38, .24, -.07], [.46, .36, .28, -.07]],
      armR: [[.19, -2.79, 0, -.37], [.33, -1.31, 0, .02], [.46, -.84, 0, .06]],
      foreR: [[.18, -.87, 0, 0], [.33, -.23, 0, 0], [.48, -.35, 0, 0]],
      handR: [[.19, 1.01, 0, -.07], [.33, 1.04, 0, 0], [.45, .87, 0, 0]],
      armL: [[.18, -1.19, 0, .45], [.36, .22, .04, .87]],
      legL: [[.2, -.42, 0, .18], [.34, -.61, 0, .18]],
      shinL: [[.3, .79, 0, 0], [.49, .58, 0, 0]],
    } },
  },
  // Whatever happens, the bard keeps hold of the lute.
  bard: {
    attack: 'strum', flurry: 'strum', cast: 'strum', heavy: 'strumBig', castBig: 'strumBig',
    guard: { ...guard, keys: { body: guard.keys.body, chest: guard.keys.chest, legL: guard.keys.legL, shinL: guard.keys.shinL, legR: guard.keys.legR, shinR: guard.keys.shinR, lute: [[0.32, -0.1, -0.45, -0.55], [0.7, -0.1, -0.45, -0.55]] } },
    parry: { ...parry, strum: 0.8, keys: { chest: parry.keys.chest, legL: parry.keys.legL, shinL: parry.keys.shinL, lute: [[0.08, -0.15, -0.75, -0.35], [0.26, -0.15, -0.7, -0.4]], pluck: [[0.05, -0.2, -0.08, 0.1], [0.08, 0.02, -0.08, 0.08], [0.16, 0.2, -0.1, 0.12]] } },
    victory: { dur: 2.2, at: 0.4, hold: true, song: 1, keys: {
      body: [[0.2, 0, -0.08, 0], [0.4, 0, 0.05, 0], [0.6, 0, 0, 0]],
      chest: [[0.4, -0.2, 0.05, -0.04], [2.2, -0.16, 0.05, -0.04]],
      head: [[0.4, -0.24, 0.1, 0.1], [2.2, -0.2, 0.1, 0.1]],
      lute: [[0.4, -0.36, -0.36, -0.7], [2.2, -0.36, -0.36, -0.7]],
      legR: [[0.4, 0.14, 0, -0.2], [2.2, 0.14, 0, -0.2]],
      legL: [[0.4, -0.42, 0, 0.18], [2.2, -0.42, 0, 0.18]],
      shinL: [[0.4, 0.4, 0, 0], [2.2, 0.4, 0, 0]],
    } },
  },
};
export const clipOf = (rig, name) => {
  const alias = rig.clips?.[name];
  return typeof alias === 'string' ? BASE_CLIPS[alias] : (alias ?? BASE_CLIPS[name] ?? BASE_CLIPS.attack);
};

const ZERO = [0, 0, 0];
function sample(track, t, dur, rest, hold) {
  let a = [0, ...rest];
  for (const k of track) {
    if (t < k[0]) {
      const f = ease((t - a[0]) / (k[0] - a[0] || 1));
      return [0, 1, 2].map((i) => a[i + 1] + (k[i + 1] - a[i + 1]) * f);
    }
    a = k;
  }
  if (hold) return a.slice(1);
  const f = ease(Math.min(1, (t - a[0]) / (dur - a[0] || 1)));
  return [0, 1, 2].map((i) => a[i + 1] + (rest[i] - a[i + 1]) * f);
}

/** When a clip has finished winding up: a held attack waits here until its flash. */
export const windupOf = (c) => {
  const before = Object.values(c.keys).flatMap((track) => track.map((k) => k[0])).filter((t) => t < c.at - 0.02);
  return before.length ? Math.max(...before) : c.at * 0.5;
};

/** Bend plumes back, each segment from the one before. `stir(segment, plume)` moves them. */
export const layFeathers = (feathers, stir = () => 0) => feathers?.forEach((f, n) => f.forEach((s, i) => (s.rotation.x = [-0.55, -0.5, -0.55][i] - n * 0.2 + stir(i, n))));

// Keep the arrow on the firing line as the shoulders turn, then let the drawing hand recoil.
const aimBow = new THREE.Quaternion();
const bowAxis = new THREE.Vector3(0, 0, 1);
const alignBow = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2);
const elbow = new THREE.Vector3(.95, .26, -.65);
const nock = new THREE.Vector3();
const restArm = new THREE.Quaternion();
const restFore = new THREE.Quaternion();

function shoot(j, bow, t, at, pitch) {
  const pulled = t < 0 ? ease(Math.min(1, (t + at) / (at * .87))) : t < .2 ? Math.cos(85 * t) * Math.exp(-45 * t) : 0;
  const x = bow.userData.draw(pulled, t < 0);
  if (t > .16) return;
  const aim = Math.min(1, (t + at) / (at * .69), (.16 - t) / .1);
  aimBow.copy(j.hips.quaternion).multiply(j.chest.quaternion).multiply(j.armR.quaternion).multiply(j.foreR.quaternion).invert()
    .multiply(alignBow).multiply(restFore.copy(bow.quaternion).invert());
  if (pitch) aimBow.multiply(restFore.setFromAxisAngle(bowAxis, pitch));
  j.handR.quaternion.slerp(aimBow, ease(aim));
  if (t > .08) return;
  nock.set(t < 0 ? x : -.72 - t, .01, .04);
  for (const bone of [bow, j.handR, j.foreR, j.armR]) nock.applyQuaternion(bone.quaternion).add(bone.position);
  restArm.copy(j.armL.quaternion);
  restFore.copy(j.foreL.quaternion);
  reach(j.armL, j.foreL, elbow, nock);
  const relax = 1 - ease(Math.min(aim, (.08 - t) / .08));
  j.armL.quaternion.slerp(restArm, relax);
  j.foreL.quaternion.slerp(restFore, relax);
}

/** Pose every joint for time t: stance + breathing + the running clip. */
export function poseHumanoid(rig, { motion, time, stride = time * 11, clip, clipTime, tired = 0, moving = 0, song = 0 }) {
  const { joints: j, stance } = rig;
  const breath = Math.sin(time * 1.9);
  const step = Math.sin(stride) * moving;
  const walking = moving > 0 && j.fingersL && clip !== 'death';
  const lift = Math.cos(stride + .24);
  const c = clip && clipOf(rig, clip);
  for (const [name, node] of Object.entries(j)) {
    const rest = name === 'body' ? ZERO : (stance[name] ?? ZERO);
    let [x, y, z] = c?.keys[name] ? sample(c.keys[name], clipTime, c.dur, rest, c.hold) : rest;
    if (name === 'body') {
      if (!(c?.hold && clip === 'death')) y += breath * 0.012 + (rig.floats ? rig.floats * (1 + Math.sin(time * 1.3)) : 0) + (walking ? moving * (-.019 - .038 * Math.cos(2 * stride)) : Math.abs(step) * .06) - tired * 0.04;
      node.position.set(x, y, z);
      node.rotation.x = 0;
      if (c?.roll) {
        // Tumble around the middle of the body, not the feet.
        const a = ease(Math.min(1, clipTime / c.dur)) * Math.PI * 2;
        node.rotation.x = a;
        node.position.y += 0.6 * (1 - Math.cos(a));
        node.position.z -= 0.6 * Math.sin(a);
      }
      node.rotation.y = c?.spin ? ease(Math.min(1, clipTime / (c.dur * 0.78))) * Math.PI * 4 : 0;
      continue;
    }
    if (clip !== 'death') {
      if (name === 'chest') x += breath * 0.025 + tired * 0.28;
      if (name === 'head') x += -breath * 0.02 + tired * 0.1;
      if (name === 'armR' || name === 'armL') z += breath * 0.02 * (name === 'armR' ? -1 : 1);
      if (walking) {
        // Blend out the wide fighting stance as the feet take the weight.
        // The lower leg folds on recovery, while the planted leg stays extended.
        if (!c?.keys[name] && (name === 'legR' || name === 'legL')) {
          const side = name === 'legR' ? 1 : -1;
          x += side * step * (j.hem ? .32 : .74) - moving * (x + .12);
          y *= 1 - moving;
          z += (-side * .04 - z) * moving;
        }
        if (!c?.keys[name] && (name === 'shinR' || name === 'shinL')) {
          const recover = Math.max(0, name === 'shinR' ? -lift : lift);
          x += moving * (.17 + recover * (j.hem ? .33 : .92) - x);
        }
      } else if (moving) {
        if (name === 'legR') x += step * .7;
        if (name === 'legL') x -= step * .7;
        if (name === 'shinR' || name === 'shinL') x += Math.abs(step) * .4;
      }
    }
    node.rotation.set(x, y, z);
  }
  // Higher-tier weapons put more body rotation into the wind-up and follow-through.
  if (rig.flourish && c && ['attack', 'returnCut', 'staffPulse', 'flurry', 'draw', 'strum'].includes(clip)) {
    const phase = clipTime < c.at ? clipTime / c.at : 1 + (clipTime - c.at) / (c.dur - c.at);
    const flourish = rig.flourish * Math.sin(phase * Math.PI);
    j.chest.rotation.z += flourish * .13;
    if (!j.lute) j.handR.rotation.z += flourish * (clip === 'draw' ? .16 : .4);
    else j.lute.rotation.z -= flourish * .22;
  }
  if (motion) articulate(j, motion, moving);
  if (rig.weapon?.userData.draw) {
    if (clip === 'draw') shoot(j, rig.weapon, clipTime - c.at, c.at, motion?.launch);
    else rig.weapon.userData.draw(0, false);
  }
  if (j.fingersL && !c) {
    // Shoulders counter the hips and the gaze stays forward.
    j.hips.rotation.y += .12 * step;
    j.chest.rotation.y -= .21 * step;
    j.head.rotation.y += .09 * step + .059 * Math.sin(time*.86) * (1-moving);
    j.chest.rotation.z -= .037 * breath;
    j.armL.rotation.x += .24 * step;
    j.armR.rotation.x -= .24 * step;
  }
  if (j.eyes) {
    const blink = Math.abs((time + .62) % 4.23 - 2.1);
    const emphasis = c && !c.hold ? Math.sin(Math.PI * clipTime / c.dur) : 0;
    const pain = clip === 'hit' ? emphasis : 0;
    const focus = c?.at ? emphasis : .26 * moving;
    const open = Math.min(1, blink/.095);
    j.eyes.scale.y = clip === 'death' ? .055 : .055 + .945 * ease(open) * (1 - .19*focus - .78*pain);
    j.browL.rotation.z = .32*focus - .63*pain + .036*breath;
    j.browR.rotation.z = -j.browL.rotation.z + .034*Math.sin(time);
    j.fringe.rotation.x = -.075*moving + .028*Math.sin(time*2.6) + .039*step;
    j.fringe.rotation.z = .057*step + .018*breath;
    if (j.mouth) j.mouth.scale.y = 1 + 2.4*emphasis;
  }
  if (j.fingersL) {
    const open = c?.invoke ? Math.sin(Math.PI * clipTime/c.dur) : 0;
    j.fingersL.rotation.z = -.86 + .84*open;
    j.fingersR.rotation.z = .9 - .51*open;
  }
  if (j.hem) {
    j.hem.rotation.x = .013 + moving*.067 + .021*Math.sin(time*2.3);
    j.hem.rotation.z = step*.062 + breath*.018;
    j.hem.rotation.y = Math.sin(time*1.46)*.058 - step*.105;
    j.hem.scale.z = 1 + .29*moving + .13*Math.abs(step);
    j.hem.scale.y = 1 - .073*moving;
  }
  if (j.crown) {
    const charge = c?.invoke ? Math.sin(Math.PI * clipTime / c.dur) : 0;
    j.crown.position.y = .54 + .023*Math.sin(time*2.37) + .078*charge;
    j.crown.rotation.y = .21*Math.sin(time*.72) + .58*charge;
  }
  rig.levitate?.(time, c, clipTime, clip === 'death');
  rig.surge?.(c?.big ? (clipTime < c.at ? ease(clipTime / c.at) : Math.exp((c.at - clipTime) * 4)) : 0);
  rig.play?.({ time, song: Math.max(song, c?.song ?? 0), struck: c?.strum ? clipTime - c.at : null, loud: c?.strum, free: (name) => !!c?.keys[name], at: (name, rest) => (c?.keys[name] ? sample(c.keys[name], clipTime, c.dur, rest, c.hold) : rest) });
  layFeathers(rig.feathers, (i, n) => Math.sin(time * 2.3 - i * 0.9 - n) * 0.06 - moving * 0.12);
  rig.capeSegs?.forEach((s, i) => {
    s.rotation.x = (0.1 + i * 0.05 + Math.sin(time * 2.1 - i * 0.8) * 0.06 + moving * (.35 - .06*i + .08*Math.sin(time*8 - i)) + (c && !c.hold ? Math.sin((clipTime / c.dur) * Math.PI) * 0.35 : 0)) * (rig.drape ?? 1);
    // Pass each stride down the folds, with the hem trailing the shoulders.
    const sway = moving * Math.sin(stride - .74 * i);
    s.rotation.z = Math.sin(time * 1.3 - i * .6) * .04 + (.03 + .025 * i) * sway;
    s.rotation.y = (motion ? .14 * (motion.load - motion.drive) / (i+1) : 0) - .046 * sway + .021 * Math.sin(time * 1.81 - i * .72);
  });
  if (rig.orb) {
    rig.orb.rotation.y = time * 1.6;
    rig.orb.position.y += (Math.sin(time * 2.4) * 0.02 - (rig.orbLift ?? 0)) * 1;
    rig.orbLift = Math.sin(time * 2.4) * 0.02;
  }
}
