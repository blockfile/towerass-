import {
  above, along, arm, box, coat, creature, cyl, disc, eyes, FLAT, fourLegs, glance, grade, hand, hop, hull, ico, inStep, lit, octa, part, plate, pose, remains, rough, shade, SIDES, slab, stretch, swing, TAU, torus, trail, tube, turned, twoLegs,
} from './kit.js';

/**
 * The trap caught it once. It got away, and took the trap along, with the cheese. The bow is still set: it snaps when
 * the rat leaps, and once more in the end.
 */
export const cellarRat = creature((rig) => {
  const FUR = '#6a5566';
  const PINK = '#f59a94';
  const body = rig.joint(null, 0, 0.46, -0.06);
  const fur = coat('#e8c9b4', shade(FUR, 1.12), FUR, -0.26, 0.2);
  rig.put(body, [part(rough(hull([[-0.72, 0.02, 0.16, 0.16], [-0.5, 0.02, 0.36, 0.33], [-0.14, 0.02, 0.4, 0.35], [0.2, 0.0, 0.32, 0.29], [0.44, 0.02, 0.2, 0.2]], 9), 0.012, 3), fur)]);

  const head = rig.joint(body, 0, 0.08, 0.4);
  rig.put(head, [
    part(rough(hull([[-0.16, 0, 0.2, 0.2], [0.04, 0.02, 0.29, 0.25], [0.26, -0.03, 0.2, 0.17], [0.5, -0.09, 0.09, 0.08]], 9), 0.008, 4), fur),
    ...SIDES.map(s=>part(ico(.123,1),'#e5c5a8',{p:[s*.089,-.093,.408],s:[1,.78,1]})),
    part(ico(.082,0), PINK, { p: [0, -0.07, 0.54] }),
    ...SIDES.flatMap((s) => [-0.12, 0.1].map((a) => part(tube([[s * 0.07, -0.08, 0.44], [s * 0.24, -0.06 + a, 0.52], [s * 0.4, -0.08 + a * 2, 0.5]], 0.014, { sides: 3, steps: 3 }), '#fff1de', { ao: 0 }))),
    ...SIDES.flatMap(s=>[0,1].map(i=>part(octa(.083),fur,{p:[s*.22,.075-i*.087,.15],
      r:[.3,-s*.49,-s*.85],s:[.81,.65,1.9]}))),
    part(box(0.1, 0.13, 0.03), '#fff6dc', { p: [0, -0.2, 0.47], r: [0.2, 0, 0], ao: 0 }),
  ]);
  const ears = SIDES.map((s) => {
    const j = rig.joint(head, s * 0.2, 0.17, -0.02);
    rig.put(j, [
      part(ico(.25,1), FUR, { p: [s*.13,.13,0], r: [-.6,s*.3,0], s:[1,1.08,.33] }),
      part(ico(.19,1), grade('#af5d67',PINK,.03,.29), { p:[s*.15,.16,.053], r:[-.6,s*.3,0], s:[1,1.08,.28], ao:0 }),
    ]);
    return j;
  });

  const tail = [[0, 0.02, -0.66], [0, 0, -0.34], [0, 0, -0.34], [0, 0, -0.32]].reduce((list, p) => [...list, rig.joint(list.at(-1) ?? body, ...p)], []);
  const stops = [-0.66, -1.0, -1.34, -1.66];
  rig.soft(body, [part(tube([[0, 0.02, -0.62], [0, 0.06, -0.95], [0, 0.0, -1.35], [0, 0.04, -1.75], [0, 0.1, -1.98]], (t) => 0.085 * (1 - t * 0.72), { sides: 4, steps: 9 }), PINK)], along(2, tail, stops));

  // The trap: a board with its spring in the middle, the bow drawn back over the tail, the cheese in front.
  const trap = rig.joint(body, 0, 0.42, -0.14);
  rig.put(trap, [
    part(slab([[-0.42, -0.62], [0.42, -0.62], [0.42, 0.62], [-0.42, 0.62]], 0.12, 0.025), '#ecc98d', { r: FLAT }),
    ...[-0.24, 0.02, 0.26].map((x) => part(box(0.02, 0.01, 1.1), '#c99a5e', { p: [x, 0.062, 0], ao: 0 })),
    part(cyl(0.075, 0.075, 0.78, 7), '#d9822e', { p: [0, 0.1, 0.02], r: [0, 0, Math.PI / 2] }),
    ...[-.24,0,.24].map((x) => part(torus(.08,.029,6), '#ffd070', { p: [x, 0.1, 0.02], r: [0, Math.PI / 2, 0] })),
    part(slab([[-0.2, -0.2], [0.2, -0.2], [0, 0.22]], 0.2, 0.03), '#ffd23f', { p: [0, 0.2, 0.36], r: FLAT }),
    ...[[-0.06, 0.3, 0.26], [0.07, 0.3, 0.28], [0.0, 0.3, 0.42]].map((p, i) => part(plate(disc(0.045 - i * 0.008, 4), 0.02), '#d98a1c', { p, r: FLAT, ao: 0 })),
    // Two turns of its own string keep it on.
    ...[-0.4, 0.5].map((z) => part(tube([[-0.42, 0.02, z], [-0.4, -0.4, z * 0.8], [0, -0.8, z * 0.7], [0.4, -0.4, z * 0.8], [0.42, 0.02, z]], 0.028, { sides: 3, steps: 7 }), '#5fb0c4')),
  ]);
  const bow = rig.joint(trap, 0, 0.1, 0.02);
  rig.put(bow, [part(tube([[-0.36, 0, 0], [-0.37, 0.02, -0.3], [-0.34, 0.03, -0.56], [0, 0.03, -0.6], [0.34, 0.03, -0.56], [0.37, 0.02, -0.3], [0.36, 0, 0]], 0.045, { sides: 4, steps: 10 }), '#ffc24a')]);

  const paw = (s, front) => part(hull([[-0.08, 0.05, 0.07, 0.05], [0.06, 0.055, 0.1, 0.055], [0.18, 0.035, 0.07, 0.035]], 6, 0.9), PINK, { p: [0, 0, front > 0 ? 0 : 0.03] });
  // In death they part: the board drops flat, the rat turns over in the air and lands on it, and the bow shuts.
  const ended = (a) => {
    if (!a.death) return;
    const k = Math.min(1, a.death / 0.62);
    const air = Math.sin(k * Math.PI) * 0.75;
    body.position.y += air + 1.08 * k;
    body.position.z -= 0.1 * k;
    body.rotation.x -= k * Math.PI;
    // Round the end of the board and over its belly.
    const shut = Math.min(1, Math.max(0, (a.death - 0.5) / 0.2));
    bow.rotation.x -= shut * 1.72;
    bow.scale.setScalar(1 + shut * 0.45);
  };
  return [
    fourLegs(rig, { body, front: { hip: [0.2, -0.12, 0.3], foot: [0.24, 0.34] }, back: { hip: [0.26, -0.1, -0.4], foot: [0.36, -0.36] }, leg: [0.12, 0.08, 0.06], color: shade(FUR, 1.05), shin: PINK, shoe: paw, step: 0.62, lift: 0.18, bob: 0.06, bend: [0.06, 0.04, 0.08, -1.4], rear: 0.5, push: 0.4, sink: 0.12, fall: 'none' }),
    pose(head, { rest: [-0.12], wind: [-0.5, 0, 0, 0, 0.12, -0.06], strike: [0.42, 0, 0, 0, 0, 0.12], crouch: [0.15], fly: [-0.25], hit: [-0.4], guard: [0.3], death: [0.5] }), glance(head, { wide: 0.5, jerky: true }), inStep(head, [0.08], { twice: true }), above(head, [0, -0.2, 0.5], 0.06),
    ears.map((j, i) => [pose(j, { wind: [-0.5, 0, -SIDES[i] * 0.2], strike: [-0.7], crouch: [-0.7], fly: [-0.9], guard: [-0.9], death: [0.3] }), swing(j, [0, 0, 0.1], 2.6, i * 2)]),
    trail(tail, { sway: [0, 0.22, 0], speed: 2.4, lag: 0.8, drag: 0.04, whip: [0, 0.3, 0], limp: [0.05, 0.25, 0] }), pose(tail[0], { rest: [0.12], crouch: [0.4], fly: [-0.3], wind: [0.5] }),
    inStep(trap, [0.04, 0, 0.05], { lag: 0.5 }), pose(trap, { hit: [0, 0.2, 0.15, 0, 0.08] }),
    // Snap: over to the cheese, and the rat is thrown.
    pose(bow, { rest: [0.16], wind: [0.3], strike: [0.1], crouch: [-0.1], fly: [2.6], hit: [0.6] }), swing(bow, [0.03], 9),
    ended,
    eyes(rig, head, [0.15, 0.14, 0.2], { look: 'round', r: 0.075, color: '#ffe27a', socket: '#2a1c30', turn: 0.6, tilt: -0.7 }),
  ];
}, { size: 1, light: 1.25 });

