import { Router } from 'express';
import { z } from 'zod';
import { WALLET_KINDS } from '@ascension/shared';
import { body, fromOurPage, signedIn, walletLimit } from '../middleware/index.js';
import { Account } from '../models/index.js';
import { signIn } from '../services/auth.js';
import { meView } from '../services/characters.js';
import {
  WALLET_COOKIE, browserSecret, createChallenge, forgetBrowser, holderOf, joinWithWallet, linkWallet, loginWithWallet, unlinkWallet, walletCookie, walletsAt,
} from '../services/wallets.js';

const UNREADABLE = 'The wallet’s answer could not be read. Try again, or use another wallet.';
const purpose = z.enum(['link', 'login']);
/** Wallets give it as a number or as text like 0x1237. */
const chainId = z.union([z.number(), z.string().max(20)], UNREADABLE).transform(Number).pipe(z.number(UNREADABLE).int(UNREADABLE).min(1, UNREADABLE));
const question = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('solana'), purpose }),
  z.object({ kind: z.literal('evm'), purpose, address: z.string(UNREADABLE).max(42, UNREADABLE), chainId }),
], 'Choose a wallet.');

const nonce = z.string(UNREADABLE).regex(/^[0-9a-f]{32}$/, UNREADABLE);
/** Only a label, cut to size later. */
const name = z.string(UNREADABLE).optional();
const base64 = (max) => z.string(UNREADABLE).max(max, UNREADABLE).regex(/^[A-Za-z0-9+/]+={0,2}$/, UNREADABLE);
const answer = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('solana'), nonce, name, signature: base64(120), signedMessage: base64(4000) }),
  // Contract wallets sign with none or thousands of digits. They get this far to be told that they do not work here.
  z.object({ kind: z.literal('evm'), nonce, name, signature: z.string(UNREADABLE).max(16_000, UNREADABLE).regex(/^0x([0-9a-fA-F]{2})*$/, UNREADABLE) }),
], 'Choose a wallet.');

/** The proof of a new wallet is for the person who gave it: it ends when somebody signs in or out in this browser. */
export async function forgetWallet(req, res) {
  if (!(WALLET_COOKIE in req.cookies)) return;
  await forgetBrowser(req.cookies[WALLET_COOKIE]);
  const { maxAge, ...options } = walletCookie;
  res.clearCookie(WALLET_COOKIE, options);
}

export function walletRoutes() {
  const r = Router();
  // Browsers leave Origin out when they only read, some pages leave out Referer, and the development proxy changes the host.
  r.get('/options', (req, res) => res.json(walletsAt({ page: req.get('origin') ?? req.get('referer'), host: req.host })));

  const post = (path, ...handlers) => r.post(path, fromOurPage, walletLimit, ...handlers);
  const me = async (accountId) => ({ me: await meView(await Account.findById(accountId)) });
  const enter = async (account, req, res) => {
    await forgetWallet(req, res);
    signIn(account, res).json({ me: await meView(account) });
  };

  /** Give this browser a secret, or keep the one it has. Its hash stands for the browser. */
  const browser = (req, res) => {
    const secret = browserSecret(req.cookies[WALLET_COOKIE]);
    res.cookie(WALLET_COOKIE, secret, walletCookie);
    return holderOf(secret);
  };
  const linking = (req, res, next) => (req.input.purpose === 'link' ? signedIn(req, res, next) : next());
  post('/challenge', body(question), linking, async (req, res) => {
    const holder = req.account ? String(req.account._id) : browser(req, res);
    res.json(await createChallenge({ ...req.input, holder, origin: req.origin }));
  });
  post('/login', body(answer), async (req, res) => {
    const { account, wallet, secret } = await loginWithWallet(req.cookies[WALLET_COOKIE], req.input);
    if (account) return enter(account, req, res);
    return res.cookie(WALLET_COOKIE, secret, walletCookie).json({ unknown: true, kind: wallet.kind, address: wallet.address });
  });
  post('/join', async (req, res) => enter(await joinWithWallet(req.cookies[WALLET_COOKIE]), req, res));

  post('/link', signedIn, body(answer), async (req, res) => {
    await linkWallet(req.account, req.input);
    res.json(await me(req.account._id));
  });
  post('/unlink', signedIn, body(z.object({ kind: z.enum(WALLET_KINDS, 'Choose a wallet.') })), async (req, res) => {
    await unlinkWallet(req.account, req.input.kind);
    res.json(await me(req.account._id));
  });
  return r;
}
