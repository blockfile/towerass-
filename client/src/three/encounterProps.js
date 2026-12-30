import * as THREE from 'three';
import { Prop, brazier, TAU } from './arenaKit.js';
import { bake, box, cone, cyl, ico, octa, plate, taper, torus } from './kit.js';
import { atlasProp } from './atlasProps.js';
import { trapParts } from './traps.js';

const stone = '#444360', gold = '#efae51', brass = '#9b5c32', light = '#fff395';
const flat = [Math.PI / 2, 0, 0];
const sides = [-1, 1];

function base(body, r, tint) {
  body.add(cyl(r * .88, r, .16, 8), stone, { p: [0, .08, 0] });
  body.add(cyl(r * .88, r * .9, .06, 8), gold, { p: [0, .17, 0] });
  body.lit(torus(r * .7, .03, 8), tint, 1.35, { p: [0, .205, 0], r: flat });
}

function treasure(body, vault) {
  const oak = vault ? '#683880' : '#994522';
  body.add(box(1.16, .55, .72), oak, { p: [0, .33, 0] });
  body.add(cyl(.37, .37, 1.16, 8), oak, { p: [0, .59, 0], r: [0, 0, Math.PI / 2] });
  for (const y of [.13, .55]) body.add(box(1.21, .085, .77), gold, { p: [0, y, 0] });
  for (const side of sides) {
    body.add(box(.12, .54, .78), brass, { p: [.42 * side, .32, 0] });
    body.add(cyl(.41, .41, .13, 8), gold, { p: [.42 * side, .59, 0], r: [0, 0, Math.PI / 2] });
    body.lit(octa(.055), light, 1.3, { p: [.42 * side, .33, .4] });
  }
  body.add(box(.29, .29, .1), gold, { p: [0, .54, .41], r: [0, 0, Math.PI / 4] });
  body.lit(octa(.135), vault ? '#f890ff' : '#caff96', 1.65, { p: [0, .54, .48], s: [.8, 1, .6] });
}

/** The peddler has a tall pack, a rolled blanket, and a lantern. The captive wears a short hood and manacles. */
function traveller(body, trades, courier = false) {
  const fabric = courier ? '#286698' : trades ? '#19867b' : '#645b8b';
  body.add(taper(.44, .69, .88, .43, .59), fabric, { p: [0, .69, 0] });
  body.add(taper(.55, .6, .095, .52, .53), brass, { p: [0, .7, 0] });
  body.add(ico(.43, 1), fabric, { p: [0, 1.38, -.04] });
  body.add(box(.47, .39, .29), '#2a192e', { p: [0, 1.36, .22] });
  body.add(cyl(.31, .43, .18, 7), trades ? '#fc9d35' : '#b0accb', { p: [0, 1.12, .01] });
  for (const side of sides) {
    body.add(box(.22, .27, .38), '#493347', { p: [side * .18, .15, .05] });
    body.add(cyl(.15, .16, .52), fabric, { p: [side * .34, .91, .12], r: [-.6, 0, .23 * side] });
    body.add(cyl(.16, .16, .14), trades ? gold : stone, { p: [side * .38, .73, .26], r: [-.6, 0, 0] });
    body.lit(box(.07, .11, .03), light, 1.6, { p: [side * .12, 1.39, .37] });
  }
  if (courier) {
    body.add(box(.65, .47, .21), brass, { p: [0, .78, .38] });
    body.add(box(.57, .31, .045), '#ffe7ad', { p: [0, .85, .51] });
    body.add(cyl(.082, .082, .05, 8), '#ce3939', { p: [0, .84, .55], r: flat });
    body.add(octa(.26), gold, { p: [.3, 1.81, 0], s: [.32, 1.4, .28], r: [0, 0, -.43] });
  } else if (trades) {
    body.add(box(.99, 1.21, .41), brass, { p: [0, 1, -.39] });
    body.add(cyl(.17, .17, 1.15, 8), '#bf4d3a', { p: [0, 1.66, -.39], r: [0, 0, Math.PI / 2] });
    body.add(cyl(.14, .62, .37, 8), '#df7330', { p: [0, 1.79, 0] });
    body.add(cyl(.59, .64, .08, 8), gold, { p: [0, 1.61, 0] });
    body.add(cyl(.05, .05, 1.42), brass, { p: [.52, .72, .34] });
    body.lit(octa(.18), light, 1.6, { p: [.52, 1.48, .34], s: [1, 1.6, 1] });
  } else {
    for (let i = -2; i <= 2; i++) {
      body.add(torus(.092, .031, 6), gold, { p: [.14 * i, .5 + .045 * i * i, .38], r: [i % 2 ? .96 : 0, 0, 0] });
    }
    body.lit(octa(.09), '#7ffff7', 2, { p: [0, .5, .42] });
  }
}

