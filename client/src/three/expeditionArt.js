import * as THREE from 'three';
import { guardianArt } from './guardianArt.js';
import { floorStyle } from './floorStyle.js';
import { placeSignature, signature } from './atlasLandmarks.js';
import { INLAY, Prop, TAU, arch, banner, crystal, island, mix, obelisk, ribs, shade, tentacle, tree } from './arenaKit.js';
import { box, cyl, ico, octa, torus } from './kit.js';

// The depths, masonry and lights share a palette, so the islands belong to the
// same landscape even at the widest camera setting.
export const realms = {
  entrance: { water: '#254b64', glint: '#568e9f', lamp: '#ffc168', trim: '#d39b5e', cloth: '#9c3445' },
  forest: { water: '#1d544c', glint: '#46b9a8', lamp: '#d8ff78', trim: '#b3a160', cloth: '#236053' },
  wastes: { water: '#802537', glint: '#ff8231', lamp: '#ff9b42', trim: '#ecae61', cloth: '#772638' },
  abyss: { water: '#12475b', glint: '#59d5d3', lamp: '#4de4eb', trim: '#8cc5b2', cloth: '#293568' },
  frost: { water: '#285882', glint: '#a5ebff', lamp: '#aeffff', trim: '#acd8f4', cloth: '#235188' },
  celestial: { water: '#544c93', glint: '#ffc380', lamp: '#fff1ad', trim: '#e8ae55', cloth: '#594d9b' },
  kings: { water: '#613544', glint: '#dd8a4e', lamp: '#ffc477', trim: '#c89351', cloth: '#991e38' },
  unknown: { water: '#442069', glint: '#c47ae7', lamp: '#da94ff', trim: '#a491dc', cloth: '#481971' },
};

// Staggered local courses follow each span. The bed is below the room paving,
// so crossing a platform never leaves a floating tile over the water.
export function bridgeDeck(s, c, look, region, index) {
  const len = Math.hypot(c.bx - c.ax, c.bz - c.az);
  if (len < .001) return;
  const ux = (c.bx - c.ax) / len, uz = (c.bz - c.az) / len;
  const plank = look.timber ?? (region === 'forest' || region === 'abyss');
  const base = plank ? mix(look.wall, '#976b43', .56) : look.stone;
  const w = c.r + .41;
  const local = (u, v) => [c.ax + u * ux - v * uz, c.az + u * uz + v * ux];
  const y = -.037 - index * .00087;
  const slab = (a, b, v, t, level, color) => {
    s.ground.face([local(a, v), local(b, v), local(b, t), local(a, t)], level, () => color);
  };
  slab(-.04, len + .04, -w, w, y - .063, shade(base, .3));
  const n = Math.ceil(len / (plank ? .65 : 1.15));
  for (let i = 0; i < n; i++) {
    const a = len * i / n, b = len * (i + 1) / n - .026;
    const cuts = plank ? [-w, w] : i % 2 ? [-w, 0, w] : [-w, -1, 1, w];
    for (let j = 1; j < cuts.length; j++) {
      slab(a, b, cuts[j-1] + .017, cuts[j] - .017, y, shade(base, s.range(.73, 1.06)));
    }
  }
  for (const side of [-1, 1]) {
    slab(0, len, side * (c.r - .26), side * (c.r - .18), y + .002, mix(base, realms[region].trim, .65));
  }
  // Round corners fill the wedge between diverging spans.
  for (const at of [0, len]) {
    const circle = Array.from({length: 16}, (_, i) => local(at + Math.sin(TAU * i / 16) * w, Math.cos(TAU * i / 16) * w));
    s.ground.face(circle, y - .011, () => shade(base, .88));
  }
}

// Mark both ends of the road with the emblem of the local guardian.
const seals = {
  gate: 'key', pool: 'spiral', banner: 'chevrons', cairn: 'rings', lamp: 'rays',
  spindle: 'web', moon: 'crescent', ship: 'compass', tree: 'rose', ribs: 'chevrons',
  kite: 'star', scales: 'knot', sun: 'rays', pipes: 'spiral', press: 'key',
  shell: 'spiral', harp: 'knot', arc: 'crescent', crystal: 'star', mirror: 'eye',
  dial: 'compass', star: 'star', throne: 'crown', crane: 'chevrons', forge: 'rays',
  book: 'runes', chain: 'knot', perch: 'eye', table: 'rings', blades: 'compass',
  wheels: 'key', skull: 'eye', bust: 'crown', vault: 'key', bell: 'rings', eclipse: 'eye',
};

