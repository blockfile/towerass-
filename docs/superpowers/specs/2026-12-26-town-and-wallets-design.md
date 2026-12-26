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
| Doors | Forge, Market, the Still (draughts), Climbers' Hall (party), Vault (wallet) and The Long Rest (hero) lead to the existing pages. The Tower is entered by walking through its gate, which opens the floor list. The game always begins in town, also after a reload, and places have no menu entry (the owner's wish): the header holds only the party, the hero, the wallet and, away from town, "Back to town". The map in town lists every place and walks there, which also serves the keyboard and screen readers. Without WebGL the places are plain links. |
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
| `party.invite { from: { characterId, name, classId, role, level }, code, floorId, difficultyId }` | An invitation. Accept with `party.join { code }`. Sent again when the party goes to another floor or difficulty |
| `party.invited { name }`, `party.declined { name }` | News for the one who asked |

`Hero = { n, characterId, name, classId, role, level, power, look, top, party, x, z, yaw }`: `n` is a small number for this visit, `top` the highest floor cleared, `party` true when in one.
`counts = { online, town, climbing: { [floorId]: heroes } }`. Also public at `GET /api/world` (counts only, no names).
Errors use the existing `error { code, message, re }`.

## Client structure

| File | Owner | Job |
|---|---|---|
| `client/src/three/townBuildings.js` | buildings artist | `forge, market, hall, vault, inn, house, stall, ...`: each `(s, opts) => Prop`, front facing +Z, feet at y = 0 |
| `client/src/three/town.js`, `townPark.js`, `tower.js` | world artist | `buildTown({ calm })` returns `{ object, background, fog, sun, update(time, camera, focus), dispose() }`; the ground, square, park, gate, light and sky; the walk-through gate |
| `client/src/town/world.js`, `labels.js`, emotes in `three/emotes.js` | engine | `class Town`: my hero, others, townsfolk, camera, picking, name tags, speech bubbles, map view |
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
- Usable at 390 x 844, with a keyboard, and with reduced motion. Text contrast at least 4.5 to 1. Everything the town offers is also reachable from the list on its map.
- Server: every message validated, rate limited and tested. A client cannot teleport, walk through walls, speak as someone else, or learn anything about heroes it cannot see.

# Wallets

A wallet proves who you are. It never pays, holds or moves anything in this version, and nothing in the game is an NFT.

## What a player can do
1. **Connect** a Solana wallet, and a Robinhood or other Ethereum-type wallet, to the account they already have (one of each kind).
2. **Sign in** with a connected wallet instead of email and password.
3. **Start a new account** with a wallet. A wallet nobody has used is never turned into an account silently: the player is asked "Start a new account" or "I already have an account".
4. **Disconnect** a wallet, unless it is the only way into the account. An account that started with a wallet can add an email and password in the Vault.

Where: a wallet button in the header, the Vault (`/vault`, the building in town), and the sign-in page.

| Decision | Reason |
|---|---|
| Two kinds: `solana` and `evm` | Robinhood Wallet talks to websites only on Ethereum-type networks (Robinhood Chain is one). Phantom does both. |
| Signing text, never a transaction | Free, moves nothing, and trains nobody to approve transactions in order to log in. |
| The server writes the text, keeps it, and compares | Nothing to parse, nothing the client can change. |
| No network calls to any chain | Nothing needs a balance yet. The Vault links to a public explorer instead. |
| Normal key wallets only on `evm` | Contract wallets need a chain call to check. They get a clear message. |
| No QR code for Robinhood Wallet yet | It is a phone app without a browser extension, so a desktop page can reach it only through WalletConnect. That needs a project id and the acceptance of WalletConnect's own licence, and both are the owner's to give. Until then the game explains the way without it: Robinhood's help describes a web3 browser inside the iPhone app (none for Android). Open the game there, sign in, and connect. The wallet then belongs to the account on every device. Nobody has confirmed on a real iPhone that this browser offers the wallet to websites in the usual way, so the text says "should", not "will". Robinhood Chain also works on a desktop through Phantom, MetaMask and others. |
| Names in plain text only, no Robinhood logo | Trademark. "Not affiliated with Robinhood Markets, Inc." stands in the Vault where the name is used. Never "works with Robinhood Chain": signing does not touch that network. |

## Shared: `shared/src/wallet.js`
`WALLET_KINDS = ['solana', 'evm']`; `siwsText(input, address)` (exact Sign-In With Solana text, used on both sides); `shortAddress(address)` (`7xKX…9fPq`, `0x12ab…89EF`); `ROBINHOOD_CHAIN` (id 4663, `0x1237`, ETH, explorer); `explorerUrl(kind, address)`.

## Server
Files: `server/src/services/wallets.js` (challenges, links), `server/src/lib/solana.js`, `server/src/lib/evm.js` (pure checks, no database), models `WalletChallenge`, `WalletLink`. Dependencies: `@noble/curves@2.5.2`, `@noble/hashes@2.5.1`, exact versions. Solana uses `node:crypto` only.

**Origins.** `config.origins`: `PUBLIC_ORIGIN` (comma separated, required for wallets in production; without it wallet routes answer 503 `wallets_off`), plus, outside production, the dev origins and the server's own port on localhost and 127.0.0.1 (after `npm run build` and `npm start` the game is served from there). Every wallet POST needs an `Origin` header that is in this list, compared exactly. The domain and address in the signed text come from that list entry, never from the `Host` header: a site that copies ours and forwards requests must not be able to get its own name into a valid text.

