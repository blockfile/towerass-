# Painting pictures

`npm run art -w client -- fr. 7 11-17 fireball skills/mage [--sheet a.png] [--tiles b.png] [--hands c.png] [--dry]` paints everything whose id or file begins with a word and all loot of a floor, saves it to `src/art` and lists what is missing. Live view: `/art/studio.html?filter=fr.` on the dev server. Contract: `docs/superpowers/specs/2026-12-26-art-design.md`.

## Equipment rarities

The original `src/art/items` pictures represent Common gear. Run `npm run art -w client -- --variants all` to rebuild the other four rarities in `public/gear`. Substitute `weapons` or `equipment` for `all` to paint weapons or non-weapons separately. For a preview of one staff, use `npm run art -w client -- --variants weapons f1.staff --dry --columns 4 --sheet staff.png`.

The painter and the equipped weapon share `src/three/forge/variants.js`. Other slots use `art/variants.js`. Each recipe picks parts and materials from the floor, slot and rarity. Keep every variant within the same 16 KiB limit and check the full set with `node --test client/test/loot-art.test.js`.

## Adding one
Loot is made from recipes, see below. The rest, and the first set of each region:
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

## Loot from the library
Everything but the first set of each region is a **recipe**: a function `({ rand }) => bits`. Files, one per floor, the number is the floor in `shared/src/loot`:
- weapons in `src/three/forge/floors/f7.js`: the picture and the weapon in the hand come from the same recipe, the game loads the file when somebody carries one;
- everything else and the relic of the boss in `art/loot/f7.js`: only the painter reads it.

```js
export default {
  // One sentence: what it was before somebody carried it.
  'f7.sword': () => [
    sword({ blade: BLADE.saw({ of: S.rust, teeth: 5 }), guard: GUARD.ring({ of: S.iron }), grip: GRIP.rag({ of: S.red }), pommel: POMMEL.hook() }),
    at(CHARM.key({ of: S.brass }), { p: [0.2, 0.3, 0.1], r: [0, 0, 20], s: 0.4 }),   // CHARM only in art/loot
    look({ lean: -45, roll: 26 }),
  ],
  'f7.daggers': () => pair(KNIFE.fang(), KNIFE.sai(), { pose: 'fan' }),
};
```

**Look things up** with `npm run -s parts -w client -- HELM CREST bits`: every part and shape in one line with what it takes. The files themselves have lines too long to read. `npm run -s parts -w client -- --used HELM` lists which pieces already use a part: several people build at once, so look before you choose, and take what is missing there.

**Bits** (`forge/bits.js`): `bit(shape, S.steel, { p, r, s, vary, tag })`, rotation in degrees. Lists nest. Whole lists: `at bend twist wave swell lean warp rough snap notch cut under dip speckle mirror both around clock`. Small things: `links beads cord rope studs`; `rope(way, 0.05, [S.red, S.linen])` is plaited in two colours. Only in the picture: `fine(() => ...)`, `fx('flame', args)`, `lampAt`. Light: `bit(shape, glow('#ffb43a'))`. A weapon has tags: `edge` what cuts, `orb` the light of a staff, `trim` shows the rarity (the library sets them).
**Stuffs** (`forge/stuff.js`): `S.verdigris`, `dyed(S.oak, dark, light)`, `finish(S.steel, { rough: 0.7 })`.
**In the hand** (weapons only): +X points at the face of whoever carries it, so what sticks out to one side belongs at -X (`mirror`). A staff ends at about y = 1.3, or its tip leaves the hero page: wrap a tall head in `at([...], { s: isPicture() ? 1 : 0.86 })`. `isPicture() ? a : b` where the picture needs something else: more length, water that stays level while the pole leans. A shaft of your own is `LONG()` long and `R(0.075)` thick (`staffs.js`), a lute's body of your own needs `{ joint: { top, bridge } }` among its bits. The light of an epic edge follows the metal tagged `edge`, not the air between tines.
**Poses** (`forged.js`): daggers `cross fan hang meet side turned behind level upright`, boots `stand step back heels tossed hung`, gloves `spread crossed laid opposed`, or two places of your own. Single things: `look({ turn: [x, y, z] })`, long ones `look({ lean, roll, tilt })`.

