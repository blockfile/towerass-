# A market of players, the Still, and many more items

Requested 2026-12-26: "there should be more items", and "the market is the place where players can list their loots to sell or buy not npc items". The design document describes the market in section 7.

## The Market

| Topic | Decision |
|---|---|
| What is sold | Only what players list: gear, and stacks of materials or draughts with one price. The shop that made its own goods is gone. A stack is bought whole. |
| Currency | Every listing and every sale names one. Now it is always `gold`. |
| Fee | 2.5% of the price, paid by the seller, rounded up, at least 1. Gold paid as a fee leaves the game. |
| How long | 7 days. Then the goods go back by themselves, also when the server was off. A listing past its time is neither shown nor sold. |
| How many | 20 listings for a hero. |
| Listed gear | Stays in the owner's bag and counts there. It cannot be worn, enhanced, sold to the smith or salvaged. |
| Listed stacks | Leave the purse, so they are not taken into a fight or spent in the forge. |
| Who can trade | Every hero who has cleared floor 1. Without that, each new account would be worth its starting Gold and draughts to whoever makes many of them. Looking around is open to all. |
| Starting gear | Bound to its hero, also for heroes from before today. The smith still takes it. |
| Own heroes | May buy from each other. Those sales do not count as a price that somebody paid. |
| Prices to go by | Only real sales. In one week the same buyer counts once for the same kind of thing, and so does a pair who buy from each other, so nobody can talk a price up alone. The form suggests a price from three such sales on, and never one below what the smith pays. |
| Put up again | Within a week the same piece or stack keeps its old place in "Newest first", and gets seven new days. Taking it back and listing it again moves nothing to the top. |
| Bought gear | Needs the level at which an ordinary climber's gear is as strong, so rarity and enhancement count as well as item level. It is written on the piece (`needs`) and shown before paying. What a hero found goes by the item level alone, and nothing that is worn is ever taken off. A level 10 hero in eight Legendary +15 pieces got to floor 40 without this rule and gets to 20 with it. |
| Bought draughts | Work the same for everybody while the Still asks more of whoever climbed higher. So a stack carries how high its seller had climbed, and is not sold to heroes who have climbed higher. |
| The smith | Never pays back what enhancing costs: each step adds a tenth to what the smith gives. |
| Cracked and broken gear | Can be sold. The card, the question before paying and the prices to go by say what it is, and the seller is told that buyers see it. |

## Contract

`shared/src/market.js`: `MARKET`, `CURRENCIES`, `MARKET_KINDS`, `MARKET_SORTS`, `feeOf(price, currency)`, `sellBlock(item)` (`equipped`, `bound`, `listed` or null), `canTrade(hero)`, `levelToBuy(item)`, `levelToWear(item)`, `tooWeak(thing, hero)`, `goodsName({ item, thing })`. `shared/src/economy.js`: `draughtPrice(id, progress)`.

A listing: `{ id, kind: 'gear'|'material'|'potion', item?, thing?: { id, count, floor? }, currency, price, seller: { name, classId }, mine, at, until }`. `item` looks like an item in the bag. `thing.floor` is on draughts: the highest floor their seller had cleared.

