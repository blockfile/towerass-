/** Growing and flying things: a mushroom that tolls, a moth that carries its own light, and a boar the forest has claimed. */
import { cone, cyl, ico, lerp, octa, part, plate, solidMaterial, taper, torus } from '../foes/forms.js';
import { chain, dress, ellipse, grade, limb, lookFrom, mirror, rough, swing, tones, tremble } from './common.js';
import { FLAT, SIDES, TAU, TINY, along, coat, disc, footfall, gesture, hull, lantern, lit, puppet, turned } from './rig.js';

export function bellcap({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.6 });
  const { cap, lip, under, band, spot, stem, stem2, moss, light, bright } = tones(palette, {
    cap: ['#5fae9c', 'main'], lip: ['#9a6a3a', 'dark'], under: ['#33283c', 'dark', 0.7], band: ['#e2ad58', 'accent', 0.95], spot: ['#f0dfc4', 'accent', 1.35], stem: ['#e6d6b8', 'accent', 1.2], stem2: ['#a48f84', 'accent', 0.65], moss: ['#7a9a58', 'main', 0.8],
    light: ['#a8f070', 'glow'], bright: ['#c8f58a', 'glow', 1.15],
  });
  const glow = lantern(1.4);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const body = joint(null, 0, 0.14, 0);
  const waist = joint(body, 0, 0.3, 0);
  const bell = joint(waist, 0, 0.2, 0);
  soft(body, [
    part(rough(turned([[-0.06, 0], [-0.05, 0.17], [0.06, 0.22], [0.2, 0.17], [0.36, 0.125], [0.64, 0.12], [0.66, 0]], 8), 0.01, 3), grade(stem2, stem, -0.05, 0.3), { ao: 0.1 }),
    // A torn skirt, and two young ones that came along
    part(turned([[0.3, 0.13], [0.24, 0.24], [0.27, 0.13]], 9), spot, { ao: 0.1 }),
  ], along(1, [body, waist], [0.05, 0.4]));
  put(body, [[0.2, 0.06, 0.12, 1], [-0.21, 0.03, 0.05, 0.75], [-0.13, 0.06, -0.19, 0.85]].flatMap(([x, y, z, k]) => [part(cyl(0.022 * k, 0.03 * k, 0.12 * k, 5), stem, { p: [x, y + 0.02, z], r: [z, 0, -x] }), part(turned([[-0.02, 0], [-0.02, 0.085], [0.05, 0.055], [0.09, 0]].map(([h, r]) => [h * k, r * k]), 6), cap, { p: [x * 1.04, y + 0.085 * k, z * 1.04], r: [z, 0, -x] })]));
  const hollow = grade(under, under, 0, 1);
  const outside = grade(lip, cap, -0.02, 0.2);
  // The bell: flared lip, two raised bands and a crown loop, hollow underneath
  put(bell, [
    part(rough(turned([[0.2, 0], [0.12, 0.16], [0.02, 0.38], [-0.05, 0.49], [-0.03, 0.525], [0.05, 0.47], [0.18, 0.39], [0.36, 0.33], [0.5, 0.265], [0.6, 0.15], [0.635, 0]], 11), 0.007, 5), (x, y, z) => (y < 0.21 && Math.hypot(x, z) < 0.53 - y * 1.1 ? hollow(0, 0) : outside(x, y)), { ao: 0.05 }),
    part(torus(0.425, 0.022, 11), band, { p: [0, 0.135, 0], r: FLAT, ao: 0 }),
    part(torus(0.31, 0.02, 11), band, { p: [0, 0.42, 0], r: FLAT, ao: 0 }),
    part(torus(0.075, 0.026, 8), band, { p: [0, 0.69, 0], r: [0, 0.5, 0], ao: 0.1 }),
    ...[[1.15, 0.27, 0.1], [2.0, 0.3, 0.085], [2.85, 0.24, 0.11], [3.85, 0.3, 0.09], [4.95, 0.27, 0.1]].map(([a, y, r]) => part(ico(r), spot, { p: [Math.sin(a) * (0.41 - y * 0.18), y, Math.cos(a) * (0.41 - y * 0.18)], r: [0, a, 0], s: [1, 1, 0.45], ao: 0, vary: 0.05 })),
    ...[[0.4, 0.09], [2.4, 0.075], [4.4, 0.085]].map(([a, r]) => part(ico(r), spot, { p: [Math.sin(a) * 0.2, 0.565, Math.cos(a) * 0.2], r: [Math.cos(a) * 0.6, 0, -Math.sin(a) * 0.6], s: [1, 0.45, 1], ao: 0, vary: 0.05 })),
    part(rough(ico(0.12), 0.015, 9), moss, { p: [-0.26, 0.42, -0.2], s: [1.1, 0.5, 1] }),
  ]);
  const face = joint(bell, 0, 0.27, 0.35);
  const look = (s, k) => plate([[-0.06, 0.005], [-0.01, 0.06], [0.065, 0.085], [0.06, -0.02], [-0.01, -0.045]].map(([x, y]) => [x * k * s, y * k]), 0.05);
  put(face, SIDES.map((s) => part(look(s, 1.55), under, { p: [s * 0.125, -0.005, -0.012], r: [-0.22, s * 0.34, 0], ao: 0 })));
  put(face, SIDES.map((s) => lit(look(s, 0.95), bright, { p: [s * 0.128, 0, 0.008], r: [-0.22, s * 0.34, 0] })), glow);
  const gills = joint(bell, 0, 0.02, 0);
  put(gills, ellipse(10, 0.27, 0.27).map(([x, z, a]) => lit(taper(0.018, 0.018, 0.09, 0.26, 0.2), light, { p: [x, 0.02, z], r: [0.42, a, 0] })), glow);
  const feet = SIDES.map((s) => {
    const j = joint(null, s * 0.13, 0, 0.03);
    put(j, [part(rough(turned([[0, 0], [0, 0.1], [0.07, 0.09], [0.13, 0]], 6), 0.006, 12 + s), stem2, { s: [1, 1, 1.35] }), ...[-0.6, 0, 0.6].map((a) => part(cone(0.03, 0.13, 4), stem2, { p: [Math.sin(a) * 0.1, 0.025, Math.cos(a) * 0.14], r: [Math.PI / 2, 0, -a] }))]);
    span(body, [s * 0.09, 0, 0], j, [0, 0.07, 0], 0.08, 0.065, stem2);
    return { s, j };
  });
  // A ring of spores, thrown out from under the bell
  const cloud = joint(null, 0, 0.3, 0);
  put(cloud, [0, 1].flatMap((k) => ellipse(13, 1 - k * 0.3, 1 - k * 0.3).map(([x, z], i) => lit(octa(0.022 + ((i * 7) % 3) * 0.007), i % 3 ? light : bright, { p: [Math.cos(k) * x + Math.sin(k) * z, ((i * 5) % 4) * 0.12 + k * 0.2, Math.cos(k) * z - Math.sin(k) * x] }))), glow);
  finish(3.6);
  const worn = dress(adorn, {
    head: { j: bell, p: [0, 0.6, 0], r: 0.2 }, back: { j: bell, p: [0, 0.35, -0.34], size: 0.6 },
    spine: { j: bell, pts: [[-0.3, 0.36, -0.1, -0.2, 0.8, 0.6], [0.3, 0.36, -0.1, -0.2, -0.8, 0.6], [0, 0.4, -0.3, -0.9, 0, 0.6]] }, waist: { j: bell, p: [0, 0.2, 0], r: [0.42, 0.42], tilt: 0.08, hang: 0.3 },
  }, lookFrom(palette, { metal: band, cloth: cap, dark: lip, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.42, radius: 0.55,
    throws: { tint: '#a8f070', spark: '#e4ffb0', size: 1, trail: 0.8, mouth: [0.6, 0.3], lands: 'spores' },
    animate(pose) {
      const { time, attack, heavy, leap, cast, guard, hit, death, past = 0, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { draw, loose } = gesture(cast, past);
      const live = 1 - death;
      const go = Math.min(1, walk * 1.4) * live;
      const turns = stride / 0.6;
      const step = Math.sin(turns * TAU) * go;
      const late = Math.sin(turns * TAU - 1.3) * go;
      const butt = leap ? 0 : wind;
      const slam = leap ? 0 : strike;
      const squat = (leap ? wind : 0) + draw * 0.35 + guard * 0.9;
      // It tolls before it bursts, faster and faster.
      const toll = Math.sin(time * 13) * draw * 0.16;
      const idle = Math.sin(time * 1.6) * 0.07 * live * (1 - go);
      worn(pose);
      glow.level(live * (0.85 + Math.sin(time * 2.6) * 0.08 + draw * 0.7 + wind * 0.5));
      body.position.set(tremble(time, Math.max(wind, draw)), lerp(0.14 + Math.abs(step) * 0.04 + (leap ? strike * 0.05 : 0), 0.05, death), -butt * 0.1 + slam * 0.1 - hit * 0.1);
      body.rotation.set(-butt * 0.3 + slam * 0.45 - hit * 0.3, step * 0.15, -step * 0.13);
      body.scale.set(1 + squat * 0.16 + death * 0.3, lerp(1 - squat * 0.34 + (leap ? strike * 0.18 : 0) + loose * 0.12, 0.2, death), 1 + squat * 0.16 + death * 0.3);
      waist.rotation.set(-butt * 0.45 + slam * 0.65 - hit * 0.2, 0, step * 0.05);
      const puff = 1 + draw * 0.24 + Math.sin(time * 1.6) * 0.012 * live - (leap ? wind * 0.08 : 0) + squat * 0.03;
      // The body's stretch is taken back here, so that the bell itself only swells.
      bell.scale.set(puff / body.scale.x, (1 + draw * 0.14 + loose * 0.12) / body.scale.y, puff / body.scale.z);
      bell.position.set(0, 0.2 + loose * 0.2 - guard * 0.16 - death * 0.35, 0);
      bell.rotation.set(-butt * 0.35 + slam * 0.55 - loose * 0.5 - hit * 0.25 + go * 0.05 + death * 0.2, 0, idle + toll + late * 0.16 + death * 0.22 + Math.sin(death * 14) * 0.12 * live);
      gills.scale.setScalar(1 + draw * 0.12 + loose * 0.2);
      face.scale.set(1, Math.max(TINY, 1 + wind * 0.3 - hit * 0.7 - loose * 0.4 - draw * 0.35), 1);
      const thrown = cast > 0 && past > 0 ? Math.min(1, past * 1.5) : 0;
      const fly = loose > 0 && !past ? loose * 0.25 : 0.25 + 0.75 * (1 - (1 - thrown) ** 2);
      cloud.scale.setScalar(loose > 0 || (thrown > 0 && thrown < 1) ? 2.75 * fly : TINY);
      cloud.position.y = 0.3 + fly * 0.15;
      cloud.rotation.y = fly * 0.7;
      for (const { s, j } of feet) {
        const [ahead, lift] = footfall(turns + (s > 0 ? 0.5 : 0), 0.35, 0.58);
        j.position.set(s * (0.13 + squat * 0.03 + death * 0.12), lift * 0.12 * go + (leap ? strike * 0.06 : 0), 0.03 + ahead * go * live);
        j.rotation.set((leap ? strike * 0.6 : 0) - lift * 0.3 * go, s * 0.3, 0);
      }
    },
  };
}

export function moth({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.75 });
  const { wing, wing2, edge, fluff, fur, stripe, feeler, light, bright } = tones(palette, {
    wing: ['#d3a676', 'main'], wing2: ['#b27a5c', 'main', 0.76], edge: ['#5c3b4a', 'dark'], fluff: ['#fbeed2', 'accent', 1.2], fur: ['#8c6858', 'dark', 1.25], stripe: ['#e3c79c', 'accent'], feeler: ['#f0d9ae', 'accent', 1.1],
    light: ['#ffb43e', 'glow'], bright: ['#ffdc8a', 'glow', 1.25],
  });
  const glow = lantern(1.5);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const body = joint(null, 0, 1.05, 0);
  const belly = joint(body, 0, -0.02, -0.12);
  const rump = joint(belly, 0, 0, -0.22);
  const head = joint(body, 0, 0.05, 0.19);
  put(body, [
    part(rough(ico(0.17, 1), 0.014, 3), grade(fur, fluff, -0.12, 0.1), { s: [1, 0.95, 1.1], ao: 0.1 }),
    ...ellipse(9, 0.13, 0.13).map(([x, y, a], i) => part(cone(0.055, 0.17 + (i % 2) * 0.04, 4), fluff, { p: [x, y + 0.02, 0.11], r: [Math.PI / 2 + y * 3.4, 0, -x * 3.4], ao: 0, vary: 0.05 })),
  ]);
  const rings = [grade(fur, fur, 0, 1), grade(stripe, stripe, 0, 1)];
  soft(belly, [part(hull([[0.06, 0, 0], [0.02, 0, 0.11, 0.1], [-0.1, 0, 0.125, 0.115], [-0.11, 0, 0.11, 0.1], [-0.22, -0.005, 0.105, 0.095], [-0.23, -0.005, 0.09, 0.08], [-0.34, -0.01, 0.075, 0.07], [-0.46, -0.015, 0]], 7), (x, y, z) => rings[Math.floor(-z / 0.115) & 1](0, 0), { ao: 0.15 })], along(2, [belly, rump], [-0.05, -0.28]));
  put(rump, [lit(octa(0.05), light, { p: [0, -0.015, -0.24], s: [0.9, 0.9, 1.5] })], glow);
  put(head, [part(rough(ico(0.115, 1), 0.006, 4), fur, { ao: 0.1 }), part(cone(0.025, 0.12, 4), edge, { p: [0, -0.08, 0.07], r: [2.6, 0, 0], ao: 0 })]);
  put(head, SIDES.map((s) => lit(ico(0.056), bright, { p: [s * 0.078, 0.02, 0.066] })), glow);
  const feelers = SIDES.map((s) => {
    const j = joint(head, s * 0.045, 0.085, 0.05);
    const comb = mirror([[-0.01, 0], [0.02, 0], [0.07, 0.1], [0.045, 0.11], [0.095, 0.2], [0.065, 0.21], [0.1, 0.3], [0.06, 0.42], [0.02, 0.3], [0.035, 0.24], [-0.005, 0.2], [0.02, 0.13], [-0.02, 0.09]], s);
    put(j, [part(plate(comb, 0.016), feeler, { r: [0.55, 0, -s * 0.3], ao: 0.2 })]);
    return { s, j };
  });
  // Wings lie in the ground plane: that is the side the fight sees
  const leaf = (pts, s, y, depth, color) => part(plate(mirror(pts, s), depth), color, { p: [0, y, 0], r: FLAT, ao: 0, vary: 0.04 });
  const eyespot = (x, z, r, s) => [
    part(plate(disc(r, 9), 0.045), edge, { p: [s * x, 0, z], r: FLAT, ao: 0 }),
    part(plate(disc(r * 0.78, 9), 0.055), fluff, { p: [s * x, 0, z], r: FLAT, ao: 0 }),
  ];
  const wings = SIDES.map((s) => {
    const fore = joint(body, s * 0.09, 0.09, 0.07);
    fore.rotation.order = 'YXZ';
    const outer = [[0, 0.05], [0.3, 0.3], [0.68, 0.47], [0.9, 0.44], [0.93, 0.3], [0.82, 0.08], [0.72, -0.12], [0.52, -0.22], [0.3, -0.16], [0, -0.1]];
    put(fore, [
      leaf(outer, s, 0, 0.022, edge),
      leaf(outer.map(([x, z]) => [0.02 + x * 0.86, 0.02 + z * 0.8]), s, 0, 0.034, wing),
      leaf([[0.02, 0.05], [0.28, 0.24], [0.4, 0.2], [0.3, -0.02], [0.02, -0.06]], s, 0, 0.044, wing2),
      ...eyespot(0.56, 0.15, 0.125, s),
    ]);
    put(fore, [lit(plate(disc(0.06, 7), 0.07), light, { p: [s * 0.56, 0, 0.15], r: FLAT })], glow);
    const hind = joint(body, s * 0.08, 0.05, -0.05);
    hind.rotation.order = 'YXZ';
    const lobe = [[0, 0.06], [0.34, 0.08], [0.58, -0.06], [0.62, -0.26], [0.46, -0.42], [0.36, -0.44], [0.3, -0.72], [0.2, -0.76], [0.2, -0.44], [0.08, -0.32], [0, -0.14]];
    put(hind, [
      leaf(lobe, s, 0, 0.02, edge),
      leaf(lobe.map(([x, z]) => [0.015 + x * 0.84, z * 0.86]), s, 0, 0.032, wing2),
      ...eyespot(0.38, -0.17, 0.085, s),
    ]);
    put(hind, [lit(plate(disc(0.036, 6), 0.07), light, { p: [s * 0.38, 0, -0.17], r: FLAT })], glow);
    return { s, fore, hind };
  });
  const claws = joint(body, 0, -0.1, 0.06);
  put(claws, SIDES.flatMap((s) => [0.08, -0.02, -0.12].map((z) => chain([[s * 0.06, 0, z], [s * 0.15, -0.09, z + 0.03], [s * 0.1, -0.19, z + 0.06]], 0.017, 0.008, edge, { seg: 3, ao: 0 }))).flat());
  // Dust shaken from the wings
  const dust = joint(null, 0, 0.95, 0.5);
  put(dust, Array.from({ length: 14 }, (_, i) => lit(octa(0.028 + (i % 3) * 0.01), i % 2 ? light : bright, { p: [Math.sin(i * 2.4) * (0.35 + (i % 4) * 0.12), Math.cos(i * 1.7) * 0.2, Math.cos(i * 2.4) * 0.35] })), glow);
  finish(2.6);
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.12, 0], r: 0.11 }, back: { j: body, p: [0, 0.14, -0.08], size: 0.6 },
    spine: { j: belly, pts: [[0, 0.12, -0.04, -0.4, 0, 0.45], [0, 0.1, -0.2, -0.7, 0, 0.45], [0, 0.07, -0.34, -0.9, 0, 0.4]] }, waist: { j: belly, p: [0, 0, -0.05], r: [0.15, 0.15], hang: 0.4 },
  }, lookFrom(palette, { metal: stripe, cloth: wing2, dark: edge, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.6, radius: 0.55,
    throws: { tint: '#ffc65a', spark: '#ffedb8', size: 1.15, trail: 1.4, mouth: [1.0, 0.5] },
    animate(pose) {
      const { time, attack, leap, cast, guard, hit, death, past = 0, walk = 0 } = pose;
      const [wind, strike] = swing(attack);
      const { draw, loose } = gesture(cast, past);
      const live = 1 - death;
      const held = Math.max(wind, draw, strike, loose, guard);
      // Few, soft beats; before an attack the wings close over its back and shiver.
      const beat = Math.sin(time * 9.5) * live * (1 - held * 0.9);
      const lag = Math.sin(time * 9.5 - 0.9) * live * (1 - held * 0.9);
      const drift = Math.sin(time * 1.3) * live * (1 - held);
      const fold = Math.max(draw, leap ? wind * 0.75 : wind * 0.9);
      const open = Math.max(loose, leap ? 0 : strike);
      const stoop = leap ? strike : 0;
      const quiver = Math.sin(time * 52) * 0.05 * Math.max(0, fold - 0.7) * 3;
      worn(pose);
      glow.level(live * (0.95 + Math.sin(time * 3) * 0.06 + draw * 0.8 + wind * 0.5));
      body.position.set(drift * 0.08 + tremble(time, Math.max(wind, draw)), lerp(1.05 - beat * 0.09 + Math.cos(time * 1.7) * 0.05 * live + fold * 0.2 - stoop * 0.5 - (leap ? 0 : strike) * 0.28 - guard * 0.15 - loose * 0.1, 0.14, death), -wind * 0.16 - draw * 0.1 + strike * 0.2 + loose * 0.06 - hit * 0.2);
      body.rotation.set(-0.12 + walk * 0.22 - fold * 0.55 + stoop * 0.55 + (leap ? 0 : strike) * 0.35 + loose * 0.3 - hit * 0.5 + death * 0.15, death * 1.6 * (2 - death), drift * 0.12 + hit * 0.3 + Math.sin(death * 16) * 0.35 * live);
      belly.rotation.set(-0.15 - beat * 0.06 - fold * 0.35 + open * 0.3 + stoop * 0.15, 0, 0);
      rump.rotation.set(-0.2 - lag * 0.08 - fold * 0.35 + open * 0.2, 0, 0);
      head.rotation.set(0.05 - body.rotation.x * 0.6 + (leap ? 0 : strike) * 0.5, Math.sin(time * 1.1) * 0.15 * live, 0);
      for (const { s, j } of feelers) j.rotation.set(-0.1 + Math.sin(time * 2.1 + s) * 0.08 * live - fold * 0.4 + open * 0.55 + stoop * -0.6 - hit * 0.5 + death * 0.6, 0, s * (Math.sin(time * 1.7) * 0.06 * live - fold * 0.2));
      for (const { s, fore, hind } of wings) {
        const up = 0.18 + beat * 0.75 + fold * 1.2 - open * 0.42 - guard * 0.5 + hit * 0.7;
        fore.rotation.set(-body.rotation.x * 0.45 * live, s * (0.08 - fold * 0.05 + stoop * 0.8 - open * 0.25 + guard * 0.3 + death * 0.25), s * lerp(up + quiver, 0.05 + (s > 0 ? 0.12 : 0), death));
        hind.rotation.set(-body.rotation.x * 0.45 * live, s * (-0.05 + stoop * 0.35 + open * 0.1), s * lerp(0.08 + lag * 0.62 + fold * 1.1 - open * 0.45 + hit * 0.5 + quiver, 0.02, death));
      }
      claws.rotation.x = -0.1 + (leap ? 0 : strike) * -0.9 - wind * 0.3 + walk * 0.35 + stoop * 0.6;
      claws.scale.setScalar(1 - death * 0.5);
      const thrown = cast > 0 && past > 0 ? Math.min(1, past * 1.6) : 0;
      dust.scale.setScalar(Math.max(TINY, loose > 0 && !past ? loose * 0.7 : thrown && thrown < 1 ? 0.7 + thrown * 0.7 : 0));
      dust.position.set(0, 0.95 - thrown * 0.35, 0.5 + thrown * 0.8);
      dust.rotation.y = thrown * 0.8;
    },
  };
}

