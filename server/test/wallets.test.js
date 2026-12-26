import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { siwsText } from '@ascension/shared';
import { createApp } from '../src/app.js';
import { config } from '../src/config/env.js';
import { ensureCollections } from '../src/db/connect.js';
import { parseAddress, recoverSigner } from '../src/lib/evm.js';
import { decodeAddress, solanaSigner } from '../src/lib/solana.js';
import { Account, WalletChallenge, WalletLink } from '../src/models/index.js';
import { login } from '../src/services/auth.js';
import { database, pause, serve, unique } from './support/harness.js';
import { base58, evmWallet, librarySigner, solanaWallet } from './support/wallets.js';

const ORIGIN = 'http://localhost:5180';
const KINDS = [{ kind: 'solana', wallet: solanaWallet }, { kind: 'evm', wallet: evmWallet }];

let stopDb;
let s;
beforeAll(async () => {
  stopDb = await database();
  s = await serve();
});
afterAll(async () => {
  await s?.stop();
  await stopDb?.();
});

/** A browser with its own cookies, on one of our own pages unless a test says otherwise. */
function browser(app = `http://${s.host}`) {
  const agent = request.agent(app);
  const post = (path, data = {}, headers = {}) => agent.post(`/api${path}`).set({ Origin: ORIGIN, ...headers }).send(data);
  const ask = async (wallet, purpose) => (await post('/wallet/challenge', { kind: wallet.kind, purpose, ...wallet.ask }).expect(200)).body;
  return {
    agent, post, ask,
    link: async (wallet, more) => post('/wallet/link', { ...wallet.sign(await ask(wallet, 'link')), ...more }),
    login: async (wallet, more) => post('/wallet/login', { ...wallet.sign(await ask(wallet, 'login')), ...more }),
    unlink: (kind) => post('/wallet/unlink', { kind }),
    me: async () => (await agent.get('/api/me').expect(200)).body,
  };
}
async function member() {
  const b = browser();
  const email = `${unique()}@test.dev`;
  await b.post('/auth/register', { email, password: 'correct horse' }).expect(201);
  return Object.assign(b, { email });
}
/** Somebody whose account started with this wallet. */
async function walker(wallet) {
  const b = browser();
  expect((await b.login(wallet).then(ok)).unknown).toBe(true);
  await b.post('/wallet/join').expect(200);
  return b;
}
const ok = (res) => {
  expect(res.body.error).toBeUndefined();
  expect(res.status).toBe(200);
  return res.body;
};
const refused = (res, status, code) => {
  expect(res.body.error?.code).toBe(code);
  expect(res.status).toBe(status);
};

