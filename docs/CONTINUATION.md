# The Ascension · 28 December 2026

Run `npm run dev` from `D:\projects\RPG SOL`. The game opens at http://localhost:5180 and the API listens on port 4100. Saving a file under `server/src` or `shared/src` during development restarts the server and ends active fights.

## Spell ranks and sockets

- In Hero → Skills, a learned spell with a cast time offers a rank selector from rank 2 onward. Max follows the highest learned rank. Choosing a lower rank uses its own damage, area, buffs, milestones and preparation time. The server snapshots these choices at the start of a run. Saved key sets include selected ranks.
- Twin Shot spends 12 mana per pair before discounts and repeats at attack speed. From rank 5, a paid hit restores 5 mana at most once every 2 seconds. The two arrows, piercing hits and free answers cannot multiply the refund. The HUD shows the paid cost while holding the key.
- Fire Bolt keeps the saved key `fireball` for native and borrowed skills. The lead projectile locks onto the first enemy it hits. The volley deals its listed total across one hit per equipped rank and applies burn once. Its base cast scales from 0.4 to 3 seconds. Rank 10 Starfall, Blizzard and Cataclysm take 4, 4.5 and 5 seconds. Warrior’s only native charge is Skysplitter at 0.4 to 0.9 seconds.
- Every 15 total DEX reduces preparation by 10%, capped at 75%. Gear and cards reduce the remaining time by up to 40%. With Swift included, a normal cast takes at least one sixth of its base time. A Stormcaller with 99 trained DEX and 14 job DEX, two 6% cast-time gear bonuses and two Last Lantern cards (8% each) takes 0.54 seconds for rank 10 Fire Bolt or Cloudburst and 0.90 for Cataclysm. Impact delay, shot travel, channel intervals and cooldown are separate. The last rank of charged Archer shots and advanced casts shortens recovery after release.
- Cloudburst casts in 0.16 seconds at rank 1 and 3 seconds at rank 10 before bonuses. Interrupting the cast prevents both the rain and the lightning. Once released, rain lasts 3 seconds at ranks 1–9 or 2 seconds at rank 10, then the lightning strikes.
- Loot & odds → Monster cards lists personal chances per kill. The floor results put card drops in Loot alongside gear. See the [fixed catalog](monster-card-effects.html) for all 301 monsters.
- The Forge keeps the selected item and its cards in view when switching between Enhance and Sockets. Filter by Equipped or Bag. Choose a loose card by name or portrait to see its effect before insertion.
- Equipped cards show their monster art on gear. Select an installed portrait in the Forge or equipment details for the enlarged card, source floor and combined effect. Weapon pictures show all three positions. A plus is empty and a gold padlock marks a locked slot.
- Talk to Brannoc at the Forge and choose Card sockets, or switch from Enhance to Sockets. Select a weapon and choose Add socket to see the cost. Each purchase opens one socket permanently, up to three. Choose a card lists loose copies for the selected gear. Insertion is free and removal requires confirmation. A weapon holds at most two copies of the same card. You can also open a socket from Hero → Equipment or Hero → Cards.

## Playable systems

- The town, parties, forge, market and Still use the same saved characters and items as before. The bag keeps overflow drops and requires a free space before the next fight. The market uses Gold.
- All 100 floors have dedicated enemy models and attack sets. The 650 regular items and 100 relics have individual painted pictures. Existing equipment IDs still work.
- Labyrinth layouts are shared by floor and UTC day. The server determines movement, party gates, room signs, jar finds and eligibility for a stair retry. A player can move manually or follow a selected route.
- The hero page includes stat allocation, job levels, twelve superior jobs, specialization choices, borrowed skills and saved key layouts. Old heroes keep their learned skills and earned points. A binding on eligible gear is derived at equip time. No item conversion is required.

## Checks and recovery

Run `npm test` for the shared, client and server suites and `npm run build` to build the production client. The labyrinth tests cover movement and room transitions on all floors. The browser checks used separate test accounts and an isolated database. The floor 9 victory used a boosted mage to check the complete route and reward flow. Those tests do not establish balance for every class and party composition.

The working folder uses the local Git branch `main`. The source before the completion pass is also in `D:\projects\RPG SOL Recovery 20261227\before-completion.zip`. The same folder holds the integration repository, the earlier recovery archive and historical design prototypes. The game runs independently of those files.

The private exports before each update are in `server/.data/backup-2026-12-27-before-resume` and `server/.data/backup-2026-12-27-before-completion`. Each contains MongoDB Extended JSON files including account data. Keep them private. The live embedded database is in `server/.data/mongo`.