export function entranceSeal(s, id, radius) {
  const from = s.ground.pos.length;
  const { motif, lamp, propertyLevel } = floorStyle(id);
  const mark = seals[motif];
  const design = mark === 'rings' ? INLAY.rings(s, [2, 3, 5 + propertyLevel, 10.4])
    : mark === 'rays' ? INLAY.rays(s, 10 + propertyLevel * 2)
    : mark === 'compass' ? INLAY.compass(s, 6 + propertyLevel * 2, 9)
    : INLAY[mark](s);
  s.inlay(design, { tint: lamp, width: 1.54, missing: 0, strength: 1.25 });
  const scale = (radius - .48) / 11.2;
  for (let i = from; i < s.ground.pos.length; i += 3) {
    s.ground.pos[i] *= scale;
    s.ground.pos[i+2] *= scale;
  }
}

export function depths(s, look, realm, x0, x1, z0, z1) {
  // World-space ripples stay continuous around every fork. One opaque plane,
  // no reflection buffers, transparent layers or lights per bridge.
  const clock = { value: 0 };
  const mat = new THREE.ShaderMaterial({
    uniforms: { clock, deep: { value: new THREE.Color(look.deep) },
      terrain: { value: ({ wastes: 1, frost: 2, celestial: 3, unknown: 3, kings: 4 })[look.region] ?? 0 },
      water: { value: new THREE.Color(realm.water) }, crest: { value: new THREE.Color(realm.glint) } },
    vertexShader: `
      varying vec2 point;
      void main() {
        point = (modelMatrix * vec4(position, 1.)).xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 point;
      uniform vec3 deep, water, crest;
      uniform float clock;
      uniform int terrain;
      float rand2(vec2 cell) {
        vec3 v = fract(vec3(cell.xyx) * vec3(.1031, .11369, .13787));
        v += dot(v, v.yzx + 19.19);
        return fract((v.x + v.y) * v.z);
      }
      void main() {
        float t = clock * .42;
        vec2 p = point * vec2(.72, 1.6);
        float wave = sin(p.x + sin(p.y * .5 + t)) + cos(p.y + sin(p.x * .8 - t));
        float light = .5 + .25 * (sin(p.x * .4 + wave + t) + cos(p.y * .17 - t));
        float gleam = smoothstep(.88, .98, sin(3. * p.y + wave * 2. - t));
        vec3 base = mix(deep, water, .14 + light * .77) + crest * gleam * pow(light, 6.) * .54;
        if (terrain == 1) {
          // Slow magma crust and hot seams.
          float vein = abs(wave + .5 * sin(dot(p, vec2(.39, .18)) + t));
          base = mix(deep, water, .25 + .52 * light) + crest * (.38 + light * .41) * exp(-vein * 12.);
        } else if (terrain == 2) {
          float facet = rand2(floor(point * .54 + wave * .031));
          base = mix(deep,water, .36 + facet * .72) + crest * .14 * smoothstep(.78, 1., light);
        } else if (terrain == 3) {
          // A shifting star field in the void beneath floating islands.
          vec2 q = point * 1.17;
          float spark = rand2(floor(q));
          float dotSize = .028 + .052 * spark;
          float star = smoothstep(.59,1.,spark) * (1. - smoothstep(.0,dotSize,length(fract(q) - .5)));
          base = mix(deep,water,.28 + .55 * light) + crest * (star * (1.4 + .36 * sin(t * 6. + spark * 37.)) + .11 * pow(light, 6.));
        } else if (terrain == 4) {
          // The red stone vaults descend in repeated terraces.
          vec2 tile = vec2(.75,.52) * point;
          float crossbeam = min(abs(fract(tile.x) - .5), abs(fract(tile.y) - .5));
          base = mix(deep, water, .24 + .43 * rand2(floor(tile + .5))) + crest * (.14 * light + .11) * (1. - smoothstep(.02,.064,crossbeam));
        }
        gl_FragColor = vec4(base, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 + 100, z1 - z0 + 72).rotateX(-Math.PI / 2), mat);
  pool.position.set((x0 + x1) / 2, -2.62, (z0 + z1) / 2);
  s.add(pool);
  s.tick(t => { clock.value = t; });
}

function watchtower(s, look, realm, tall) {
  const h = tall ? 4.2 : 2.8;
  const p = new Prop().add(cyl(1.1, 1.44, h, 8), look.wall, { p: [0, h / 2, 0], ao: .45 });
  for (const y of [.3, h - 1.45, h - .15]) {
    p.add(cyl(1.33, 1.41, .18, 8), y === h - .15 ? realm.trim : look.stone, { p: [0, y, 0] });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i + .5) * TAU / 8;
    p.lit(box(.23, .72, .08), realm.lamp, 1.25,
      { p: [1.11 * Math.sin(a), h - .8, 1.11 * Math.cos(a)], r: [0, a, 0] });
  }
  if (tall) {
    p.add(cyl(.06, 1.71, 2.7, 8), realm.cloth, { p: [0, h + 1.35, 0] });
    p.lit(octa(.2), realm.lamp, 1.3, { p: [0, h + 2.7, 0], s: [1, 2, 1] });
  } else {
    for (let i = 0; i < 8; i += 2) {
      const a = i * TAU / 8;
      p.add(box(.72, .5, .56), look.stone, { p: [Math.sin(a), h + .16, Math.cos(a)], r: [0, a, 0] });
    }
    p.lit(octa(.69), realm.lamp, 1.55, { p: [0, h + .61, 0], s: [1, 1.8, 1] });
  }
  return p;
}

export function landmark(s, id, look, realm, alternate) {
  const p = new Prop(), { lamp, trim } = realm;
  switch (id) {
    case 'entrance':
      if (alternate) {
        p.merge(arch(s, { w: 2.7, h: 2.4, depth: 1.1, pier: .7, tint: look.wall, trim }));
        p.merge(banner(s, { w: 1.34, h: 2.9, tint: realm.cloth, bar: trim, emblem: lamp }), { at: [0, 3.4, .58] });
      } else return watchtower(s, look, realm, false);
      break;
    case 'forest':
      p.merge(tree(s, { h: 4.35, r: .46, clump: 1.36, branches: 4, roots: 3, bark: '#473336',
        leaf: alternate ? ['#7dba50', '#418354', '#357956'] : ['#1d876c', '#64b576', '#287156'] }));
      for (const x of [-1, .6, 1.2]) {
        const h = s.range(.4, .85);
        p.add(cyl(.09, .13, h, 5), '#edcea8', { p: [x, h / 2, 1] });
        p.lit(cyl(.12, .39, .26, 7), alternate ? '#ef9d66' : '#5bdbbc', 1.17, { p: [x, h, 1] });
      }
      break;
    case 'wastes':
      if (alternate) return ribs(s, { n: 4, w: 3.2, h: 3.5, step: .87, tint: '#edc191', r: .21 });
      p.merge(obelisk(s, { tint: '#74343b', glow: lamp, lean: .1, h: 4.3 }));
      p.merge(crystal(s, { n: 4, h: 2, r: .45, tint: '#cb462b', tip: lamp, glow: .65 }), { at: [1, 0, .35] });
      break;
    case 'abyss':
      if (alternate) return tentacle(s, { tint: '#236078', sucker: '#78d8bd', glow: lamp, h: 5, curl: .9 });
      p.merge(arch(s, { w: 2.2, h: 2, tint: '#43767e', trim, pier: .55 }), { rz: -.25 });
      p.merge(crystal(s, { tint: '#41819a', tip: lamp, glow: 1, h: 2 }));
      break;
    case 'frost':
      if (alternate) return crystal(s, { n: 6, h: 5, r: .64, tint: '#589dd8', tip: lamp, glow: .52, spread: 1.25 });
      p.add(cyl(.12, .28, 2, 6), '#4f3941', { p: [0, 1, 0] });
      for (let i = 0; i < 3; i++) {
        const r = 1.76 - .32 * i;
        p.add(cyl(.05, r, 2.3, 7), '#275264', { p: [0, 2 + i, 0] });
        p.add(cyl(.05, r * .96, 2, 7), '#deefff', { p: [0, 2.3 + i, 0] });
      }
      break;
    case 'kings':
      return watchtower(s, look, realm, alternate);
    case 'celestial':
    case 'unknown': {
      const voidGate = id === 'unknown';
      if (alternate && voidGate) return crystal(s, { n: 3, h: 4.1, r: .69, spread: 1.16, tint: '#47265b', tip: lamp, glow: .73 });
      if (alternate) return obelisk(s, { h: 4.6, tint: '#deb966', glow: lamp });
      const n = voidGate ? 4 : 24;
      for (let j = 0; j < 3; j++) p.add(torus(1.78 - .29 * j, .088, n), j === 1 ? look.accent : trim,
        { p: [0, 2, 0], r: [j * .54, j * .72, 0] });
      p.lit(voidGate ? octa(.71) : ico(.72, 1), lamp, 1.46, { p: [0, 2, 0], s: [1, voidGate ? 1.84 : 1, 1] });
      for (const x of [-1, 1]) p.lit(octa(.19), lamp, 1.4, { p: [1.78 * x, 2, 0] });
      break;
    }
  }
  return p;
}

export function landscape(s, id, look, lab, rock, x0, x1, z0, z1) {
  const realm = look;
  const design = floorStyle(lab.floorId);
  const piece = signature(s,lab.floorId,look,realm);
  const sculpture = guardianArt(design,look);
  if (lab.floorId !== 100) depths(s, look, realm, x0, x1, z0, z1);
  const mid = (z1 + z0) / 2;
  s.motes({ count: Math.round((z1 - z0) * 2.6), area: [(x1 - x0) / 2, 2.55, (z1 - z0) / 2],
    center: [(x0 + x1) / 2, 1.35, mid], color: [realm.lamp, realm.glint], power: 1.24,
    size: id === 'frost' ? .127 : .082, rise: id === 'frost' ? -.58 : .27, blink: 1.25 });
  // Leave the projected play area clear of foreground spires and canopies.
  const locations = [];
  const place = (x, z, alternate, featured = false) => {
    const space = rock(x, z);
    if (space < 3.1 || space > 10 || locations.some(([a, b]) => Math.hypot(x - a, z - b) < 5.5)) return;
    if (Math.abs(x - lab.stair.ax) < 6 && z < lab.stair.az) return;
    const clear = Math.min(space, rock(x, z - 2.4), rock(x, z - 4.8));
    const k = Math.min(featured ? 1.12 : s.range(.68, 1.2), clear / 3.6);
    if (k < .51) return;
    locations.push([x, z]);
    const y = featured ? -.48 : s.range(-2.1, -.42);
    const base = id === 'celestial' || id === 'unknown'
      ? island(s, { r: 2.12, depth: 3, tint: look.wall, top: look.stone })
      : new Prop().add(cyl(2.17, 3.13, 3.4, 7), look.wall, { p: [0, -1.73, 0], ao: .61 })
        .add(cyl(2.24, 2.21, .32, 7), look.stone, { p: [0, -.14, 0] });
    if (featured && !alternate) placeSignature(s,piece,[x,y,z],k);
    else base.merge(featured ? sculpture : landmark(s,alternate ? design.scenery : id,look,realm,alternate));
    s.put(base, { at: [x, y, z], k, ry: s.range(-.62, .62) });
  };
  for (const side of [-1, 1]) {
    place(lab.start.ax + side * 8.9, lab.start.az - 2.5, side > 0, true);
    place(lab.stair.ax + side * 9.3, lab.stair.az + 1.8, side < 0, true);
  }
  for (let z = z1; z > z0; z -= 7.5) for (let x = x0 - 6; x < x1 + 7; x += 7.5) {
    place(x + s.range(-1.8, 1.8), z + s.range(-1.8, 1.8), s.rand() > .5);
  }
  // Exposed rocks break up long waterlines at the foot of the bridges.
  for (let i = 0; i < (z1 - z0) * 2; i++) {
    const x = s.range(x0 - 4, x1 + 4), z = s.range(z0, z1);
    const d = rock(x, z);
    if (d < 1.65 || d > 8) continue;
    s.all.add(ico(s.range(.42, 1.55)), mix(look.wall, realm.water, .36), {
      p: [x, -2.45, z], s: [1, s.range(.45, 1.35), 1], r: [0, s.rand(), .33], ao: .36,
    });
  }
  return locations;
}

// Boss property and tier are visible on the two standards. Keep all moving
// lights outside the playable disc, away from the attack warnings.
export function bossStandards(s, floor, id) {
  const realm = realms[id];
  const style = floorStyle(floor);
  const { lamp, propertyLevel } = style;
  // Echo the entrance on the far side of the arena. No scenery shares the
  // playable disc, and the central view of the guardian stays clear.
  const stone = { ...realm, lamp, accent:lamp, stone:realm.trim, wall:realm.cloth };
  const sculpture = guardianArt(style, stone);
  const monument = signature(s,floor,stone,stone);
  s.background.lerp(new THREE.Color(style.sky), .19);
  s.fog.color.lerp(new THREE.Color(style.horizon), .13);
  for (const d of [-1,1]) {
    const at = [d*13.5,-.35,-7.65];
    s.put(sculpture,{at,k:1.54,ry:-d*.97});
  }
  const base = [0,-.25,-15.6];
  s.all.add(cyl(3.29,3.7,5,12),realm.cloth,{p:[0,-2.8,-15.6]});
  placeSignature(s,monument,base,1.25);
  for (const side of [-1, 1]) {
    const a = side * (.46 + floor % 4 * .12);
    const x = Math.sin(a) * 12.8, z = -Math.cos(a) * 12.8;
    const p = new Prop();
    p.add(cyl(.29, .5, 3.9, 6), '#373145', { p: [0, 1.05, 0], ao: .32 });
    for (const y of [.22, 2.15, 3.02]) p.add(cyl(.5, .55, .16, 6), realm.trim, { p: [0, y, 0] });
    for (let j = 0; j < propertyLevel; j++) p.lit(octa(.116), lamp, 1.45, { p: [0, 1.86 - j * .31, .37] });
    p.add(torus(.87, .072, 4), realm.trim, { p: [0, 3.79, 0] });
    p.lit(octa(.34), lamp, 1.65, { p: [0, 3.79, 0], s: [1, 1.63, 1] });
    s.put(p, { at: [x, 0, z], ry: -a });
  }
}