### Parts
See them: `npm run art -w client -- parts/BLADE parts/GUARD --dry --sheet blades.png --columns 8 --size 170`. Each has a sentence above it that says what it is.
- `blades.js` BLADE arming broad leaf saber falchion cleaver rapier flame slant sickle scimitar great saw square forked broken tusk crystal twin hook hollow. GUARD bar flared horns drooped basket disc knuckle wings scroll shells tines spiked ring collar crown leaves. GRIP cord turned plain twisted stacked rag long. POMMEL ball wheel ring spike stone fishtail bud lobes hook tassel bell chain. KNIFE stiletto kris claw punch reaper sai kunai chopper shear fang shard breaker double wheel hooked trowel. Your own outline: `plated`, `forged`.
- `staffs.js` HEAD crook claw crescent lantern fork crystals rings serpent wings trident bell horns sun flower hourglass brazier wheel plume banner key scales mushroom skull knob. SHAFT straight gnarled twisted jointed square spine wound climbed faceted. `orb` for the light.
- `maces.js` MACE star flanged hammer beaked gavel club bell censer facet fist anvil skull bud gear crystal drum flail totem urchin. HANDLE cord wood branch iron bone rope gold.
- `lutes.js` BODY pear round leaf waist shard kite box boat heart disc horned shell lyre harp. NECK plain branch bound bone. PEGBOX bent scroll paddle fork spear beak leafy hoop. Any outline: `hollowed`.
- `parts/helmets.js` HELM dome kettle great barbute hood circlet pointed skull turban mask flaps morion nasal sallet cage bucket. CREST plume brush comb horns ramhorns antlers wings spikes crystals feather halo fin ears points. VISOR grille goggles beak wedge veil porthole.
- `parts/armor.js` TORSO plate mail scales bands jerkin quilt coat robe cloak barrel ribs wound plumed shaggy carapace. SLEEVE short long bell torn mail lames. SHOULDER cap layered spiked fur leaves crystals epaulette puffed. COLLAR gorget fur ruff scarf high chain. SKIRT belt tassets tails fringe rope. FIGURE broad stout wasp bell slim short, laid round all of it. HEM points swallow torn aslant, with `under`. To lay your own on the body: `onBody`, `laid`, `wrapped`.
- `parts/gloves.js` GLOVE gauntlet mitten claws wraps evening knuckles scaled fingerless stone hook pincer muff wicker bones. GESTURE open easy fist grip claw point horns blessing beckon. CUFF flared folded fur strapped bracer spiked rolled chain trumpet roped. `palm` and `onBones` for your own.
- `parts/boots.js` BOOT riding laced sandal greave clog curled fur bucket rags hoof heeled taloned stocking sabaton block roots. SOLE flat heel thick hobnails blade crampon hoop wheels. SPUR star wings bells leaves toecap wound shield laces. `skin` for your own.
- `parts/rings.js` BAND round flat twisted chain split double thorn bone beads snake gear coil cornered vine stones peaked. SETTING claw signet cup oval stepped three crown bloom grown box held globe crossed bare. PLATE outlines for signets.
- `parts/necklaces.js` LINE v loop swag slung heart straight heap. CHAIN links cord rope pearls graded plates teeth vine ribbon torque own. PENDANT locket medal wired fringe crescent tassel; `hang(CHARM.bell())`.
- `parts/charms.js` CHARM, small things for chains, rings, belts, helmets: drop jewel heart star moon sun eye skull tooth bell key lock coin feather shell spiral leaf acorn flower mushroom anchor hourglass lantern book die crown tower fish wheel vial lens cluster shards snowflake cage beetle candle hand mask egg stone.

### What makes two pieces different
- **The outline**, nothing else. A new colour, stone or size is the same piece. Name the thing it was before (a door bar, a kettle, a bath plug) and build that; the slot comes second.
- One idea per piece that no other piece of the slot has, and it touches the outline: a handle, a drip, a lamp on a wire, a roll across the shoulders.
- Use at most two parts as they come. Bend, break, cut, stretch one of them; add one thing modelled by hand. Never pair the same two parts twice in a slot.
- Vary what is not the thing itself: the way a chain takes, the gesture of a hand, the pose of a pair, the lean of a weapon, one boot lying down.
- What has a face or a body is named at once at 44 px, a device seldom: the sounding pole was a disc on a stick until a frog sat on it. Use it once in a while, and never the same animal twice in a slot.
- The thing stays what its slot says: a ring keeps its hole open and carries the idea on top (`b.cisternHeart`), a lute keeps its neck.
- Two pieces with the same basic shape in one region (two box lutes) get another head and lean the other way.
- A family of five shares a stuff and a story. The five heads must still be five shapes.
- The composition counts as much as the parts: a globe on a ring, a stone in claws, a thing on a V of chain exist once each. Look at the wall (below) before you choose.
- Light and dark inside: what sits behind glass or in slime takes its colour and is lost. Let it look out instead (`b.cisternHeart`).
- Two things on one floor share their stuff, not their emblem.
- Artifacts, relics and every name that is an object ("Letterbox with strings"): no standard part for the main shape.
- Dark iron and black leather sink into the panel: give them one light or coloured large part.

### Making a batch
Paint a whole floor in one run: with eight painters at once a run takes one to three minutes, however little it paints. Saving a file under `shared/src` restarts the server and ends running fights, so write all names of your floors in one go.

First the wall, every picture there is of the kinds your floor has: `node <scratchpad>/g/loot-check.mjs 7 --wall wall.png`. One sentence for each piece: what it was, and which one thing changes its outline. Write all pieces of a floor at once, then `npm run art -w client -- 7 --sheet f7.png --hands f7-hands.png --columns 6` (`--dry` while you try, `7-9` for a band). Look at all of them, correct, paint once more. Two rounds, three for a relic; if one resists for longer, its idea is wrong: take another (`en2.mace` became good when the ring moved from beside the hound into its teeth). At the end look at the wall again, and into the game: `g/fill.mjs 7 <folder>` makes heroes with these pieces, `g/tour.mjs <folder> mage bard` takes pictures of the town, the bag, a card and the forge.
- [ ] The name covered up: would a stranger say it? As a white shape at 44 px: is it still that thing?
- [ ] Unlike its neighbours on the floor and everything in its slot: the likeness check lists nothing
- [ ] Nothing floats, nothing is cut at the edge, every weapon sits in the hand and is held where a hand would hold it
- [ ] On the hands sheet (all epic) the light runs along metal, and nothing covers the hero's face
- [ ] At most 900 triangles in the hand: nails, stitches and writing in `fine`
- [ ] The picture is saved (no `--dry`) and at most 16 KB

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
