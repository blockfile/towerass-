# The Ascension · 30 December 2026

Run `npm run dev` from `D:\projects\RPG SOL`. The game opens at http://localhost:5180 and the API listens on port 4100. Saving a file under `server/src` or `shared/src` during development restarts the server and ends active fights.

## Boss attacks

- All 100 bosses have three named sequences in `shared/src/signatures.js`. Each boss opens with the first, uses two moves from its usual pool, then returns to its signature. Below 50% HP the second sequence replaces the first at the next opportunity. A root or silence can delay a sequence. Raid mechanics and each boss’s existing ailment attacks continue between sequences.
- At 15% HP a lethal burst stops at the threshold, the boss withdraws attacks and becomes immune for three seconds. It then restores health once and opens its final phase with its ultimate. The ultimate recurs after five other sequences. The speed bonus shortens windups and recovery while leaving the flash-to-impact reaction window intact. Raid clocks pause during the change. The last ledge and final raid phase persist through healing.
- `shared/src/combat.js` defines the tiers. `shared/src/stats.js` reserves HP for the restoration in the existing fight budget. The server handles the phase in `server/src/game/rage.js`. Reconnecting players see the same countdown or transformed boss through `rageAt`.

| Floors | Max HP restored | Attack speed and damage bonus |
| --- | ---: | ---: |
| 1–20 | 5% | 10% |
| 21–50 | 10% | 15% |
| 51–80 | 15% | 20% |
| 81–99 | 20% | 25% |
| 100 | 30% | 30% |

- The bestiary property determines the attack style, including the speed and width of projectiles and expanding waves. Neutral is shown as Physical. Existing ward cards apply to direct hits as before. The new attacks use the same armor, guard, evasion and parry rules. The Ascendant has a 2% HP adjustment to keep its three raid objectives within the normal pacing target.
- `server/src/game/enemies.js` owns the attack clock and aim. Curving, winding and forked paths share local coordinates across `shared/src/combat.js`, `client/src/three/attackPath.js` and `client/src/fight/bossEffects.js`. The server locks shots at the flash. Red edges warn of damage and gold edges mark a parryable blow. The meter under the attack name fills to release, so a projectile can still take time to reach the player.
- To check the sequences, run `npm test -w server -- test/signatures.test.js` and `node --test client/test/bossEffects.test.js`. For repeat farming estimates, run `node server/scripts/farming.mjs 1 81-100 normal,legendary 5,8 skilled prepared`. This models one attempt per team and floor with repeat puzzles skipped.

## Stair puzzles and route votes

- Choosing a route overrides held movement. A new direction takes control back. If a hero gets stuck, **Regroup at the stairs** becomes available 15 seconds after the final room clears. It moves that hero once and preserves the party vote, stair puzzle and ascent. Both wheel puzzle types rotate each needle around the same SVG centre as its notch.
- The two gates show how many living, connected heroes are standing in each room. The shared eight-second countdown begins when at least half gather in one. A lead change starts a fresh countdown. A tie keeps the counting room, with the left gate winning a simultaneous tie. If everyone gathers in one room the gate closes immediately. The whole party enters together and earns only that room’s bonus when it clears.
- Every floor has a named puzzle at the boss stair. The 100 recipes in `shared/src/puzzles.js` use 23 rule types in 143 main stages. The server creates each layout separately from attack and loot rolls. One player can complete every stage. Party members can take turns, and reconnecting restores the current stage. Stale or duplicate moves are ignored.
- A prior clear on any difficulty counts for a repeat visit. The entire entering party must have a recorded clear on that floor to use Skip puzzle. Unlocking access alone does not count. A legitimate retry from the boss stair bypasses the puzzle and carries no puzzle rewards.
- A solved seal adds 15% of base gold on victory. The party then has ten seconds to opt into a 35-second extra challenge for one additional regular equipment drop per eligible hero. Timeout keeps the gold bonus. Reset, skip and challenge decisions take a majority of living connected heroes, including the single vote of a solo player.
- Run `npm test -w server -- test/puzzle.test.js test/labyrinth.test.js test/fights.test.js` to check the board generators, party choices, gate timing and clear records. The solver in `server/test/support/solveBoard.js` is only used by tests. Farming simulations model repeat parties choosing to skip.

