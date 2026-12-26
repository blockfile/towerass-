# Making enemies

Every enemy of the tower has a body, a name and a set of attacks that nobody else has. Bodies: `f<floor>.js` here, one builder per enemy, exported under its id, fetched when that floor is needed. Data of the lesser enemies (name, hp, speed, radius, attacks) and size and speed of the bosses: `shared/src/foes/f<from>-<to>.js`. Names, titles and attacks of the bosses: `shared/src/tower.js`; they stand.

## Order of work
1. Read the floor's name and lore in `tower.js`. Boss: the thing its name says, not a person dressed as it. Lesser enemies: what lives, lies or is used in that place. Not smaller copies of the boss, not the same idea twice.
2. Write the body in `f<floor>.js`, all of the floor in one go. `node foes-poses.mjs all out.png --draft f<floor>.js` shows it without any data: every pose at the size of the fight, a hero for scale, and the black outline. Two or three rounds of looking and changing are usual; the first round is for the big shape only. Do not polish what is not read at once: draw something else.
3. Add its line to the data. Save body and data right after each other: a body without data, or data without a body, fails the tests.
4. `node foes-check.mjs <floor>`: errors, limits, and what goes under the ground, where and when. Then `node foes-fight.mjs <floor> out.png` (`--boss` for the boss, `--behind` for the other side): each attack and each death, filmed in the real fight. Look at the pictures. Improve. Again.
5. `npm test -w shared`. At the end `node foes-sheet.mjs 5280 out.png <a-b> both` shows all of your floors side by side: no two may have the same idea, build or colours.

The `foes-*.mjs` tools drive the running dev server from outside. They lie in the folder above this working copy and are started there; each says at its top what it can do. Four may run at a time, a fifth waits by itself. `foes-poses` and `foes-check` take 5 to 15 seconds, `foes-fight` up to a minute when the computer is busy.

## What makes a good one
The fight looks down from about 53°. A hero is 90 pixels high, a lesser enemy 60 to 130, a boss 150 to 260. Half of the time you see its back.
- **Outline first.** One big shape that names it, one odd thing that sticks out of it (antlers, a hood, a handle), nothing else. If it could be any animal in black, start over.
- **The top counts.** From above you see the back, the shoulders, the crown of the head. Put the colour, the marking, the light there. Tilt faces up: slope the front, lean the head back (`tilt` -0.4 to -0.6 for eyes on a slope).
- **Exaggerate.** Heads a third of the body, hands and feet twice as big, legs thick enough to see: 0.1 at the hip, not 0.04. Details under 0.05 are noise.
- **Three values.** Dark, middle, light, and one accent colour. Floors are brown or indigo (1 to 5), grey blue (6 to 10), brown red (11 to 20), teal (21 to 30), blue (31 to 40), lavender (41 to 50), violet (51 to 75), dark blue (76 to 100). Bone, gold, red, orange and pale green stand out on nearly all of them; dark blue, violet and slate sink, rust sinks on 11 to 20. Where the thing is dark, give it a pale or golden edge on top. Within a region floors differ (90 is teal), so look at the poses sheet before you settle. Colours come out stronger than they look in a palette: a wine red turns pink above `shade(c, 1.1)`.
- **One light.** Eyes, or one thing that shines: `light` 1.2 to 1.8. It flares by itself with every wind-up. Two large lights are fog.
- **The wind-up is a pose of its own.** It has to change the outline: arms up, body reared, crown drawn in. The blow goes to the other extreme. Small turns of the head are not seen.
- **What the flash leaves.** From the flash on the whole body is gold or red, and at the impact there is only white. What a player learns to read is the pose before that, and what stays after it is the blow 0.1 to 0.2 seconds old. A blow that ends in a clear shape (hammer on the ground, needles straight ahead) is still seen then.
- **It dies as what it is.** A stamp topples and shows its foot, a flame goes out, a ball of yarn is a heap of thread. It has a second: hardly anything moves before 0.3, most of it happens by 0.8, from 0.9 on the body shrinks away. So one big change, not several small ones.
- **There will be many of them.** Two or three at once on low floors, up to seven on high ones, close together. Give the two kinds of a floor different main colours, and one of them a low or wide shape.
- Warm, faceted, a painted toy. Grim is fine, blood is not. No crosses or signs of real religions, no gore, nothing sexual, no real people, nothing out of other games, films or books.

