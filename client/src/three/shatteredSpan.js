import { GUARDS, SPAN } from '@ascension/shared';
import { highlands } from './atmosphere.js';
import { Site, TAU, banner, brazier, color, column, crystal, mix, shade } from './arenaKit.js';
import { box, cyl } from './kit.js';

// Distance to the nearest edge of the raised causeways. Negative on paving.
function edge(x, z) {
  let d = Infinity;
  for (const c of SPAN.cells) {
    const dx = c.bx - c.ax, dz = c.bz - c.az;
    const k = Math.max(0, Math.min(1, ((x - c.ax) * dx + (z - c.az) * dz) / (dx * dx + dz * dz || 1)));
    d = Math.min(d, Math.hypot(x - c.ax - dx * k, z - c.az - dz * k) - c.r);
  }
  return d;
}

const brass = '#dfad68';
const teamColor = x => x < 0 ? GUARDS[0].color : GUARDS[1].color;
const slab = (x, z, w, d) => [[x-w,z-d],[x+w,z-d],[x+w,z+d],[x-w,z+d]];

function compass(s, x, z, radius, tint) {
  const point = (i, n, r) => [x + r * Math.cos(TAU * i / n), z + r * Math.sin(TAU * i / n)];
  for (const [r, w] of [[radius, .1], [radius - .35, .045], [radius * .45, .09]]) {
    s.ribbon(Array.from({length: 65}, (_, i) => point(i, 64, r)), w, w, () => color(brass));
  }
  for (let i = 0; i < 16; i++) {
    const tip = point(i, 16, radius * (i % 2 ? .64 : .88));
    const base = point(i, 16, radius * .29);
    for (const sign of [-1, 1]) {
      s.ground.face([base, tip, point(i * 4 + sign, 64, radius * .45)], .018, () => shade(tint, sign > 0 ? .85 : .36));
    }
  }
}

export function buildSpan() {
  const s = new Site(181);
  s.haze('#484065', 24, 51);
  s.light({ hemi: ['#dbedff', '#9b6e98', 1.28], key: ['#ffe1ba', 2.1, [-7, 12, -5]], rim: ['#939fff', 1.2] });
  // Staggered masonry over the chasm, baked in one pass. The upper and
  // lower flanks have their own stone tones for quick orientation.
  for (let z = -36; z <= 36; z++) for (let x = -77 + (z & 1) * .65; x <= 77; x += 1.3) {
    const d = edge(x, z);
    if (d > .55) continue;
    const trim = d > -.75;
    const bed = Math.abs(z) < 12 ? '#666076' : z < 0 ? '#4d6b75' : '#825a60';
    const stone = mix(bed, teamColor(x), Math.max(0, Math.abs(x) - 38) * .004);
    const tint = trim ? mix('#82634e', brass, .3) : shade(stone, s.range(.72, .98) * (.65 + s.stain(x,z) * .35));
    s.ground.face(slab(x,z,.656,.51), -.09, () => color('#30293b'));
    s.ground.face(slab(x,z,.633,.483), s.range(-.021, 0), () => tint);
    if (d > -.15) s.all.add(box(1.32, 3.2, 1.05), '#42364e', { p: [x, -1.74, z] });
  }
  compass(s, 0, 0, 8.5, '#f8c477');
  for (const g of GUARDS) {
    const dir = Math.sign(g.x);
    compass(s, g.x, 0, 8.3, g.color);
    for (const sign of [-1, 1]) {
      // The two standards and beacons flanking each team's keep.
      const x = g.x + 11.2 * dir, z = sign * 8.6;
      s.put(column(s, { h: 5, r: .83, tint: '#8c7587', band: brass }), { at: [x, -.35, z] });
      s.put(banner(s, { tint: dir < 0 ? '#18658f' : '#993730', emblem: '#fff3bb', h: 3.4, w: 1.6 }), { at: [x - dir, 4, z], ry: -dir * 1.28 });
      s.put(crystal(s, { h: 2.7, r: .54, tint: g.color, tip: '#fffbe8', glow: 2 }), { at: [x, 4.7, z] });
      for (const lane of [0, sign * 29]) {
        const end = lane ? 33 : 50;
        const path = [[dir * 9, lane + sign * 3.6], [dir * end, lane + sign * 3.6]];
        s.ribbon(path, .07, .07, () => color(brass));
        for (let a = 11; a < end; a += 6) {
          const [cx, cz] = [a * dir, lane + sign * 3.6];
          s.ground.face([[cx-dir,cz],[cx,cz-.25],[cx+dir,cz],[cx,cz+.25]], .021, () => color(g.color));
        }
      }
      for (const a of [12, 28, 39, 48]) {
        const at = [a * dir, -.1, 7.1 * sign];
        if (edge(at[0], at[2]) > -.45) s.put(brazier(s, { size: .84 }), { at });
      }
      for (const a of [4, 19, 32]) {
        const at = [a * dir, -.15, 36 * sign];
        s.put(column(s, { h: 2, r: .55, tint: '#8c7480', band: brass }), { at });
        s.put(brazier(s, { h: .45 }), { at: [at[0], 1.85, at[2]] });
      }
    }
  }
  for (const sign of [-1,1]) {
    compass(s, 0, sign * 29, 4.8, sign < 0 ? '#90e7ef' : '#ffa076');
    for (const x of [-19,19]) for (const z of [0,sign * 29]) {
      if (z === 0 && sign < 0) continue;
      compass(s, x, z, 2.45, teamColor(x));
    }
  }
  // The ruins continue far below the bridges.
  for (let i = 0; i < 480; i++) {
    const x = s.range(-85,85), z = s.range(-51,45);
    if (edge(x,z) < 2) continue;
    const y = s.range(-17,-3);
    s.all.add(cyl(1.4, 3, 20, 7), s.pick(['#493c60','#273654','#615079']), { p: [x,y-10,z] });
    if (i % 3 === 0) s.put(crystal(s, { h: 3.3, tint: '#534572', tip: teamColor(x), glow: 1.4 }), { at: [x,y,z] });
  }
  highlands(s, 181, 'span', edge, 123);
  return s.finish();
}
