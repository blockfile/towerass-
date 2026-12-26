import { randomBytes } from 'node:crypto';
import { MARKET } from '@ascension/shared';
import { toBase58 } from './base58.js';
import { SOL, isAddress, readCoin, readTokenAccount } from './coin.js';
import { GameError } from './errors.js';
import { decodeAddress } from './solana.js';
import { RpcError } from './solanaRpc.js';
import {
  PROGRAM, computeLimit, computePrice, hasKey, memo, message, openTokenAccount, readTransaction, sendSol, sendToken, signedBy, tokenAccountOf, unsigned,
} from './solanaTx.js';

/**
 * Paying for a listing in a token: one transaction, signed by the buyer, that pays the seller and the treasury or
 * neither. Nothing here holds money or a key, and nothing here touches the database.
 *
 *   paySettings -> openTill          once, when the server starts
 *   agree -> offer -> accept -> send   once for a sale, offer again for a new try
 *   look -> verdict                  again and again until the sale is over
 *
 * The rules that keep a payment from being lost are in docs/superpowers/specs/2026-12-26-token-payments-design.md.
 */

const GENESIS = {
  mainnet: '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',
  devnet: 'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',
  testnet: '4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY',
};
const WRAPPED_SOL = 'So11111111111111111111111111111111111111112';
const FINAL = { commitment: 'finalized' };

/** Enough for our own instructions, about half of it, and for the checks a wallet adds. */
const COMPUTE = 200_000;
const BASE_FEE = 5000;
/** Millionths of a lamport. With the limit above the extra fee is between 2,000 and 200,000 lamports. */
const COMPUTE_PRICE = { least: 10_000, most: 1_000_000 };
/** A payment cannot land once the finalized chain is higher than its last block. A node's list of payments may lag a little behind that. */
export const SAFE_BLOCKS = 32;

/** The owner has to change something. */
export class SetupError extends Error {}

/** `{ on: false }`, with `missing` or `wrong` when some of the four are there, or everything openTill needs. */
export function paySettings(env = process.env) {
  const read = Object.fromEntries(['TREASURY_WALLET', 'MARKET_TOKEN', 'SOLANA_NETWORK', 'SOLANA_RPC_URL'].map((name) => [name, env[name]?.trim() ?? '']));
  const missing = Object.keys(read).filter((name) => !read[name]);
  if (missing.length === 4) return { on: false };
  if (missing.length) return { on: false, missing };
  const wrong = (text) => ({ on: false, wrong: text });
  const { TREASURY_WALLET: treasury, MARKET_TOKEN: token, SOLANA_NETWORK: network, SOLANA_RPC_URL: rpcUrl } = read;
  if (!Object.hasOwn(GENESIS, network)) return wrong('SOLANA_NETWORK must be devnet, testnet or mainnet.');
  if (!decodeAddress(treasury)) return wrong('TREASURY_WALLET is not a Solana address. It must be the public address of your wallet, never its recovery phrase or private key.');
  const sol = token.toUpperCase() === 'SOL';
  if (!sol && !isAddress(token)) return wrong('MARKET_TOKEN must be SOL or the mint address of a token.');
  if (token === WRAPPED_SOL) return wrong('MARKET_TOKEN is the address of wrapped SOL. Write SOL instead.');
  if (token === treasury) return wrong('TREASURY_WALLET and MARKET_TOKEN are the same address. The treasury is your wallet, the token is its mint.');
  const url = URL.canParse(rpcUrl) ? new URL(rpcUrl) : null;
  const local = url?.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
  if (url?.protocol !== 'https:' && !local) return wrong('SOLANA_RPC_URL must start with https://.');
  return { on: true, treasury, mint: sol ? null : token, network, rpcUrl };
}

const accounts = async (rpc, addresses) => (await rpc('getMultipleAccounts', [addresses, { encoding: 'base64', ...FINAL }])).value;
const leastIn = (rpc, size) => rpc('getMinimumBalanceForRentExemption', [size, FINAL]);

/**
 * Asks the chain whether the settings are true. Returns what sales need to know, with `warnings` for the owner. Throws
 * SetupError when the owner has to act, and RpcError when the node did not answer: then try again later.
 */