What did not work: recolouring, size, a crown or spikes on a known body. Hoods deep enough to hide the face from above. Flat plates standing upright: from above they are lines. White and pale colours with `shade(c, > 1.3)`: wash out. Eyes of more than two colours. Fifty small stones. Swords held along the view. Something hanging below the body or trailing behind it on the ground: it dips under when the body ducks or leans back. Give it a joint of its own on the ground.

## Limits
Lesser enemies 2500 triangles, bosses 6000. One surface and one light, so at most two draw calls: everything goes through `rig.put`, `rig.soft`, `rig.span` and `rig.shine`. Height at most 4.7, half the width at most 2.4. Feet at y = 0, facing +z, right side is x > 0. A bone per moving part, about 40 at most.

## A body
```js
import { creature, eyes, hop, part, pose, turned } from './kit.js';

/** One line on what it is and why it is here. */
export const inkJar = creature((rig) => {
  const base = rig.joint();                      // on the ground, in the middle
  const lid = rig.joint(base, 0, 0.8, -0.2);     // parent, x, y, z in the parent's space
  rig.put(base, [part(turned([[0, 0.3], [0.4, 0.42], [0.8, 0.25]], 9), '#7a5a8a')]);
  rig.put(lid, [part(turned([[0, 0.3], [0.12, 0.2]], 9), '#e0b050', { p: [0, 0, 0.2] })]);
  return [                                       // what moves it, in this order
    hop(rig, { base, w: 0.6 }),
    pose(lid, { wind: [-0.8], strike: [0.2], draw: [-1.2], death: [-1.5] }),
    eyes(rig, base, [0.14, 0.5, 0.36], { look: 'angry' }),
  ];
}, { size: 1, light: 1.5 });
```
Joints must not be turned while building; turn parts with `r`, or build upright and tilt the joint for good with `pose(j, { rest: [-0.7] })`. Every frame all joints go back to their places and the movers **add** to them, so ways of walking and poses combine freely. Whatever is in 'three' can be imported too.

Which way things turn: `rx` > 0 nods, so what stands up goes forward, what points ahead goes down and what points back goes up. `ry` > 0 turns the front to its own right hand (+x). `rz` > 0 tips the top to -x and lifts the right side, so for a pair write `s * angle`.

Examples: `altarHare`, `antlerOffering` in `f008.js` (an animal, a thing on legs), `runawayWaterskin`, `wellRope`, `parchedOne` in `f017.js` (two legs, a snake that is none, a figure with a tool), `stamper` in `f052.js`, `eighthChair` in `f058.js`, `looseEnd`, `lastCurtain`, `finalVerdict` in `f090.js` (a ball, cloth, a robe). Take a way of doing from them, never a shape.

### `creature(build, options)`
`size`, `light`, `rough`, `metal`, `clear` (0..1 how solid: ghosts, glass, water), `tint: [colour, 0..1]` (a faint light of its own), `height` (of the health bar, if the top of the shape is wrong for it), `throws: { tint, spark, size, trail, mouth: [height, ahead], lands: 'splash' | 'spores' }` (look of its shots; see `../actor.js`).

### Joints and parts: `rig`
- `joint(parent, x, y, z)`; `joint()` stands on the ground
- `put(joint, parts)` parts that move with a joint; `shine(joint, parts)` the same in light, made with `lit(shape, colour, place)`
- `soft(joint, parts, weigh)` parts that bend over several joints: `along(axis, joints, stops)` gives the weights
- `span(jointA, pointA, jointB, pointB, r0, r1, colour)` a limb between two joints