describe.each(KINDS)('a $kind wallet', ({ kind, wallet: make }) => {
  it('is connected to an account, then signs in to it from another browser', async () => {
    const a = await member();
    const wallet = make();
    expect(await a.me()).toMatchObject({ email: a.email, hasPassword: true, wallets: [] });
    const { me } = ok(await a.link(wallet, { name: '  Fine\u202e   Wallet\u200b <3 ' }));
    expect(me.wallets).toEqual([{ kind, address: wallet.address, name: 'Fine Wallet 3' }]);

    const elsewhere = browser();
    const res = await elsewhere.login(wallet);
    expect(ok(res).me).toMatchObject({ email: a.email, wallets: [{ address: wallet.address }] });
    expect(res.headers['set-cookie'].join('\n')).toMatch(/ascension_wallet=;/);
    expect(await elsewhere.me()).toMatchObject({ email: a.email });
    // The same wallet again changes nothing.
    ok(await a.link(wallet));
    expect(await WalletLink.countDocuments({ address: wallet.address })).toBe(1);
  });

  it('starts a new account only when asked, and only once', async () => {
    const wallet = make();
    const b = browser();
    const accounts = await Account.countDocuments();
    expect(ok(await b.login(wallet, { name: 'Lantern' }))).toEqual({ unknown: true, kind, address: wallet.address });
    await b.agent.get('/api/me').expect(401);
    expect(await Account.countDocuments()).toBe(accounts);
    refused(await browser().post('/wallet/join'), 410, 'challenge_expired');

    const tries = await Promise.all([b.post('/wallet/join'), b.post('/wallet/join'), b.post('/wallet/join')]);
    expect(tries.map((r) => r.status).sort()).toEqual([200, 410, 410]);
    expect(await Account.countDocuments()).toBe(accounts + 1);
    const again = browser();
    expect(ok(await again.login(wallet)).me).toMatchObject({ email: null, hasPassword: false, characters: [], wallets: [{ kind, address: wallet.address, name: 'Lantern' }] });
    refused(await b.post('/wallet/join'), 410, 'challenge_expired');
  });

  it('counts an answer once, right or wrong, also when it comes twice at the same moment', async () => {
    const a = await member();
    const wallet = make();
    const answer = wallet.sign(await a.ask(wallet, 'link'));
    const both = await Promise.all([a.post('/wallet/link', answer), a.post('/wallet/link', answer)]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 410]);
    refused(await a.post('/wallet/link', answer), 410, 'challenge_expired');

    const visitor = browser();
    const good = wallet.sign(await visitor.ask(wallet, 'login'));
    refused(await visitor.post('/wallet/login', { ...good, signature: make().sign(await browser().ask(wallet, 'login')).signature }), 422, kind === 'evm' ? 'wrong_signer' : 'bad_signature');
    refused(await visitor.post('/wallet/login', good), 410, 'challenge_expired');
  });

  it('is refused when another key signed, or when the text was changed', async () => {
    const a = await member();
    const [wallet, other] = [make(), make()];
    const asked = await a.ask(wallet, 'link');
    const forged = { ...wallet.sign(asked), signature: other.sign(asked).signature };
    refused(await a.post('/wallet/link', forged), 422, kind === 'evm' ? 'wrong_signer' : 'bad_signature');

    const changes = kind === 'solana'
      ? [{ domain: 'evil.example' }, { uri: 'https://evil.example' }, { statement: 'Hello.' }, { version: '2' }, { nonce: '0'.repeat(32) }, { expirationTime: '2030-01-01T00:00:00.000Z' }]
      : [['localhost:5180', 'evil.example'], ['Connect', 'Lend'], ['4663', '1'], ['Version: 1', 'Version: 1 ']];
    for (const change of changes) {
      const question = await a.ask(wallet, 'link');
      const changed = kind === 'solana' ? wallet.sign(question, change) : wallet.sign({ ...question, message: question.message.replace(...change) });
      refused(await a.post('/wallet/link', changed), 422, kind === 'evm' ? 'wrong_signer' : 'bad_signature');
    }
    expect((await a.me()).wallets).toEqual([]);
  });

  it('has five minutes to answer, by the clock and not by the database clean-up', async () => {
    const a = await member();
    const wallet = make();
    const asked = await a.ask(wallet, 'link');
    const row = await WalletChallenge.findById(asked.nonce).lean();
    expect(row.expiresAt - Date.now()).toBeGreaterThan(290_000);
    expect(row.expiresAt - Date.now()).toBeLessThanOrEqual(300_000);
    await WalletChallenge.updateOne({ _id: asked.nonce }, { expiresAt: new Date(Date.now() - 1) });
    refused(await a.post('/wallet/link', wallet.sign(asked)), 410, 'challenge_expired');

    const b = browser();
    ok(await b.login(wallet));
    const proof = await WalletChallenge.findOne({ purpose: 'join', address: wallet.address }).lean();
    expect(proof.expiresAt - Date.now()).toBeGreaterThan(590_000);
    await WalletChallenge.updateOne({ _id: proof._id }, { expiresAt: new Date(Date.now() - 1) });
    refused(await b.post('/wallet/join'), 410, 'challenge_expired');
  });

  it('can be answered only by the account or the browser that asked, and only for what was asked', async () => {
    const [a, b] = [await member(), await member()];
    const wallet = make();
    const toLink = wallet.sign(await a.ask(wallet, 'link'));
    refused(await b.post('/wallet/link', toLink), 410, 'challenge_expired');
    refused(await a.post('/wallet/login', toLink), 410, 'challenge_expired');

    const visitor = browser();
    const toEnter = wallet.sign(await visitor.ask(wallet, 'login'));
    // Another browser without the cookie, and one with a cookie of its own.
    refused(await browser().post('/wallet/login', toEnter), 410, 'challenge_expired');
    const other = browser();
    await other.ask(wallet, 'login');
    refused(await other.post('/wallet/login', toEnter), 410, 'challenge_expired');
    refused(await a.post('/wallet/link', toEnter), 410, 'challenge_expired');
    // Holders already differ by purpose. This is the same holder with another purpose.
    await WalletChallenge.updateOne({ _id: toLink.nonce }, { purpose: 'login' });
    refused(await a.post('/wallet/link', toLink), 410, 'challenge_expired');
    await WalletChallenge.updateOne({ _id: toLink.nonce }, { purpose: 'link' });
    // None of that used up the real answers.
    ok(await a.post('/wallet/link', toLink));
    expect(ok(await visitor.post('/wallet/login', toEnter)).me.email).toBe(a.email);
  });

  it('replaces an earlier question, and keeps the other kind of wallet out of it', async () => {
    const b = browser();
    const wallet = make();
    const other = kind === 'evm' ? solanaWallet() : evmWallet();
    const first = wallet.sign(await b.ask(wallet, 'login'));
    const otherKind = other.sign(await b.ask(other, 'login'));
    const second = wallet.sign(await b.ask(wallet, 'login'));
    refused(await b.post('/wallet/login', first), 410, 'challenge_expired');
    ok(await b.post('/wallet/login', second));
    ok(await b.post('/wallet/login', otherKind));
    // The newest proof is the one that starts an account.
    expect(ok(await b.post('/wallet/join')).me.wallets).toMatchObject([{ address: other.address }]);
    expect(await WalletLink.countDocuments({ address: wallet.address })).toBe(0);
  });

  it('belongs to one account, and an account has one of each kind', async () => {
    const [a, b] = [await member(), await member()];
    const wallet = make();
    ok(await a.link(wallet));
    refused(await b.link(wallet), 409, 'wallet_taken');
    refused(await a.link(make()), 409, 'has_wallet');
    ok(await a.unlink(kind));
    ok(await b.link(wallet));
    expect((await a.me()).wallets).toEqual([]);

    const [c, d] = [await member(), await member()];
    const wanted = make();
    const race = await Promise.all([c.link(wanted), d.link(wanted)]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(race.find((r) => r.status === 409).body.error.code).toBe('wallet_taken');
    const e = await member();
    const [x, y] = [make(), make()];
    // One browser asks for both; the second question would replace the first, so the first is put back.
    const one = await e.ask(x, 'link');
    const kept = await WalletChallenge.findById(one.nonce).lean();
    const two = await e.ask(y, 'link');
    await WalletChallenge.create(kept);
    const pair = await Promise.all([e.post('/wallet/link', x.sign(one)), e.post('/wallet/link', y.sign(two))]);
    expect(pair.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(pair.find((r) => r.status === 409).body.error.code).toBe('has_wallet');
  });

  it('makes no account when it was connected somewhere else in the meantime', async () => {
    const wallet = make();
    const [b, late] = [browser(), browser()];
    ok(await b.login(wallet));
    ok(await late.login(wallet));
    const accounts = await Account.countDocuments();
    const race = await Promise.all([b.post('/wallet/join'), late.post('/wallet/join')]);
    expect(race.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(await Account.countDocuments()).toBe(accounts + 1);
    const loser = race[0].status === 409 ? b : late;
    refused(await loser.post('/wallet/join'), 409, 'wallet_taken');
    await loser.agent.get('/api/me').expect(401);
  });
});

describe('a browser that somebody else can reach', () => {
  const secret = () => crypto.randomBytes(32).toString('base64url');
  const cookieIn = (res) => res.headers['set-cookie']?.find((c) => c.startsWith('ascension_wallet='))?.split(/[=;]/)[1];

  it.each(KINDS)('a planted cookie does not open the proof of a $kind wallet', async ({ wallet: make }) => {
    const planted = secret();
    const wallet = make();
    const [player, thief] = [browser(), browser()].map((b) => ({ ...b, send: (path, data) => b.post(path, data, { Cookie: `ascension_wallet=${planted}` }) }));
    const question = (await player.send('/wallet/challenge', { kind: wallet.kind, purpose: 'login', ...wallet.ask }).expect(200)).body;
    const res = await player.send('/wallet/login', wallet.sign(question));
    expect(ok(res)).toMatchObject({ unknown: true, address: wallet.address });
    const accounts = await Account.countDocuments();
    refused(await thief.send('/wallet/join'), 410, 'challenge_expired');
    // The player's browser got a new secret with the answer, and only that one opens the proof.
    expect(cookieIn(res)).toMatch(/^[\w-]{43}$/);
    expect(cookieIn(res)).not.toBe(planted);
    expect(await Account.countDocuments()).toBe(accounts);
    expect(ok(await browser().post('/wallet/join', {}, { Cookie: `ascension_wallet=${cookieIn(res)}` })).me.wallets).toMatchObject([{ address: wallet.address }]);
  });

  it('keeps no proof once somebody signs in, signs up or signs out there', async () => {
    const wallet = solanaWallet();
    const { email } = await member();
    const steps = {
      login: (b) => b.post('/auth/login', { email, password: 'correct horse' }).expect(200),
      register: (b) => b.post('/auth/register', { email: `${unique()}@test.dev`, password: 'correct horse' }).expect(201),
      logout: (b) => b.post('/auth/logout').expect(200),
      wallet: async (b) => {
        const known = evmWallet();
        await walker(known);
        return b.login(known);
      },
    };
    for (const step of Object.values(steps)) {
      const b = browser();
      const kept = cookieIn(await b.login(wallet));
      expect(cookieIn(await step(b))).toBe('');
      refused(await b.post('/wallet/join'), 410, 'challenge_expired');
      // Not even for somebody who wrote the cookie down.
      refused(await browser().post('/wallet/join', {}, { Cookie: `ascension_wallet=${kept}` }), 410, 'challenge_expired');
    }
    expect(await WalletLink.countDocuments({ address: wallet.address })).toBe(0);
    // A wrong password is no sign-in: the question about the new wallet can still be answered.
    const b = browser();
    ok(await b.login(wallet));
    await b.post('/auth/login', { email, password: 'wrong horse' }).expect(401);
    ok(await b.post('/wallet/join'));
  });

  it('takes cookies in production only from this host itself', () => {
    const script = `
      const { SESSION_COOKIE, sessionCookie } = await import('./src/services/auth.js');
      const { WALLET_COOKIE, walletCookie } = await import('./src/services/wallets.js');
      console.log(JSON.stringify([[SESSION_COOKIE, sessionCookie], [WALLET_COOKIE, walletCookie]]));
      process.exit(0);`;
    const cookies = (env) => JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { cwd: new URL('..', import.meta.url), env: { ...process.env, ...env }, encoding: 'utf8' }));
    for (const [name, options] of cookies({ NODE_ENV: 'production' })) {
      expect(name).toMatch(/^__Host-ascension_(session|wallet)$/);
      // Browsers refuse the name without all three.
      expect(options).toMatchObject({ secure: true, path: '/', httpOnly: true });
      expect(options).not.toHaveProperty('domain');
    }
    expect(cookies({ NODE_ENV: 'test' }).map(([name]) => name)).toEqual(['ascension_session', 'ascension_wallet']);
  });
});