## Dungeon encounters

- A full climb has one to three rooms before the boss, except for the final walk on floor 100. Gate choices show the objective and the boon together. The first floor teaches extermination. From floor 2 onward the objectives on a floor are distinct, including both sides of a fork.
- Hunts end on the marked quarry. Escaped enemies leave no bodies or cards. Survival lasts up to 18 seconds or until three waves fall. Rush pits the party against two or three increasingly fast champions. Each uses an attack from the local boss.
- A successful rescue or crystal defense adds 10% gold. Missing the rescue or losing the crystal still allows a clear by defeating the attackers. A vault is an optional gate with a timed blast and extra loot. Destroying each seal takes 2% off this run’s boss HP. A fresh stair attempt resets the seal bonus.
- Regions introduce hidden caches, poison roots, collapsing bridges, floods, breakable ice, paired gates, a siege banner and shifting refuges. The server sends the current objectives and deadlines to reconnecting players. The HUD and 3D markers use the same data.
- Special boss encounters appear on floors 81, 85, 86, 90, 93, 94, 95, 99 and 100. The last floor changes attack patterns at two thirds and one third HP. Solo entry remains available.
- The regression tests are in `server/test/trials.test.js`, `server/test/discoveries.test.js`, `server/test/raid.test.js`, `shared/test/labyrinth.test.js` and `client/test/encounters.test.js`. Use `node server/scripts/farming.mjs 1 81-100 normal,legendary 5,8 skilled prepared` for a pacing sample. The simulator budgets 4.5 seconds per corridor and skips optional side chambers. Longer detours and player decisions can take a run past ten minutes.

## Holdfast and dungeon recovery

- In the party list, select a teammate or aim at them and cast Stormwall. It redirects 20% of damage at rank 1, rising each rank to 70% at rank 10. Ranks 1, 4, 7 and 10 allow 1, 2, 3 and 4 linked teammates. Each link lasts 12 seconds before duration bonuses. Pick each additional teammate and use the same key within five seconds of the first cast. The extra links cost no mana and do not repeat the taunt, shield or lightning strike.
- Guard and shields protect the Holdfast from redirected damage. Attacks can down the Holdfast and end all their links. Damage over time stays nonlethal. The original Warrior Oathguard remains single-target and only shares direct hits.
- Five seconds after the last HP loss, living heroes recover 0.5% of maximum HP per second in battle and 2% between rooms. The green + beside HP marks active recovery. A fully absorbed hit does not reset the timer.
- Each hero can bring up to 15 each of health, mana and Full MP draughts for the entire dungeon run. HP has its own six-second cooldown. Both mana types share a separate six-second cooldown. Unused bottles return to inventory.

## Necromancer

- The seventh class adds a seventh character slot. Choose Create another hero from the character menu. A new Necromancer starts at Base 1 and Job 1 with a bound grimoire, Soul bolt and Raise dead on key 1.
- Raise dead recalls the party’s most recent non-boss kills in the current run. Before the first kill, a shade takes the shape of a local monster. Kills replace the shade and join the formation during the spell. Job levels 1, 15 and 30 allow 1, 2 and 3 summons. Lich raises 4 at promotion and 5 at Job 70.
- The server tracks each death by unit ID and sends the monster identities with the Raised status. The spell pauses between rooms. Summons follow their caster, favor cursed enemies, use the original monster models and attack animations, and share the spell’s shadow damage with 10% more total damage per additional summon. They have no separate health, aggro, loot or party slots. They stop attacking offline and disappear when the caster falls.
- The Revenants and Hexes paths lead to Lich and Harbinger. Promotion opens at Base 40 and Job 40. The same 70-point progression and bonus skill points apply. Each promotion offers 16 choices. Grimoires use M.ATK. Every class can find and trade an unbound grimoire, and only Necromancers can equip one.
- With the larger loot pool, the excess-member boss HP multiplier for rooms with preceding waves now reaches 22% at eight players. The recommended party size and solo HP remain unchanged. The existing 8% multiplier on the final boss still applies.
- Regression checks include `server/test/necromancer.test.js`, account creation and promotion cases in `server/test/api.test.js`, and the raised monster preview in `client/test/skill-demo.test.js`. Use `npm run art -w client -- skills/necromancer` to regenerate its 23 painted icons.