### Shapes: `part(shape, colour, { p, r, s, ao, vary })`
`box`, `taper` (box with another top), `cyl`, `cone`, `ico`, `dodeca`, `octa`, `torus`. `turned([[y, r], ...])` jars, bells, posts. `hull([[z, y, half width, half height], ...])` bodies of animals. `tube(points, r)` horns, branches, tails; r may be a function of 0..1. `slab(outline, depth)` flat with a cut edge, `plate` without. `loft(rings)` skin over outlines. `cloth((u, v) => [x, y, z])` seen from both sides. `disc` an outline. `folds(n, [[y, r], ...], deep)` robes, skirts, bells of cloth. `hand(s, colour, { r, fingers, long, curl })` a hand for an `arm`. `limb`, `chain` sticks. `rough(shape, amount, seed)` makes stone and fur of it. `turned` closes both ends: for a bowl or a pail lay a dark `plate(disc(r))` just above the rim.

### Colours
A CSS colour, or a function of place: `grade(low, high, y0, y1)` by height, `coat(under, side, back, y0, y1)` fur in three tones, `belly(back, front, z0, z1)` by depth. `shade(colour, k)` darker or lighter. `FLAT`, `SIDES`, `TAU`, `ellipse`, `mirror`, `lerp` as elsewhere.

### Ways of moving: one per creature
All breathe, walk, draw back, strike, duck, reel and die. Feet do not skate. Options stand above each function in `kit.js`.
- `twoLegs(rig, { body, hip, foot, shoe, leg, color, step, bend, rear, twist, fall })` people, birds, trolls
- `fourLegs(rig, { body, chest, front, back, gait, ... })` `trot`, `amble` for heavy ones, `bound` for hares and frogs; chairs and tables too
- `manyLegs(rig, { body, hips, foot, ... })` insects, crabs; `ring: 6` for legs all round: things on roots, tines, fingers
- `march(rig, { base, w, d, bow, fall })` heavy things without legs, from corner to corner: cupboards, statues, headstones
- `hop(rig, { base, w, d, far, high, squash, pound, rear })` jars, stamps, mushrooms; `squash: 0` for iron
- `slither(rig, { spine, wave, amp, rear })` snakes, eels, ribbons; returns `{ base, joints, move, weigh }`
- `flight(rig, { body, wings: wingPair(rig, body, [x, y, z], reach), beat, spread, fold })` wings lie flat in the ground plane
- `float(rig, { body, bob, lean, fall })` ghosts, lanterns, books
- `roll(rig, { body, wheel, r })` wheels, barrels, coins
- `swarm(rig, n, (i) => parts, { at: [height, radius] })` bees, coins, letters

### On top of that
- `pose(joint, { wind, strike, rise, slam, crouch, fly, draw, loose, guard, hit, death, go, rest, tense, burst })` each `[rx, ry, rz, x, y, z, bigger]`, trailing zeros left out. `wind`/`strike` a blow, `rise`/`slam` a heavy one, `crouch`/`fly` a leap, `draw`/`loose` a spell. Heavy blows, leaps and spells follow `wind` and `strike` unless you give them, or stop them with `rise: 0`. A misspelt moment is an error.
- `stretch(joint, { draw: [wider, higher], death: [0.4, -0.8] })` breathing in, squashing, cloth and heaps falling flat, in the same moments as `pose`
- `above(joint, [x, y, z], r)` keeps that point of the joint at least `r` above the ground: hammer heads, claws, chins, anything that hits the floor. Last in the list of its joint
- `remains(rig, parts, { at, from, till })` what grows on the ground while it dies: a puddle, sand, thread
- `arm(rig, { s, from, shoulder, hand, r, color, sleeve, bend })` gives `{ hand, elbow }`; move the hand with `pose`, the elbow follows
- `swing(joint, [..], speed, lag)` for ever; `inStep(joint, [..], { lag, twice })` with the feet; `glance(head, { wide, jerky })` looks about; `trail(joints, { sway, drag, whip })` tails, cords, tentacles
- `eyes(rig, head, [x, y, z], { look, r, color, turn, tilt, one })` round, wide, slit, angry, sad; they blink and go out
- `spray(rig, parts, { at, to, light, heavy })` dust, ink, sparks that fly off with a spell or a heavy blow
- `tip(joint, rx, rz, w, d)` leans something over the edge of its foot
- Anything else is a function `(a) => { joint.rotation.y += a.draw; }`; what `a` holds stands at the top of `kit.js`