describe('leaving a wallet', () => {
  it('is refused when nothing else could sign in, until an email and password are added', async () => {
    const b = await walker(solanaWallet());
    refused(await b.unlink('solana'), 409, 'last_way_in');
    ok(await b.unlink('evm'));
    refused(await b.post('/wallet/unlink', { kind: 'email' }), 400, 'invalid');
    const email = `${unique()}@test.dev`;
    expect(ok(await b.post('/auth/email', { email: ` ${email.toUpperCase()} `, password: 'correct horse' })).me).toMatchObject({ email, hasPassword: true });
    expect(ok(await b.unlink('solana')).me.wallets).toEqual([]);
    ok(await b.unlink('solana'));
    ok(await browser().post('/auth/login', { email, password: 'correct horse' }));
  });

  it('never removes the last way in, however many requests come at once', async () => {
    for (let i = 0; i < 6; i++) {
      const b = await walker(solanaWallet());
      ok(await b.link(evmWallet()));
      const both = await Promise.all([b.unlink('solana'), b.unlink('evm')]);
      expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
      expect(both.find((r) => r.status === 409).body.error.code).toBe('last_way_in');
      expect((await b.me()).wallets).toHaveLength(1);
    }
    const b = await walker(evmWallet());
    ok(await b.link(solanaWallet()));
    const same = await Promise.all(Array.from({ length: 5 }, () => b.unlink('evm')));
    expect(same.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect((await b.me()).wallets).toMatchObject([{ kind: 'solana' }]);
  });
});

describe('Solana signatures', () => {
  const input = {
    domain: 'play.example', statement: 'Sign in.', uri: 'https://play.example', version: '1',
    nonce: 'ab'.repeat(16), issuedAt: '2026-12-26T10:00:00.000Z', expirationTime: '2026-12-26T10:05:00.000Z',
  };

  it('may cover the standard wrapper, with exactly this signer', async () => {
    const wallet = solanaWallet();
    const a = await member();
    expect(ok(await a.post('/wallet/link', wallet.wrap(await a.ask(wallet, 'link')))).me.wallets).toMatchObject([{ address: wallet.address }]);
    for (const wrong of [{ version: 0 }, { version: 2 }, { signers: [] }, { signers: [solanaWallet().key] }, { signers: [wallet.key, solanaWallet().key] }]) {
      refused(await a.post('/wallet/link', wallet.wrap(await a.ask(wallet, 'link'), wrong)), 422, 'bad_signature');
    }
  });

  it('are refused for the seven keys that anybody can sign for', async () => {
    const weak = [
      '00'.repeat(32), `01${'00'.repeat(31)}`, `ec${'ff'.repeat(30)}7f`, `ed${'ff'.repeat(30)}7f`, `ee${'ff'.repeat(30)}7f`,
      '26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc05', 'c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a',
    ].flatMap((hex) => {
      const key = Buffer.from(hex, 'hex');
      const signed = Buffer.from(key);
      signed[31] |= 0x80;
      return [key, signed];
    });
    for (const key of weak) expect(decodeAddress(base58(key))).toBeNull();

    // No key was used for this signature, and Node still accepts it.
    const key = Buffer.from(`01${'00'.repeat(31)}`, 'hex');
    const forged = Buffer.concat([key, Buffer.alloc(32)]);
    const a = await member();
    const asked = await a.ask({ kind: 'solana' }, 'link');
    const text = Buffer.from(siwsText(asked.input, base58(key)));
    const der = Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), key]);
    expect(crypto.verify(null, text, crypto.createPublicKey({ key: der, format: 'der', type: 'spki' }), forged)).toBe(true);
    refused(await a.post('/wallet/link', { kind: 'solana', nonce: asked.nonce, signedMessage: text.toString('base64'), signature: forged.toString('base64') }), 422, 'bad_signature');
  });

  it('need a real address and a signature of the right length', () => {
    for (let i = 0; i < 300; i++) {
      const key = i % 3 ? crypto.randomBytes(32) : Buffer.concat([Buffer.alloc(i % 5), crypto.randomBytes(32 - (i % 5))]);
      const address = base58(key);
      expect(decodeAddress(address)).toEqual(key);
      expect(solanaSigner(input, Buffer.from(siwsText(input, address)), crypto.randomBytes(64))).toBeNull();
    }
    for (const bad of ['', 'abc', '1'.repeat(31), '1'.repeat(33), 'z'.repeat(44), '0'.repeat(40), base58(crypto.randomBytes(33)), base58(crypto.randomBytes(31))]) expect(decodeAddress(bad)).toBeNull();
    const wallet = solanaWallet();
    const { signedMessage, signature } = wallet.sign({ nonce: input.nonce, input });
    const [signed, sig] = [signedMessage, signature].map((v) => Buffer.from(v, 'base64'));
    expect(solanaSigner(input, signed, sig)).toBe(wallet.address);
    expect(solanaSigner(input, signed, sig.subarray(0, 63))).toBeNull();
    expect(solanaSigner(input, signed, Buffer.concat([sig, Buffer.alloc(1)]))).toBeNull();
    expect(solanaSigner(input, Buffer.alloc(0), sig)).toBeNull();
  });
});