/**
 * It gives no heat, only light, and even that is cold. It stands in the candlestick it was carried in, whose handle
 * nobody has dared to take since.
 */
export const coldCandle = creature((rig) => {
  const BRASS_LOW = '#a8641f';
  const WAX = '#f3e3c4';
  const base = rig.joint();
  rig.put(base, [
    part(turned([[0, 0.3], [0.05, 0.42], [0.1, 0.52], [0.22, 0.62], [0.25, 0.6], [0.15, 0.48], [0.12, 0.3], [0.13, 0.26]], 12), grade(BRASS_LOW, '#ffc85a', 0, 0.22)),
    part(turned([[0.1, 0.27], [0.2, 0.31], [0.3, 0.27], [0.33, 0.32], [0.38, 0.32]], 10), grade(BRASS_LOW, '#ffc85a', 0.05, 0.34)),
    ...Array.from({length:8},(_,i)=>part(octa(.042),'#56f4ff',{
      p:[.564*Math.sin(i*TAU/8),.181,.564*Math.cos(i*TAU/8)],s:[1,1.4,1]})),
    // The handle.
    part(torus(.25,.059,13), '#f2ad3c', { p: [0, 0.36, -0.82], r: [0, Math.PI / 2, 0] }),
    part(box(0.2, 0.06, 0.26), '#ffc85a', { p: [0, 0.62, -0.82] }),
  ]);
  const low = rig.joint(base, 0, 0.34, 0);
  const mid = rig.joint(low, 0.02, 0.44, 0.02);
  const top = rig.joint(mid, 0, 0.4, 0);
  const wax = grade('#b98f74', '#e6c59c', 0.1, 1.0);
  const column = [[0, 0.255], [0.3, 0.24], [0.52, 0.27], [0.78, 0.3], [1.02, 0.31], [1.12, 0.29], [1.1, 0.17], [1.04, 0]];
  const tear = (x, y, z, long, r) => part(turned([[-long, 0], [-long + r * 0.7, r], [-long * 0.45, r * 0.66], [0, r * 0.95], [r * 0.6, 0]], 6), WAX, { p: [x, y, z], ao: 0.08 });
  const crown = Array.from({ length: 6 }, (_, i) => { const w = 1.05 + (i / 5) * (TAU - 2.1); return tear(Math.sin(w) * 0.3, 1.09, Math.cos(w) * 0.3, [0.42, 0.74, 0.38, 0.86, 0.6, 0.4][i], 0.085); });
  rig.soft(low, [part(rough(turned(column, 10), 0.012, 5), wax, { ao: 0.06 }), part(torus(0.24, 0.08, 9), WAX, { p: [0, 1.1, 0], r: FLAT }), ...crown], along(1, [low, mid, top], [0.1, 0.46, 0.86]));
  // An old face: brows and a beard of what has run down.
  const face = rig.joint(top, 0, -0.06, 0.26);
  rig.put(face, [
    ...SIDES.map((s) => part(tube([[s * 0.04, 0.17, 0.08], [s * 0.16, 0.2, 0.06], [s * 0.3, 0.08, -0.04], [s * 0.33, -0.04, -0.08]], (t) => 0.06 * (1 - t * 0.5), { sides: 4, steps: 4 }), WAX)),
    ...[[-0.13, 0.32], [0, 0.56], [0.13, 0.4]].map(([x, long]) => tear(x, -0.2, 0.05 - Math.abs(x) * 0.25, long, 0.1)),
    part(turned([[-0.12, 0], [-0.08, 0.07], [0.06, 0.045], [0.12, 0]], 6), '#f2b88e', { p: [0, 0.02, 0.09], r: [-0.3, 0, 0] }),
  ]);
  const mouth = rig.joint(face, 0, -0.17, 0.1);
  rig.put(mouth, [part(plate(disc(0.08, 7), 0.03), '#2a1c30', { r: [-0.3, 0, 0], ao: 0 })]);

  const wick = rig.joint(top, 0, 0.16, 0);
  rig.put(wick, [part(tube([[0, -0.1, 0], [0.01, 0.04, 0], [0.04, 0.14, 0]], 0.025, { sides: 4, steps: 3 }), '#2a1c30')]);
  const lick = rig.joint(wick, 0, 0.34, 0);
  const flame = coat('#1a3cff', '#2f9cff', '#8fe4ff', 0.02, 0.6);
  rig.soft(wick, [lit(turned([[0.02, 0], [0.08, 0.13], [0.2, 0.2], [0.36, 0.16], [0.56, 0.08], [0.76, 0]], 7), flame)], along(1, [wick, lick], [0.1, 0.45]));

  return [
    hop(rig, { base, far: 0.75, high: 0.24, squash: 0.08, lean: 0.1, rear: 0.12, w: 0.9, fall: 'none' }),
    pose(low, { wind: [-0.4], strike: [0.6, 0, 0, 0, 0, 0.05], draw: [-0.35, 0, 0, 0, -0.04], loose: [0.35], hit: [-0.4], guard: [0.3, 0, 0, 0, -0.1] }), stretch(low, { draw: [0.16, -0.14], loose: [-0.06, 0.12], guard: [0.1, -0.2], death: [0.35, -0.9] }), inStep(low, [0.1, 0, 0.06], { lag: 1.2 }), swing(low, [0, 0, 0.05], 1.3),
    pose(mid, { rest: [-0.2, 0, 0.1], wind: [-0.35], strike: [0.6], draw: [-0.3], loose: [0.45], hit: [-0.3, 0, 0.2], guard: [0.3], death: [0.3, 0, 0.3] }), inStep(mid, [0.12, 0, 0.1], { lag: 2 }), swing(mid, [0, 0, 0.05], 1.3, 0.8),
    pose(top, { rest: [-0.5, 0, 0.06], wind: [-0.2], strike: [0.6], draw: [-0.15], loose: [0.5], hit: [-0.2], death: [0.5] }), glance(top, { wide: 0.5 }),
    pose(mouth, { tense: [0, 0, 0, 0, 0, 0, 0.9], burst: [0, 0, 0, 0, 0, 0, 1.2], hit: [0, 0, 0, 0, 0, 0, 0.5] }),
    // It stands up straight whatever is below it, hangs back on the way, and is spent for a moment after a throw.
    (a) => {
      const lean = low.rotation.x + mid.rotation.x + top.rotation.x + base.rotation.x;
      const spent = a.loose * (1 - a.past);
      wick.rotation.x -= lean * 0.8 + a.go * 0.4 - (a.strike + a.loose) * 0.7;
      lick.rotation.x += Math.sin(a.time * 5.3) * 0.14 - a.go * 0.3 + a.strike * 0.4;
      lick.rotation.z += Math.sin(a.time * 6.7) * 0.16;
      wick.scale.setScalar(Math.max(0.001, a.live ** 3 * (1 + a.draw * 0.75 + a.wind * 0.3 - spent * 0.7 - a.hit * 0.4)));
      wick.scale.y *= 1 + Math.sin(a.time * 9.1) * 0.08;
    },
    remains(rig, [part(rough(turned([[0.0, 0.62], [0.07, 0.6], [0.16, 0.42], [0.22, 0]], 11), 0.03, 9), WAX), part(rough(turned([[0, 0.16], [0.05, 0.15], [0.08, 0]], 7), 0.01, 3), WAX, { p: [0.5, 0, 0.5], s: [1.6, 1, 1.2] })], { from: 0.15, till: 0.8 }),
    eyes(rig, face, [0.145, 0.05, 0.045], { look: 'round', r: 0.085, color: '#6fd0ff', socket: '#2a1c30', turn: 0.45, tilt: -0.2 }),
  ];
}, { size: 0.98, light: 1.45, rough: 0.55, throws: { tint: '#58b4ff', spark: '#c4f0ff', size: 1.05, trail: 1.1, mouth: [1.4, 0.5], lands: 'spores' } });