function growth(body, ice) {
  for (let i = 0; i < 6; i++) {
    const a = TAU * i / 6, x = Math.sin(a), z = Math.cos(a);
    const h = 1 + (i % 3) * .22;
    if (ice) {
      const pose = { p: [x * .37, h * .47, z * .37], r: [.35 * z, 0, -.35 * x], s: [1, h * 2.5, 1] };
      body.add(octa(.29), i % 2 ? '#3993db' : '#7ad9ff', pose);
      body.lit(octa(.073), '#cff8ff', 1.5, { p: [x * .57, h * 1.05, z * .57], s: [1, 2.4, 1] });
    } else {
      body.add(cyl(.135, .22, 1.12, 5), '#703b24', { p: [x * .48, .38, z * .48], r: [-.65 * z, 0, .65 * x] });
      body.add(cone(.2, h * .76), '#ad5b2b', { p: [x * .34, .91, z * .34], r: [.28 * z, 0, -.28 * x] });
      body.add(octa(.18), '#78964d', { p: [x * .58, .94, z * .58], s: [.48, 1.5, .82], r: [.95 * z, 0, -.95 * x] });
    }
  }
  body.lit(octa(.35), ice ? '#a5fdff' : '#fc6295', 1.65, { p: [0, 1.12, 0], s: [1, 1.78, 1] });
}

function relic(body, floating, kind) {
  const color = { seal: '#ff527d', shrine: '#de63ff', crystal: '#4bf7ff', star: light }[kind];
  base(body, .71, color);
  if (kind === 'star') {
    for (const r of [0, Math.PI / 2]) {
      floating.lit(octa(.21), light, 1.9, { p: [0, 1.1, 0], s: [1, 3.6, .85], r: [0, 0, r] });
    }
    floating.add(torus(.51, .05, 12), gold, { p: [0, 1.1, 0] });
  } else if (kind === 'crystal') {
    floating.add(octa(.52), '#189eae', { p: [0, 1.25, 0], s: [1, 1.92, 1] });
    floating.lit(octa(.43), color, 1.6, { p: [0, 1.25, 0], s: [1, 1.95, 1], r: [0, .78, 0] });
    floating.add(torus(.53, .047, 6), gold, { p: [0, 1.23, 0], r: [1.35, 0, 0] });
    for (const side of sides) body.add(cone(.17, .8, 4), gold, { p: [side * .51, .5, 0], r: [0, 0, -.25 * side] });
  } else {
    body.add(taper(.31, .58, 1, .32, .44), stone, { p: [0, .62, -.08] });
    body.add(taper(.66, .45, .16, .56, .4), gold, { p: [0, 1.06, 0] });
    floating.add(torus(.46, .09, 4), gold, { p: [0, 1.58, 0] });
    floating.lit(octa(.27), color, 1.7, { p: [0, 1.58, 0], s: [1, 1.28, .84] });
    if (kind === 'seal') {
      for (const s of sides) body.lit(box(.065, .54, .06), color, 1.6, { p: [0, .67, .19], r: [0, 0, s * .73] });
    } else {
      for (const s of sides) body.add(cone(.14, 1.12, 4), stone, { p: [s * .5, .76, 0], r: [0, 0, -.24 * s] });
    }
  }
}

