# Painting pictures

`npm run art -w client -- fr. fireball skills/mage [--sheet a.png] [--tiles b.png] [--dry]` paints everything whose id or file begins with a word, saves it to `src/art` and lists what is missing. Live view: `/art/studio.html?filter=fr.` on the dev server. Contract: `docs/superpowers/specs/2026-12-26-art-design.md`.

## Adding one
1. `items/<region>.js`, `items/relics.js`, `things/things.js`, `skills/<class>.js`, or `skills/moves.js` for parrying and dodging: `export default { 'fr.ring': (s) => object }`. The id must exist in the game.
2. `solid([part(shape, colour, { p, r, s, tip, vary, ao })], steel())` is one object of one material; join with `group`, place with `put(o, { p, r, s })`, lay long things on the `diagonal`. Rotation is in degrees in `put`, in radians in `part`.
3. **Equipment** is returned; it measures and frames itself (`s.look({ fill })`). **Skills** compose a square: x and y from -1 to 1, +z to the viewer, first `s.ground({ at, streak, angle, rays })`, then `s.add(...)`.
4. Random numbers only from `s.rand`. Take region colours from `METAL`, `DARK`, `GEM` in `three/gear.js`.

## Composition
- One symbol, at most three large shapes, one accent of light. Name what a stranger sees at 44 px; if that is not the thing, start over.
- Exaggerate: a blade is a quarter as wide as long, the head of a long thing takes half its length, a chain is two or three links.
- Skills: keep the corners empty (tiles cut them, passives a lot) and nothing important below y = -0.4 (key label). Passives: a still object, no motion.
- Lines of light need `wide` 0.045 or more.

## Light and values
- The key comes from the upper left. Turn the largest face to it: the lute was brown mud with `roll: 34` and honey with `-32`.
- Give every large part `tip`: a dark colour below, a light one above. Local colours darker and purer than you think; the light bleaches them.
- Dark next to light: cords on bone, a brown ring round the lit window, red cloth under linen. The darkest tenth of an item should lie near 50 to 80 of 255.
- A blade or a face that turns away gets its own purer colour (`en.sword`: blued steel), or it sinks into the panel.
- `s.lamp(at, colour, power)` next to everything that shines. Lower `keyPower` to about 2 when that light should lead.

## Tried and dropped
- Slash plus ring over a symbol: a no-entry sign. Two halves far apart: no longer a skull. Part things by a crack.
- Diamonds floating everywhere: stock effect. `sparks` only where something bursts.
- Second subject (sword and flag and note and staff): none is read. Loose ends that stick out: they shrink the main shape.
- Bare boxes for hands, boots, guards: cheap. Use `loft`, `slab` with a bevel, `hand`.
- Thin crossed guards, tufts, hanging threads: noise at 44 px. A light effect on a pale ground: invisible.

## Shapes (`kit.js`)
`blade` rows of [y, left, right]. `lathe` bells, jars, rings. `slab` flat outline with a cut edge. `tube` horns, roots, bands. `loft` skin over outlines, `oval` one such outline. `sheet` cloth, moss, flags. `bowl` hollow back of a lute. `strap` cuff, bandage, belt. `wrap` cord on a grip. `chain`, `gem`, `glint`. `paving` broken ground; tip it up by 34 degrees and put light under it. `hand` with `curl`, `thumb`, `fat`; turn it by 180 for the back, `bones` tells where to put rings and plates. `mirrored` the other one of a pair. `cut` splits parts along a plane.

## Surfaces
`steel` cold, brushed. `gold` also brass and copper. `bone` warm, waxy. `bark` deep grooves. `wood` fine grain. `stone` dull, chipped. `leather` soft shine. `cloth` flat, woven. `fur` long strokes. `moss` crumbly, lit through. `coral` porous. `ice` dark heart, bright edges: colour it by distance from the middle (`fr.daggers`). `jewel` lit from within. `glass` clear; put something bright inside. `skin` warm; redden it under green light.

## Light effects (`light.js`)
`slash` path of a blade. `band` threads, trails, sound; `wide` may be a function. `flame` a tongue of fire: dark ones behind, hot ones in front. `burst` impact. `ring` halo, wave. `star` blessing. `halo` haze, sparingly. `sparks` streaks of three sizes. `bolt` lightning. `lit` any shape in burning colour; last argument 0 keeps the colour pure (lamps, panes).

## Before it is done
- [ ] Read at 44 px on a tile, and at 256 px nothing looks broken, floating or cut off by accident
- [ ] Looks like its name, and unlike its neighbours in outline and direction
- [ ] Three clear values, one accent; equipment also holds on all five rarities (`--tiles`)
- [ ] No "too big" or other error from the tool; nothing of yours on the missing list