export async function openTill({ treasury, mint, network }, rpc) {
  if (await rpc('getGenesisHash') !== GENESIS[network]) throw new SetupError(`SOLANA_RPC_URL does not lead to ${network}, which is what SOLANA_NETWORK says.`);
  const { no, coin, warnings } = mint ? await readCoin(rpc, mint) : { coin: SOL, warnings: [] };
  if (no) throw new SetupError(`MARKET_TOKEN cannot be used: ${no}.`);
  if (!hasKey(treasury)) {
    warnings.push('TREASURY_WALLET has no private key of its own. That is right for the vault of a shared wallet such as Squads, and wrong for everything else.');
  }

  const treasuryAccount = mint ? tokenAccountOf(treasury, mint, coin.program) : null;
  const [wallet, holding] = await accounts(rpc, mint ? [treasury, treasuryAccount] : [treasury]);
  if (wallet && (wallet.owner !== PROGRAM.system || wallet.executable)) {
    throw new SetupError('TREASURY_WALLET is not a wallet. It may be a token account or the token itself: use the address your wallet shows for receiving.');
  }
  if (!mint && (wallet?.lamports ?? 0) < await leastIn(rpc, 0)) throw new SetupError('TREASURY_WALLET has no SOL yet. Send it a little, so that small fees can arrive.');
  if (mint) {
    const held = readTokenAccount(holding, { owner: treasury, coin });
    if (!held) throw new SetupError(`TREASURY_WALLET cannot receive ${coin.symbol} yet. Send it any small amount of ${coin.symbol} once.`);
    if (held.bad) throw new SetupError(`TREASURY_WALLET cannot receive ${coin.symbol}: ${held.bad}.`);
    if (held.needsMemo) throw new SetupError(`The treasury’s account for ${coin.symbol} demands a memo with every payment. Turn that off.`);
  }
  return { network, coin, treasury, treasuryAccount, warnings };
}

/** `fee` is rounded up to a whole unit, and the two always make the price. In BigInt, because price times 25 is too large for a number. */
export function splitPrice(price) {
  if (!Number.isSafeInteger(price) || price < 2) throw new GameError(400, 'bad_price', 'That price is not possible. Choose a different one.');
  const fee = Number((BigInt(price) * BigInt(Math.round(MARKET.fee * 1000)) + 999n) / 1000n);
  return { fee, gets: price - fee };
}

/**
 * What a sale is about, fixed for good when the listing is held: later changes of wallets or settings do not touch it.
 * `id` names the sale in the payment's memo, for everyone to read. Plain data, to be saved with the sale.
 */
export function agree(till, { id, buyer, seller, price }) {
  if (buyer === seller) throw new GameError(409, 'same_wallet', 'This listing pays into your own wallet. Use Gold to pass things between your heroes.');
  const { network, coin, treasury, treasuryAccount } = till;
  const account = (wallet) => (coin.mint ? tokenAccountOf(wallet, coin.mint, coin.program) : null);
  return {
    network, coin, price, ...splitPrice(price), buyer, seller, treasury,
    buyerAccount: account(buyer), sellerAccount: account(seller), treasuryAccount,
    reference: toBase58(randomBytes(32)), memo: `The Ascension, market sale ${id}`,
  };
}

/** The part of the transaction that has to come back from the wallet exactly as it is. */
function payment({ coin, buyer, seller, treasury, buyerAccount, sellerAccount, treasuryAccount, gets, fee, reference, memo: text }, opensAccount) {
  if (!coin.mint) {
    return [memo(text), sendSol({ from: buyer, to: seller, lamports: gets, reference }), sendSol({ from: buyer, to: treasury, lamports: fee, reference })];
  }
  const { mint, program, decimals } = coin;
  const pay = (to, units) => sendToken({ from: buyerAccount, mint, to, owner: buyer, units, decimals, program, reference });
  return [
    ...(opensAccount ? [openTokenAccount({ payer: buyer, account: sellerAccount, owner: seller, mint, program })] : []),
    // Directly before the seller's payment, because some accounts take only payments with a memo there.
    memo(text), pay(sellerAccount, gets), pay(treasuryAccount, fee),
  ];
}

const refuse = (code, text) => new GameError(409, code, text);