| Call | Meaning |
|---|---|
| `GET /api/market?kind&slot&weapon&rarity&min&max&q&fits&pay&sort&after` | `{ listings, next, total }`, 24 at a time. An empty parameter counts as none. `next` is null at the end. For materials or draughts alone (`kind`), `cheap` and `dear` go by the price of one. `fits=1` leaves what this hero can wear, `pay=1` what they can pay. `sort=best` puts first what adds most power for this hero, out of the 240 strongest pieces they can wear. |
| `GET /api/market/mine` | `{ listings, sales, returned }`, newest first: this hero's listings, last 50 sales `{ id, kind, item?, thing?, currency, price, fee, got, buyer, at, seen }`, and what came back unsold within the last week |
| `GET /api/market/worth?item=<id>` or `?thing=<id>` | `{ recent: [{ price, count, at, level?, enhance?, flaw? }], smith }`: up to 10 real sales of the same thing (gear: same template and rarity), newest first. `smith` is null for materials and draughts, which the smith does not buy. `item` is one of your own or a listed one. |
| `POST /api/market/list` `{ itemId, price }` or `{ thing, count, price }` | `{ me, outcome: { listing } }` |
| `POST /api/market/reprice` `{ listingId, price }`, `/cancel` `{ listingId }` | same. A new price does not make a listing last longer or count as new. |
| `POST /api/market/buy` `{ listingId, price }` | same. `price` is what the buyer was shown. Asked again after an answer that got lost, it says yes and takes nothing more. |
| `POST /api/market/seen` `{ newest: <sale id> }` | marks the sales up to that one as seen, so one made meanwhile stays new |
| `POST /api/still/buy` `{ id: 'health'|'mana', quantity }` | 1 to 20 draughts |
| `me.character.unseenSales` | number |
| WebSocket | `{ t: 'sold', hero, what, currency, price, got, buyer }` to the seller's account, whichever of its heroes is online. `hero` is the name of the one who sold, `what` is `goodsName`. `{ t: 'returned', ... }` says the same of what nobody bought. |

Refusals (`error.code`): `gone` 404 (with `why`: `sold`, `cancelled` or `expired`), `changed` 409 (with the new `price`), `held` 409, `no_item` 404, and with 422 `own`, `no_gold`, `bag_full`, `too_many`, `equipped`, `bound`, `listed`, `no_materials`, `no_potions`, `new_hero`, `too_weak`. Changing gear during a fight is refused with 409 `in_fight`. `/shop/buy` answers 410 `reload`.

## How it works on the server

- `services/market.js`: every change is one transaction that first locks the hero, or both heroes in the order of their ids. A second attempt starts from the beginning, so nothing happens twice. A purchase is checked once before that, so that refused ones lock nobody. Requests are limited for each account, not for each hero.
- `Listing` holds a copy of the gear as it was listed, which is safe because it cannot change meanwhile, and numbers to order by. Closed listings are removed after 90 days. `Sale` is kept for ever with a full copy of the goods; the model refuses to change or delete it, apart from `seen`.
- `handOver({ listing, seller, buyer, session })` moves the goods, closes the listing and writes the sale. It knows nothing about the payment and refuses nothing, so a payment made elsewhere can use it. Check the room in the bag before somebody pays.
- `held` with `hold: { buyerId, until }` keeps a listing for one buyer. It is not shown, sold, changed or returned meanwhile. Nothing sets it yet, and nothing ends it: that belongs to whoever starts it.
- With a second currency, `cheap` and `dear` need one currency chosen, because prices in two of them cannot be compared.
- Names are searched in the list of items and not in the database. A search first counts the matches (index `wares`), then sorts few in memory or walks along an order (`by_...`) for many. Measured with 50,000 listings: 3 to 42 ms for each of 23 kinds of search.
- `watchExpiry` looks for listings whose time is over when the server starts and every 30 seconds after that.

## What the player sees

| Topic | Decision |
|---|---|
| Places | `/market` with three tabs: Buy, Sell, Your stall (`?tab=`). `/still` is a door of its own beside the Market. `/shop` leads to `/market`. |
| Buying | Each card says what it is, its price, and how much power it would give or take compared with what is worn; the picked one shows every stat beside the list. The question before paying names the price and what is left. Filters stand in the address, so they survive a look at the bag. |
| Sold or repriced meanwhile | Not an error: the card and the question say so in place, nothing is paid, and the new price has to be confirmed again. A picked listing that disappears never makes way for another under the buyer's hand. |
| Selling | Choose, type a price, Enter, and the next piece lies ready. Help comes from real sales and the smith's price, and says so when nobody has bought one yet. The same form opens over the bag and over the results of a fight, says when the smith would give more, and can sell to the smith. |
| Sold | A message wherever the player is. During a fight it waits until the fight is over. Unseen sales are counted on the Market's door, on the map, at its prompt and on the tab, until Your stall is opened. The door then leads straight to it. What came back unsold is told the same way and stands on Your stall for a week. |
| Currency | `Price` and `priceWords` in `components/market/parts.jsx` write every amount. A second currency needs an entry in `WRITTEN` there, a choice in `SellForm`, and its own check and way to pay in `Buy`. |

