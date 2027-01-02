import { weatherStone } from './vaultMaterials.js';
import { ATLAS } from '@ascension/shared';
import { INLAY, PAVING, Site, TAU, color, mix, shade } from './arenaKit.js';
import { wildlands } from './wildlands.js';
import { entranceSeal, landmark, realms } from './expeditionArt.js';
import { guardianArt } from './guardianArt.js';
import { floorStyle, masonryFor } from './floorStyle.js';
import { placeSignature, signature } from './atlasLandmarks.js';
import { box, cyl, ico, octa } from './kit.js';

const sides = [-1, 1];
const circle = (r, n) => Array.from({ length: n }, (_, i) =>
  [Math.sin(TAU * i / n) * r, Math.cos(TAU * i / n) * r]);

// Ground points, islands and warning rings use the same coordinates. Distance
// tests also cover the strip behind tall objects as seen by the tilted camera.
function clearance(cells) {
  const spans = cells.map(({ ax, az, bx, bz, r }) => {
    const dx = bx - ax, dz = bz - az;
    return { ax, az, dx, dz, r, inv: 1 / (dx * dx + dz * dz || 1) };
  });
  return (x, z) => {
    let gap = Infinity;
    for (const p of spans) {
      const u = x - p.ax, v = z - p.az;
      const t = Math.max(0, Math.min(1, (u * p.dx + v * p.dz) * p.inv));
      gap = Math.min(gap, Math.sqrt((u - t * p.dx) ** 2 + (v - t * p.dz) ** 2) - p.r);
    }
    return gap;
  };
}

function palette(id, region, look) {
  const style = floorStyle(id);
  const dressed = masonryFor(id, look, realms[region]);
  if (id === 1) Object.assign(dressed,{stone:'#51617b',wall:'#242f46',lamp:'#ffc779',trim:'#bc925d',accent:'#5f829d'});
  const natural = ['trail','roots'].includes(style.road);
  const timber = style.road === 'bridge';
  const rails = style.road === 'rails';
  const runner = style.road === 'flags';
  const surface = rails ? 'grid' : style.paving;
  const road = timber ? mix(dressed.stone, '#996745', .66) : mix(dressed.stone, dressed.wall, .19);
  return { ...dressed, natural, timber, road, rails, runner, id, region, surface, style };
}

// Low relief between the road and the depths. Only the tops of the banks
// reach foot level, leaving a continuous silhouette around enemy tells.
function bank(s, p, x, z, yaw) {
  const h = s.range(.72, 1.18);
  if (p.region === 'forest') {
    s.all.add(ico(1), '#304a39', { p: [x, -1.35, z], s: [2.15, h * 1.34, 1.53], r: [0, yaw, 0] });
    for (const dx of [-.59, .45]) {
      s.all.add(ico(.97), dx > 0 ? '#49783a' : '#238461', { p: [x + dx, -.56, z], s: [1, h, .95], r: [0, yaw + dx, .25] });
      s.all.lit(octa(.18), p.id === 6 ? '#fff2cb' : '#dafa71', 1.17, { p: [x + dx, h - .57, z], s: [1.4, 1.2, 1] });
    }
  } else if (p.region === 'frost' || p.region === 'wastes') {
    for (const offset of [-.47, .36]) {
      s.all.add(cyl(.81, 1.36, 3.41, 5), p.region === 'frost' ? '#518ecd' : '#853332',
        { p: [x + offset, -1.84 + offset, z], r: [.24, yaw, offset * .53] });
      s.all.add(octa(.76), p.region === 'frost' ? '#c1f0ff' : '#ea6939',
        { p: [x + offset, -.49, z], s: [1.1, h * 1.33, 1], r: [0, yaw, offset * .53] });
    }
  } else if (p.region === 'unknown' || p.region === 'celestial') {
    const pose = { p: [x, -1.17, z], s: [1, 1.7, 1], r: [.16, yaw, .3] };
    s.all.add(octa(h), shade(p.stone, .64), pose);
    s.all.lit(octa(h * 1.08), p.glint, .73, { ...pose, s: [1, .36, 1] });
  } else {
    s.all.add(box(2.7, 2.9, 1.6), shade(p.wall, .81), { p: [x, -1.75, z], r: [0, yaw, 0] });
    s.all.add(box(2.8, .18, 1.72), p.trim, { p: [x, -.22, z], r: [0, yaw, 0] });
    if (p.rails) {
      for (const side of sides) s.all.add(box(1.11, .32, .41), '#f1bb53', { p: [x - Math.sin(yaw) * side * .37, .081, z - Math.cos(yaw) * side * .37], r: [0, yaw, 0] });
    } else s.all.add(cyl(.5, .67, 1.26, 6), p.stone, { p: [x, -.08, z] });
  }
}