describe('Ethereum-type signatures', () => {
  it('may number the recovery bit from 27 or from 0', async () => {
    for (const base of [27, 0]) {
      const wallet = evmWallet();
      const a = await member();
      expect(ok(await a.post('/wallet/link', wallet.sign(await a.ask(wallet, 'link'), { base }))).me.wallets).toMatchObject([{ address: wallet.address }]);
    }
    const wallet = evmWallet();
    const text = 'Tower \u{1F5FC}';
    const signature = wallet.signText(text);
    expect(recoverSigner(text, signature)).toBe(wallet.address);
    for (const v of ['02', '1a', '1d', '25', 'ff']) expect(recoverSigner(text, signature.slice(0, -2) + v)).toBeNull();
    for (const bad of ['0x', signature.slice(2), signature.slice(0, -2), `0x${'00'.repeat(64)}1b`, `0x${'ff'.repeat(64)}1b`]) expect(recoverSigner(text, bad)).toBeNull();
  });

  it('are refused in their second form, which the library accepts', async () => {
    const wallet = evmWallet();
    const a = await member();
    const asked = await a.ask(wallet, 'link');
    const answer = wallet.sign(asked, { high: true });
    expect(librarySigner(asked.message, answer.signature)).toBe(wallet.address);
    refused(await a.post('/wallet/link', answer), 422, 'bad_signature');
  });

  it('of contract wallets get a clear answer', async () => {
    const wallet = evmWallet();
    const a = await member();
    const { nonce } = await a.ask(wallet, 'link');
    refused(await a.post('/wallet/link', { kind: 'evm', nonce, signature: `0x${'ab'.repeat(9000)}` }), 400, 'invalid');
    refused(await a.post('/wallet/link', { kind: 'evm', nonce, signature: `0x${'ab'.repeat(5000)}` }), 422, 'contract_wallet');
    for (const signature of ['0x', wallet.signText('x').slice(0, -2)]) {
      refused(await a.post('/wallet/link', { kind: 'evm', nonce: (await a.ask(wallet, 'link')).nonce, signature }), 422, 'contract_wallet');
    }
    // One with a single owner returns the owner's signature, which looks like any other.
    const res = await a.post('/wallet/link', { kind: 'evm', nonce: (await a.ask(wallet, 'link')).nonce, signature: evmWallet().signText('x') });
    refused(res, 422, 'wrong_signer');
    expect(res.body.error.message).toMatch(/contract wallets/);
  });

  it('need an address that is spelled right', async () => {
    const good = '0x5aAeb6053F3E94C9b9A09f33669435E7Ef1BeAed';
    for (const spelling of [good, good.toLowerCase(), `0x${good.slice(2).toUpperCase()}`]) expect(parseAddress(spelling)).toBe(good);
    const a = await member();
    for (const address of [good.replace('aA', 'AA'), '0x12', good.slice(2)]) {
      refused(await a.post('/wallet/challenge', { kind: 'evm', purpose: 'link', chainId: 1, address }), 400, 'bad_address');
    }
    refused(await a.post('/wallet/challenge', { kind: 'evm', purpose: 'link', address: good }), 400, 'invalid');
    for (const chainId of [1.5, 0, -1, 1e300, null, true, [1], '', 'x', '0x', '1.5']) refused(await a.post('/wallet/challenge', { kind: 'evm', purpose: 'link', address: good, chainId }), 400, 'invalid');
    const hex = (await a.post('/wallet/challenge', { kind: 'evm', purpose: 'link', address: good, chainId: '0x1237' }).expect(200)).body;
    expect(hex.message).toMatch(/\nChain ID: 4663\n/);
    const { message } = (await a.post('/wallet/challenge', { kind: 'evm', purpose: 'link', address: good.toLowerCase(), chainId: 4663 }).expect(200)).body;
    expect(message.split('\n').slice(0, 9)).toEqual([
      'http://localhost:5180 wants you to sign in with your Ethereum account:', good, '',
      'Connect this wallet to your account in The Ascension. This is free and moves nothing.', '',
      'URI: http://localhost:5180/', 'Version: 1', 'Chain ID: 4663', expect.stringMatching(/^Nonce: [0-9a-f]{32}$/),
    ]);
  });
});

