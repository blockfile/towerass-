import crypto from 'node:crypto';
import { config } from '../config/env.js';
import { ownCookie } from '../lib/cookies.js';
import { GameError } from '../lib/errors.js';
import { parseAddress, recoverSigner, siweText } from '../lib/evm.js';
import { solanaSigner } from '../lib/solana.js';
import { withTransaction } from '../lib/tx.js';
import { Account, WalletChallenge, WalletLink } from '../models/index.js';

const CHALLENGE_MS = 5 * 60_000;
const PROOF_MS = 10 * 60_000;
const EVM_SIGNATURE = 2 + 65 * 2;
/** Plain ASCII and never a hero's name: Phantom refuses other letters without telling the player. */
const STATEMENT = {
  link: 'Connect this wallet to your account in The Ascension. This is free and moves nothing.',
  login: 'Sign in to The Ascension with this wallet. This is free and moves nothing.',
};

/** Ties a wallet's answer to the browser that asked, so a link cannot sign somebody in to another person's account. */
export const WALLET_COOKIE = ownCookie('ascension_wallet');
export const walletCookie = { httpOnly: true, sameSite: 'strict', secure: config.production, path: '/', maxAge: CHALLENGE_MS + PROOF_MS };
// cookie-parser can make an object or a list of one.
const isSecret = (cookie) => typeof cookie === 'string' && /^[\w-]{43}$/.test(cookie);
const newSecret = () => crypto.randomBytes(32).toString('base64url');
export const browserSecret = (cookie) => (isSecret(cookie) ? cookie : newSecret());
export const holderOf = (secret) => crypto.createHash('sha256').update(secret).digest('hex');

const expired = () => new GameError(410, 'challenge_expired', 'That request has expired or was already used. Try again.');
const taken = () => new GameError(409, 'wallet_taken', 'This wallet belongs to another account. Sign in with it, or choose a different wallet.');

function browserHolder(cookie) {
  if (!isSecret(cookie)) throw expired();
  return holderOf(cookie);
}

/** Whether wallets work at the address a page was opened from, and an address where they do. Only to show: see fromOurPage(). */
export function walletsAt({ page, host }) {
  const opened = URL.canParse(page) ? new URL(page).origin : null;
  const here = config.origins.find((origin) => (opened ? origin === opened : new URL(origin).host === host));
  return { on: !!here, origin: here ?? config.origins[0] ?? null };
}

/** `origin` must be one of ours: it is what the wallet shows and what makes a text from another site worthless. */
export async function createChallenge({ kind, purpose, holder, origin, address, chainId }) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + CHALLENGE_MS);
  const statement = STATEMENT[purpose];
  const asked = {};
  if (kind === 'solana') {
    asked.input = {
      domain: new URL(origin).host, statement, uri: origin, version: '1', nonce,
      issuedAt: issuedAt.toISOString(), expirationTime: expiresAt.toISOString(),
    };
  } else {
    asked.address = parseAddress(address);
    if (!asked.address) throw new GameError(400, 'bad_address', 'The wallet gave an address that is not valid. Try another account or wallet.');
    asked.message = siweText({ origin, address: asked.address, statement, chainId, nonce, issuedAt, expiresAt });
  }
  await WalletChallenge.deleteMany({ holder, purpose, kind });
  await WalletChallenge.create({ _id: nonce, kind, purpose, holder, expiresAt, ...asked });
  return kind === 'solana' ? { nonce, input: asked.input } : { nonce, message: asked.message };
}

/** The wallet's own name for itself, reduced to plain characters. */
const plainName = (name = '') =>
  [...name.replace(/[^\p{L}\p{N}\p{P} ]|\p{Default_Ignorable_Code_Point}/gu, '').replace(/ +/g, ' ').trim()].slice(0, 40).join('').trim() || null;