// The last sentry of the first door. The small dial behind the crown echoes the hall's rose window.
const iron = '#213253', gold = '#efb654', luminous = '#50faff';
const enamel = grade('#13203c', '#506994', -.1, .87);
const gilt = grade('#96542d', '#ffdc84', -.17, .28);

const band = (r, y, depth=1) => part(torus(r,.034,14),gold,{p:[0,y,0],r:FLAT,s:[1,depth,1]});

// The teeth, blade and pommel all follow one hand. The tip points down
// local +Z, so the same point can be kept above the paving during a lunge.
function masterKey(rig, palm) {
  const blade = [[0,.29],[.23,.62],[.17,1.55],[.27,1.7],[.18,2.07],[0,2.5],
    [-.18,2.07],[-.27,1.7],[-.17,1.55],[-.23,.62]];
  const guard = [[0,.17],[.64,.53],[.46,.58],[0,.44],[-.46,.58],[-.64,.53]];
  rig.put(palm,[
    part(cyl(.069,.069,1,7),iron,{r:FLAT}),
    part(torus(.18,.047,14),gold,{p:[0,0,-.54],r:FLAT}),
    part(slab(blade,.16,.05),gold,{r:FLAT}),
    part(plate(blade,.18),iron,{r:FLAT,s:[.62,.97,1]}),
    part(slab(guard,.23,.04),gilt,{r:FLAT}),
    part(octa(.23),gold,{p:[0,0,.36],s:[1,.77,1.27]}),
    ...[1.63,1.96].map(z=>part(slab([[0,0],[.6,0],[.6,.18],[.38,.23],[.25,.14],[0,.14]],.14,.028),gold,{p:[0,0,z],r:FLAT})),
  ]);
  rig.shine(palm,[
    lit(octa(.16),luminous,{p:[0,.13,.36],s:[1,.5,1.3]}),
    lit(plate([[0,.48],[.075,.74],[0,2.32],[-.075,.74]],.2),luminous,{r:FLAT}),
  ]);
}