/** Why a transaction would fail or has failed, for the buyer. `err` is the network's own word for it. */
export function whyNot(err, { coin }) {
  const custom = err?.InstructionError?.[1]?.Custom;
  if (err === 'BlockhashNotFound') return { code: 'too_late', text: 'The wallet took too long, so the payment was not sent. Nothing was paid. Try again and confirm within half a minute.' };
  if (['AccountNotFound', 'InvalidAccountForFee', 'InsufficientFundsForFee'].includes(err) || err?.InsufficientFundsForRent) {
    return { code: 'no_sol', text: 'Your wallet does not have enough SOL for the network’s fees. Nothing was paid. Add a little SOL and try again.' };
  }
  if (custom === 1) return { code: 'not_enough', text: `Your wallet does not have enough ${coin.symbol}. Nothing was paid.` };
  if (custom === 17) return { code: 'frozen', text: `One of the ${coin.symbol} accounts is frozen, so the payment is not possible. Nothing was paid.` };
  return { code: 'would_fail', text: 'The network would not accept this payment. Nothing was paid. Try again in a moment.' };
}

/** In the middle to upper range of what others paid just now for the same accounts. */
async function computePriceNow(rpc, { buyer, buyerAccount, treasury, treasuryAccount }) {
  const recent = await rpc('getRecentPrioritizationFees', [[buyerAccount ?? buyer, treasuryAccount ?? treasury]]);
  const fees = recent.map((slot) => slot.prioritizationFee).sort((a, b) => a - b);
  return Math.min(COMPUTE_PRICE.most, Math.max(COMPUTE_PRICE.least, fees[Math.floor(fees.length * 0.75)] ?? 0));
}

/**
 * One try at paying: `{ transaction, blockhash, slot, lastBlock, opensAccount, networkFee, deposit }`. The transaction (base64)
 * goes to the buyer's wallet. It can land for about 30 seconds and never after `lastBlock`. The buyer also pays
 * `networkFee` and, when the seller has never had this token, `deposit` for the seller's account, both in lamports.
 * Everything is saved with the sale before the buyer gets it, and the buyer gets it once: a wallet asked twice could sign
 * two versions that both land. So there is no new offer for a sale until look() calls the last one dead.
 */
export async function offer(rpc, terms) {
  const { coin, price, gets, fee, buyer, seller, treasury } = terms;
  const [[mine, theirs, house, ...held], least, computePriceMicro] = await Promise.all([
    accounts(rpc, [buyer, seller, treasury, ...(coin.mint ? [terms.buyerAccount, terms.sellerAccount, terms.treasuryAccount] : [])]),
    leastIn(rpc, 0),
    computePriceNow(rpc, terms),
  ]);
  const networkFee = BASE_FEE + Math.ceil((COMPUTE * computePriceMicro) / 1_000_000);
  let opensAccount = false;
  let deposit = 0;
  if (coin.mint) {
    const [mineHeld, theirsHeld, houseHeld] = held.map((account, i) => readTokenAccount(account, { owner: [buyer, seller, treasury][i], coin }));
    if (!houseHeld || houseHeld.bad) throw refuse('till_closed', `Listings in ${coin.symbol} cannot be paid right now. Nothing was paid. Try again later.`);
    if (mineHeld?.bad) throw refuse('frozen', `Your wallet cannot pay with ${coin.symbol}: ${mineHeld.bad}. Nothing was paid.`);
    if ((mineHeld?.units ?? 0n) < BigInt(price)) throw refuse('not_enough', whyNot({ InstructionError: [0, { Custom: 1 }] }, terms).text);
    if (theirsHeld?.bad) throw refuse('seller_cannot', `The seller’s wallet cannot receive ${coin.symbol} right now. Nothing was paid. Choose another listing.`);
    opensAccount = !theirsHeld;
    // Accounts of the newer token program carry a mark of five bytes that ties them to their wallet.
    if (opensAccount) deposit = await leastIn(rpc, coin.program === PROGRAM.token2022 ? 170 : 165);
  } else {
    if ((theirs?.lamports ?? 0) + gets < least) throw refuse('too_small', 'This payment is too small for the seller’s wallet, which has no SOL yet. Nothing was paid. Choose another listing.');
    if ((house?.lamports ?? 0) + fee < least) throw refuse('till_closed', 'Listings in SOL cannot be paid right now. Nothing was paid. Try again later.');
  }
  const left = (mine?.lamports ?? 0) - networkFee - deposit - (coin.mint ? 0 : price);
  if (!coin.mint && mine && mine.lamports < price) throw refuse('not_enough', whyNot({ InstructionError: [0, { Custom: 1 }] }, terms).text);
  // The network lets a wallet be empty or hold at least this much, nothing between.
  if (left !== 0 && left < least) throw refuse('no_sol', whyNot('InsufficientFundsForFee', terms).text);

  const instructions = [computeLimit(COMPUTE), computePrice(computePriceMicro), ...payment(terms, opensAccount)];
  const build = (blockhash) => unsigned(message({ payer: buyer, blockhash, instructions })).toString('base64');
  const { value: tried } = await rpc('simulateTransaction', [build(terms.reference), { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, ...FINAL }]);
  if (tried.err) {
    const { code, text } = whyNot(tried.err, terms);
    throw refuse(code, text);
  }
  // Last, because the half minute starts here.
  const { context, value } = await rpc('getLatestBlockhash', [FINAL]);
  return { transaction: build(value.blockhash), blockhash: value.blockhash, slot: context.slot, lastBlock: value.lastValidBlockHeight, opensAccount, networkFee, deposit };
}