## Attacks of lesser enemies
Two or three from `shared/src/patterns.js`; the same one twice makes it twice as likely. No two enemies may have the same set. Take attacks the body can really do, one of them close (`min` 0) unless it only throws. Strength: damage per second to a hero who never moves, as a share of the enemy's attack; all are within the same range, so choose by looks.

| Attack | What it is | Plays | Strength |
|---|---|---|---|
| `bite` | short wedge, parry | blow | 0.17 |
| `gnaw` | shorter and quicker, parry | blow | 0.13 |
| `rend` | wide wedge that bleeds, parry | blow | 0.16 |
| `pinch` | two wedges left and right, parry | blow | 0.18 |
| `snap` | wedge after a long wait, parry | heavy | 0.19 |
| `lash` | thin line, 5 far, parry | blow | 0.15 |
| `jabs` | the line twice, parry | blow | 0.18 |
| `ambush` | gone, and a wedge from behind, parry | blow | 0.17 |
| `smash` | circle round itself | heavy | 0.21 |
| `whirl` | circle, then a larger one | heavy | 0.18 |
| `reap` | ring round itself, close to it is safe | heavy | 0.20 |
| `ripple` | small circle, then a wave along the ground | heavy | 0.14 |
| `hop` | leap onto you | leap | 0.16 |
| `bounds` | two short leaps | leap | 0.18 |
| `dive` | dash along a line | leap | 0.16 |
| `ram` | wide dash after a long wait | leap | 0.20 |
| `ricochet` | dash, and back again | leap | 0.13 |
| `spit` | one shot | spell | 0.14 |
| `burst` | fan of three | spell | 0.12 |
| `burr` | shots all round | spell | 0.14 |
| `stream` | shots one after the other, sweeping | spell | 0.10 |
| `venom` | two shots, poison | spell | 0.16 |
| `cinder` | shot that burns | spell | 0.17 |
| `dust` | shots that slow | spell | 0.09 |
| `breath` | long narrow wedge that burns | spell | 0.17 |
| `spores` | circle round itself, poison | spell | 0.16 |
| `glob` | circle under you, slows | spell | 0.12 |
| `fork` | two lines, then one between them | spell | 0.14 |
| `sap` | circle under you, weakens | spell | 0.13 |
| `patter` | three small circles under you | spell | 0.16 |

`hp` 0.6 falls at once, 1 usual, 1.8 a wall. `speed` 1.5 crawls, 3 walks, 5 runs; a hero walks at 5.3. Slow ones need something that reaches far. Two enemies of a floor should want different answers: one quick and close, one slow or far.

## Before it is done
- [ ] Someone who only sees the rest pose says its name, or nearly
- [ ] Its outline is unlike everything `foes-check.mjs` compares it with, and unlike the other enemies of its floor
- [ ] Front, back, wind-up, blow, spell and death looked at on its own floor, and in a fight; nothing floats, sinks or pokes through
- [ ] In the row "just after" of the fight you still see what kind of blow it was
- [ ] `foes-check.mjs` has no PROBLEM left, and every LOOK was looked at
- [ ] Name in plain English, first word capital only; `npm test -w shared` is green

## Taking the stand-ins away
While floors are being built, missing bosses and lesser enemies are filled in with old bodies. When `foes-check.mjs all` lists no floor as open:
1. Delete `standins.js` here and `shared/src/foes/old.js`.
2. Remove the lines marked `STAND-IN` in `index.js` here and in `shared/src/foes.js`: `fetchFloor` then throws when a builder is missing, `loadFoe` is `loadFloor(ENEMIES[id].floorId)`, `minionsOf` returns the floor's own.
3. `npm test -w shared`: without `standins.js` it accepts no open floor and no missing body.
4. Delete the bodies in `../monsters/` that no `f<floor>.js` imports any more, and the looks in `keep.js` that nobody uses.