function helm(rig, body) {
  const head=rig.joint(body,0,.94,.16);
  rig.put(head,[
    part(turned([[0,.21],[.14,.356],[.44,.385],[.6,.3],[.71,0]]),iron),
    part(slab([[0,-.07],[.29,.13],[.34,.53],[0,.68],[-.34,.53],[-.29,.13]],.12,.035),'#080e27',{p:[0,0,.31]}),
    part(slab([[0,.27],[.18,.53],[0,.96],[-.18,.53]],.14,.035),gilt,{p:[0,0,.378]}),
    ...SIDES.flatMap(s=>[
      part(slab([[0,0],[s*.2,.11],[s*.29,.8],[s*.1,.53]],.21,.04),gold,{p:[s*.2,.01,.28]}),
      part(plate([[s*.056,.015],[s*.07,.194],[s*.116,.24],[s*.104,.063]],.025),gold,{p:[0,.01,.38]}),
      part(plate([[0,.012],[.048,.042],[.068,.233],[.029,.203]],.023),'#bb8147',{p:[s*.139,.065,.38],r:[0,s<0?Math.PI:0,0]}),
      part(octa(.043),gold,{p:[s*.292,.312,.425]}),
      part(octa(.18),gold,{p:[s*.35,.47,.03],s:[.76,2.6,1],r:[-.35,0,-s*.32]}),
      part(plate([[0,0],[s*.35,.08],[s*.39,.28],[0,.11]]),gold,{p:[0,.38,.405]}),
    ]),
  ]);
  rig.shine(head,[
    lit(octa(.09),luminous,{p:[0,.57,.458],s:[.78,1.54,.62]}),
    ...SIDES.map(s=>lit(octa(1),luminous,{p:[s*.146,.335,.396],s:[.129,.034,.038],r:[0,0,s*.22]})),
  ]);
  return head;
}