describe('where requests come from', () => {
  const { origins, trustProxy } = config;
  afterEach(() => Object.assign(config, { origins, trustProxy }));
  const routes = ['challenge', 'link', 'login', 'join', 'unlink'];

  it('must be one of our own pages', async () => {
    const a = await member();
    for (const route of routes) {
      for (const origin of ['https://evil.example', 'http://localhost:5180.evil.example', 'http://localhost:5180/', 'HTTP://LOCALHOST:5180', 'https://localhost:5180', 'http://localhost', 'null', '']) {
        refused(await a.post(`/wallet/${route}`, { kind: 'solana', purpose: 'link' }, { Origin: origin }), 403, 'bad_origin');
      }
      refused(await a.agent.post(`/api/wallet/${route}`).send({}), 403, 'bad_origin');
    }
  });

  it('decides what the wallet shows, whatever a proxy says about the host', async () => {
    const names = { Host: 'evil.example', 'X-Forwarded-Host': 'evil.example', 'X-Forwarded-Proto': 'https', Forwarded: 'host=evil.example' };
    config.trustProxy = 1;
    for (const b of [browser(), browser(createApp({ live: s.live }))]) {
      const { input } = (await b.post('/wallet/challenge', { kind: 'solana', purpose: 'login' }, names).expect(200)).body;
      expect(input).toEqual({
        domain: 'localhost:5180', uri: ORIGIN, version: '1', statement: 'Sign in to The Ascension with this wallet. This is free and moves nothing.',
        nonce: expect.stringMatching(/^[0-9a-f]{32}$/), issuedAt: expect.any(String), expirationTime: expect.any(String),
      });
      const { message } = (await b.post('/wallet/challenge', { kind: 'evm', purpose: 'login', ...evmWallet().ask }, names).expect(200)).body;
      expect(message).toMatch(/^http:\/\/localhost:5180 wants/);
      expect(JSON.stringify([input, message])).not.toContain('evil');
      // The page asks this without an Origin header, so other signs have to do. Nothing is ever signed from it.
      expect((await b.agent.get('/api/wallet/options').set(names).expect(200)).body).toEqual({ on: false, origin: ORIGIN });
      expect((await b.agent.get('/api/wallet/options').set({ Host: '127.0.0.1:5180' }).expect(200)).body).toEqual({ on: true, origin: 'http://127.0.0.1:5180' });
      expect((await b.agent.get('/api/wallet/options').set({ ...names, Referer: 'http://127.0.0.1:5180/vault?x=1' }).expect(200)).body).toEqual({ on: true, origin: 'http://127.0.0.1:5180' });
      expect((await b.agent.get('/api/wallet/options').set({ Host: 'localhost:5180', Referer: 'https://evil.example/' }).expect(200)).body).toEqual({ on: false, origin: ORIGIN });
    }
    // The browser only names the page it is on when our pages allow it.
    expect((await request(`http://${s.host}`).get('/api/health')).headers['referrer-policy']).toBe('same-origin');
    config.origins = ['https://play.example', ...origins];
    const { input } = (await browser().post('/wallet/challenge', { kind: 'solana', purpose: 'login' }, { Origin: 'https://play.example' }).expect(200)).body;
    expect(input).toMatchObject({ domain: 'play.example', uri: 'https://play.example' });
  });

  it('needs an address of our own to be known at all', async () => {
    const a = await member();
    config.origins = [];
    for (const route of routes) refused(await a.post(`/wallet/${route}`, { kind: 'solana', purpose: 'login' }), 503, 'wallets_off');
    expect((await a.agent.get('/api/wallet/options').expect(200)).body).toEqual({ on: false, origin: null });
    await browser().post('/auth/login', { email: a.email, password: 'correct horse' }).expect(200);
  });

  it('is read from PUBLIC_ORIGIN, and only that in production', async () => {
    const read = async (env) => {
      vi.resetModules();
      for (const [k, v] of Object.entries({ PORT: '4100', ...env })) vi.stubEnv(k, v);
      try {
        return (await import('../src/config/env.js')).config.origins;
      } finally {
        vi.unstubAllEnvs();
        vi.resetModules();
      }
    };
    const local = ['http://localhost:5180', 'http://127.0.0.1:5180', 'http://localhost:4100', 'http://127.0.0.1:4100'];
    expect(await read({ PUBLIC_ORIGIN: '' })).toEqual(local);
    expect(await read({ PUBLIC_ORIGIN: 'https://Play.example' })).toEqual(['https://play.example', ...local]);
    expect(await read({ NODE_ENV: 'production', PUBLIC_ORIGIN: 'https://play.example/, https://www.play.example:8443' })).toEqual(['https://play.example', 'https://www.play.example:8443']);
    expect(await read({ NODE_ENV: 'production', PUBLIC_ORIGIN: '' })).toEqual([]);
    for (const wrong of ['play.example', 'null', '*', 'https://play.example/game', 'https://a@play.example', 'chrome-extension://abc', 'about:blank']) {
      await expect(read({ PUBLIC_ORIGIN: wrong })).rejects.toThrow(/PUBLIC_ORIGIN/);
    }
  });

  it('gives each browser a strict cookie of its own', async () => {
    const b = browser();
    const cookieOf = (res) => res.headers['set-cookie'].find((c) => c.startsWith('ascension_wallet='));
    const first = cookieOf(await b.post('/wallet/challenge', { kind: 'solana', purpose: 'login' }));
    expect(first).toMatch(/^ascension_wallet=[\w-]{43}; Max-Age=900; Path=\/; .*HttpOnly; SameSite=Strict$/);
    // Asking again keeps it, or a second question would make the first one unanswerable.
    expect(cookieOf(await b.post('/wallet/challenge', { kind: 'evm', purpose: 'login', ...evmWallet().ask })).slice(0, 60)).toBe(first.slice(0, 60));
    expect(cookieOf(await browser().post('/wallet/challenge', { kind: 'solana', purpose: 'login' }, { Cookie: 'ascension_wallet=chosen' }))).toMatch(/^ascension_wallet=[\w-]{43};/);
    const rows = await WalletChallenge.find().lean();
    expect(JSON.stringify(rows)).not.toContain(first.slice(17, 60));
    expect((await (await member()).post('/wallet/challenge', { kind: 'solana', purpose: 'link' })).headers['set-cookie']).toBeUndefined();
  });
});