const same = (a, b) =>
  a.program === b.program && a.data.equals(b.data) && a.accounts.length === b.accounts.length && a.accounts.every((address, i) => address === (b.accounts[i].address ?? b.accounts[i]));

/** What wallets add: a different network fee, and checks that can only stop the transaction. */
function walletsOwn({ program, data }) {
  if (program === PROGRAM.budget) return data[0] >= 1 && data[0] <= 4;
  // 2 to 15 look at accounts and the clock. 0 and 1 write, 16 and 17 call other programs.
  return program === PROGRAM.lighthouse && data[0] >= 2 && data[0] <= 15;
}

/**
 * What came back from the wallet, compared with what it was given. Returns `{ signature, wire }` for a transaction that
 * pays exactly as agreed. The caller saves both before it sends anything.
 */
export function accept(terms, attempt, signedTransaction) {
  const changed = (what) => new GameError(422, 'payment_changed', `Your wallet gave back a different payment (${what}), so it was not sent. Nothing was paid. Try again, or use another wallet.`);
  let tx;
  const wire = Buffer.from(signedTransaction, 'base64');
  try {
    tx = readTransaction(wire);
  } catch (err) {
    throw changed(err.message);
  }
  if (tx.signatures.length !== 1 || tx.keys[0] !== terms.buyer) throw changed('another wallet pays');
  // With another blockhash it could land after the listing went to somebody else.
  if (tx.blockhash !== attempt.blockhash) throw changed('another time limit');
  const wanted = payment(terms, attempt.opensAccount);
  const rest = tx.instructions.filter((instruction) => !walletsOwn(instruction));
  if (rest.length !== wanted.length || !rest.every((instruction, i) => same(instruction, wanted[i]))) throw changed('other contents');
  if (!signedBy(terms.buyer, tx.signed, tx.signatures[0])) throw new GameError(422, 'not_signed', 'The payment was not signed by the wallet that is connected to your account. Nothing was paid. Choose that account in your wallet and try again.');
  return { signature: toBase58(tx.signatures[0]), wire: wire.toString('base64') };
}

/**
 * Hands a signed transaction to the network. Returns null, or why the node would not take it: then it is not worth
 * sending again. After null it is safe and useful to repeat this with `again` while look() waits, because the network
 * can drop a transaction. Neither answer says how the sale ends: only look() does.
 */
export async function send(rpc, terms, { slot }, wire, { again = false } = {}) {
  try {
    await rpc('sendTransaction', [wire, { encoding: 'base64', skipPreflight: again, preflightCommitment: 'finalized', maxRetries: 0, minContextSlot: slot }]);
    return null;
  } catch (err) {
    if (!(err instanceof RpcError)) throw err;
    if (!err.data?.err || err.data.err === 'AlreadyProcessed') return null;
    return whyNot(err.data.err, terms);
  }
}