// A bridge is built as contiguous polygons, so extra joints and stitching
// cost no individual objects, materials or lighting passes.
function road(s, c, p, index, gap) {
  const len = Math.hypot(c.bx - c.ax, c.bz - c.az);
  if (!len) return;
  const ux = (c.bx - c.ax) / len, uz = (c.bz - c.az) / len;
  const ry = Math.atan2(-uz, ux);
  const at = (u, v) => [c.ax + u * ux - v * uz, c.az + u * uz + v * ux];
  const y = -.032 - index * .0001, w = c.r + .13;
  // Bake the nearest lantern into each corner of the cobbles once. A
  // junction without a lantern should have no light pool either.
  const lanterns = [];
  const beacon = color(p.id === 1 ? "#ec9955" : p.lamp);
  if (!p.natural) for (const side of sides) {
    for (let u = 3; u < len - 2; u += 4.45) {
      const lamp = at(u, side * (w + .29));
      if (gap(...lamp) >= .32) lanterns.push(lamp);
    }
  }
  const slab = (a, b, v, t, dy, tint) => s.ground.face(
    [at(a, v), at(b, v), at(b, t), at(a, t)], y + dy, (x,z) => {
      if (!lanterns.length) return tint;
      let d2 = 5;
      for (const [lx,lz] of lanterns) d2 = Math.min(d2,(x-lx)**2+(z-lz)**2);
      return tint.clone().lerp(beacon, (p.id===1 ? .56 : .33)*(1-d2/5)**2);
    });
  const steps = p.style.road === 'steps';
  const n = Math.ceil(len / (p.timber ? .64 : steps ? 1.28 : p.rails ? .94 : 1.55));
  const [x, z] = at(len / 2, 0);
  s.all.add(box(len, 2.73, w * 2), shade(p.wall, .64), { p: [x, y - 1.45, z], r: [0, ry, 0] });
  for (let i = 0; i < n; i++) {
    const a = len * i / n, b = len * (i + 1) / n - (steps ? .23 : .028);
    const cuts = p.timber || steps || p.rails ? [-w, w] : i % 2 ? [-w, -.84, .84, w] : [-w, -1.64, 0, 1.64, w];
    for (let j = 1; j < cuts.length; j++) {
      slab(a, b, cuts[j - 1] + .017, cuts[j] - .017, 0, shade(p.road, s.range(.78, 1.12)));
    }
    if (p.runner) slab(a, b + .028, -1.21, 1.21, .003, color(p.cloth));
    if (p.style.road === 'avenue' && i % 2 === 0) {
      slab(a,b,-.067,.067,.006,color(p.trim));
    }
    if (!p.natural && !p.timber && !p.rails && i%2===0) {
      // A staggered trail of stone chips along the outside courses.
      for (let k=0;k<7;k++) {
        const [x,z]=at(a+.16*k,(i%4 ? -1 : 1)*(w-.26-.19*Math.sin(k*2.3)));
        const r=.034+.042*(1+Math.sin(i*5+k*11));
        s.all.add(ico(r),k%2 ? p.wall : p.road,{p:[x,y+.015,z],s:[1.36,.51,.86],r:[.07,k,.02]});
      }
    }
    if (p.id === 6 && i % 3 === 0) {
      const v = i % 2 ? 1 : -1;
      s.ground.face([at(a, v), at(a + .07, v), at(b + 1, -v), at(b + .94, -v)], y + .004, () => color(p.trim));
    }
    if (i % 3 === 1) for (const side of sides) {
      const v = side * (p.rails ? .93 : p.runner ? 1 : c.r - .48);
      slab(a, a + .16, v - .085, v + .085, .006, color(p.trim));
    }
  }
  for (const side of sides) {
    const v = side * (p.rails ? .76 : p.runner ? 1.12 : c.r - .23);
    slab(0, len, v - .056, v + .056, .006, color(p.trim));
    if (p.rails) slab(0, len, v - .14, v + .14, .003, shade(p.wall, .54));
    // Low stanchions define the edge. Never fence off a junction.
    for (let u = 3; u < len - 2; u += 4.45) {
      const [px, pz] = at(u, side * (w + .29));
      if (gap(px, pz) < .32) continue;
      const [bx, bz] = at(u, side * (w + 1.93));
      if (gap(bx, bz) > 1.67 && s.rand() < (p.natural ? .83 : .47)) bank(s, p, bx, bz, ry);
      if (!p.natural && !p.rails) {
        // Hooded brass lanterns stay below the sightline on bends.
        s.all.add(cyl(.17,.32,1.38,7),p.wall,{p:[px,-.23,pz]});
        for (const y of [.37,.92]) s.all.add(cyl(.25,.27,.078,7),p.trim,{p:[px,y,pz]});
        s.all.add(cyl(.032,.29,.22,7),p.wall,{p:[px,1.06,pz]});
        s.all.lit(cyl(.165,.16,.47,6),p.lamp,1.84,{p:[px,.64,pz]});
        for (let j=0;j<4;j++) s.all.add(box(.043,.54,.043),p.wall,
          {p:[px+Math.cos(j*1.571)*.16,.65,pz+Math.sin(j*1.571)*.16]});
        continue;
      }
      if (p.natural) s.all.add(ico(.69), shade(p.wall, s.range(.75, 1.06)), { p: [px, -.55, pz], s: [1.55, 1.36, 1], r: [0, ry, 0] });
      else s.all.add(box(.66, 3.22, .61), p.wall, { p: [px, -1.08, pz], r: [0, ry, 0] });
      s.all.lit(octa(.17), p.lamp, 1.29, { p: [px, p.natural ? .41 : .65, pz], s: [1, 1.46, 1] });
    }
  }
}

