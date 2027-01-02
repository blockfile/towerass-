import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { attach, joint, octa, part, plate } from './kit.js';

// Two soft cel bands on the lit side, a cool rim and a narrow ink edge.
// Read the final view-space normal so the accents follow the deformed skin.
export function characterLight(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
    float diffuseBand = smoothstep(-.14, .11, dot(normal, vec3(.43,.78,.45)));
    float facing = isOrthographic ? abs(normal.z) : abs(dot(normal, normalize(vViewPosition)));
    float rim = 1. - smoothstep(.08, .36, facing);
    vec3 tone = mix(vec3(.69,.67,.82), vec3(1.04,1.02,.99), diffuseBand);
    outgoingLight *= tone;
    outgoingLight += (.027 + .17 * diffuseColor.rgb) * vec3(.63,.81,1.) * rim;
    outgoingLight *= .42 + .58 * smoothstep(.035,.125,facing);
    #include <opaque_fragment>
  `);
}

// Keep smooth normals on skin, hair and cloth and sharp edges on the inlays.
// The result still costs just one draw per joint and can be skinned for town.
export function fit(parent, pieces, material) {
  const all = pieces.flat();
  for (const g of all) if (!g.attributes.normal) g.computeVertexNormals();
  return attach(parent, mergeGeometries(all), material);
}

// Horizontal sections, from feet to head. The last two coordinates let a
// section lean forward or sideways without distorting its cross-section.
export function form(rows, color, { n = 10, p, r, s, folds = 0, edge = 0, ao = .24 } = {}) {
  const points = [], indices = [];
  for (const [row, [y, w, d = w, z = 0, x = 0]] of rows.entries()) {
    for (let k = 0; k < n; k++) {
      const a = k * 2 * Math.PI / n;
      const f = 1 + folds * Math.cos(8 * a);
      points.push(x + w * Math.sin(a) * f, y - edge * Math.cos(8 * a), z + d * Math.cos(a) * f);
      if (row) {
        const i = (row - 1) * n + k, j = (row - 1) * n + (k + 1) % n;
        indices.push(i, j, i + n, j, j + n, i + n);
      }
    }
  }
  const top = points.length / 3 - n;
  for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i, top, top + i, top + i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  g.setIndex(indices);
  if (s) g.scale(...s);
  if (r) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));
  if (p) g.translate(...p);
  g.computeVertexNormals();
  const out = part(g, color, { vary: 0, ao });
  out.setAttribute('normal', g.toNonIndexed().attributes.normal);
  return out;
}

export function oval(color, p, s, r, n = 10) {
  return form([[-1,.04],[-.79,.61],[-.36,.93],[.2,.98],[.72,.69],[1,.05]], color, { n, p, s, r });
}

export function cowl(color) {
  return [-1,1].map(d=>form([
    [-.021,.006,.006,.106,d*.175],[.09,.041,.087,.038,d*.173],
    [.207,.053,.115,.023,d*.161],[.305,.046,.089,.046,d*.142],[.361,.023,.066,.027,d*.108]
  ],color));
}

export function tunic(color) {
  return form([[-.038,.174,.127],[.103,.164,.117],[.211,.176,.125],[.354,.216,.141],
    [.427,.224,.128],[.485,.146,.104]], color, {n:16});
}

const sides = [-1, 1];
const hairColors = { monk: '#462436', mage: '#d9ceef', cleric: '#4f2f37', bard: '#963e2b', warrior: '#743e24', archer: '#ad522a', assassin: '#302441' };
const irisColors = { monk: '#db692b', mage: '#985bea', cleric: '#218377', bard: '#68a342', warrior: '#537ca4', archer: '#27a57c', assassin: '#d8523b' };

// Swept lash lines follow the cheek surface instead of sitting on flat decals.
function lash(d, color, points, widths) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x,y,z]) =>
    new THREE.Vector3(d*x, y, .159 - x*x*2.98 + z)));
  const shape = new THREE.TubeGeometry(curve, 12, 1, 5);
  const pos = shape.attributes.position;
  const center = new THREE.Vector3(), point = new THREE.Vector3();
  for (let i=0; i<pos.count; i++) {
    const t = Math.floor(i / 6) / 12;
    curve.getPointAt(t, center);
    const w = Math.sin(t*Math.PI);
    point.fromBufferAttribute(pos,i).sub(center).multiplyScalar(.0006 + widths*w).add(center);
    pos.setXYZ(i,point.x,point.y,point.z);
  }
  return part(shape, color, {vary:0, ao:0});
}

export function portrait(j, id, skin, solid, dark, helmet = false, gender) {
  const hair = dark ?? hairColors[id];
  const masked = id === 'assassin';
  const female = gender === 'female';
  const long = gender ? female : ['mage','cleric','bard'].includes(id);
  const warm = new THREE.Color(skin).lerp(new THREE.Color('#ffb3a6'),.11);
  const rouge = new THREE.Color('#eb7370');
  const head = [
    form([[-.059,.077],[.024,.064],[.118,.073]], skin),
    form([[.031,.013,.021,.092],[.041,.044,.058,.063],[.058,.075,.089,.044],
      [.09,.114,.115,.029],[.128,.139,.135,.018],[.17,.151,.145,.009],
      [.208,.154,.154],[.252,.15,.145],[.297,.133,.126],[.344,.091,.097],[.368,.027]],
      (x,y,z)=>warm.clone().lerp(rouge, z>0 ? .21*Math.exp(-(((Math.abs(x)-.096)/.04)**2+((y-.133)/.019)**2)) : 0),
      { n: 28, ao: .1 }),
    form([[.126,.003,.004,.153],[.133,.012,.012,.154],[.141,.009,.01,.155],[.173,.005,.004,.15]],warm),
    oval(hair,[0,.219,-.059],[.174,.166,.145],null,16),
    form([[.262,.153,.149],[.31,.148,.15],[.359,.096,.105],[.381,.016,.031]], hair, {n:22}),
  ];
  const eyes = [], fringe = [];
  const highlight = new THREE.Color(hair).lerp(new THREE.Color('#fff5dd'),.16);
  for (const d of sides) {
    const side = [0,d*.37,d*.09];
    const ink = '#1f152c';
    const iris = new THREE.Color(irisColors[id]);
    const light = iris.clone().lerp(new THREE.Color('#c4fff6'),.5);
    eyes.push(
      oval(ink,[d*.062,.184,.145],[.046,.033,.011],side,14),
      oval('#fff8f1',[d*.062,.181,.148],[.043,.029,.012],side,14),
      oval(ink,[d*.059,.184,.154],[.028,.032,.011],side,14),
      oval((x,y)=>iris.clone().multiplyScalar(y>.185 ? .55 : 1.28),[d*.059,.182,.156],[.025,.028,.013],side,14),
      oval(ink,[d*.059,.19,.166],[.016,.022,.008],side),
      oval(light,[d*.056,.163,.169],[.011,.006,.004],side),
      oval('#fffffd',[d*.058-.009,.198,.175+d*.003],[.008,.009,.004],side,8),
      oval('#fff9eb',[d*.058+.012,.17,.171-d*.004],[.004,.004,.003],side,6),
      lash(d, ink, [[.014,.183,.005],[.036,.21,.014],[.075,.218,.014],[.1,.207,.011],[.124,.217,.012]], .0066),
      lash(d, ink, [[.081,.21,.015],[.1,.2,.014],[.12,.203,.009]],.004)
    );
    if (female) {
      eyes.push(lash(d,ink,[[.083,.211,.015],[.106,.219,.012],[.119,.23,.009]],.004));
      // Sweep two long sidelocks around the brim. Their tips share the
      // animated fringe joint so that the hair follows a head turn.
      fringe.push(form([[-.218,.004,.008,-.132,d*.214],[-.125,.032,.056,-.086,d*.211],
        [.026,.044,.071,-.032,d*.182],[.15,.04,.059,-.018,d*.16],[.275,.032,.04,-.026,d*.126]],hair,{n:9}),
        form([[-.146,.003,.005,.126,d*.189],[-.08,.02,.017,.113,d*.177],
          [.083,.023,.022,.104,d*.153],[.205,.019,.025,.089,d*.137]],hair,{n:8}));
      head.push(oval('#ffde8d',[d*.186,.075,.089],[.014,.015,.015],null,8),
        part(octa(.026),light,{p:[d*.186,.033,.089],s:[.62,1.37,.61]}));
    }
    const brow = j[d>0 ? 'browL' : 'browR'] = joint(j.head,d*.06,.236);
    const arch = long ? .241 : .246;
    fit(brow,[lash(d, new THREE.Color(hair).multiplyScalar(.31),
      [[.019,long ? .23 : .223,.001],[.076,arch,.003],[.11,.237,.003]],.0053).translate(-d*.06,-.236,0)],solid);
    head.push(
      oval(warm,[d*.147,.149,-.002],[.025,.049,.029],[0,0,-d*.31]),
      oval(rouge,[d*.155,.151,.015],[.012,.03,.01],[0,0,-d*.32])
    );
    for (let k=0; k<3; k++) {
      const tip = (long ? -.109 : .054) + k*.036;
      fringe.push(form([[tip,.001,.003,.097-k*.05,d*(.142+k*.021)],
        [tip+.076,.024,.021,.094-k*.046,d*(.159+k*.014)],
        [.194,.031,.055,.083-k*.035,d*(.134+k*.021)],[.284,.045,.054,.065-k*.028,d*(.118+k*.014)],
        [.346,.028,.042,.021,d*.083]], k===0 ? hair : new THREE.Color(hair).multiplyScalar(1-k*.12),{n:8}));
    }
    if (long) head.push(
      form([[-.12,.005,.011,-.095,d*.212],[.06,.061,.086,-.082,d*.137],
        [.19,.06,.104,-.082,d*.136],[.281,.055,.105,-.063,d*.09]],hair),
      part(octa(.021),'#ffcd6c',{p:[d*.175,.089,.061],s:[.71,1.5,.67]})
    );
  }
  // Layered, asymmetric tapered locks. The fringe lags behind the head.
  for (let i = -3; i <= 3; i++) {
    const x = i * .041, z = .166 - x*x*2.55;
    const y = [.187,.228,.224,.196,.238,.226,.198][i+3];
    const shift = i < 0 ? .041 : -.022;
    fringe.push(form([[y,.001,.002,z,x-.005],[y+.036,.024,.016,z+.004,x+shift*.52],
      [.308,.043,.03,z-.019,x+shift],[.36,.041,.027,z-.083,x*.72+shift],[.38,.016,.012,-.026,x*.54]],
      (x,y) => Math.abs(y-.268+x*.063)<.009 ? highlight : new THREE.Color(hair), {n:9}));
  }
  if (helmet) {
    // Pin the hair under the brim, leaving the ends free to follow the head.
    for (const piece of fringe) {
      const p = piece.attributes.position;
      for (let i=0; i<p.count; i++) {
        const f = 1 - .38*THREE.MathUtils.smoothstep(p.getY(i),.236,.31);
        p.setXYZ(i, p.getX(i)*f, p.getY(i), p.getZ(i)*f);
      }
    }
  }
  j.fringe = joint(j.head,0,.3);
  fit(j.fringe,fringe.map(g=>g.translate(0,-.3,0)),solid);
  if (masked) head.push(form([[.001,.096,.095],[.059,.139,.131,.005],[.126,.157,.167,.004],[.146,.144,.157,.009]],'#1a1933',{n:18}));
  else {
    j.mouth = joint(j.head,0,.096,.146);
    fit(j.mouth,[oval('#873c48',[0,0,0],[.023,.0036,.004])],solid);
  }
  if (gender === 'male') {
    // A slightly squarer jaw and shorter hair, including on robed classes.
    const face = head[1].attributes.position;
    for (let i=0;i<face.count;i++) {
      const k=1-THREE.MathUtils.smoothstep(face.getY(i),.05,.143);
      face.setX(i,face.getX(i)*(1+.14*k));
    }
    head[1].computeVertexNormals();
  }
  j.eyes = joint(j.head,0,.183);
  fit(j.eyes, eyes.map(g=>g.translate(0,-.183,0)), solid);
  return head;
}

export function glovesOf(j, hand, side, color, cuff, solid) {
  fit(hand, [
    oval(color,[0,-.024,0],[.047,.061,.052]),
    oval(color,[-.037*side,-.049,.031],[.021,.04,.025],[.28,0,-side*.32]),
    form([[-.009,.049],[.013,.051],[.027,.044]],cuff)
  ],solid);
  const fingers = joint(hand,0,-.052,.005);
  j[side > 0 ? 'fingersL' : 'fingersR'] = fingers;
  fit(fingers, Array.from({length:4},(_,i)=>{
    const z = (i-1.5)*.023, length = [.051,.064,.073,.064][i];
    return form([[-length,.008,.01,z,-side*.012],[-length*.68,.013,.012,z,side*.009],
      [-.01,.016,.013,z,side*.014],[.012,.012,.011,z,0]],color,{n:6});
  }),solid);
}

export function vestments(j, cloth, lining, accent, trim, garments, metal) {
  // The waist stays attached to the hips while the folds flare with each stride.
  j.hem = joint(j.hips,0,.035);
  const folds = { n: 48, folds:.065, edge:.021 };
  const rows = [[-.779,.388,.329,-.018],[-.675,.363,.314,-.012],[-.38,.267,.241],
    [-.112,.226,.201],[.046,.184,.151]];
  const clothParts = [
    form(rows, (x,y,z) => new THREE.Color(Math.abs(x)<.123 && z>0 ? lining : cloth)
      .multiplyScalar(1+.16*Math.cos(16*Math.atan2(x,z))),{...folds,ao:.37}),
    form([[-.771,.393,.336,-.018],[-.744,.388,.333,-.016]],trim,folds),
    form([[-.72,.38,.331,-.014],[-.709,.378,.33,-.014]],accent,folds)
  ];
  for (const d of sides) {
    for(const [w,offset,tone] of [[.105,0,trim],[.093,.008,lining]]) {
      clothParts.push(form([[-.806,w*.05,.01,.349+offset,d*.085],[-.69,w,.015,.327+offset,d*.103],
        [-.36,w*.74,.015,.242+offset,d*.08],[.01,w*.54,.012,.184+offset,d*.057]],tone,{n:8}));
    }
    clothParts.push(part(plate([[0,-.086],[.032,0],[0,.105],[-.032,0]],.012),accent,
      {p:[.1*d,-.616,.338],r:[-.24,0,0]}));
  }
  for (const part of clothParts) if (!part.attributes.normal) part.computeVertexNormals();
  garments.push({
    geometry: mergeGeometries(clothParts).translate(0,.035,0),
    bones: [j.hips, j.hem],
    weight: (x,y) => THREE.MathUtils.smoothstep(-y,.02,.55)
  });
  fit(j.hips,[
    form([[.001,.219,.205],[.051,.212,.198],[.115,.192,.177]],lining,{n:18}),
    form([[.01,.223,.208],[.03,.222,.207]],trim,{n:18}),
    form([[.092,.208,.19],[.11,.204,.19]],trim,{n:18}),
    part(octa(.079),trim,{p:[0,.061,.213],s:[1,1.23,.43]}),
    part(octa(.052),accent,{p:[0,.061,.235],s:[.9,1.24,.44]}),
  ],metal);
}