function astrolabe(rig, body) {
  const halo=rig.joint(body,0,1.02,-.44);
  rig.put(halo,[part(torus(.913,.038,36),gold),part(torus(1.124,.017,32),gold)]);
  rig.shine(halo,[lit(torus(.818,.014,32),luminous)]);
  for(let i=0;i<24;i++) {
    const a=i*TAU/24;
    const at={p:[.962*Math.sin(a),.962*Math.cos(a),0],r:[0,0,-a]};
    rig.put(halo,[part(octa(1),gold,{...at,s:[.053,i%3 ? .09 : .232,.042]})]);
    if (i%3===1) {
      const rune = [[0,.104],[.067,0],[.026,-.079],[0,.014],[-.026,-.079],[-.067,0]];
      rig.shine(halo,[lit(plate(rune,.018),'#fbdc97',{p:[1.041*Math.sin(a),1.041*Math.cos(a),.042],r:at.r})]);
    }
    if(i%3===0) rig.shine(halo,[lit(octa(.057),luminous,{...at,p:[at.p[0],at.p[1],.046]})]);
  }
  return a=>{
    halo.rotation.x=-.49;
    halo.rotation.z=a.time*.22+a.tense*.57;
    halo.scale.setScalar(Math.max(.001,a.live*(1+.12*a.draw+.042*a.breath)));
  };
}