function clearing(s, c, p, index, gap) {
  const x = c.ax, z = c.az, r = c.r;
  const ringCount = Math.max(2, Math.round(r / 1.56));
  const first = s.ground.pos.length;
  const bearing = (i, n, radius, a) => [Math.sin(TAU * i / n + a) * radius, Math.cos(TAU * i / n + a) * radius];
  const tint = c.k === 'room' ? mix(p.stone, p.wall, .18) : p.stone;
  const n = Math.max(20, Math.ceil(r * 4));
  s.ground.face(circle(r + .12, n), -.019, () => shade(p.wall, .6));
  s.all.add(cyl(r + .11, r + .39, 2.95, n), p.wall, { p: [x, -1.5, z], ao: .62 });
  // Each band is its own cut of stone. A thin grout bed covers all seams.
  const width = r / ringCount;
  const special = r >= 6;
  if (special) {
    const innerRadius = r - width + .05;
    const cut = PAVING[p.surface](s.rand, {
      size: p.surface === 'hex' ? 1.33 : p.surface === 'rings' ? 1.87 : 2.13,
      angle: p.timber ? 0 : Math.PI * (p.id % 4) / 12,
    });
    s.pave(cut, { tint: (x, z, i) => i % 4 ? tint : mix(tint, p.accent, .31),
      r: innerRadius, gap: .032, bevel: .036, lift: .009, stains: .22, chips: .15 });
  } else s.ground.face(circle(width, 12), -.002, () => tint);
  for (let band = special ? ringCount - 1 : 1; band < ringCount; band++) {
    const a = s.range(-.15, .15), inner = band * width, outer = inner + width;
    const segments = Math.ceil(TAU * outer / (p.natural ? 2.08 : 1.61));
    const edge = band === ringCount - 1;
    const base = edge ? mix(p.wall, p.trim, p.natural ? .16 : .29) : tint;
    for (let i = 0; i < segments; i++) {
      const arc = (ri, ro) => [
        bearing(i + .01, segments, ri, a), bearing(i + .01, segments, ro, a),
        bearing(i + .99, segments, ro, a), bearing(i + .99, segments, ri, a),
      ];
      const tile = shade(base, s.range(.81, 1.12));
      s.ground.face(arc(inner + .014, outer - .02), 0, () => tile);
      if (edge) s.ground.face(arc(outer - .29, outer - .17), .007, () => color(p.trim));
    }
  }
  if (c.k === 'room') {
    const symbol = p.id === 6 ? INLAY.web(s, 9) : p.id === 55 ? INLAY.compass(s, 12, r - 2.5)
      : p.id === 91 ? INLAY.eye(s) : [
        () => INLAY.star(s, 7, 2, r * .77), () => INLAY.rose(s, 5, r * .67), () => INLAY.knot(s, 6, r * .57, 1.6),
      ][(index + p.id) % 3]();
    s.inlay(symbol, { max: r - .4, tint: mix(tint, p.trim, .61), missing: .067, strength: .92, width: p.id === 6 ? 1.88 : .91 });
  } else if (c.k === 'stair' || c.k === 'start' || index === 0) entranceSeal(s, p.id, r);
  else s.inlay(INLAY.rings(s, [r - .55, 1.12]), { max: r, tint: p.trim, width: .78 });
  const pos = s.ground.pos;
  for (let i = first; i < pos.length; i += 3) {
    pos[i] += x;
    pos[i + 2] += z;
  }
  // Vary the shoreline outside the logical disc. Check each piece against
  // the road network, even where a spiral returns to an earlier clearing.
  for (let i = 0; i < n; i++) {
    const [dx, dz] = bearing(i, n, r + .62, 0);
    const h = z + dz, u = x + dx;
    if (gap(u, h) < .55 || c.k === 'stair' && Math.abs(dx) < 3 && dz < 0) continue;
    if (i % 5 === 0 && c.k !== 'stair' && gap(u + dx * 1.9 / r, h + dz * 1.9 / r) > 1.9) {
      bank(s, p, u + dx * 1.9 / r, h + dz * 1.9 / r, TAU * i / n);
    }
    if (p.natural) {
      const moss = p.style.cover;
      s.all.add(ico(1.02), mix(p.wall, moss, s.rand()), { p: [u, -.73, h], s: [1.18, s.range(.83, 1.47), 1.11], r: [0, i, .25] });
      if (i % 3 === 0) s.all.lit(octa(.18), p.lamp, 1.16, { p: [u, .62, h], s: [1, 1.75, 1] });
    } else if (p.rails || p.runner) {
      const yaw = TAU * i / n;
      s.all.add(box(1.42, 3.63, .86), p.wall, { p: [u, -1.5, h], r: [0, yaw, 0] });
      s.all.add(box(1.46, .13, .97), i % 3 ? p.stone : p.trim, { p: [u, .33, h], r: [0, yaw, 0] });
      if (i % 3 === 0) s.all.lit(octa(.17), p.lamp, 1.27, { p: [u, .64, h] });
    }
  }
}

