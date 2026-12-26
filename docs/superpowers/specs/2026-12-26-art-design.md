# Pictures for equipment and skills

The owner asked: "also add icons and images on equipments, skills, just generate it". Every item and every skill gets its own picture, and so do parrying and dodging, generated from the game's own 3D parts and finished to look painted. No outside pictures, no fonts, no licences.

## What is made
| Set | Count | Form |
|---|---|---|
| Equipment | 108: every template in `shared/src/items.js` (8 regions x 12 kinds, 12 relics) | One object on a transparent ground. It must look like its name: "Diver's bell" is a diving bell for a head, "Marrow ring" is bone, "Boots facing back" face back |
| Things | gold, 3 materials, 2 potions | Same as equipment |
| Skills | 75: every skill in `shared/src/skills.js` | Full square scene with its own ground, no frame inside the picture |

## Look
- **One hand made all of it.** Faceted forms as in the game, then a painterly finish: visible strokes, soft edges inside, a crisp outer silhouette, warm key light from the upper left, cool verdigris or violet rim from the lower right, deep plum shadows, never black, never grey.
- **Readable first.** Each picture must be recognised at 44 px. One subject, 75 to 90 percent of the frame, on the diagonal where it is long; big shapes, three clear values, one accent of light. No tiny parts, no text, no numbers.
- **Equipment** shows region by material (see `METAL`, `GEM` in `three/gear.js`; what heroes wear in `three/humanoid.js` is the starting point, pictures may be richer than the model but must be recognisable as the same thing). The other way round for weapons: heroes hold the shapes of the paintings, in `three/weapons.js`, so whoever repaints a weapon changes its model too. Rarity is not in the picture: the tile behind it shows it.
- **Skills** show the act, not the hero posing: a hand, a blade, a shield, a chain, a wound of light, a bell, a choir of notes. The colour of the ground belongs to the path (`SKILL_COLOR` in `icons.jsx`), so one path is a family and the two paths of a class are told apart from across the room. Neighbours differ in silhouette and in direction. Passive skills are quieter: a still object, dimmer ground, no motion.
- Nothing gory, nothing sexualised.

## Files (in `client/`)
| Path | What |
|---|---|
| `art/studio.html`, `art/studio.js` | The stage: camera that frames an object by its real outline, light, painterly pass, sheet view of many pictures at 256, 88 and 44 px on the game's panel colour |
| `art/items/<region>.js` and others, `art/skills/<class>.js` | One small function per picture: `(stage) => Object3D` or a scene |
| `art/make.mjs` | `npm run art -w client [-- filter]`: starts Vite, opens the installed Chrome or Edge without a window, writes the pictures. No new packages |
| `src/art/items/<templateId>.webp`, `src/art/things/<id>.webp`, `src/art/skills/<skillId>.webp` | The result, 256 x 256. Equipment at most 16 KB, skills at most 20 KB, all together at most 3.2 MB |
| `src/art/index.js` | `itemArt(templateId)`, `thingArt(id)`, `skillArt(id)`: address or undefined. The files are found by Vite, so each gets a lasting name and loads only when shown |

`client/art/` is not part of the built game.

## In the game
- `ItemIcon`, `SkillIcon`, `MaterialIcon`, `PotionIcon`, `GoldIcon` keep their names and props. They show the picture when there is one and there is room for it (about 30 px and up), and the drawn symbol otherwise. Empty equipment slots keep the symbol.
- Tiles behind equipment carry the rarity: a colour ground that grows richer from common to legendary (light behind the object from epic up). Colour is never the only sign: the name of the rarity stays in the text.
- Skills: the picture fills its tile. Locked ones are drained of colour and dim, passives keep the eight-sided shape, the fight's cooldown and "not enough mana" states stay as clear as they are now.
- The selected item and the selected skill are shown large.
- Every `<img>` has its size fixed (nothing jumps), `alt=""` where the name stands next to it, `draggable={false}`, lazy loading outside the fight. The six skills of a hero are loaded before the fight starts.