Files: `client/src/lib/market.js` (questions, changes, comparison, words), `client/src/components/market/`, `client/src/pages/Market.jsx` and `Still.jsx`, `client/src/three/townStill.js`.

## Pay by taking part

Since things can be sold, idle second accounts in the party of a strong hero would be worth Gold. So the server measures what each hero did, by damage and healing. From a quarter of an equal share on a hero is paid in full, and in parties of equals even tanks and healers do at least a third of one. Below that EXP, Gold and materials go down with it. A hero who did less than a fifth of what full pay takes gets nothing, no finds and no progress. The results page says so. `part()` in `server/src/game/fight.js`, `earned()` in `server/src/services/fights.js`.

## Loot of its own on every floor

| Topic | Decision |
|---|---|
| Where | A piece is found on one floor only, and its card says which. A sword, a pair of daggers, a staff, a mace and a lute on every odd floor, each only for its class, and two other kinds; the five other kinds on the even floors. Any three floors in a row bring every slot, and the round repeats after 14 floors. |
| How many | 600 pieces and 100 relics. The pieces there were before keep their ids and have moved to a floor of their own region that suits them. |
| Leaning | Each slot has three ways to share out its stats, all worth the same: a helmet is strong in HP, mana or crit rate. The five weapons of a floor lean alike. On the way up no slot leans the same way twice in a row. |
| Drops of a win | A relic with 15% chance, more on higher difficulties, at least Uncommon. Otherwise, with 80% chance, one of the pieces of the floor that the class can use. How rare it is: see [drops and forge](2026-12-26-drops-and-forge-design.md). |
| First clear | One more piece, at least Rare: the weapon on odd floors, one of the five on even ones. |
| Relics | One for each boss, 5% stronger than other pieces of its rarity, with a fixed power. |
| Powers of finds | A Mythical find brings half a share of a power, a Legendary one a whole share, always one its finder has a use for. With the best power on all eight pieces a hero does about a tenth more damage, or lives a tenth longer. |
| Level | A piece needs a hero twelve levels below its own, or a quarter of its level where that is more. What a hero finds can be worn at once. For bought pieces see Bought gear above. |

### Adding a piece

`shared/src/loot/floors-<first>-<last>.js`, one file for each stretch of floors: 1-5, 6-17, 18-29, 30-41, 42-53, 54-65, 66-77, 78-89, 90-100. All rows are there. A row without a name is an open place, and writing the name fills it:

    ['f18.helmet', '', 'helmet', 'mana'],
    ['f18.helmet', 'Name of the helmet', 'helmet', 'mana'],

It is `[id, name, kind, leaning]`. Only the name is free: the id is what bags and pictures refer to, the kind follows the round, and the leaning is chosen so that neighbours differ. The picture belongs in `client/src/art/items/<id>.webp`. Until a place is filled the floor lends the nearest piece of that kind from its region, so nothing breaks half-way. `openPlaces()` lists what is left, and `npm test -w shared` counts it in the test "all loot is finished". From then on that test fails when a name goes missing.

Relics stand in `shared/src/relics.js`, one row for each boss: `[boss, name, slot, leaning, power]`.

### Old loot

`server/scripts/spread-loot.mjs --db <address> [--write]` turns what is in the bags into the pieces of the floors it was found on. Only the name and picture change. Without `--write` it writes nothing. Starting gear, relics, goods of the old shop and what is on the market stay as they are, and finds whose place is still open wait. Run it again when the loot is finished.

### As hard as before

A hero has 3 to 4% more power than with the old loot from floor 20 on. The enemies are measured against `referenceHero` in `shared/src/stats.js`, whose gear was raised to match. Share of fights won, by a skilled player and averaged over the ten paths, 160 fights for each: floor 20 100% before and 100% after, floor 30 96 and 97%, floor 60 40 and 43%, floor 80 73 and 76%. `node scripts/balance.mjs 160 20,30,60,80 paths` measures it again. The gear of `referenceHero` has changed once more since, with the [drops from floor 50 up](2026-12-26-drops-and-forge-design.md).