/** Whether a transaction, of whatever shape, brought the seller and the treasury what they are owed. */
export function arrived({ coin, seller, treasury, sellerAccount, treasuryAccount, gets, fee }, { transaction, meta }) {
  if (!meta || meta.err) return false;
  const addresses = [...transaction.message.accountKeys, ...(meta.loadedAddresses?.writable ?? []), ...(meta.loadedAddresses?.readonly ?? [])];
  const gained = new Map();
  const add = (address, units) => gained.set(address, (gained.get(address) ?? 0n) + units);
  if (coin.mint) {
    const ours = (list) => (list ?? []).filter((held) => held.mint === coin.mint);
    for (const held of ours(meta.postTokenBalances)) add(addresses[held.accountIndex], BigInt(held.uiTokenAmount.amount));
    for (const held of ours(meta.preTokenBalances)) add(addresses[held.accountIndex], -BigInt(held.uiTokenAmount.amount));
  } else {
    addresses.forEach((address, i) => add(address, BigInt(meta.postBalances[i]) - BigInt(meta.preBalances[i])));
  }
  const owed = new Map();
  for (const [address, units] of [[sellerAccount ?? seller, gets], [treasuryAccount ?? treasury, fee]]) owed.set(address, (owed.get(address) ?? 0n) + BigInt(units));
  return [...owed].every(([address, units]) => (gained.get(address) ?? 0n) >= units);
}

/** Every finalized transaction that names the sale's reference, newest first, as seen from `slot` or later. */
async function found(rpc, reference, slot) {
  const all = [];
  for (;;) {
    const page = await rpc('getSignaturesForAddress', [reference, { ...FINAL, limit: 1000, minContextSlot: slot, ...(all.length && { before: all.at(-1).signature }) }]);
    all.push(...page);
    if (page.length < 1000) return all;
  }
}

/**
 * What has become of a sale's payment. `attempts` are all that were ever offered, with the `signature` where one came back.
 *
 *   paid      finalized, with its `signature` and `slot`. This cannot be undone any more.
 *   dead      nothing was paid and none of the attempts can ever land.
 *   waiting   neither is certain yet. Also when the node does not answer: silence proves nothing.
 *
 * `failed` says why an attempt landed without paying. `left` is how many blocks the newest attempt still has.
 */
export async function look(rpc, terms, attempts) {
  try {
    const clock = await rpc('getEpochInfo', [FINAL]);
    const signatures = attempts.map((attempt) => attempt.signature).filter(Boolean);
    let failed = null;
    if (signatures.length) {
      const { context, value } = await rpc('getSignatureStatuses', [signatures, { searchTransactionHistory: true }]);
      // Another node of the same service may have answered, one that is behind the clock.
      if (context.slot < clock.absoluteSlot) return { state: 'waiting' };
      for (const [i, status] of value.entries()) {
        if (!status) continue;
        if (status.confirmationStatus !== 'finalized') return { state: 'waiting' };
        // accept() has compared every byte that this signature stands for.
        if (!status.err) return { state: 'paid', signature: signatures[i], slot: status.slot };
        failed = whyNot(status.err, terms);
      }
    }
    const lastBlock = Math.max(...attempts.map((attempt) => attempt.lastBlock));
    const left = Math.max(0, lastBlock - clock.blockHeight);
    const over = clock.blockHeight > lastBlock + SAFE_BLOCKS;
    // Somebody may have sent what they signed without telling us, so an attempt without an answer is searched for.
    if (over || signatures.length < attempts.length) {
      for (const { signature, slot, err } of await found(rpc, terms.reference, clock.absoluteSlot)) {
        if (err) continue;
        if (signatures.includes(signature)) return { state: 'paid', signature, slot };
        const tx = await rpc('getTransaction', [signature, { encoding: 'json', maxSupportedTransactionVersion: 1, ...FINAL }]);
        if (!tx) return { state: 'waiting', left };
        if (arrived(terms, tx)) return { state: 'paid', signature, slot };
      }
    }
    return { state: over ? 'dead' : 'waiting', failed, left };
  } catch (err) {
    if (err instanceof RpcError) return { state: 'waiting', unreachable: err.message };
    throw err;
  }
}

/**
 * What to do with a held listing: `hand over`, `release` (back into the Market) or `wait`. `seen` comes from look(), or
 * is null when nothing was ever offered. Running out of time or cancelling never releases a listing by itself.
 */
export function verdict({ attempts, until, cancelled = false }, seen, now = Date.now()) {
  if (seen?.state === 'paid') return 'hand over';
  if (attempts.length && seen?.state !== 'dead') return 'wait';
  return cancelled || now >= until ? 'release' : 'wait';
}
