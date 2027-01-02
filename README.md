# The Ascension

[Project documentation](https://docs.tower-ascension.online/) covers the game, development history, combat and progression, the [floor atlas](https://docs.tower-ascension.online/floors/) and playtesting. See [the site build and deployment instructions](handbook/README.md) to update it.

A browser RPG about one tower with 100 floors and 100 bosses. Fights happen in real time and are won by reacting well. Up to eight heroes can climb together. Floors recommend one to five heroes. Larger parties raise enemy HP and boss Break resistance. Each hero beyond five adds 3% enemy attack, up to 9% at eight. Solo and smaller party difficulty is unchanged.

## Run it

You need Node.js 22.22 or newer (24 is what the game is developed with).

```
npm install
npm run dev
```

Open http://localhost:5180. The first start downloads an embedded MongoDB; its data is kept in `server/.data`. Before you change to another version of the game, stop the server and copy that folder. An older version may not start on data that a newer one has used, so going back means the old version together with that copy.

To play a party on one computer, sign in with a second account in a private window or another browser.

## The town and your hero

An account holds up to eight heroes. Choose Warrior, Assassin, Mage, Cleric, Bard, Archer, Necromancer or Monk. Male and Female change appearance only. The Monk uses paired knuckles and Spirit Spheres and can promote to Champion or Ironheart. See the [class reference](https://docs.tower-ascension.online/classes/) for skills, ranks and promotion paths.

On the first arrival in a fresh tab, the camera travels down the Tower, across the bay and into Lastlight’s central square. Press any key or tap to skip. Reduced motion skips the flight automatically. [Replay the arrival](https://docs.tower-ascension.online/town/#arrival) in the handbook. From the fountain, follow the road to the gate or use the map to find a shop.

| Action in town | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | W A S D, arrow keys, or a click on the ground | Left thumb, or a tap on the ground |
| Sprint | Hold Tab | Push the stick past the top of the ring |
| Jump | Space | Tap the jumping figure |
| Look around | Drag | Drag |
| Use what you stand at | E | The button that appears |
| Chat | Enter | Speech bubble |
| Map | M | Map button |
| Gestures | 1 to 5 | Hand |

Select a hero to see who they are, to invite them to a party or to mute them.

Equipment shows separate ATK and M.ATK. Physical hits use ATK and spells use M.ATK. Both can critically hit. Damage over time cannot crit. Healing spells and regeneration use the caster’s healing power (15 + 5 per INT), multiplied by skill rank coefficients and healing bonuses. Attack-based shields use M.ATK for Mages and ATK for other jobs.

Base levels 2–45 grant three stat points each. Levels 46–100 grant six each. Every tenth level from 40 through 100 adds four more, for 490 points at Base 100. Spend them under **Hero → Job & stats**. Job levels 2–69 grant one skill point each and level 70 grants two, for a total of 70. Each first clear of a region guardian adds two more, up to 16 bonus points. At Base 40 and Job 40, choose one of your class’s two superior jobs. The first promotion is free. The job cap is 70.

Under **Hero → Skills**, use the First job and Second job tabs to spend shared points in either tree after promotion. Your starting skills, first promotion skill and first rank in a chosen specialization are free. Each superior job has two mutually exclusive specializations. A passive works as soon as you learn it and never takes a key. If a former active has become a passive, its ranks carry over and its old key is left open in each saved layout. Equip up to eight skills and save up to three key layouts. At job levels 20 and 50 you can borrow a skill from another class for five points. At Job 50 you can choose a specialization once its prerequisite reaches rank 5. In a fight, watch for a lit key to offer a follow-up or a free answer.

### Choosing keys and making room

When you learn a skill, press or select one of the eight keys to put it there. Open **Hero → Skills** to move or swap skills or leave keys empty. Choose **Loadout** for saved key sets, class traits and skill resets. Select **Rank details** on an active skill to compare ranks.

On phones, switch between **Equipped** and **Bag** under Equipment. Under Job & stats, select a stat name to view its effects, or **Job & promotion** to compare superior jobs. On the Tower screen, **Regions** jumps directly to a group of floors.

You can find and sell weapons for any class. Only the matching class can equip a weapon. Compare swords, daggers, staves, maces, lutes, bows, grimoires and knuckles in the [item catalogue](https://docs.tower-ascension.online/items/). Trading gear preserves its stats.

The bag holds 80 unequipped items, including gear you list on the market. A fight can put you over 80. You keep every drop. Sell or equip enough pieces to leave at least one space before the next fight. Each party member needs a free space.

## The level a floor needs

Every floor needs a level, and more on a harder difficulty. Every hero must meet it. Heroes keep their own stats in a party. Enemy levels follow the party average with the floor level as a minimum. In a mixed-level group, enemy HP and attack stay at least as high as they would for the highest-level hero alone. Rewards depend on each hero’s damage and healing.

| Floor | Normal | Hard | Nightmare | Abyssal | Legendary |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | 1 | 1 | 2 | 2 |
| 5 | 5 | 6 | 7 | 8 | 9 |
| 10 | 10 | 12 | 14 | 16 | 18 |
| 20 | 20 | 24 | 28 | 32 | 36 |
| 40 | 40 | 44 | 48 | 52 | 56 |
| 60 | 60 | 64 | 68 | 72 | 76 |
| 80 | 80 | 84 | 88 | 92 | 96 |
| 100 | 100 | 100 | 100 | 100 | 100 |

Whoever clears one floor after the other almost always has the level for the next one. Whoever is a little short is told how much EXP is missing and what a win pays where they are: as a rule, one more is enough. Whoever is far short is told to climb on, and at about which floor the level comes. Anyone may join a party with too low a level, but cannot be ready before they have it or the leader picks another floor.

The market sells only what players bring: gear, materials and draughts. A hero who has cleared floor 1 can put things up for Gold there, straight from the bag or from the loot after a fight, up to 20 at a time. Each stays for 7 days and then comes back. Bought gear needs a hero of the level it is worth, which its card says before you pay. The market keeps 2.5% of the price. The seller is paid at once, online or not, and the sign on the market's door counts the sales they have not seen yet. The Still, next to it, brews the health and mana draughts.

Gear is Common, Uncommon, Rare, Mythical or Legendary. The last two lie only on the floors from 50 up. The page of a floor shows the chance of each in percent for the chosen difficulty, and the server rolls those same numbers.

Only Tower clears create forging materials. New heroes start with none. Each floor drops Ember shards, Echo resin starts on floor 6, and bosses can drop Guardian cores from floor 11. The first clear of each difficulty on every fifth floor also awards cores. Players can trade their supplies on the market. Selling gear to the smith pays Gold only.

At the forge every try up to +4 works. After that a try can fail, and its chances stand beside the button. The first failure sets a piece back one level and leaves a crack for good. A cracked piece can break: it keeps its level and can still be worn or sold, but is never enhanced again.

## The way to the boss

In town and dungeon passages, hold **Tab** to sprint at 1.55× speed and press **Space** to jump. You can sprint while following a route. Jumping keeps the same collision rules as walking. In enemy rooms, Space returns to dodge.

**Party chat** follows your group from the party room into the dungeon. Press **Enter** to type, **Enter** again to send, or **Esc** to close. Only current members receive messages. The current tab keeps the last 60 messages in memory until you leave the party or reload.

Choose **Voice → Join voice** to listen. Choose **Unmute** to enable your microphone over HTTPS or localhost. **Mute mic** releases the microphone. Under **Members**, you can silence another hero's text and voice. Leaving the party, leaving the party and dungeon screens, or disconnecting ends voice. The game server relays live audio over the game connection without recording it.

Teal diamonds on the dungeon map mark optional stops. Use **Go to nearest** or walk there yourself. The gold room and stair controls still take you along the main route. Floors 2–99 change their optional challenge with the daily map at midnight UTC. A run keeps the map it started with.

At a pair of shrines, gather a majority of the active party at one blessing. At linked crystals, split up and hold both at once. Solo heroes can tune them in sequence. Gold and ember bonuses pay out on victory. A weakened boss starts the fight with less HP. Retrying from the stairs skips these bonuses.

The 100 floors use daily layouts that change at midnight UTC. Walk with the movement controls or select a route to follow it. Moving manually cancels automatic walking. A party takes one route together. Once half the online heroes gather at a gate, the others have eight seconds to join before they are brought along.

- A purse gives extra gold and embers. A crown adds an elite enemy for a chance at an extra item and more job EXP. These rewards and the 10% extra gold per jar require a victory.
- A heart raises maximum health and a sword raises attack through the boss fight. On floors with two forks, each sign gives half its normal bonus.
- After a defeat at the boss, the same party can try that floor and difficulty from the stair for 30 minutes. The shortcut carries no route bonuses and closes on victory.

Certain Mythical and Legendary pieces on floors 50–100 change an existing control when equipped. For example, the floor 50 boss can drop **Wings of the vacant heaven**, which lets you teleport with Space or the Dodge button. Read the item card for its tradeoff. For two powers on the same control, rarity wins, then item level, then enhancement.

## Combat stats and the HUD

Under **Hero → Job & stats**, preview the values before spending any points. A skill shows which stats it uses. Single-stat attacks gain 0.6% per point. Hybrids gain 0.4% per point in each listed stat.

| Stat | Combat benefit |
| --- | --- |
| STR | Melee damage, HP and Break damage |
| VIT | +0.4% max HP and +1 defense per rank. The HP bonus adds to STR’s HP bonus. |
| INT | Spell damage, mana, healing power and some shields |
| DEX | Physical ranged damage, 0.1% shorter cooldowns per point, 0.2% faster cast preparation per point up to 20% less time, and longer chain windows |
| AGI | Faster basic attacks, movement and dodge recharge. Each point adds 0.1 percentage point of automatic evasion against non-boss hits, up to 10% |
| LUK | Critical chance and damage, plus up to 30 ms more time for a manual Perfect Dodge |

Pick a promotion under **Job & stats** to preview its outfit with your equipped gear. Bulwark training and Holdfast job bonuses favor VIT and DEX. STR still improves the Warrior’s normal melee attacks.

When you have support skills equipped, click or tap a teammate’s health bar to select them. A green ring marks your choice. **Self** selects your hero. **Aim** or clicking the selected teammate again clears your selection. In a party, direct heals, shields and buffs require a selection or a pointer aimed at a hero. A missed aim spends no mana and starts no cooldown. When alone you target yourself automatically if the spell allows it. Songs and fields still affect everyone inside.

Open the character menu in town to adjust **Music** and **Effects** separately. The speaker in combat toggles both. Audio starts after your first input.

In **Settings → Display**, choose 30, 60, 90 or 120 FPS or No cap. In combat, open the speedometer to change the limit or see FPS and ping. Phones start with a compact HUD. Tap the three dots to expand it. See [controls and graphics](https://docs.tower-ascension.online/controls/#performance).

In combat you recover 0.6% of maximum mana per second, or 0.8% as a Mage, before bonuses. A successful basic attack restores up to one second of mana from hits. Rapid hits divide that amount over time. Weave attacks between spells to conserve mana, or use a mana draught for 60% of your maximum mana. The Still also sells a Full MP draught for five times the regular mana price. It restores 100% and shares a six-second cooldown with regular mana draughts. Health draughts have an independent six-second cooldown.

A cast bar shows the time left until a spell releases. Dodge before release to cancel and recover the mana and cooldown. The server must receive the dodge before the spell launches, so allow extra time on a slow connection. A falling spell can still land after release.

## How a fight works

- A shape on the floor shows where a blow will land. **Red** can only be avoided. **Gold** can also be parried.
- Wait for the **flash**, then dodge or parry before the blow lands. Pressing before the flash fails.
- The time after the flash shrinks from 0.65 s on floor 1 to 0.33 s on floor 100.
- A Perfect Dodge or parry restores some HP and raises your damage by 30% for a few seconds. The base window is 270 ms after a flash or 160 ms from dodging through a shot or ring. Passive evasion grants no Perfect Dodge rewards.
- Parries fill the gold Break bar. A broken boss is helpless and takes 50% more damage.
- During combat, a party member needs a resurrection skill to bring back a fallen hero. The Last Usher weapon card grants rank 1 Call back to any class when assigned to a skill slot. Pay is for those who take part: whoever only stands by gets nothing.
- Skills leave **effects** on enemies: frozen, wet, shocked, burning and more. The signs above an enemy, or under a boss's name, show which and for how many seconds.
- Gold **CRIT** marks a critical hit. A lavender **Echo** shows copied damage. Plain numbers show regular hits.

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | W A S D or arrow keys | Left thumb |
| Sprint while exploring | Hold Tab | Drag up past the ring until it turns teal |
| Jump while exploring | Space | Tap the round jump icon |
| Select a support target | Click a party row | Tap a party row |
| Aim | Mouse | Automatic |
| Attack | Left button or J | Large button |
| Parry | Right button, F or K | Crossed blades |
| Dodge | Space or Shift | Arrows |
| Skills | 1 to 4, Q, R, C and V | Skill buttons |
| Potions | Z for health, X for mana, G for full MP | Potion buttons |
| Resurrection | Target a fallen ally and cast a resurrection skill | Tap the fallen ally’s party row, then the skill |

## Wallets

A player can connect one Solana wallet (Phantom, Solflare and others) and one Ethereum-type wallet (MetaMask, Robinhood Wallet and others), sign in with either, or start an account with one. The Vault in town is where they are connected and disconnected. A wallet only signs a short text that proves whose it is. That is free. It never pays, holds or moves anything, nothing in the game is an NFT, and the game never asks for a recovery phrase.

On your own computer this works without any setting. Online, set `PUBLIC_ORIGIN` to the exact address players open (see [Put it online](#put-it-online)). Without it wallets are off, and email sign-in works as always.

**Real wallets have not been tried yet.** Everything was checked with simulated wallets: they use real keys and answer the way the makers describe, in Chrome, at computer and phone size. Only a real one can show that it does the same. Please try these once. An empty wallet is enough.

1. **Phantom on a computer**, as a browser extension. Open the Vault and choose Connect Solana wallet. Then connect it as an Ethereum wallet too, because Phantom does both.
2. **Solflare on a computer**, as a browser extension, with Connect Solana wallet.
3. **Phantom on a phone.** Open the game in the phone's browser, choose Connect wallet and tap Open in Phantom. The game opens inside the app. Sign in there and connect.
4. **Robinhood Wallet on an iPhone.** In the app tap Web3 (the globe), enter the address of the game, sign in and choose Connect Ethereum wallet. Nobody has confirmed that this browser offers the wallet to websites. If Robinhood Wallet is not in the list there, this way does not work, and the explanation in the Vault has to go.

3 and 4 need the game at a public `https` address: a phone cannot open `localhost`. With each wallet: turn the request down once, connect it, sign out, sign in with it, disconnect it. An account on a Ledger needs version 1.16.0 or newer of its Solana app.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | API and WebSocket on port 4100, client on port 5180. Saving a file in `server/src` or `shared/src` starts the server again, which ends running fights |
| `npm test` | Tests of the rules, client warnings and town hints, fight engine, API, parties and rewards |
| `npm run balance` | Simulates players of four skill levels on ten floors and prints how often they win. `npm run balance -- 24 40,100 roles` compares parties, `paths` the skill paths; see the top of `server/scripts/balance.mjs` |
| `node server/scripts/farming.mjs 4 90 nightmare,abyssal,legendary 5,8 skilled` | Measures full clears, boss time and per-hero farming yield including wipes. Use ranges such as `81-100` to check multiple floors. See the [626-attempt farming report](docs/farming-benchmark.md). |
| `npm run balance -- 4 81,90,100 upper skilled` | Compares geared parties of five and eight on Normal. The `boss(s)` column averages winning fights from the boss waking up to defeat. The target for floors 81–100 is 5–8 minutes. |
| `node server/scripts/skill-audit.mjs` | Checks each rank of every skill. Add `--json` for stationary target measurements. |
| `npm run build`, then `npm start` | Builds the client and serves the whole game from port 4100 |

With the development server running, http://localhost:5180/gallery.html shows any character or boss on its own, for example `gallery.html?kind=warrior`. It is not part of the production build.

## Where things are

| Folder | Contents |
| --- | --- |
| `shared/src` | Every rule and number: floors, bosses, attack patterns, classes, skills, items, prices. Used by both sides. |
| `server/src/game` | The fight engine and loot. No network or database code. |
| `server/src/net` | WebSocket connections, the town and its chat, parties and running fights |
| `server/src/services`, `routes`, `models` | Accounts, heroes, the market, forge and rewards |
| `client/src/fight` | The fight on screen: input, prediction, warnings, sound, HUD |
| `client/src/town` | The town on screen: walking, other heroes, camera, chat, map |
| `client/src/three` | All 3D models, arenas and effects, built in code without model files |
| `client/src/art`, `client/art` | The painted pictures of skills and things, and what paints them: `npm run art -w client`, see `client/art/README.md` |
| `client/src/wallet` | Finding wallets, asking them for a signature, the Vault’s door |
| `client/src/pages`, `components` | The other screens |

The server decides every hit, reward and price. The client shows its own hero at once and reports what was pressed and when. The server accepts those times only within a quarter of a second.

## Put it online

The reverse proxy in front of the server must pass on WebSocket connections and the `Host` header. Copy `server/.env.example` to `server/.env` and fill in:

| Setting | What it is |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | A long random text that protects sign-ins. Required. |
| `MONGODB_URI` | The database. Required. It must be a replica set, for example MongoDB Atlas. |
| `PUBLIC_ORIGIN` | The address players open, for example `https://play.example`: no path, and commas between several. Wallets show it when they ask for a signature and work at no other address. Without it, wallets are off and email sign-in still works. The address must start with `https`: in production browsers keep the sign-in cookie over https only. |
| `TRUST_PROXY` | The number of reverse proxies in front of the server, so that limits see the players' real addresses |

`server/.env.example` lists the rest. Running fights live in the memory of one server process, so run a single instance.

## Not built yet

These parts of the design document come later: the token economy, seasons, leaderboards and guilds.
