# The Ascension recovery • 27 December 2026

The working project is in `D:\projects\RPG SOL`. Run `npm run dev` from there to start the game at http://localhost:5180. The server uses port 4100. Saving a server or shared source file restarts it and ends active fights.

## Playable changes

- Every fight keeps every drop. The bag can temporarily exceed 80 items. The next fight requires at least one free space for each party member. Gear on the market still counts.
- Heroes keep their chosen keys. Attack timing, input buffering and recovery after a server stall work together. Red warnings stay red and gold warnings stay gold.
- Floors 1–50 have 151 enemy models. Enemies enter from the far side. Skills grow with level, elemental effects combine, and assassins can hide and ambush.
- The plaza points the player to the next action. The Still sells draughts. The market trades player goods for Gold. The forge shows the odds of enhancement and the risk of cracking or breaking after +4.
- Floors 1–17 have their full loot sets and painted icons. All 100 bosses have relics. Existing inventory records retain their identifiers. No saved-item conversion was run.

## Remaining work

1. Continue the floor-specific loot at Banner Field on floor 18. The recovered catalog has 373 unnamed entries. `openPlaces()` in `shared/src/loot/index.js` lists them. The game uses nearby regional items for now. Check the art instructions in `client/art/README.md` for recipes and the in-hand weapon models. Later floors also need painted icons for some named items and relics.
2. Continue the bestiary at floor 51. `OPEN_FLOORS` in `shared/src/foes.js` lists 49 floors that use some previous enemies. Check existing models before adding a new one. A few later floors already have custom work. See `client/src/three/foes/README.md`.
3. The separate designs for base and job levels, superior jobs, borrowed skills, skill-changing equipment and labyrinth floors include prototypes. They still need integration, player-facing controls and save compatibility checks. Gold is the only market currency. The isolated payment experiment remains outside the game.

## Verification and recovery

`npm test` covers the client, shared rules and server. At recovery 658 tests passed and one shared test marked TODO tracks the incomplete loot catalog. `npm run build` builds the client. Browser checks used a separate database and included the floor 9 boss, rewards, custom hotkeys, the phone floor picker, skills, party, forge, Still and market. The floor 9 check used a boosted test mage and measured functionality only.

The companion folder `D:\projects\RPG SOL Recovery 20261227` holds the pre-update source in `before-resume.zip`, the integration repository in `game`, and original design material in `designs-and-prototypes.zip`. The archive includes historical tools with temporary paths and ports. The current game runs independently of them. The original project had no Git metadata. The integration repository keeps the original state on `recovered-original`, the recovered work on separate branches and the merged version on `resume`.

The private pre-update database snapshot is under `server/.data/backup-2026-12-27-before-resume`. It contains one MongoDB Extended JSON file per collection, including account data. Keep it private. It is a logical export, separate from the embedded database files in `server/.data/mongo`.