function scenery(s, lab, p, gap) {
  const { nodes, main, mini } = lab.atlas;
  const spots = [];
  const piece = signature(s, p.id, p, p);
  const count = { featured: 0, incidental: 0 };
  const minor = [guardianArt(p.style,p), landmark(s,p.style.scenery,p,p,true), landmark(s,p.region,p,p,false)];
  function slot(node, featured, side) {
    const { x, z, r } = node;
    for (let i = 0; i < 12; i++) {
      const a = (node === nodes[main[0]] ? firstYaw : 0) +
        side * ((featured || node===nodes[main[0]] ? .87 : 1.48) + (i % 2 ? -1 : 1) * i * .29);
      const u = x + Math.sin(a) * (r + 3.64), v = z - Math.cos(a) * (r + 3.64);
      if (v < lab.stair.az && Math.abs(u - lab.stair.ax) < 9) continue;
      if (spots.some(([px, pz]) => Math.hypot(px - u, pz - v) < 6.9)) continue;
      const room = Math.min(gap(u, v), gap(u, v - 2.42), gap(u, v - 4.84));
      if (room < (featured ? 2.92 : 2.1)) continue;
      spots.push([u, v]);
      const k = Math.min(featured ? 1.12 : s.range(.61, 1), room / 3.32);
      const at = [u, -.29, v];
      s.all.add(cyl(2.56 * k, 3.13 * k, 3.27, 8), p.wall, { p: [u, -2.05, v], ao: .59 });
      s.all.add(cyl(2.47 * k, 2.59 * k, .21, 8), p.stone, { p: [u, -.39, v] });
      if (featured) {
        count.featured++;
        const part = placeSignature(s, piece, at, k, Math.atan2(x-u,z-v));
        if (part) part.name = ATLAS[p.id - 1].site;
      } else {
        s.put(minor[count.incidental++ % minor.length], { at, k, ry: s.range(-.48, .48) });
      }
      return;
    }
  }
  const side = p.id % 2 ? -1 : 1;
  // Look along the first stretch so the opening landmark is in front of
  // the camera on east/west starts as well as north-facing trails.
  const first = lab.atlas.lanes[0];
  const firstYaw = Math.atan2(first.dx,-first.dz);
  slot(nodes[main[0]], true, side);
  slot(nodes[main[0]], false, -side);
  if (nodes[mini]) slot(nodes[mini], true, -side);
  for (let i = 0; i < nodes.length; i++) {
    if (count.featured < 2) slot(nodes[i], true, side);
    if (count.incidental < 13) slot(nodes[i], false, i % 2 ? side : -side);
  }
  return spots;
}