## Battle items and quivers

- Open Hero → Equipment → Battle items. Assign keys 5 through 0 to arrow types or save your current gear as a named set. Every class can swap sets. The eight skills and Z/X draughts keep their original controls. Touch players can tap the small items panel.
- A set references each worn piece. It uses the current upgrades and cards when the fight begins. A sold, listed or unavailable piece disables the set. Valid sets count toward dungeon scaling from the start. Press the active set again to restore starting gear. Gear reverts after the fight. Swaps have a shared 3-second cooldown and preserve HP and mana percentages, skill timers and card cooldowns.
- Archers can buy 500 arrows for 15 gold at the Forge. New types fill free shortcuts. Equip in the quiver, switch in combat, or tap an active arrow key again to return to unlimited normal arrows. Switching has a separate 0.5-second cooldown. Elemental arrows override a bow enchantment for one projectile or rain wave at a time. Normal arrows keep the bow’s enchantment. The last selection and unused arrows return with the hero.
- The floor and party cards show your basic attack against the boss, a weakness and a resistance when present. Open the matchup to compare all rates and equip an available recommended arrow. The in-fight quiver lists the selected boss’s damage rates.

## Enemy weaknesses and upper-floor cards

- Select the element below the boss in the Tower or Party to inspect all enemies on that floor. Hover or tap the boss name during combat to check weaknesses. Race determines which offensive cards work, while elemental property determines weaknesses, resistances and defensive cards. Size grants a 5% bonus for a matching weapon.
- Brannoc → Enchant weapon applies an element to basic attacks and Blade or Blunt skills for 20 Gold plus twice the weapon level. Changing the enchantment costs the same amount. Clearing it is free. Cards, sockets and upgrades stay on the weapon. Spells keep their own elements.
- Each of the ten races and eleven properties has a matching card before floor 81 and a stronger counterpart on floors 81–100. The matching bonus per card is 3% on floors 1–40, 5% on 41–80, 8% on 81–90 and 10% on 91–100. Total matching bonuses cap at 20% per race or property. Owned copies gain their effects automatically.
- The Pull on floor 92 shortens casts, The Other Gatekeeper on 94 reduces incoming boss damage, The First Voice on 98 boosts healing, The One Who Stopped on 99 rewards stationary casting, and The Ascendant on 100 adds boss damage. The [card catalog](monster-card-effects.html) shows one or two copies. The [CSV](monster-card-effects.csv) includes both columns.
- See the [farming simulations](farming-benchmark.md) for upper-floor test conditions and results.

## Spell ranks and sockets