it('checks what it is sent, and who is asking', async () => {
  const visitor = browser();
  refused(await visitor.post('/wallet/challenge', { kind: 'solana', purpose: 'link' }), 401, 'signed_out');
  refused(await visitor.post('/wallet/link', {}), 401, 'signed_out');
  refused(await visitor.post('/wallet/unlink', { kind: 'solana' }), 401, 'signed_out');
  refused(await visitor.post('/auth/email', { email: 'a@test.dev', password: 'correct horse' }), 401, 'signed_out');
  const a = await member();
  const fine = solanaWallet().sign(await a.ask({ kind: 'solana' }, 'link'));
  for (const bad of [
    {}, { kind: 'doge', purpose: 'link' }, { kind: 'solana', purpose: 'join' }, { kind: 'solana' }, { kind: { $gt: '' }, purpose: 'link' },
    { kind: 'evm', purpose: 'link', chainId: 1, address: { $gt: '' } },
  ]) refused(await a.post('/wallet/challenge', bad), 400, 'invalid');
  for (const bad of [
    {}, { ...fine, nonce: { $gt: '' } }, { ...fine, nonce: 'x' }, { ...fine, signature: undefined }, { ...fine, signedMessage: undefined }, { ...fine, signature: '!' },
    { ...fine, signature: 'A'.repeat(200) }, { ...fine, signedMessage: 'A'.repeat(5000) }, { ...fine, name: { a: 1 } }, { ...fine, kind: 'evm' },
  ]) refused(await a.post('/wallet/link', bad), 400, 'invalid');
  // cookie-parser turns a value that starts with j: into whatever it holds.
  for (const value of [['A'.repeat(43)], { length: 43 }, null]) {
    const Cookie = `ascension_wallet=${encodeURIComponent(`j:${JSON.stringify(value)}`)}`;
    expect(ok(await browser().post('/wallet/challenge', { kind: 'solana', purpose: 'login' }, { Cookie })).nonce).toMatch(/^[0-9a-f]{32}$/);
    refused(await browser().post('/wallet/login', fine, { Cookie }), 410, 'challenge_expired');
    refused(await browser().post('/wallet/join', {}, { Cookie }), 410, 'challenge_expired');
  }
  // A name is only a label, so a long one is cut and never a reason to refuse.
  expect(ok(await a.post('/wallet/link', { ...fine, name: 'x'.repeat(2000) })).me.wallets).toMatchObject([{ name: 'x'.repeat(40) }]);
});