export function boar({ palette, adorn } = {}) {
  const solid = solidMaterial({ roughness: 0.85 });
  const { hide, dark, pale, root, moss, moss2, tusk, snout, hoof, leafC, light, bright } = tones(palette, {
    hide: ['#8a5f48', 'main'], dark: ['#4d3638', 'dark'], pale: ['#b98f6a', 'main', 1.25], root: ['#c09a68', 'accent', 0.62], moss: ['#7f9f4c', 'accent', 0.95], moss2: ['#55743f', 'accent', 0.72], tusk: ['#fbeed0'], snout: ['#c98a78', 'main', 1.35], hoof: ['#33262e', 'dark', 0.7], leafC: ['#a6cc5e', 'accent', 1.15],
    light: ['#9cf07a', 'glow'], bright: ['#e4ffc4', 'glow', 1.5],
  });
  const glow = lantern(1.6);
  const { object, joint, put, soft, span, finish } = puppet(solid);
  const hips = joint(null, 0, 0.62, -0.32);
  const chest = joint(hips, 0, 0.03, 0.46);
  const head = joint(chest, 0, 0.0, 0.32);
  const jaw = joint(head, 0, -0.13, 0.14);
  const pelt = coat(pale, hide, dark, -0.32, 0.42);
  soft(hips, [
    part(rough(hull([[-0.46, -0.02, 0], [-0.4, -0.01, 0.17, 0.19], [-0.2, 0.01, 0.29, 0.29], [0.1, 0.06, 0.32, 0.34], [0.4, 0.11, 0.36, 0.41], [0.6, 0.08, 0.31, 0.34], [0.76, 0.02, 0.19, 0.22], [0.8, 0.02, 0]], 9, 0.88), 0.016, 3), pelt, { ao: 0.1 }),
    // Roots have grown round its ribs
    ...SIDES.flatMap((s) => [
      chain([[s * 0.06, 0.44, 0.2], [s * 0.24, 0.31, 0.08], [s * 0.335, 0.1, -0.02], [s * 0.3, -0.12, -0.16], [s * 0.2, -0.24, -0.3]], 0.062, 0.014, root, { seg: 4, ao: 0.1 }),
      chain([[s * 0.335, 0.1, -0.02], [s * 0.35, -0.06, 0.08], [s * 0.27, -0.22, 0.12]], 0.036, 0.012, root, { seg: 4, ao: 0.1 }),
      chain([[s * 0.12, 0.5, 0.36], [s * 0.32, 0.33, 0.4], [s * 0.39, 0.12, 0.33]], 0.05, 0.02, root, { seg: 4, ao: 0.1 }),
    ].flat()),
  ], along(2, [hips, chest], [0.02, 0.4]));
  const thigh = (s) => part(rough(ico(0.23, 1), 0.012, 8 + s), pelt, { p: [s * 0.2, -0.09, -0.12], s: [0.62, 1.05, 1] });
  put(hips, SIDES.map(thigh));
  put(chest, SIDES.map((s) => part(rough(ico(0.22, 1), 0.012, 11 + s), pelt, { p: [s * 0.26, -0.12, 0.06], s: [0.55, 1.05, 0.85] })));
  put(head, [
    part(rough(hull([[-0.14, 0.05, 0], [-0.08, 0.05, 0.23, 0.26], [0.1, 0.0, 0.215, 0.215], [0.3, -0.07, 0.14, 0.14], [0.46, -0.1, 0.105, 0.1], [0.5, -0.1, 0]], 8), 0.01, 5), coat(pale, hide, dark, -0.26, 0.26), { ao: 0.08 }),
    part(cyl(0.105, 0.12, 0.05, 8), snout, { p: [0, -0.1, 0.505], r: [Math.PI / 2 + 0.12, 0, 0], ao: 0 }),
    ...SIDES.flatMap((s) => [
      part(plate(disc(0.022, 5, 1.4), 0.02), hoof, { p: [s * 0.042, -0.095, 0.532], ao: 0 }),
      part(taper(0.13, 0.1, 0.045, 0.08, 0.05), dark, { p: [s * 0.13, 0.13, 0.17], r: [0.35, s * 0.3, s * 0.34], ao: 0 }),
      ...chain([[s * 0.11, -0.17, 0.32], [s * 0.23, -0.14, 0.44], [s * 0.275, 0.0, 0.53], [s * 0.24, 0.16, 0.55]], 0.058, 0.01, tusk, { seg: 5, ao: 0, vary: 0.03 }),
      part(cone(0.03, 0.12, 4), tusk, { p: [s * 0.125, -0.08, 0.42], r: [0.2, 0, -s * 0.5], ao: 0 }),
    ]),
  ]);
  put(head, SIDES.map((s) => lit(octa(0.036), light, { p: [s * 0.152, 0.07, 0.19], s: [0.7, 0.9, 1.2] })), glow);
  put(jaw, [part(hull([[-0.08, 0.02, 0], [0, 0, 0.1, 0.045], [0.2, 0, 0.075, 0.035], [0.28, 0.01, 0]], 6), dark, { ao: 0 })]);
  const ears = SIDES.map((s) => {
    const j = joint(head, s * 0.17, 0.22, 0.0);
    put(j, [part(cone(0.085, 0.24, 4), hide, { p: [s * 0.06, 0.09, 0], r: [0.1, 0.6, -s * 0.65], s: [1, 1, 0.6] })]);
    return { s, j };
  });
  // The mane is moss; a sapling has taken root in the hump
  const mane = joint(chest, 0, 0.36, 0);
  put(mane, [[-0.36, -0.1, 0.13], [-0.2, -0.02, 0.16], [-0.02, 0.06, 0.18], [0.14, 0.02, 0.15], [0.27, -0.09, 0.12]].flatMap(([z, y, r], i) => [
    part(rough(ico(r, 0), 0.025, 20 + i), i % 2 ? moss : moss2, { p: [(i % 2 - 0.5) * 0.06, y, z], s: [1.35, 0.7, 1.1], ao: 0.35 }),
    ...SIDES.map((s) => part(cone(0.055, 0.2, 4), i % 2 ? moss2 : moss, { p: [s * r * 0.75, y + 0.05, z - 0.03], r: [-0.7, 0, -s * 0.55], ao: 0.3 })),
  ]));
  put(mane, [...[-0.24, 0.26].map((x, i) => part(rough(ico(0.12), 0.02, 30 + i), moss2, { p: [x, -0.12, -0.18 + i * 0.16], s: [0.8, 0.8, 1.2], ao: 0.2 })), ...[[0.17, 0.02, -0.24], [0.24, -0.04, -0.13]].flatMap(([x, y, z]) => [limb([x, y - 0.08, z], [x * 1.05, y + 0.03, z], 0.02, 0.016, tusk, { seg: 4, ao: 0 }), part(cone(0.065, 0.07, 6), snout, { p: [x * 1.06, y + 0.06, z], ao: 0 })])]);
  const twig = joint(mane, -0.03, 0.12, -0.06);
  const crown = joint(twig, 0.02, 0.3, -0.03);
  put(twig, [...chain([[0, -0.1, 0], [-0.015, 0.1, -0.02], [0.02, 0.32, -0.03]], 0.04, 0.022, root, { seg: 4, ao: 0 }), part(plate([[0, 0], [0.06, 0.07], [0, 0.18], [-0.05, 0.07]], 0.015), moss, { p: [-0.01, 0.1, -0.01], r: [-0.4, 0.5, 1.1], ao: 0.2 })]);
  put(crown, [0, 1, 2, 3].map((i) => part(plate([[0, 0], [0.1, 0.12], [0, 0.33], [-0.1, 0.12]], 0.022), i % 2 ? leafC : moss, { r: [0.9 - (i % 2) * 0.35, i * 1.57 + 0.4, 0], ao: 0.25 })));
  put(crown, [lit(octa(0.045), bright, { p: [0, 0.07, 0] })], glow);
  put(mane, [[-0.16, 0.05, -0.33], [0.13, 0.13, 0.08], [-0.17, 0.06, 0.2]].map(([x, y, z]) => lit(octa(0.032), light, { p: [x, y, z] })), glow);
  const tail = joint(hips, 0, 0.12, -0.42);
  put(tail, [...chain([[0, 0, 0.03], [0, -0.02, -0.12], [0.03, -0.12, -0.19]], 0.028, 0.016, hide, { seg: 4 }), part(cone(0.045, 0.14, 4), moss, { p: [0.04, -0.2, -0.2], r: [Math.PI, 0, 0] })]);
  const legs = SIDES.flatMap((s) => [1, -1].map((f) => {
    const front = f > 0;
    const [x, z] = [s * (front ? 0.22 : 0.2), front ? 0.24 : -0.44];
    const j = joint(null, x, 0, z);
    put(j, [part(taper(0.1, 0.14, 0.11, 0.12, 0.17, -0.02), hoof, { p: [0, 0.055, 0.01] }), part(cone(0.05, 0.1, 4), root, { p: [s * 0.05, 0.13, -0.03], r: [0, 0, -s * 0.5] })]);
    span(front ? chest : hips, [s * (front ? 0.24 : 0.19), -0.24, front ? 0.08 : -0.14], j, [0, 0.1, 0], front ? 0.1 : 0.115, 0.06, dark, { seg: 6 });
    return { j, s, front, x, z, at: s * f > 0 ? 0 : 0.5 };
  }));
  finish(2.6);
  const worn = dress(adorn, {
    head: { j: head, p: [0, 0.27, 0.02], r: 0.18 }, back: { j: hips, p: [0, 0.36, 0.05], size: 0.8 },
    spine: { j: hips, pts: [[0, 0.44, 0.14, -0.5, 0, 0.8], [0, 0.36, -0.08, -0.7, 0, 0.7], [0, 0.26, -0.28, -1, 0, 0.6]] }, waist: { j: hips, p: [0, 0.03, 0.02], r: [0.34, 0.34], tilt: 0.1, hang: 0.4 },
  }, lookFrom(palette, { metal: root, cloth: moss, dark, glow: light }), solid);

  return {
    object, materials: [solid], height: 1.5, radius: 0.75,
    animate(pose) {
      const { time, attack, heavy, leap, cast, guard, hit, death, walk = 0, stride = 0 } = pose;
      const [wind, strike] = swing(attack);
      const live = 1 - death;
      const go = walk * live;
      const turns = stride / 1.05;
      const trot = Math.sin(turns * TAU * 2) * go;
      const calm = live * (1 - go) * (1 - Math.max(wind, strike, hit));
      const breath = Math.sin(time * 2) * live;
      // Ram: it paws the ground, head down. Bite: the tusks are drawn aside. Smash: it rears.
      const paw = leap ? wind : 0;
      const charge = leap ? strike : 0;
      const rear = heavy ? wind : 0;
      const stamp = heavy ? strike : 0;
      const hook = leap || heavy ? 0 : attack;
      const aside = Math.max(0, -hook);
      const toss = Math.max(0, hook);
      const bristle = Math.max(wind, cast, guard * 0.6);
      worn(pose);
      glow.level(live * (0.9 + breath * 0.06 + wind * 0.8 + cast * 0.6));
      hips.position.set(tremble(time, wind), lerp(0.62 + breath * 0.008 + Math.abs(trot) * 0.035 - rear * 0.1 + charge * 0.06 - guard * 0.08, 0.36, death), -0.32 - paw * 0.16 - rear * 0.06 + strike * 0.14 - hit * 0.1);
      hips.rotation.set(paw * 0.14 - rear * 0.72 + stamp * 0.12 - charge * 0.2 - hit * 0.16 + trot * 0.03, aside * 0.12 - toss * 0.12, death * 1.5);
      chest.rotation.set(paw * 0.1 - rear * 0.12 + stamp * 0.12 - charge * 0.08 - trot * 0.05 + guard * 0.12, aside * 0.16 - toss * 0.2, 0);
      head.rotation.set(0.1 + breath * 0.02 + paw * 0.62 + rear * 0.45 - charge * 0.5 + stamp * 0.35 + aside * 0.4 - toss * 0.55 - cast * 0.5 - hit * 0.35 + guard * 0.4 + trot * 0.06 + Math.max(0, Math.sin(time * 0.7)) * 0.3 * calm, aside * 0.6 - toss * 0.55 + Math.sin(time * 0.6) * 0.14 * calm, aside * 0.35 - toss * 0.4);
      jaw.rotation.x = 0.03 + aside * 0.3 + toss * 0.35 + rear * 0.4 + charge * 0.35 + cast * 0.5 + hit * 0.4 + death * 0.25;
      for (const { s, j } of ears) j.rotation.set(-paw * 0.7 - charge * 0.9 - hit * 0.6 + trot * 0.12, 0, s * (Math.max(0, Math.sin(time * 1.9 + s * 1.3) - 0.92) * 5 * calm - paw * 0.2));
      mane.scale.set(1 + bristle * 0.06, 1 + bristle * 0.4 - death * 0.25, 1);
      twig.rotation.set(Math.sin(time * 1.4) * 0.05 * live - go * 0.15 + wind * 0.25 - strike * 0.45 + trot * 0.12, 0, Math.sin(time * 1.1) * 0.06 * live + death * 0.3);
      crown.rotation.set(Math.sin(time * 1.4 - 0.8) * 0.08 * live + trot * 0.15 - strike * 0.3, 0, Math.sin(time * 1.1 - 0.8) * 0.1 * live);
      tail.rotation.set(paw * 0.9 + charge * 0.7 + rear * 0.3, 0, Math.sin(time * (3 + paw * 9)) * 0.35 * live);
      const scrape = Math.sin(time * 11);
      for (const { j, s, front, x, z, at } of legs) {
        const [ahead, lift] = footfall(turns + at, 0.5, 0.48);
        const digs = front && s < 0 ? paw : 0;
        let y = lift * 0.15 * go + digs * Math.max(0, -scrape) * 0.12;
        let far = z + ahead * go * live + digs * (0.02 + Math.cos(time * 11) * 0.15);
        if (front) {
          y += rear * (0.62 + s * 0.06) + charge * 0.26;
          far += rear * 0.04 + charge * 0.24 + stamp * 0.12 - hit * 0.05;
        } else {
          y += charge * 0.12;
          far += -charge * 0.3 + rear * 0.1 - paw * 0.06;
        }
        // It ends on its side with all four legs out stiff.
        j.position.set(lerp(x, 0.62 + (s > 0 ? 0 : 0.03), death), lerp(y, s > 0 ? 0.12 : 0.46, death), far);
        j.rotation.set((front ? rear * 0.8 + charge * 0.5 : charge * 0.9) + digs * 0.4 - lift * 0.35 * go, 0, death * 1.5);
      }
    },
  };
}