- In Hero → Skills, a learned spell with a cast time offers a rank selector from rank 2 onward. Max follows the highest learned rank. Choosing a lower rank uses its own damage, area, buffs, milestones and preparation time. The server snapshots these choices at the start of a run. Saved key sets include selected ranks.
- Twin Shot spends 12 mana per pair before discounts and repeats at attack speed. From rank 5, a paid hit restores 5 mana at most once every 2 seconds. The two arrows, piercing hits and free answers cannot multiply the refund. The HUD shows the paid cost while holding the key.
- Fire Bolt keeps the saved key `fireball` for native and borrowed skills. The lead projectile locks onto the first enemy it hits. The volley deals its listed total across one hit per equipped rank and applies burn once. Its base cast scales from 0.4 to 3 seconds. Rank 10 Starfall, Blizzard and Cataclysm take 4, 4.5 and 5 seconds. Warrior’s only native charge is Skysplitter at 0.4 to 0.9 seconds.
- Every 15 total DEX reduces preparation by 10%, capped at 75%. Gear and cards reduce the remaining time by up to 40%. With Swift included, a normal cast takes at least one sixth of its base time. A Stormcaller with 99 trained DEX and 14 job DEX, two 6% cast-time gear bonuses and two Last Lantern cards (8% each) takes 0.54 seconds for rank 10 Fire Bolt or Cloudburst and 0.90 for Cataclysm. Impact delay, shot travel, channel intervals and cooldown are separate. The last rank of charged Archer shots and advanced casts shortens recovery after release.
- Cloudburst casts in 0.16 seconds at rank 1 and 3 seconds at rank 10 before bonuses. Interrupting the cast prevents both the rain and the lightning. Once released, rain lasts 3 seconds at ranks 1–9 or 2 seconds at rank 10, then the lightning strikes.
- Loot & odds → Monster cards lists personal chances per kill. The floor results put card drops in Loot alongside gear. The [card catalog](monster-card-effects.html) covers all 100 bosses, 201 ordinary monsters and eight rare variants.
- In a full dungeon run, the path to a jar can reveal a strongbox, mimic, merchant, shrine or hunt. A majority of the living online party must stand on the mark together for 1.5 seconds. Passing by still collects the jar. The merchant exchanges the jar’s gold bonus for 40% HP and mana now and 50% more embers on victory. The shrine adds 10% boss damage in exchange for 25% more gold and 50% more embers on victory.
- Floors 8, 19, 30, 37, 48, 66, 83 and 97 each have a 15% chance of rare tracks. Defeat the visitor in the next room and clear the floor for a 4% personal chance at its card. Floors 60 and 98 instead have a 12% chance of a keeper challenge. Defeat the keeper and clear the floor for a 25% personal chance at its exclusive Rare or better necklace. These independent rolls leave the normal loot table intact. Boss stair retries skip discoveries.
- The Forge keeps the selected item and its cards in view when switching between Enhance and Sockets. Filter by Equipped or Bag. Choose a loose card by name or portrait to see its effect before insertion.
- Equipped cards show their monster art on gear. Select an installed portrait in the Forge or equipment details for the enlarged card, source floor and combined effect. Weapon pictures show all three positions. A plus is empty and a gold padlock marks a locked slot.
- Talk to Brannoc at the Forge and choose Card sockets, or switch from Enhance to Sockets. Select a weapon and choose Add socket to see the cost. Each purchase opens one socket permanently, up to three. Choose a card lists loose copies for the selected gear. Insertion is free and removal requires confirmation. A weapon holds at most two copies of the same card. You can also open a socket from Hero → Equipment or Hero → Cards.

## Playable systems

- The town, parties, forge, market and Still use the same saved characters and items as before. The bag keeps overflow drops and requires a free space before the next fight. The market uses Gold.
- All 100 floors have dedicated enemy models and attack sets. The 700 regular items, 100 relics and two hidden keeper necklaces have individual painted pictures. Existing equipment IDs still work.
- Labyrinth layouts are shared by floor and UTC day. The server determines movement, party gates, room signs, jar finds and eligibility for a stair retry. A player can move manually or follow a selected route.
- The hero page includes stat allocation, job levels, fourteen superior jobs, specialization choices, borrowed skills and saved key layouts. Old heroes keep their learned skills and earned points. A binding on eligible gear is derived at equip time. No item conversion is required.

## Checks and recovery

Run `npm test` for the shared, client and server suites and `npm run build` to build the production client. The labyrinth tests cover movement and room transitions on all floors. The browser checks used separate test accounts and an isolated database. The floor 9 victory used a boosted mage to check the complete route and reward flow. Those tests do not establish balance for every class and party composition.

The working folder uses the local Git branch `main`. The source before the completion pass is also in `D:\projects\RPG SOL Recovery 20261227\before-completion.zip`. The same folder holds the integration repository, the earlier recovery archive and historical design prototypes. The game runs independently of those files.

The private exports before each update are in `server/.data/backup-2026-12-27-before-resume` and `server/.data/backup-2026-12-27-before-completion`. Each contains MongoDB Extended JSON files including account data. Keep them private. The live embedded database is in `server/.data/mongo`.
