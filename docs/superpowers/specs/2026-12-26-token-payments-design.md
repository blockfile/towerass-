# Paying for a listing in a token

Requested 2026-12-26, on top of the [players' market](2026-12-26-market-and-items-design.md): "the fees token will go directly to my treasury wallet." When a listing is sold for a token, the seller fee of 2.5% goes in the same moment, on the blockchain, to the owner's own wallet.

State: the core (`server/src/lib/pay.js` and what it uses) is built and tested. The database rows, routes and pages are not. No sale has landed on a real chain yet, see "What was tried".

## Decisions

| Topic | Decision |
|---|---|
| Chain and currency | Solana. One currency besides Gold: SOL, or one token by its mint address. |
| Settings | Come from the server's environment only. Without all four, or with a wrong one, payments are off and the game shows nothing about them. Nothing has a default. |
| Whose money | Nobody's money is ever held. One transaction, signed by the buyer: price less fee to the seller, fee to the treasury. Both or neither. |
| Keys | The server has none and asks for none. The treasury is a public address. |
| Who sends | The wallet only signs (`solana:signTransaction`). The server compares, saves and sends. A wallet that can only sign and send by itself is not offered. |
| When goods change hands | After the server has seen the payment `finalized`. |
| Lifetime of a payment | An ordinary blockhash: 150 blocks, about 30 seconds. No durable nonce, because such a payment never runs out. |
| Format | Version 0, no lookup tables, one signer. Phantom advises it where a Ledger may be used, which cannot sign version 1 yet ([Phantom](https://docs.phantom.com/developer-powertools/wallet-standard)). |
| Recognizing a payment | A random address of its own on both transfers (`reference`), and a readable memo. |
| Amounts | Whole numbers of the smallest unit, at most 9,007,199,254,740,991, so `price` stays an ordinary number in the database and in JSON. The fee is rounded up to one unit. The division is done in BigInt: `price * 25` does not fit a number. |
| Which tokens | The older token program, and Token-2022 with nothing but name and group data. Every other extension is refused by name, because it could make "price less fee" untrue. |
| Gold | Stays the ordinary way. No part of the game needs a token. |

## The facts behind them
Read on 2026-12-26.

- **Time limit.** A transaction cannot land once its blockhash is more than 150 blocks old, about 30 seconds since slots take 200 ms (October 2026): [confirmation](https://solana.com/docs/core/transactions/confirmation), [slot times](https://solana.com/upgrades/reduced-slot-times). Measured on devnet: about 39 seconds.
- **Final.** Since Alpenglow (mainnet, 21 October 2026) `confirmed` and `finalized` are the same, under a second, and cannot be reversed: [Alpenglow](https://solana.com/upgrades/alpenglow).
- **What wallets change.** Phantom can add network fee instructions, but not when a compute price is there already: [priority fees](https://docs.phantom.com/developer-powertools/solana-priority-fees). It can add checks of the Lighthouse program, which can make a transaction fail: [Lighthouse](https://docs.phantom.com/developer-powertools/lighthouse). Metaplex reports the same of Solflare: [note](https://developers.metaplex.com/candy-machine/guards/bot-tax). Backpack's documents say nothing about changes.
- **Sign only.** All three have it: Phantom [recommends it](https://docs.phantom.com/developer-powertools/domain-and-transaction-warnings) with one signer, [Solflare](https://docs.solflare.com/solflare/technical/deeplinks/provider-methods/signtransaction) and [Backpack](https://support.backpack.exchange/wallet/technical-docs/deeplinks/provider-methods/signtransaction) say that they do not submit it.
- **Phones.** The connector for Android has made sign-only an outdated extra ([specification](https://solana-mobile.github.io/mobile-wallet-adapter/spec/spec.html)); on iPhones it does not exist ([Solana Mobile](https://docs.solanamobile.com/recipes/mobile-wallet-adapter/wallet-signing-on-ios)). So on a phone the game is opened in the wallet app's own browser, as for signing in today.
- **pump.fun.** `create_v2` makes Token-2022 coins with 6 decimals: [coin creation](https://github.com/pump-fun/pump-public-docs/blob/main/docs/instructions/COIN_CREATION.md). Two such coins read on devnet have only a name and its pointer, no freeze authority and no mint authority.
- **Deposits.** A wallet needs an account for each token, and whoever opens it pays a deposit that the account's owner gets back on closing it. The rate is being lowered in steps, so the network is asked each time: [rent](https://solana.com/docs/core/rent). On devnet today 0.00077 SOL. A SOL wallet must stay empty or keep a minimum (0.00033 SOL on devnet today).
- **Public nodes** allow 100 questions in 10 seconds and 40 of one kind, and are "not intended for production": [clusters](https://solana.com/docs/references/clusters).

## The life of a sale

`listed -> held -> sent -> finalized -> handed over`, or back to `listed` from held or sent.

| State | Means | Ends when |
|---|---|---|
| listed | Anybody can buy | A buyer holds it |
| held | For one buyer, 3 minutes. The terms are fixed: price, fee, both wallets, treasury, token, network, reference. Each try is saved with its last block before the buyer gets it. | A signed payment is saved, or the time is up and no try can land any more |
| sent | The signed payment and its signature are saved. Only then is it sent, and repeated while it can land. | It is finalized, or it is certain that it never lands |
| finalized | Seen by the server on the chain | Handed over |
| handed over | The goods are the buyer's, the listing is sold, the record is written | Never |

`cancelled` and `expired` are reasons for the way back to `listed`. Neither gives a listing back by itself: only `verdict()` does.

### Why nobody can pay and get nothing
1. Every payment the game hands out names one blockhash, and the network refuses it after its last block. A wallet that changes the blockhash gets the payment refused by `accept()`, before anything is sent.
2. A held listing is given back only when the finalized chain is 32 blocks past the last block of **every** try, and a node that is at least that far finds neither the signatures nor the reference in a finalized payment. From then on none of them can land. Until then the listing stays held, however long that takes.
3. No answer, an old answer or a restart changes nothing: the listing stays held.
4. A finalized payment always leads to handing over, even when the time is up, the buyer cancelled or left, or a setting changed.
5. Handing over cannot be refused by a rule of the game. Everything that could stand in the way is checked when the listing is held, and the goods are locked from then on.
6. **Each transaction leaves the server once.** The next try is made only when the one before can no longer land. A trial with 300 random markets found this: a wallet that gets one twice can sign two versions, with different network fees, and both could land.

What remains is outside the game's reach: somebody who builds a payment of their own, or a wallet that ignores "sign only", changes the blockhash and sends it itself. For that every released sale is looked at again after 10 minutes and after a day. If a payment is found and the goods are still there, they are handed over; otherwise the owner is told, with the signature, and settles it by hand. The game cannot send money back, because it has none.

### Faults

| What happens | What the game does |
|---|---|
| Buyer closes the browser before signing | The listing is free again when the time is up, at most about 4 minutes after it was held |
| Buyer closes it after signing | The payment runs on. The goods are in the bag at the next visit |
| Wallet refuses | "Nothing was paid." The page may show the same payment to the wallet again. A new one is made once the old one is dead |
| Wallet takes longer than half a minute | `too_late`. Nothing was paid; try again |
| Wallet changes the payment | `payment_changed`, not sent. Network fees and Lighthouse checks are allowed |
| Node does not answer | Nothing is given back and nothing handed over until it does. New holds are refused after a failed check |
| Node knows the payment only later | Every question names the slot it must have seen |
| Server restarts | All open sales are read from the database and followed again |
| Payment lands and fails (a check of the wallet, not enough money) | Nobody paid, except the small network fee. The reason is shown at once, the listing is free when the last block has passed |
| Payment lands in the last block | It counts |
| Two buyers | Holding is one conditional update from `listed` to `held`. The second gets 409 `held` |
| Same payment for two sales | Refused by the reference, and by a unique index on the signature |
| Seller unlinks or changes the wallet | A running sale pays the wallet it was fixed with. For the next buyer the linked one counts; without one the listing cannot be bought in the token |
| Buyer unlinks theirs | The sale runs on for the hero who started it |
| Seller cancels, changes the price, or the 7 days end | Not while held. Afterwards as usual |
| Treasury address or token changed in the settings | Running sales keep theirs. Listings in a token that is no longer set are hidden, and their goods can be taken back |
| Network changed in the settings | Running sales of the other network stay held and are named in the log. Finish them first |
| Payments turned off | No new holds. Open sales are followed as long as `SOLANA_RPC_URL` is there |
| Account of buyer or seller frozen | Told before the wallet opens. If it happens in between, the payment fails for both |
| Treasury's account closed or frozen | `till_closed` for buyers, an error in the log for the owner |

## Settings

| Name | Value |
|---|---|
| `TREASURY_WALLET` | The public address of the owner's wallet. Never a recovery phrase or key. |
| `MARKET_TOKEN` | `SOL`, or the mint address of the token |
| `SOLANA_NETWORK` | `devnet`, `testnet` or `mainnet`, written exactly like this. Real money only with `mainnet`. |
| `SOLANA_RPC_URL` | The node, https. It may contain a key, so it is never logged or sent to a browser. |

At the start `openTill()` asks the chain: does the node lead to that network (genesis hash), is the token usable, is the treasury a wallet, can it receive that token. If not, payments stay off and the log says what to do. If the node does not answer, it is asked again every minute.

## What the owner does
**First on devnet**
1. Phantom: Settings, Developer Settings, Testnet Mode, Solana Devnet. Get free devnet SOL at https://faucet.solana.com for a buyer's and a treasury wallet.
2. Set `MARKET_TOKEN=SOL`, `SOLANA_NETWORK=devnet`, `SOLANA_RPC_URL=https://api.devnet.solana.com`, `TREASURY_WALLET=` the treasury's address. Start the server and read the log.
3. Sell something from one account to another, each with its own wallet linked. Compare the transaction in the explorer: two transfers, 97.5% and 2.5%.
4. Refuse once in the wallet, wait a minute once before confirming, close the browser once after confirming.
5. The same with a token made on devnet, and with every wallet that is to be named in the game, on a computer and in the wallet's own phone browser.

**Then for real**, after "To be clarified": an account with a node service (not the public one), the treasury must hold a first small amount of the token, then `SOLANA_NETWORK=mainnet`. Buy one cheap listing yourself and compare both amounts before telling anybody. Solana addresses have no check digit that would show a typing error: copy, never type.

## For the next builder

### Rows
- Listing: `currency` gets a second value `coin`, with `mint` (null for SOL) and `network`; `state` `listed | held | sold`; `saleId`. `price` in the smallest unit.
- `TokenSale`: `listingId`, buyer and seller (hero and account), `terms` from `agree()`, `attempts` (what `offer()` returned plus `signature`, `wire`, `refused`), `until`, `cancelled`, `state`, `paidWith`, `at`, `lookedAgain`. Unique index on `paidWith` where it is a string, unique on `terms.reference`, and one open sale for each buying account.

### Order of steps (this is what the guarantee rests on)
1. **Hold**: `agree()`, then one database transaction: listing `listed -> held` (conditional), sale created. Check here everything that could stop handing over.
2. **Offer**: refuse unless the sale has no try yet or `look()` says `dead`. `offer()`, save the try, then answer. If saving fails, nothing leaves the server. Two requests at once must not both save.
3. **Pay**: `accept()`, save `signature` and `wire` on that try with a conditional update (only while it has none), wait for the majority write, then `send()`. Save what it returns as `refused`.
4. **Follow**: a loop over all open sales every 2 seconds, also after a start: `look()`, then `verdict()`. `hand over` is one database transaction: `paidWith` set, goods moved, listing sold, record written; repeat it until it succeeds. `release` puts the listing back. On `wait`, with a `wire`, no `refused` and `left > 0`: `send(..., { again: true })`.
5. Limits against holding things for fun: one open sale for each account, the same listing not twice in 10 minutes for one buyer, 10 holds an hour. Holding needs enough money in the wallet, because `offer()` checks it: do the first offer together with the hold and give the listing back at once if it is refused.

The handing over is the function the Gold market has already. `shared/src/coins.js` needs one line in `shared/src/index.js`. In `feeOf()` a token must not go through `price * 25` as a number: use `splitPrice()`.

### Routes
All need the session, and `fromOurPage` like the wallet routes.

| Call | Answer |
|---|---|
| `GET /api/market/coin` | `null` when off, else `{ network, mint, symbol, name, decimals }` |
| `POST /api/market/pay/hold { listingId, price }` | `{ sale }`; 409 `held`, `changed`, `no_wallet`, `same_wallet`, `not_enough`, `no_sol`, `seller_cannot`, `till_closed`, 503 `coin_off` |
| `POST /api/market/pay/offer { saleId }` | `{ sale, transaction }` (base64). 409 `wait` with `left` while an earlier one can still land |
| `POST /api/market/pay/signed { saleId, transaction }` | `{ sale }`; 422 `payment_changed`, `not_signed` |
| `POST /api/market/pay/cancel { saleId }` | `{ sale }`: free as soon as no payment can land |
| `GET /api/market/pay/:saleId` | `{ sale }`, also after a reload |

`sale = { id, state, listingId, price, fee, gets, coin, network, to, seconds, networkFee, deposit, signature, reason }`, never the other side's full address before payment. WebSocket to the buyer `{ t: 'sale', sale }` on every change; to the seller the existing `sold`, with `currency`.

### Pages
- A price in a token shows amount and symbol, never an exchange rate, and the mint address is one click away with a link to the explorer, because anybody can make a token of the same name. On devnet it says "Test network, no real value".
- Before the wallet opens, everything is on the page: you pay, the seller gets, the fee, the network fee, and if so "The seller's wallet has never held X. Opening its account costs you about 0.0008 SOL." Then one button: "Pay in Phantom". The transaction is fetched with that click, because the half minute starts there. Say so: "Confirm within 30 seconds."
- Say once, before the first listing or purchase in a token: "Payments on Solana are public. Everyone can see which wallet paid which, and that it was for this game. They cannot be undone, not by us either."
- While waiting: "Waiting for your wallet", "Payment sent", "Paid. It is in your bag." After an expired try: "Nothing was paid."
- Wallet: Wallet Standard `solana:signTransaction` with `chain: 'solana:devnet'` or `'solana:mainnet'`, version 0 in `supportedTransactionVersions`, and the account must be the linked one. Never use sign-and-send.
- The Vault now says that a wallet never pays. That sentence has to change when this goes live.

## What was tried
`node server/scripts/try-payment.mjs` makes one real sale in SOL and one in a new Token-2022 token on devnet, with throwaway keys. It waits for somebody to give its address 0.1 free SOL. Its preparations ran without an error in the node's simulation.
- 35 tests with keys made in the test, among them the 300 random markets with closed browsers, changed payments, wallets that send by themselves, silent and lagging nodes, frozen accounts and restarts.
- 300 random transactions compared with the official library `@solana/kit`: same contents, same account roles.
- Devnet, without sending: a sale in a real pump.fun coin with a new account for the seller, and one in SOL, both ran without an error in the node's simulation (37,045 of 200,000 units). So did one with a Lighthouse check, and one whose check fails stopped the whole payment.
- Devnet, sent: a signed payment from an empty wallet was refused, followed, and declared dead after 48 seconds.
- **Not done: a real sale that lands.** It needs devnet SOL. The network's own faucet for programs is closed, and the faucet's website asks automated visitors not to use it. Real Phantom, Solflare and Backpack have not been tried either.

**A library?** `@solana/kit` would be the choice if this ever does more than two transfers, above all for version 1 or a program of our own. For now about 200 lines do it, checked against that library, and nothing new can slip into a server that decides about money. An independent review of this part before real money is worth more than either.

## To be clarified before real money
Not legal advice: questions for people who may give it, for the countries where players live. The document asks for the same in sections 5, 12 and 16.
1. May the game take part in payments between players at all, and does taking a fee need a licence, even though it never holds the money?
2. Is the token something that needs permission or a published document before it is offered or used, and what may be said about it?
3. Are items found by chance and sold for a token gambling, or an age-rated feature? From what age may somebody take part?
4. Do sellers and buyers have to be identified, and countries or people under sanctions excluded?
5. Taxes: on the fee in the treasury, on what sellers earn, and what has to be reported or invoiced.
6. Consumer rights: refunds although a payment cannot be undone, complaints, stolen accounts, terms of use, and who answers for items that change or a game that closes.
7. Privacy: addresses and sales on a public chain can be tied to a person and never deleted.
8. Rules of pump.fun, the wallets, the node service, the hosting and any app store.
9. Who holds the treasury's key, with how many signatures, and what happens when it is lost.