function mantle(rig,body,s) {
  const cloth=rig.joint(body,s*.37,.84,-.23);
  const fall=[[-.38,.11],[.38,.02],[.54,-1.65],[.12,-2.06],[-.34,-1.76]];
  rig.put(cloth,[
    part(plate(fall,.07),grade('#661835','#cb3a44',-1.79,.02)),
    part(plate([[.45,-1.52],[.47,-1.62],[.12,-1.94],[-.28,-1.68],[-.28,-1.58],[.12,-1.84]]),gold,{p:[0,0,.04]}),
  ]);
  return a=>{
    cloth.rotation.x=.35+.12*Math.sin(a.time*2.8+s)+.48*a.go+.39*a.burst;
    cloth.rotation.z=s*(.31+.06*a.breath+.19*a.tense);
  };
}

const boot=()=>[
  part(hull([[-.22,.14,.13,.12],[.06,.17,.24,.18],[.35,.11,.2,.12],[.52,.08,.06,.065]],8),iron),
  part(turned([[.12,.2],[.45,.24],[.55,.3]]),enamel),
  band(.26,.5),
  part(torus(.176,.025,10),gold,{p:[0,.159,.282],s:[1.21,.73,1]}),
  part(octa(.175),'#46608b',{p:[0,.142,.256],s:[1.26,.74,1.62]}),
  part(turned([[.32,.239],[.46,.27],[.59,.248]],10),iron,{s:[1,1,1.08]}),
  part(octa(.185),enamel,{p:[0,.485,.226],s:[1.19,1.37,.45]}),
  part(octa(.16),gold,{p:[0,.4,.25],s:[1,1.6,.44]}),
];