/** Use up a challenge and return the wallet it proves. Right or wrong, an answer counts once. */
async function prove({ purpose, holder, kind, nonce, signature, signedMessage, name }) {
  const asked = await WalletChallenge.findOneAndDelete({ _id: nonce, purpose, holder, kind, expiresAt: { $gt: new Date() } }).lean();
  if (!asked) throw expired();
  if (kind === 'evm' && signature.length !== EVM_SIGNATURE) {
    throw new GameError(422, 'contract_wallet', 'Smart contract wallets do not work here yet. Use a normal wallet account.');
  }
  const address = kind === 'solana'
    ? solanaSigner(asked.input, Buffer.from(signedMessage, 'base64'), Buffer.from(signature, 'base64'))
    : recoverSigner(asked.message, signature);
  if (!address) throw new GameError(422, 'bad_signature', 'The wallet’s signature could not be verified. Try again, or use another wallet.');
  if (asked.address && asked.address !== address) {
    throw new GameError(422, 'wrong_signer', 'This was not signed by the account you chose. Choose the same account in your wallet and try again. Smart contract wallets do not work here yet.');
  }
  return { kind, address, name: plainName(name) };
}

/** Run fn(account, session) while no other request can change how this account is entered. */
const holding = (accountId, fn) =>
  withTransaction(async (session) => {
    // Every write to the account makes the others wait or start again. $inc, because setting the same value writes nothing.
    const account = await Account.findOneAndUpdate({ _id: accountId }, { $inc: { __v: 1 } }, { session });
    return fn(account, session);
  });

export async function linkWallet({ _id: accountId }, answer) {
  const wallet = await prove({ ...answer, purpose: 'link', holder: String(accountId) });
  try {
    await holding(accountId, async (_account, session) => {
      const mine = await WalletLink.findOne({ accountId, kind: wallet.kind }).session(session).lean();
      if (mine?.address === wallet.address) return;
      if (mine) throw new GameError(409, 'has_wallet', 'Your account already has a wallet of this kind. Disconnect it first.');
      await WalletLink.create([{ accountId, ...wallet }], { session });
    });
  } catch (err) {
    if (err?.code === 11000) throw taken();
    throw err;
  }
}

export async function unlinkWallet({ _id: accountId }, kind) {
  await holding(accountId, async (account, session) => {
    const links = await WalletLink.find({ accountId }).session(session).lean();
    if (!links.some((link) => link.kind === kind)) return;
    if (!account.passwordHash && links.length === 1) {
      throw new GameError(409, 'last_way_in', 'This wallet is the only way into your account. Add an email and password first.');
    }
    await WalletLink.deleteOne({ accountId, kind }, { session });
  });
}

/**
 * The account a wallet belongs to. For a wallet nobody has used it is null, and joinWithWallet(secret) works for a while.
 * That secret is new: somebody else may know the one the browser came with, and would get the account.
 */
export async function loginWithWallet(cookie, answer) {
  const holder = browserHolder(cookie);
  const wallet = await prove({ ...answer, purpose: 'login', holder });
  const link = await WalletLink.findOne({ kind: wallet.kind, address: wallet.address }).lean();
  if (link) return { account: await Account.findById(link.accountId), wallet };
  const secret = newSecret();
  const next = holderOf(secret);
  await WalletChallenge.deleteMany({ holder, purpose: 'join' });
  // What another tab has asked meanwhile stays answerable.
  await WalletChallenge.updateMany({ holder }, { holder: next });
  await WalletChallenge.create({ _id: crypto.randomBytes(16).toString('hex'), purpose: 'join', holder: next, expiresAt: new Date(Date.now() + PROOF_MS), ...wallet });
  return { account: null, wallet, secret };
}

/** Drop everything a browser has asked and proved. */
export async function forgetBrowser(cookie) {
  if (isSecret(cookie)) await WalletChallenge.deleteMany({ holder: holderOf(cookie) });
}

/** A new account for the wallet this browser has just proved. All or nothing, the proof included. */
export async function joinWithWallet(cookie) {
  const holder = browserHolder(cookie);
  try {
    return await withTransaction(async (session) => {
      const proof = await WalletChallenge.findOneAndDelete({ holder, purpose: 'join', expiresAt: { $gt: new Date() } }, { session }).lean();
      if (!proof) throw expired();
      const [account] = await Account.create([{}], { session });
      await WalletLink.create([{ accountId: account._id, kind: proof.kind, address: proof.address, name: proof.name }], { session });
      return account;
    });
  } catch (err) {
    if (err?.code === 11000) throw new GameError(409, 'wallet_taken', 'This wallet already has an account. Sign in with it instead.');
    throw err;
  }
}
