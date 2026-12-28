# Five rarities, and a forge that can break things

Requested 2026-12-26: rarities from Common to Legendary with chances the player can read, Mythical and Legendary pieces only on the floors from 50 up, and a forge that is safe up to +4 and after that sets a piece back and in the end can break it for good.

## What a find can be

Common, Uncommon, Rare, Mythical, Legendary. Mythical is the new name of what the code calls `epic`; the id stays, because bags, listings and sales hold it.

Percent of what is found. Each row is exactly 100.

| Difficulty | Floors 1 to 49 | Floors 50 to 100 | Wins that bring the relic | Wins that bring anything |
|---|---|---|---|---|
| Normal | 65 / 25 / 10 | 62 / 25 / 10 / 2.5 / 0.5 | 15 | 83 |
| Hard | 57 / 29 / 14 | 55 / 28 / 12.5 / 3.7 / 0.8 | 19 | 83.8 |
| Nightmare | 48 / 33 / 19 | 47 / 31 / 15.5 / 5.2 / 1.3 | 24 | 84.8 |
| Abyssal | 38 / 37 / 25 | 38 / 34 / 19 / 7 / 2 | 32 | 86.4 |
| Legendary | 27 / 40 / 33 | 28 / 36 / 23 / 10 / 3 | 42 | 88.4 |

| Topic | Decision |
|---|---|
| Relics, first clears | A relic is never Common, the gift of a first clear never below Rare. What is left of the row is scaled up to 100. |
| One source | `shared/src/drops.js`. The server rolls these rows and the Tower page shows them, so a number on the page cannot differ from the one that is rolled. |
| Tower page | Under the rewards, for the chosen difficulty: the row in the colours of the rarities, and how many wins bring a piece and the relic. "Found on floor n" adds a table for any piece, the relic and the first clear. Below floor 50 the page says where the two best rarities begin. |
| Floor 50 | Carries two gems in the list of floors, says on its page that Mythical and Legendary pieces begin there until it is won, and is announced on the results of the first win on floor 49. |
| Pieces from before | A Mythical or Legendary piece found lower down stays what it is. |

## The forge

Up to +4 a try always works. Percent for the others:

| Try for | Works | Whole piece: falls back one level | Cracked: falls back one level | Cracked: breaks |
|---|---|---|---|---|
| +5 | 80 | 20 | 10 | 10 |
| +6 | 74 | 26 | 13 | 13 |
| +7 | 68 | 32 | 16 | 16 |
| +8 | 60 | 40 | 20 | 20 |
| +9 | 54 | 46 | 23 | 23 |
| +10 | 48 | 52 | 26 | 26 |
| +11 | 40 | 60 | 23 | 37 |
| +12 | 35 | 65 | 23 | 42 |
| +13 | 30 | 70 | 22 | 48 |
| +14 | 20 | 80 | 20 | 60 |
| +15 | 10 | 90 | 18 | 72 |

| Topic | Decision |
|---|---|
| Cracked | The first failure sets a whole piece back one level and leaves a crack. It never breaks it. The crack stays for good. |
| Broken | Keeps its level and its stats. It can be worn, sold, salvaged and listed, and never enhanced again. |
| Cost | Paid whatever happens. Embers up to +4, from +5 on echo resin, from +11 on guardian cores as well. Falling back would otherwise eat the embers that everything begins with. |
| Asked twice | A piece that can break is asked about once more, with the chance on the button: "Risk it, 10% to break". The yes holds for this piece until another is picked, and is asked for again when the danger grows. The second half of a double click is no answer. |
| What it looks like | A crack runs through the picture; broken, it lies in two dull halves. The words "cracked" and "broken" stand with it in the bag, in the forge, on the hero and in the market, before anybody pays. |
| How it feels | Success strikes and sparks. A fall sinks the light, and one mark drops out of the ring. The first crack runs in white hot. A break is one white moment, then the halves part and the light stays out. Each has its own sound (`FORGE` in `client/src/fight/sound.js`). With reduced motion only the words and the picture change. |
| Pieces from before | Count as whole, whatever level they have. The better chance after failures is gone; its old field `failStreak` stays unread in the database. |

**How far one gets.** Starting with whole gear and retrying until it breaks, 76.5% of pieces reach +7, 24.7% reach +10, 4.9% reach +12 and about one in 2,568 reaches +15. These are cumulative probabilities including recovery after a downgrade. The forge’s All odds table shows the chance per attempt.

The [Classic iRO normal-ore table](https://irowiki.org/classic/Upgrading) puts a level-4 weapon or armor at about one +10 success per 2,604 pieces. The 15-rank forge targets a similar chance of reaching the maximum. All equipment shares one curve and retains the first-failure protection.

## Contract

`shared/src/drops.js`: `FINE_FLOOR`, `LEAST`, `dropChances(floorId, difficultyId, kind)` with kind `find`, `relic` or `first` giving `[{ id, pct }]`, `findChances(difficultyId)` giving `{ any, relic }`, `rollFind`, `rollRarity`.

`shared/src/economy.js`: `SAFE_ENHANCE`, `FLAWS`, `enhanceOdds(item)` giving `{ up, back, break }` in percent, or null at +15 and for a broken piece, `enhanceResult(item, roll)` for a roll from 0 to under 100, `enhanceCost(item)`.

An item has `flaw`: `cracked`, `broken`, or nothing while it is whole.

| Call | Meaning |
|---|---|
| `POST /api/inventory/enhance` `{ itemId, from, flaw }` | `{ me, outcome: { result: 'up'\|'back'\|'break', first, enhance, flaw } }`. `first` is true when it has just cracked. |

`from` and `flaw` are what the player saw. If the piece is no longer like that, the answer is 409 `changed` and nothing is paid: two calls at once count once, and an old tab cannot risk a break nobody agreed to. A broken piece answers 422 `broken`, one at +15 422 `max_enhance`.

## As hard as before

Without the finds that used to lie below floor 50 a hero is 9% weaker at floor 20 and 15% at floor 49, and about 5% from floor 70 on. Enemies are measured against `referenceHero` in `shared/src/stats.js`, so `usualRarity` there now follows what heroes really wear. Recommended power went from 1,150 to 1,050 at floor 20, from 4,620 to 3,920 at floor 49 and from 18,770 to 17,810 at floor 100. Fights won before and after, one hero alone, 160 fights each: floor 30 85 and 83%, floor 49 84 and 86%, floor 60 48 and 58%, floor 80 84 and 89%, floor 90 58 and 65%. Differences below about 10 points are chance.

`node scripts/career.mjs` in `server` climbs the Tower with a player who weighs each try, by the same rules.