function build(kind, body, floating) {
  if (kind.startsWith('atlas')) return atlasProp(kind, body, floating);
  switch (kind) {
    case 'chest': case 'vault': return treasure(body, kind === 'vault');
    case 'courier': return traveller(body, false, true);
    case 'snare':
      base(body, .83, '#48eed8');
      for (let i = 0; i < 10; i++) {
        const a = TAU * i / 10;
        body.add(cone(.14, .34, 4), gold, { p: [.74 * Math.sin(a), .31, .74 * Math.cos(a)], r: [-.35, a, 0] });
      }
      body.lit(torus(.38, .044, 4), '#9affef', 1.35, { p: [0, .22, 0], r: flat });
      break;
    case 'cannon': {
      base(body, .92, '#ff9670');
      for (const side of sides) {
        const p = [side * .52, .63, 0];
        body.add(cyl(.49, .49, .2, 10), brass, { p, r: [0, 0, Math.PI / 2] });
        body.add(cyl(.25, .25, .25, 8), gold, { p, r: [0, 0, Math.PI / 2] });
      }
      const r = [.43, 0, 0];
      body.add(cyl(.42, .51, 1.23, 10), '#393246', { p: [0, .97, .04], r });
      body.add(cyl(.52, .52, .21, 10), gold, { p: [0, 1.48, .27], r });
      body.add(cyl(.39, .39, .12, 10), '#140f22', { p: [0, 1.57, .31], r });
      body.lit(torus(.28, .036, 10), '#ff6947', 1.5, { p: [0, 1.64, .34], r: [Math.PI / 2 + .43, 0, 0] });
      break;
    }
    case 'shell':
      body.add(ico(.32, 1), '#4b2334', { p: [0, .31, 0] });
      body.lit(torus(.32, .044, 10), '#ff753c', 2.1, { p: [0, .31, 0], r: flat });
      break;
    case 'merchant': case 'captive': return traveller(body, kind === 'merchant');
    case 'root': case 'ice': return growth(body, kind === 'ice');
    case 'seal': case 'shrine': case 'star': case 'crystal': return relic(body, floating, kind);
    case 'tracks': case 'spoor': {
      const rare = kind === 'spoor';
      const tint = rare ? '#8ffeea' : '#ffbe74';
      // Floating paw print. The moving hunter patrols the length of a side passage.
      const y = rare ? 1.15 : 1.76;
      floating.lit(ico(.28), tint, 1.4, { p: [0, y, .03], s: [1.15, .85, .58] });
      for (const x of [-.38, -.14, .14, .38]) {
        floating.lit(ico(.13), tint, 1.36, { p: [x, y + .52 - .61 * Math.abs(x), .03], s: [.82, 1.3, .64], r: [0, 0, -x] });
      }
      if (rare) floating.add(torus(.64, .06, 8), gold, { p: [0, y + .1, 0] });
      break;
    }
    case 'keeper':
      base(body, .55, '#ed665e');
      floating.add(ico(.41, 1), '#f7d7a3', { p: [0, .98, 0] });
      floating.add(box(.42, .24, .34), '#dfb67d', { p: [0, .67, .14] });
      for (const s of sides) {
        floating.add(cone(.17, .69, 5), brass, { p: [s * .4, 1.22, 0], r: [0, 0, -.57 * s] });
        floating.add(box(.23, .17, .1), '#251327', { p: [s * .14, .99, .35], r: [0, 0, s * .24] });
        floating.lit(octa(.074), '#ff413e', 1.86, { p: [s * .14, .99, .41] });
      }
      break;
    case 'switch':
      base(body, .56, light);
      body.add(cyl(.064, .085, .77), brass, { p: [.15, .54, 0], r: [0, 0, -.42] });
      body.lit(ico(.17), light, 1.4, { p: [.31, .89, 0] });
      break;
    case 'banner':
      base(body, .38, light);
      body.add(cyl(.044, .07, 2.14), gold, { p: [0, 1.1, 0] });
      body.add(box(1.22, .09, .09), gold, { p: [0, 2, 0] });
      body.add(plate([[-.45, 0], [.45, 0], [.45, -1.15], [0, -.88], [-.45, -1.15]]), '#157e87', { p: [0, 1.98, .08] });
      body.lit(torus(.23, .03, 4), light, 1.5, { p: [0, 1.53, .12] });
      body.lit(octa(.12), light, 1.2, { p: [0, 2.22, 0] });
      break;
    case 'portal': case 'secret':
      for (const s of sides) {
        body.add(cyl(.17, .25, 1.05), stone, { p: [s * .8, .53, 0] });
        body.add(cyl(.25, .23, .15), gold, { p: [s * .8, 1.04, 0] });
      }
      body.add(torus(.8, .16, 8, Math.PI), stone, { p: [0, 1.1, 0] });
      body.lit(torus(.59, .04, 12), '#77fff6', 1.5, { p: [0, .97, .04], s: [1, 1.42, 1] });
      break;
    case 'platform': {
      // A low centre and a floating rim keep the player's feet and enemy tells in sight.
      base(body, .92, '#86fff8');
      for (let i = 0; i < 8; i++) {
        const a = TAU * i / 8, x = Math.sin(a) * 2.21, z = Math.cos(a) * 2.21;
        const h = i % 2 ? .24 : .35;
        floating.add(taper(.78, .42, .33, .65, .4), stone, { p: [x, h, z], r: [0, a, 0] });
        floating.add(box(.82, .05, .68), gold, { p: [x, h + .18, z], r: [0, a, 0] });
        floating.lit(octa(.19), '#60fffa', 1.62, { p: [x, h + .22, z], s: [1.42, .36, 1.25], r: [0, a, 0] });
      }
      break;
    }
    case 'brazier': case 'torch': case 'flame':
      body.merge(brazier(null, { h: .79 }));
      body.add(cyl(.47, .46, .07, 7), gold, { p: [0, 1.07, 0] });
      if (kind === 'brazier') {
        body.add(cyl(.36, .39, .1, 8), '#241b26', { p: [0, 1.08, 0] });
      } else {
        for (const s of [-1, 0, 1]) {
          floating.lit(octa(.23), s ? '#ff782f' : '#ffda4d', 2.1, { p: [.14 * s, 1.38, .09], s: [1, s ? 1.5 : 2.56, 1], r: [0, 0, -.32 * s] });
        }
      }
      break;
  }
}

/** Bake each rigid piece into one lit mesh and one emissive mesh at most. */
export function encounterModel(kind, solid, glow) {
  const trap = kind.startsWith('trap:');
  const parts = trap ? trapParts(kind.slice(5)) : { body: new Prop(), floating: new Prop() };
  if (!trap) build(kind, parts.body, parts.floating);
  const group = new THREE.Group();
  for (const [name, prop] of Object.entries(parts)) {
    if (!prop.solid.length && !prop.glow.length) continue;
    const joint = new THREE.Group();
    joint.name = name;
    if (prop.solid.length) joint.add(new THREE.Mesh(bake(prop.solid), solid));
    if (prop.glow.length) joint.add(new THREE.Mesh(bake(prop.glow), glow));
    group.add(joint);
  }
  return group.children.length ? group : null;
}