it('adds an email and password to an account without them, once', async () => {
  const wallet = evmWallet();
  const b = await walker(wallet);
  const { email: used } = await member();
  refused(await b.post('/auth/email', { email: used, password: 'correct horse' }), 409, 'email_taken');
  refused(await b.post('/auth/email', { email: 'nope', password: 'correct horse' }), 400, 'invalid');
  expect(await b.me()).toMatchObject({ email: null, hasPassword: false });
  const emails = [`${unique()}@test.dev`, `${unique()}@test.dev`];
  const both = await Promise.all(emails.map((email) => b.post('/auth/email', { email, password: 'correct horse' })));
  expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
  expect(both.find((r) => r.status === 409).body.error.code).toBe('has_email');
  const { email } = await b.me();
  ok(await browser().post('/auth/login', { email, password: 'correct horse' }));
  expect(ok(await browser().login(wallet)).me.email).toBe(email);
});

it('takes as long to refuse an account without a password as a wrong password', async () => {
  const { email } = await member();
  const bare = `${unique()}@test.dev`;
  // The database would allow it, so signing in must not depend on it never happening.
  await Account.collection.insertOne({ email: bare, characterId: null });
  const time = async (address) => {
    const start = performance.now();
    await expect(login({ email: address, password: 'wrong horse' })).rejects.toMatchObject({ status: 401, code: 'bad_login' });
    return performance.now() - start;
  };
  const best = { wrong: Infinity, bare: Infinity, nobody: Infinity };
  for (let i = 0; i < 4; i++) {
    for (const [name, address] of [['wrong', email], ['bare', bare], ['nobody', 'nobody@test.dev']]) best[name] = Math.min(best[name], await time(address));
  }
  expect(best.bare).toBeGreaterThan(best.wrong * 0.6);
  expect(best.nobody).toBeGreaterThan(best.wrong * 0.6);
});