// No geometry or assets for other floors are kept resident. Group the road
// and island meshes by 40 m sector for standard Three.js frustum culling.
export function buildAtlas(lab, id, look, region, buildStair, saver) {
  const s = new Site(id + 500);
  const p = palette(id, region, look);
  const cells = lab.legs[0];
  const gap = clearance(cells);
  const nodes = lab.atlas.nodes;
  const x0 = Math.min(...nodes.map(n => n.x - n.r)), x1 = Math.max(...nodes.map(n => n.x + n.r));
  const z0 = Math.min(...nodes.map(n => n.z - n.r)), z1 = Math.max(...nodes.map(n => n.z + n.r));
  s.motes({ count: Math.min(570, Math.round((x1 - x0) * (z1 - z0) * .055)), area: [(x1 - x0) * .52, 2.12, (z1 - z0) * .52],
    center: [(x0 + x1) / 2, 1.65, (z0 + z1) / 2], color: [p.lamp, p.glint], power: 1.23,
    size: p.style.property === 'ice' ? .146 : .099, rise: p.style.property === 'ice' ? -.64 : .28, blink: 1.28 });
  const sectors = new Map();
  for (const [i, c] of cells.entries()) {
    if (c.k === 'lane' && p.natural) continue;
    if (c.k === 'hall' && c.r < 6) continue;
    const key = Math.floor((c.ax + c.bx) / 80) + ',' + Math.floor((c.az + c.bz) / 80);
    if (!sectors.has(key)) sectors.set(key, new Site(id + i * 111));
    const sector = sectors.get(key);
    if (c.k === 'lane') road(sector, c, p, i, gap);
    else clearing(sector, c, p, nodes.findIndex(n => n.x === c.ax && n.z === c.az), gap);
  }
  for (const sector of sectors.values()) s.add(sector.finish(weatherStone).object);
  const landmarks = scenery(s, lab, p, gap);
  const follow = wildlands(s, lab, id, region, gap, [x0,x1,z0,z1], landmarks, saver);
  buildStair(s, lab.stair, p, p);
  s.object.name = ATLAS[id - 1].site;
  return { site: s.finish(), follow, gates: [] };
}