**Challenge.** One row per request: `_id` nonce (16 random bytes, hex), `purpose` `link | login`, `kind`, `holder` (account id for `link`; SHA-256 of the browser's `ascension_wallet` cookie for `login`), the exact text or input, `expiresAt` 5 minutes (TTL index, and checked in the query). Used up by an atomic `findOneAndDelete` before the signature is looked at, whether it is right or wrong. A new challenge replaces the holder's earlier one of the same purpose and kind.
The `ascension_wallet` cookie is random, httpOnly, SameSite=Strict, secure in production, 15 minutes. It ties the answer to the browser that asked, so nobody can be signed in to somebody else's account by a link. In production it and the session cookie carry the prefix `__Host-`: browsers then take them only from this very host over https, so a neighbouring site cannot plant one. The proof of an unknown wallet is kept under a new secret, sent with the answer, so a value somebody else knows opens nothing. Signing in, signing up and signing out drop the cookie and all that belongs to it.

The Solana input has no `chainId`: Phantom compares it with the wallet's active network and refuses without showing anything. Statements are fixed plain ASCII text, never a hero's name (Phantom refuses other characters the same way).
The routes come before the check for a hero, so that an account without one can use them.
**Solana check.** Address is base58 for 32 bytes and not one of the seven small-order keys (Node accepts forged signatures for those). Signed bytes must equal the text byte for byte, or be the version 1 off-chain wrapper of it with exactly this one signer. Signature 64 bytes, ed25519.
**EVM check.** `personal_sign` over the ERC-4361 text; 65 bytes, v in 0, 1, 27, 28; high-s refused; the recovered EIP-55 address must be the one the challenge was made for. A signature of another length answers 422 `contract_wallet`; a contract wallet can also return exactly 65 bytes, so the message for a wrong signer mentions contract wallets too.

**Link.** `WalletLink { accountId, kind, address, name, createdAt }`; unique `(kind, address)` and unique `(accountId, kind)`. `name` is the wallet's own name (at most 40 plain characters), shown only to its owner.
**Account.** `email` and `passwordHash` become optional, both or neither. The unique email index becomes a partial one (`email` is a string). At start-up the new index is created first, then the old `email_1` is dropped, so uniqueness never lapses; running it twice does nothing. Existing accounts are untouched.

| Route | Does |
|---|---|
| `GET /api/wallet/options` | `{ on, origin }`: whether wallets work at this address |
| `POST /api/wallet/challenge { kind, purpose, address?, chainId? }` | `{ nonce, input }` for Solana, `{ nonce, message }` for `evm` (address and chainId required). `link` needs a session, `login` sets the cookie. |
| `POST /api/wallet/link { kind, nonce, signature, signedMessage?, name? }` | `{ me }`. 409 `wallet_taken` when it belongs to another account, 409 `has_wallet` when this account has one of this kind already. The same wallet again is fine. |
| `POST /api/wallet/login` (same body) | A known wallet: session cookie and `{ me }`. An unknown one: `{ unknown: true, kind, address }`, and the proof is kept for 10 minutes for this browser only (`WalletChallenge` with purpose `join`). |
| `POST /api/wallet/join {}` | Uses up that proof: new account, wallet linked, session, `{ me }`. |
| `POST /api/wallet/unlink { kind }` | `{ me }`. 409 `last_way_in` when nothing else could sign in; safe against two at once. |
| `POST /api/auth/email { email, password }` | Adds them to an account that has none. |

`me` gains `wallets: [{ kind, address, name }]` and `hasPassword`; `email` may be null. Addresses are never sent to other players. Limits: 40 wallet requests per 10 minutes and address in production. Bodies validated with zod, signature and message lengths capped. Nothing about signatures or nonces is logged.

## Client: `client/src/wallet/`

| File | Job |
|---|---|
| `solana.js` | Wallet Standard discovery (`@wallet-standard/app@1.1.1`), sign in, or connect and sign a message |
| `evm.js` | EIP-6963 discovery (first announcement wins), `window.ethereum` only as a last resort, `personal_sign` |
| `phone.js` | Phone browser or not, in a wallet's own browser or not, "open in Phantom / Solflare" links |
| `flow.js` | `prove({ kind, wallet, purpose })`: challenge, signature, answer. One at a time, can be abandoned, one message per known error code |
| `WalletDialog.jsx` | Choose a wallet: detected ones first with their own icon (only `data:image/` in an `<img>`), then what to do without one |
| `WalletButton.jsx` | Header: "Connect wallet", or the short address. On a phone a 44 px icon button |
| `pages/Vault.jsx` | Connected wallets, connect, copy address, links to explorers (for `evm` Etherscan and Robinhood Chain), disconnect with confirmation, add email and password, what a wallet does and does not do |
| `pages/Enter.jsx` | "Sign in with a wallet" beside the form; the question for an unknown wallet |

Rules for the client: the challenge is fetched before the click that opens the wallet when it can be, so phones do not block the wallet window. Leaving the dialog abandons the request and a late answer is ignored. Only what the server has already connected stays connected, and the page then shows it. The second click of a double click never chooses anything. If the wallet's selected account changes, nothing happens in the game: the session belongs to the account, not to the wallet. After a wallet is connected the page never asks it for anything again.

Words that must be there: "This is free and moves nothing." before signing; "The Ascension will never ask for your recovery phrase." in the dialog and the Vault.

## Tests
Server: real keys made in the test for both kinds; wrong key, changed text, replay, two answers at once, expiry, another browser, another account, small-order keys, high-s, wrong origin, forwarded host, unlink races, old email index migration with existing accounts.
Browser: simulated wallets with real keys injected into the page (Wallet Standard and EIP-6963), covering connect, sign in, join, refuse, slow wallet, no wallet, phone size, keyboard only.
Not possible here: real Phantom, Solflare, MetaMask or Robinhood Wallet. Say so in the README with a short list for the owner to try.