it('lets somebody with only a wallet play like anybody else, and tells nobody the address', async () => {
  const wallet = solanaWallet();
  const b = browser();
  ok(await b.login(wallet, { name: 'Lantern' }));
  const cookie = (await b.post('/wallet/join').expect(200)).headers['set-cookie'].find((c) => c.startsWith('ascension_session=')).split(';')[0];
  await expect(s.connect({ cookie })).rejects.toMatchObject({ status: 409 });
  const { me } = (await b.post('/characters', { name: `W${unique()}`, classId: 'mage' }).expect(201)).body;
  const c = await s.connect({ cookie });
  const mate = await s.player();
  const other = await mate.connect();
  c.send('party.create', { floorId: 1, difficultyId: 'normal' });
  const { code } = (await c.next('party', (m) => m.party)).party;
  other.send('party.join', { code });
  const seen = [await other.next('party', (m) => m.party?.members.length === 2)];
  other.send('party.ready', { ready: true });
  await c.next('party', (m) => m.party.members.every((x) => x.ready || x.characterId === me.character.id));
  c.send('party.start');
  const { fightId } = await c.next('fight.go');
  for (const x of [c, other]) x.send('fight.join', { fightId });
  seen.push(await other.next('fight.state'), await mate.me(), ...other.inbox);
  expect(JSON.stringify(seen)).toContain(me.character.id);
  expect(JSON.stringify(seen)).not.toMatch(new RegExp(`${wallet.address}|Lantern`));
});

it('starts on a database with the old email index, twice, without a moment in which emails may repeat', async () => {
  const { email } = await member();
  await Account.collection.dropIndex('email_unique');
  await Account.deleteMany({ email: null });
  await Account.collection.createIndex({ email: 1 }, { unique: true });
  const before = await Account.find().sort({ _id: 1 }).lean();
  // The old index allows only one of these.
  await Account.collection.insertOne({ characterId: null });
  await expect(Account.collection.insertOne({ characterId: null })).rejects.toMatchObject({ code: 11000 });

  let running = true;
  let attempts = 0;
  const intruder = (async () => {
    while (running) {
      await expect(Account.collection.insertOne({ email })).rejects.toMatchObject({ code: 11000 });
      attempts++;
    }
  })();
  const dropped = vi.spyOn(Account.collection, 'dropIndex');
  for (const sync of [false, false, true, true]) {
    await ensureCollections({ sync });
    const indexes = await Account.collection.indexes();
    expect(indexes.map((i) => i.name)).toEqual(['_id_', 'email_unique']);
    expect(indexes[1]).toMatchObject({ unique: true, partialFilterExpression: { email: { $gt: '' } } });
    await pause(20);
  }
  // Two servers that start at the same moment.
  await Account.collection.createIndex({ email: 1 }, { unique: true, name: 'email_1' }).catch(() => {});
  await Promise.all([ensureCollections(), ensureCollections()]);
  running = false;
  await intruder;
  expect(attempts).toBeGreaterThan(10);
  expect(dropped).not.toHaveBeenCalledWith('email_unique');
  dropped.mockRestore();

  expect(await Account.find({ email: { $type: 'string' } }).sort({ _id: 1 }).lean()).toEqual(before);
  ok(await browser().post('/auth/login', { email, password: 'correct horse' }));
  await walker(solanaWallet());
  await walker(evmWallet());
  expect(await Account.countDocuments({ email: null })).toBe(3);
  // Signing in still finds an email through the index.
  expect(JSON.stringify((await Account.find({ email }).explain('queryPlanner')).queryPlanner.winningPlan)).toMatch(/email_unique/);
  expect(await WalletChallenge.collection.indexes()).toEqual(expect.arrayContaining([expect.objectContaining({ key: { expiresAt: 1 }, expireAfterSeconds: 0 })]));
});
