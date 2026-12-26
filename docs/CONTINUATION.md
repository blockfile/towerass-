# The Ascension · 27 December 2026

Run `npm run dev` from `D:\projects\RPG SOL`. The game opens at http://localhost:5180 and the API listens on port 4100. Saving a file under `server/src` or `shared/src` during development restarts the server and ends active fights.

## Playable systems

- The town, parties, forge, market and Still use the same saved characters and items as before. The bag keeps overflow drops and requires a free space before the next fight. The market uses Gold.
- All 100 floors have dedicated enemy models and attack sets. The 600 regular items and 100 relics have individual painted pictures. Existing equipment IDs still work.
- Labyrinth layouts are shared by floor and UTC day. The server determines movement, party gates, room signs, jar finds and eligibility for a stair retry. A player can move manually or follow a selected route.
- The hero page includes stat allocation, job levels, ten superior jobs, specialization choices, borrowed skills and saved key layouts. Old heroes keep their learned skills and earned points. A binding on eligible gear is derived at equip time. No item conversion is required.

## Checks and recovery

Run `npm test` for the shared, client and server suites and `npm run build` to build the production client. The labyrinth tests cover movement and room transitions on all floors. The browser checks used separate test accounts and an isolated database. The floor 9 victory used a boosted mage to check the complete route and reward flow. Those tests do not establish balance for every class and party composition.

The working folder uses the local Git branch `main`. The source before the completion pass is also in `D:\projects\RPG SOL Recovery 20261227\before-completion.zip`. The same folder holds the integration repository, the earlier recovery archive and historical design prototypes. The game runs independently of those files.

The private exports before each update are in `server/.data/backup-2026-12-27-before-resume` and `server/.data/backup-2026-12-27-before-completion`. Each contains MongoDB Extended JSON files including account data. Keep them private. The live embedded database is in `server/.data/mongo`.
