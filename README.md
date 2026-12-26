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
| `npm run dev` | API and WebSocket on port 4100, client on port 5180 |
| `npm test` | Tests of the rules, the fight engine, the API, parties and rewards |
| `npm run balance` | Simulates players of four skill levels on ten floors and prints how often they win. `npm run balance -- 24 40,100 roles` compares parties, `paths` the skill paths; see the top of `server/scripts/balance.mjs` |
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
| `client/src/wallet` | Finding wallets, asking them for a signature, the Vault’s door |
| `client/src/pages`, `components` | The other screens |

The server decides every hit, reward and price. The client shows its own hero at once and reports what was pressed and when. The server accepts those times only within a quarter of a second.

## Put it online

Copy `server/.env.example` to `server/.env` and fill in:

| Setting | What it is |
| --- | --- |
| `NODE_ENV` | `production` |
| `JWT_SECRET` | A long random text that protects sign-ins. Required. |
| `MONGODB_URI` | The database. Required. It must be a replica set, for example MongoDB Atlas. |
| `PUBLIC_ORIGIN` | The address players open, for example `https://play.example`: no path, and commas between several. Wallets show it when they ask for a signature and work at no other address. Without it, wallets are off and email sign-in still works. The address must start with `https`: in production browsers keep the sign-in cookie over https only. |
| `TRUST_PROXY` | The number of reverse proxies in front of the server, so that limits see the players' real addresses |

`server/.env.example` lists the rest. Running fights live in the memory of one server process, so run a single instance.

## Not built yet

These parts of the design document come later: the token economy, the marketplace, seasons, leaderboards and guilds.
