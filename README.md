# The Ascension

A browser RPG about one tower with 100 floors and 100 bosses. Fights happen in real time and are won by reacting well. Lower floors are made for one hero; higher floors are made for a party of up to five.

## Run it

You need Node.js 22.12 or newer.

```
npm install
npm run dev
```

Open http://localhost:5180. The first start downloads an embedded MongoDB; its data is kept in `server/.data`.

To play a party on one computer, sign in with a second account in a private window or another browser.

## How a fight works

- A shape on the floor shows where a blow will land. **Red** can only be avoided. **Gold** can also be parried.
- Wait for the **flash**, then dodge or parry before the blow lands. Pressing before the flash fails.
- The time after the flash shrinks from 0.65 s on floor 1 to 0.33 s on floor 100.
- An answer within 0.27 s of the flash is perfect: it restores some HP and raises your damage by 30% for a few seconds.
- Parries fill the gold Break bar. A broken boss is helpless and takes 50% more damage.
- In a party, a fallen hero can be revived by an ally.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | W A S D or arrow keys | Left thumb |
| Aim | Mouse | Automatic |
| Attack | Left button or J | Large button |
| Parry | Right button, F or K | Crossed blades |
| Dodge | Space or Shift | Arrows |
| Skills | 1 to 4 | Skill buttons |
| Potions | Z and X | Potion buttons |
| Revive | Hold E | Hold the button that appears |

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API and WebSocket on port 4100, client on port 5180 |
| `npm test` | Tests of the rules, the fight engine, the API, parties and rewards |
| `npm run balance` | Simulates players of four skill levels on ten floors and prints how often they win |
| `npm run build`, then `npm start` | Builds the client and serves the whole game from port 4100 |

With the development server running, http://localhost:5180/gallery.html shows any character or boss on its own, for example `gallery.html?kind=warrior`. It is not part of the production build.

## Where things are

| Folder | Contents |
| --- | --- |
| `shared/src` | Every rule and number: floors, bosses, attack patterns, classes, skills, items, prices. Used by both sides. |
| `server/src/game` | The fight engine and loot. No network or database code. |
| `server/src/net` | WebSocket connections, parties and running fights |
| `server/src/services`, `routes`, `models` | Accounts, heroes, shop, forge and rewards |
| `client/src/fight` | The fight on screen: input, prediction, warnings, sound, HUD |
| `client/src/three` | All 3D models, arenas and effects, built in code without model files |
| `client/src/pages`, `components` | The other screens |

The server decides every hit, reward and price. The client shows its own hero at once and reports what was pressed and when. The server accepts those times only within a quarter of a second.

## Put it online

Copy `server/.env.example` to `server/.env` and set at least `NODE_ENV=production`, `JWT_SECRET` and `MONGODB_URI`. The database must be a replica set, for example MongoDB Atlas. Running fights live in the memory of one server process, so run a single instance.

## Not built yet

These parts of the design document come later: the token economy and wallets, the marketplace, seasons, leaderboards and guilds.
