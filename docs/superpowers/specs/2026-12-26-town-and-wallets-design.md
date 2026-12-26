# Lastlight (the town), a better floor list, and wallets

Requested 2026-12-26, on top of the [core game](2026-12-26-core-game-design.md):
1. Polish the floor list on the Tower page.
2. A map you land on, "with park, buildings", where you see the Tower, meet other online players first, and enter the Tower by walking through it. (First asked for as isometric; the user then dropped that: a normal 3D town.)
3. Connect a wallet: Solana, and Robinhood.

## Decisions

| Topic | Decision |
|---|---|
| Where you land | Signing in, creating a hero, and opening the site while signed in all lead to `/town`. Visitors still get the landing page, which now shows the same town at the Tower's foot. |
| The town | "Lastlight": one real-scale 3D place at the foot of the real 400-unit Tower. Square with a fountain, a park with a pond, five usable buildings, houses. Seen from behind the hero with a free camera, plus a map view from above. |
| Doors | Forge, Market, Climbers' Hall (party), Vault (wallet) and The Long Rest (hero) lead to the existing pages. The Tower is entered by walking through its gate, which opens the floor list. The menu stays, so nobody has to walk (keyboard and screen-reader use, haste). |
| Other players | Walk, chat in speech bubbles, gesture, look at each other's level, power and best floor, invite to a party. 40 heroes see each other; then another copy of the town opens. |
| Townsfolk | Five named characters with a role and a few lines. Always labelled as townsfolk. **No fake players, ever.** |
| Chat safety | 140 characters, slow-down for floods, no links, no wallet addresses, invisible characters removed, mute per player. |
| Real numbers only | How many are online, and which floors are being fought on right now, come from the server. |

## Shared rules: `shared/src/town.js` (done, tested)
Layout, collision, path finding, places, townsfolk, emotes. The Tower is at the origin, its gate faces +Z, the town lies along +Z. Read it before anything else. `TOWN_SOLIDS`, `POND` and other layout data may be extended by the world artist only; its tests must keep passing (`npm test -w shared`).

## Protocol (WebSocket `/ws`, JSON `{ t, ... }`, same socket as parties and fights)

Client to server:
| Message | Meaning |
|---|---|
| `town.enter { from?: placeId }` | Appear in the town: at `from`'s `out` spot, else where this hero last stood (remembered 2 minutes), else near `TOWN_SPAWN` |
| `town.leave { via?: placeId }` | Leave it |
| `town.go { x, z, yaw }` | Where I am now. At most 12 a second, only while something changes |
| `town.say { text }` | Chat, 1 to 140 characters |
| `town.emote { id }` | One of `EMOTE_IDS` |
| `town.invite { characterId }` | Ask someone in the same town into my party; makes one if I have none |
| `party.decline { code }` | Turn an invitation down |

Server to client:
| Message | Meaning |
|---|---|
| `town.state { n, x, z, yaw, heroes: [Hero], counts }` | Answer to `town.enter`. `n` is my own number; `heroes` are the others |
| `town.join { hero }`, `town.left { n, via }` | Someone came or went |
| `town.f { u: [[n, x, z, yaw], ...] }` | Positions of everyone who moved, 10 times a second, only when someone did. Includes me; ignore that row |
| `town.hero { hero }` | Level, gear, party or best floor changed |
| `town.say { n, characterId, name, text }`, `town.emote { n, id }` | Includes my own |
| `town.put { x, z, yaw }` | The server did not accept my position: go here |
| `town.counts { counts }` | Every few seconds, only when changed |
| `party.invite { from: { characterId, name, classId, level }, code, floorId, difficultyId }` | An invitation. Accept with `party.join { code }` |
| `party.invited { name }`, `party.declined { name }` | News for the one who asked |

`Hero = { n, characterId, name, classId, level, power, look, top, party, x, z, yaw }`: `n` is a small number for this visit, `top` the highest floor cleared, `party` true when in one.
`counts = { online, town, climbing: { [floorId]: heroes } }`. Also public at `GET /api/world` (counts only, no names).
Errors use the existing `error { code, message, re }`.

## Client structure

| File | Owner | Job |
|---|---|---|
| `client/src/three/townBuildings.js` | buildings artist | `forge, market, hall, vault, inn, house, stall, ...`: each `(s, opts) => Prop`, front facing +Z, feet at y = 0 |
| `client/src/three/town.js`, `townPark.js`, `tower.js` | world artist | `buildTown({ calm })` returns `{ object, background, fog, sun, update(time, camera, focus), dispose() }`; the ground, square, park, gate, light and sky; the walk-through gate |
| `client/src/town/world.js`, `labels.js`, emotes in `three/humanoid.js` | engine | `class Town`: my hero, others, townsfolk, camera, picking, name tags, speech bubbles, map view |
| `client/src/town/store.js` | done | zustand store shared by engine and screen |
| `client/src/town/TownHud.jsx`, `town.css`, `pages/Town.jsx`, `App.jsx`, `Shell.jsx`, `pages/Landing.jsx` | screen | Chat, player card, people list, prompts, gestures, touch controls, routes |
| `client/src/components/FloorPicker.jsx`, `pages/Tower.jsx` | floor list | The polished floor list |
| `client/src/wallet/*`, `pages/Vault.jsx`, `pages/Enter.jsx` | wallet | See the wallet section |

`class Town` (made by `pages/Town.jsx` as `new Town({ layer, scene, calm, from })`, driven like `Game` in `pages/Fight.jsx`):
`object`-like fields `root`, `input`; `rehearse()`, `rendered(gl)`, `update(dt, time, camera, size)`, `close()`; and for the screen:
`say(text)`, `emote(id)`, `invite(characterId)`, `select(characterId | null)`, `approach(characterId)`, `goTo(placeId)`, `use()`, `map(on)`, `zoom(delta)`, `mute(characterId, on)`, and `onUse(fn)`, called with a place id when the hero goes in.

## Controls
WASD or arrows walk (relative to the view), click or tap the ground to walk there, drag to look around (right button, or one finger), wheel or pinch to zoom, E uses what you stand at, Enter writes in chat, M opens the map, 1 to 5 gesture, Escape closes. Click a hero to see them.
Touch: stick on the left, buttons on the right.

## Look
Same world as before: last light, plum dusk, bone text, ember for the main action, verdigris for support and the Vault, chamfered panels, Grenze Gotisch and Alegreya Sans. The town is warm (lit windows, lanterns, forge glow) against a cool park (pond, willows, fireflies). Each building has a silhouette and a colour you can name from across the square. The Tower always looms; on arrival the camera comes down along it to the hero, once per visit to the site, skippable, and not at all with reduced motion.
Copy: plain words, sentence case, buttons say what happens. No all-caps labels, no middle dots or arrows as decoration.

## Quality bar
- 60 frames a second on this PC with 40 heroes in view, no frame over 50 ms after loading. The static town plus Tower: at most 70 draw calls in view from the square. Only the nearest few heroes cast real shadows.
- Ready within 3 seconds in development on this PC.
- Usable at 390 x 844, with a keyboard, and with reduced motion. Text contrast at least 4.5 to 1. Everything the town offers is also reachable from the menu.
- Server: every message validated, rate limited and tested. A client cannot teleport, walk through walls, speak as someone else, or learn anything about heroes it cannot see.