export const gatekeeper = creature((rig) => {
  const body=rig.joint(null,0,1.535,0);
  rig.put(body,[
    part(turned([[-.4,.61],[-.11,.488],[.06,.41],[.24,.46],[.56,.731],[.68,.8],[.94,.71],[1.09,.31]]),enamel,{s:[1,1,.7]}),
    band(.61,-.39,.7), band(.47,.1,.7),
    part(slab([[0,.24],[.62,.73],[.43,.9],[0,.65],[-.43,.9],[-.62,.73]],.12,.032),gilt,{p:[0,0,.44]}),
    // Fluted gorget, two articulated belly lames and scalloped hip guards.
    part(turned([[.94,.52],[1.01,.51],[1.075,.415],[1.121,.44]],12),gilt,{s:[1,1,.89]}),
    ...[0,1].map(i=>part(turned([[.143,.49],[.172,.51],[.261,.503]],12),
      grade('#0a152b','#57759d',.15,.25),{s:[1+i*.12,1, .74+i*.13],p:[0,i*.092,0]})),
    part(torus(.22,.055,18),iron,{p:[0,.66,.545]}),
    part(torus(.187,.042,18),gold,{p:[0,.66,.583]}),
    part(plate([[0,-.95],[.26,-.67],[.21,.01],[-.21,.01],[-.26,-.67]],.09),'#9f2338',{p:[0,.08,.43],r:[-.24,0,0]}),
    part(plate([[0,-.805],[.211,-.589],[.178,-.024],[-.178,-.024],[-.211,-.589]],.02),gold,{p:[0,.055,.486],r:[-.24,0,0]}),
    part(plate([[0,-.732],[.17,-.557],[.14,-.03],[-.14,-.03],[-.17,-.557]],.02),'#801c39',{p:[0,.055,.499],r:[-.24,0,0]}),
    part(plate([[0,.2],[.086,0],[0,-.2],[-.086,0]]),gold,{p:[0,-.397,.631],r:[-.24,0,0]}),
    part(octa(.18),gold,{p:[0,.08,.49],s:[1,.88,.57]}),
    ...SIDES.flatMap(s=>[
      ...[0,1,2].flatMap(i=>{
        const p=[s*(.383+.037*i),-.099-i*.126,.275+i*.026];
        return [
          part(plate([[-.14,.119],[.163,.088],[.177,-.123],[.041,-.177],[-.13,-.117]],.065),
            grade('#0e172b','#486587',-.168,.07),{p,r:[-.2,.62*s,-s*.17]}),
          part(octa(.029),gold,{p:[p[0]-.058*s,p[1]-.061,p[2]+.106]}),
        ];
      }),
      ...[0,1,2,3].map(i=>part(octa(.028),gold,{p:[s*(.27+i*.08),.53+i*.055,.502]})),
      part(turned([[-.24,.4],[-.01,.485],[.22,.36],[.35,0]]),grade('#657ba3','#fff2da',-.21,.26),{p:[s*.876,.85,0],r:[0,0,-s*.35]}),
      part(torus(.45,.047,14),gold,{p:[s*.83,.748,0],r:[Math.PI/2,0,-s*.35]}),
      ...[0,1,2].map(i=>part(octa(1),i===1?'#ffe5af':gold,{p:[s*(.94+i*.115),1.16-i*.116,-.01],r:[-.19,0,-s*(.46+i*.24)],s:[.109,.655-i*.061,.19]})),
      part(octa(.25),iron,{p:[s*.842,.83,.407],s:[1.13,1.38,.47]}),
      part(octa(.23),gold,{p:[s*.845,.83,.47],s:[1,1.24,.43]}),
    ]),
  ]);
  rig.shine(body,[
    lit(octa(.14),luminous,{p:[0,.66,.6],s:[1,1.25,.6]}),
    ...SIDES.map(s=>lit(octa(.115),luminous,{p:[s*.845,.83,.55],s:[1,1.3,.53]})),
  ]);
  const head=helm(rig,body);
  const [left,right]=SIDES.map(s=>{
    const palm=arm(rig,{s,from:body,shoulder:[.83,.81,.03],hand:[1.03,.11,.57],
      r:[.235,.19,.134],color:'#647091',sleeve:iron,bend:[.155,-.09,-.19]}).hand;
    rig.put(palm,[
      ...hand(s,iron,{r:.213,curl:s>0?-1:-.47,long:s>0?.56:1}),
      part(torus(.218,.046,12),gold,{p:[0,0,-.04]}),
      ...[-.097,0,.097].map(x=>part(octa(.058),gilt,{p:[x,.16,.045],s:[.83,.99,1.84]})),
      part(octa(.14),gold,{p:[0,.15,.1],s:[1,.44,1.38]}),
    ]);
    return palm;
  });
  masterKey(rig,right);
  return [
    twoLegs(rig,{body,hip:[.31,-.16,0],foot:[.44,.03],leg:[.235,.206,.154],color:iron,shoe:boot,
      step:.86,lift:.24,bob:.056,roll:.06,bend:[.09,0,.15],rear:.28,push:.32,twist:.47,sink:.29,fall:'front'}),
    ...SIDES.map(s=>mantle(rig,body,s)), astrolabe(rig,body),
    pose(head,{rest:[-.23],wind:[-.12,-.32],strike:[.2,.29],draw:[-.34],loose:[.25],hit:[-.27,.15],death:[.45]}),
    pose(right,{
      rest:[.19,.99,.74], wind:[-.41,.95,-.56,.23,.35,-.6],strike:[.02,-1.68,-.55,-.69,.12,.42],
      rise:[-1.57,-.65,-.52,-.2,1.34,-.37],slam:[.24,-.86,-.44,-.53,-.25,.65],
      crouch:[-.72,.55,0,.09,.17,-.36],fly:[-.45,-.83,0,-.22,.42,.5],
      draw:[-1.42,-.68,0,.1,.62,.1],loose:[.12,-.5,0,-.01,.01,.21],death:[.22,.66,0,.03,-.17,.08],
    }),
    swing(right,[.036,.015,0,0,.046],1.7),above(right,[0,0,2.5],.08),
    pose(left,{rest:[.54,-.29],wind:[-.73,.48,0,.25,.23,.2],strike:[.25,-.42,0,-.22,.09,-.38],
      draw:[-1.41,.3,.5,-.29,.97,.25],loose:[-.64,.28,0,.34,.31,.65],hit:[-.09,0,0,-.22,.15],death:[.7]}),
    swing(left,[.062,0,0,0,.054],1.7,1),above(left,[0,-.17,.39],.13),
  ];
},{size:1.23,light:1.17,rough:.44,metal:.29});
