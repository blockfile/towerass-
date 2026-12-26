import { createServer } from 'node:http';
import { generateKeyPairSync, randomBytes, randomInt, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { fromBase58, toBase58 } from '../src/lib/base58.js';
import { SOL, readCoin, readTokenAccount } from '../src/lib/coin.js';
import { SAFE_BLOCKS, accept, agree, arrived, look, offer, openTill, paySettings, send, splitPrice, verdict, whyNot } from '../src/lib/pay.js';
import { RpcError, solanaRpc } from '../src/lib/solanaRpc.js';
import { PROGRAM, computeLimit, computePrice, hasKey, message, readTransaction, sendSol, sendToken, tokenAccountOf } from '../src/lib/solanaTx.js';
import { chain } from './support/chain.js';
import devnet from './support/devnet.json' with { type: 'json' };

const COIN = { mint: devnet.coin.mint, program: PROGRAM.token2022, decimals: 6, symbol: 'Q60T01', name: 'Quote 60s Trial 01' };
const RICH = 1_000_000_000;

function wallet() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const address = toBase58(publicKey.export({ format: 'der', type: 'spki' }).subarray(-32));
  const seal = (bytes) => Buffer.concat([Buffer.from([1]), sign(null, bytes, privateKey), bytes]).toString('base64');
  return {
    address, seal,
    /** Signs what it is given, or what `change` makes of the instructions and the rest. */
    sign(transaction, change) {
      const tx = readTransaction(Buffer.from(transaction, 'base64'));
      if (!change) return seal(tx.signed);
      const instructions = tx.instructions.map((one) => ({ ...one, accounts: one.accounts.map((a) => ({ address: a, writable: true, signer: a === address })) }));
      const { instructions: next = instructions, blockhash = tx.blockhash, payer = address } = change(instructions, tx) ?? {};
      return seal(message({ payer, blockhash, instructions: next }));
    },
  };
}

/** A till, a buyer with money and a seller, on a chain of their own. */
async function market({ sol = false, sellerHas = true, price = 1_000_000 } = {}) {
  const net = chain({ coin: sol ? null : COIN });
  const [buyer, seller, treasury] = [wallet(), wallet(), wallet()];
  for (const one of [buyer, seller, treasury]) net.fund(one.address, RICH);
  if (!sol) {
    net.give(buyer.address, 10 ** 13);
    net.give(treasury.address, 0);
    if (sellerHas) net.give(seller.address, 0);
  }
  const settings = paySettings({ TREASURY_WALLET: treasury.address, MARKET_TOKEN: sol ? 'SOL' : COIN.mint, SOLANA_NETWORK: 'devnet', SOLANA_RPC_URL: 'https://rpc.invalid' });
  const till = await openTill(settings, net.rpc);
  const terms = agree(till, { id: 'abc123', buyer: buyer.address, seller: seller.address, price });
  return { net, buyer, seller, treasury, till, terms, settings };
}
const refusal = async (fn) => {
  try {
    await fn();
  } catch (err) {
    return err.code ?? err.message;
  }
  return 'no refusal';
};
const lighthouse = (kind, ...more) => ({ program: PROGRAM.lighthouse, accounts: [], data: Buffer.from([kind, ...more]) });

describe('settings', () => {
  const good = { TREASURY_WALLET: wallet().address, MARKET_TOKEN: COIN.mint, SOLANA_NETWORK: 'devnet', SOLANA_RPC_URL: 'https://rpc.invalid/?key=1' };

  it('is off without all four, and says which are missing', () => {
    expect(paySettings({})).toEqual({ on: false });
    expect(paySettings({ TREASURY_WALLET: ' ' })).toEqual({ on: false });
    for (const name of Object.keys(good)) expect(paySettings({ ...good, [name]: undefined })).toEqual({ on: false, missing: [name] });
    expect(paySettings(good)).toEqual({ on: true, treasury: good.TREASURY_WALLET, mint: COIN.mint, network: 'devnet', rpcUrl: good.SOLANA_RPC_URL });
    expect(paySettings({ ...good, MARKET_TOKEN: 'sol' }).mint).toBeNull();
  });

  it('takes the real network only when it is written out', () => {
    for (const SOLANA_NETWORK of ['main', 'production', 'mainnet-beta', 'Mainnet', 'toString']) expect(paySettings({ ...good, SOLANA_NETWORK }).wrong).toMatch(/SOLANA_NETWORK/);
    expect(paySettings({ ...good, SOLANA_NETWORK: 'mainnet' }).network).toBe('mainnet');
  });

  it('refuses addresses that are none, and never repeats what somebody typed by mistake', () => {
    const secret = toBase58(randomBytes(64));
    for (const TREASURY_WALLET of [secret, 'legal winner thank year wave sausage worth useful legal winner thank yellow', PROGRAM.system, `${good.TREASURY_WALLET}1`, '0x52908400098527886E0F7030069857D2E4169EE7']) {
      const { on, wrong } = paySettings({ ...good, TREASURY_WALLET });
      expect(on).toBe(false);
      expect(wrong).toMatch(/TREASURY_WALLET/);
      expect(wrong).not.toContain(TREASURY_WALLET);
    }
    expect(paySettings({ ...good, MARKET_TOKEN: 'ASCEND' }).wrong).toMatch(/mint address/);
    expect(paySettings({ ...good, MARKET_TOKEN: 'So11111111111111111111111111111111111111112' }).wrong).toMatch(/Write SOL/);
    expect(paySettings({ ...good, MARKET_TOKEN: good.TREASURY_WALLET }).wrong).toMatch(/same address/);
    for (const SOLANA_RPC_URL of ['http://rpc.example', 'rpc.example', 'file:///x']) expect(paySettings({ ...good, SOLANA_RPC_URL }).wrong).toMatch(/https/);
    expect(paySettings({ ...good, SOLANA_RPC_URL: 'http://localhost:8899' }).on).toBe(true);
  });

  it('opens only when the chain agrees', async () => {
    const { till, settings, net, treasury } = await market();
    expect(till).toEqual({ network: 'devnet', coin: COIN, treasury: treasury.address, treasuryAccount: tokenAccountOf(treasury.address, COIN.mint, COIN.program), warnings: [] });
    expect(Object.keys(settings).sort()).toEqual(['mint', 'network', 'on', 'rpcUrl', 'treasury']);
    expect(await refusal(() => openTill({ ...settings, network: 'mainnet' }, net.rpc))).toMatch(/does not lead to mainnet/);
    expect(await refusal(() => openTill({ ...settings, treasury: wallet().address }, net.rpc))).toMatch(/Send it any small amount of Q60T01/);
    expect(await refusal(() => openTill({ ...settings, mint: wallet().address }, net.rpc))).toMatch(/nothing at this address/);
    net.give(treasury.address, 0, { state: 2 });
    expect(await refusal(() => openTill(settings, net.rpc))).toMatch(/frozen/);
    net.give(treasury.address, 0, { extras: [Buffer.from([8, 0, 1, 0, 1])] });
    expect(await refusal(() => openTill(settings, net.rpc))).toMatch(/demands a memo/);
    const stranger = wallet().address;
    net.give(treasury.address, 0);
    net.held.get(till.treasuryAccount).owner = stranger;
    expect(await refusal(() => openTill(settings, net.rpc))).toMatch(/another wallet/);
    // The account of a wallet is not the wallet.
    expect(await refusal(() => openTill({ ...settings, treasury: till.treasuryAccount }, net.rpc))).toMatch(/not a wallet/);
    net.down = true;
    await expect(openTill(settings, net.rpc)).rejects.toBeInstanceOf(RpcError);
  });

  it('warns about a treasury without a key and refuses one that could not take small fees', async () => {
    const { net, settings } = await market({ sol: true });
    const vault = tokenAccountOf(wallet().address, COIN.mint, COIN.program);
    expect(await refusal(() => openTill({ ...settings, treasury: vault }, net.rpc))).toMatch(/has no SOL yet/);
    net.fund(vault, RICH);
    const { warnings } = await openTill({ ...settings, treasury: vault }, net.rpc);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(/no private key of its own/);
  });
});

describe('what a token is, from real answers', () => {
  const replay = (change = (x) => x) => async (method, params) => {
    expect([method, params]).toEqual(['getMultipleAccounts', devnet.coin.params]);
    return change(structuredClone(devnet.coin.accounts));
  };
  /** The coin with one more part behind it. */
  const withPart = (type, size = 32) => replay((answer) => {
    const [mint] = answer.value;
    const part = Buffer.alloc(4 + size);
    part.writeUInt16LE(type, 0);
    part.writeUInt16LE(size, 2);
    mint.data[0] = Buffer.concat([Buffer.from(mint.data[0], 'base64'), part]).toString('base64');
    return answer;
  });
  const bytes = (change) => replay((answer) => {
    const data = Buffer.from(answer.value[0].data[0], 'base64');
    change(data);
    answer.value[0].data[0] = data.toString('base64');
    return answer;
  });

  it('reads a pump.fun coin', async () => {
    expect(await readCoin(replay(), COIN.mint)).toEqual({ coin: COIN, warnings: [] });
  });

  it('refuses every token that could make the amounts untrue', async () => {
    for (const type of [1, 3, 4, 6, 9, 10, 12, 14, 16, 24, 25, 26, 28, 29, 999]) {
      const { no, coin } = await readCoin(withPart(type), COIN.mint);
      expect(coin).toBeUndefined();
      expect(no).toMatch(/^this token /);
    }
    expect((await readCoin(withPart(1), COIN.mint)).no).toMatch(/fee of its own/);
    for (const type of [20, 21, 22, 23]) expect((await readCoin(withPart(type), COIN.mint)).coin).toEqual(COIN);
  });

  it('warns about authorities that are still held', async () => {
    const { coin, warnings } = await readCoin(bytes((data) => { data[0] = 1; data[46] = 1; }), COIN.mint);
    expect(coin).toEqual(COIN);
    expect(warnings).toHaveLength(2);
  });

  it('does not take a name that was copied from another token', async () => {
    const own = Buffer.from(devnet.coin.accounts.value[0].data[0], 'base64').lastIndexOf(fromBase58(COIN.mint, 32));
    const { coin, warnings } = await readCoin(bytes((data) => { data[own] ^= 1; }), COIN.mint);
    expect(coin.symbol).toBe('2m4k…eaB1');
    expect(warnings.join()).toMatch(/no name/);
  });

  it('is not fooled by accounts that are no token', async () => {
    const [mint] = devnet.coin.accounts.value;
    for (const account of [null, { ...mint, owner: PROGRAM.system }, { ...mint, data: ['', 'base64'] }, { ...mint, data: [Buffer.alloc(165).toString('base64'), 'base64'] }, devnet.offerAccounts.result.value[3]]) {
      expect((await readCoin(replay(() => ({ value: [account, null] })), COIN.mint)).no).toBeTruthy();
    }
  });

  it('reads a wallet’s real account for it', () => {
    const { value } = devnet.offerAccounts.result;
    const owner = devnet.terms.buyer;
    expect(readTokenAccount(value[3], { owner, coin: COIN })).toEqual({ units: 69_363_647_139_606n, needsMemo: false });
    expect(readTokenAccount(value[4], { owner, coin: COIN })).toBeNull();
    expect(readTokenAccount(value[3], { owner: devnet.terms.seller, coin: COIN }).bad).toMatch(/another wallet/);
    expect(readTokenAccount(value[3], { owner, coin: { ...COIN, mint: PROGRAM.memo } }).bad).toMatch(/another token/);
    expect(readTokenAccount(value[3], { owner, coin: { ...COIN, program: PROGRAM.token } }).bad).toMatch(/not an account/);
  });
});

describe('addresses and bytes', () => {
  it('finds the accounts the network really uses', () => {
    const { terms, attempt } = devnet;
    expect(tokenAccountOf(terms.buyer, COIN.mint, COIN.program)).toBe(devnet.offerAccounts.params[0][3]);
    expect(hasKey(terms.buyer)).toBe(true);
    expect(hasKey(tokenAccountOf(terms.buyer, COIN.mint, COIN.program))).toBe(false);
    // The real node ran this one without an error.
    expect(devnet.simulated.value.err).toBeNull();
    const { instructions } = readTransaction(Buffer.from(attempt.transaction, 'base64'));
    expect(instructions.map((one) => one.program)).toEqual([PROGRAM.budget, PROGRAM.budget, PROGRAM.tokenAccounts, PROGRAM.memo, PROGRAM.token2022, PROGRAM.token2022]);
  });

  it('writes and reads base58 with zeros in front', () => {
    for (let i = 0; i < 300; i += 1) {
      const bytes = randomBytes(32).fill(0, 0, i % 5);
      expect(fromBase58(toBase58(bytes), 32)).toEqual(bytes);
    }
    for (const text of ['', '0'.repeat(40), 'l'.repeat(43), '1'.repeat(31), 'z'.repeat(44), 'z'.repeat(5000), null]) expect(fromBase58(text, 32)).toBeNull();
  });

  it('refuses transactions that are cut, longer, or written another way', async () => {
    const { net, terms, buyer } = await market();
    const wire = Buffer.from(buyer.sign((await offer(net.rpc, terms)).transaction), 'base64');
    expect(() => readTransaction(wire)).not.toThrow();
    for (let n = 0; n < wire.length; n += 1) expect(() => readTransaction(wire.subarray(0, n))).toThrow();
    expect(() => readTransaction(Buffer.concat([wire, Buffer.from([0])]))).toThrow(/after its end/);
    // The same length written in two bytes.
    expect(() => readTransaction(Buffer.concat([Buffer.from([0x81, 0]), wire.subarray(1)]))).toThrow(/longer form/);
    const table = Buffer.from(wire);
    table[table.length - 1] = 1;
    expect(() => readTransaction(table)).toThrow();
    for (let i = 0; i < 2000; i += 1) {
      const noise = Buffer.from(wire);
      noise[randomInt(65, noise.length)] = randomInt(256);
      try { readTransaction(noise); } catch (err) { expect(err).toBeInstanceOf(Error); }
    }
  });
});

describe('amounts', () => {
  it('makes the price exactly, in whole units, with the fee rounded up', () => {
    for (let i = 0; i < 50_000; i += 1) {
      const price = 2 + Math.floor(Math.random() ** 6 * (Number.MAX_SAFE_INTEGER - 2));
      const { fee, gets } = splitPrice(price);
      expect(Number.isSafeInteger(fee) && Number.isSafeInteger(gets) && fee + gets === price && gets >= 1 && fee >= 1).toBe(true);
      // At least 2.5%, and less than one unit more.
      expect(BigInt(fee) * 1000n >= BigInt(price) * 25n && BigInt(fee - 1) * 1000n < BigInt(price) * 25n).toBe(true);
    }
    expect(splitPrice(10_000_000_000)).toEqual({ fee: 250_000_000, gets: 9_750_000_000 });
    expect(splitPrice(2)).toEqual({ fee: 1, gets: 1 });
    expect(splitPrice(Number.MAX_SAFE_INTEGER)).toEqual({ fee: 225_179_981_368_525, gets: 8_782_019_273_372_466 });
    for (const price of [0, 1, -5, 1.5, NaN, Infinity, 2 ** 53, '100', 100n, null]) expect(() => splitPrice(price)).toThrow();
  });

  it('puts the same amounts into the transaction', async () => {
    const { net, till, buyer, seller, terms: { treasuryAccount } } = await market();
    for (let i = 0; i < 40; i += 1) {
      const terms = agree(till, { id: i, buyer: buyer.address, seller: seller.address, price: 2 + Math.floor(Math.random() ** 3 * 10 ** 13 - 2) });
      const { transaction } = await offer(net.rpc, terms);
      const paid = readTransaction(Buffer.from(transaction, 'base64')).instructions.filter((one) => one.program === COIN.program);
      expect(paid.map((one) => [one.accounts[2], Number(one.data.readBigUInt64LE(1))])).toEqual([[terms.sellerAccount, terms.gets], [treasuryAccount, terms.fee]]);
    }
  });
});

describe('one sale', () => {
  for (const sol of [false, true]) {
    it(`pays seller and treasury together, in ${sol ? 'SOL' : 'a token'}`, async () => {
      const { net, terms, buyer, seller, treasury } = await market({ sol, price: 40_000_001 });
      const attempt = await offer(net.rpc, terms);
      expect(attempt).toMatchObject({ lastBlock: net.height + 150, opensAccount: false, networkFee: 7000, deposit: 0 });
      const attempts = [{ ...attempt, signature: null }];
      expect(verdict({ attempts, until: 0 }, await look(net.rpc, terms, attempts))).toBe('wait');
      const { signature, wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
      attempts[0].signature = signature;
      expect(await send(net.rpc, terms, attempt, wire)).toBeNull();
      net.land(wire);
      const seen = await look(net.rpc, terms, attempts);
      expect(seen).toMatchObject({ state: 'paid', signature });
      expect(verdict({ attempts, until: 0, cancelled: true }, seen)).toBe('hand over');
      const has = (one) => (sol ? net.wallets.get(one.address) - RICH : Number(net.units(one.address)));
      expect(has(seller)).toBe(38_999_999 + 1);
      expect(has(treasury)).toBe(1_000_001);
      expect(arrived(terms, net.landed[0].tx)).toBe(true);
    });
  }

  it('opens the seller’s account when there is none, and says what that costs', async () => {
    const { net, terms, buyer, seller } = await market({ sellerHas: false });
    const attempt = await offer(net.rpc, terms);
    expect(attempt).toMatchObject({ opensAccount: true, deposit: 767_350 });
    const { wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
    expect(net.land(wire)).toBe(true);
    expect(net.units(seller.address)).toBe(BigInt(terms.gets));
  });

  it('works when seller and treasury are the same wallet, and not when seller and buyer are', async () => {
    const { net, till, buyer, treasury } = await market();
    const terms = agree(till, { id: 'x', buyer: buyer.address, seller: treasury.address, price: 1001 });
    const attempt = await offer(net.rpc, terms);
    net.land(accept(terms, attempt, buyer.sign(attempt.transaction)).wire);
    expect(net.units(treasury.address)).toBe(1001n);
    expect(arrived(terms, net.landed[0].tx)).toBe(true);
    expect(await refusal(() => agree(till, { id: 'x', buyer: buyer.address, seller: buyer.address, price: 1001 }))).toBe('same_wallet');
  });

  it('says before the wallet opens why a payment is not possible', async () => {
    const cases = [
      ['not_enough', ({ net, buyer }) => net.give(buyer.address, 999_999)],
      ['not_enough', ({ net, terms }) => net.held.delete(terms.buyerAccount)],
      ['frozen', ({ net, terms }) => { net.held.get(terms.buyerAccount).state = 2; }],
      ['seller_cannot', ({ net, terms }) => { net.held.get(terms.sellerAccount).state = 2; }],
      ['seller_cannot', ({ net, terms }) => { net.held.get(terms.sellerAccount).owner = wallet().address; }],
      ['till_closed', ({ net, terms }) => net.held.delete(terms.treasuryAccount)],
      ['no_sol', ({ net, buyer }) => net.wallets.delete(buyer.address)],
      ['no_sol', ({ net, buyer }) => net.wallets.set(buyer.address, 7001)],
    ];
    for (const [code, change] of cases) {
      const place = await market();
      change(place);
      expect(await refusal(() => offer(place.net.rpc, place.terms))).toBe(code);
    }
    const place = await market({ sol: true, price: 10_000 });
    place.net.wallets.delete(place.seller.address);
    expect(await refusal(() => offer(place.net.rpc, place.terms))).toBe('too_small');
    expect(whyNot(devnet.refusals.noSol.data.err, { coin: SOL }).code).toBe('no_sol');
    expect(whyNot(devnet.refusals.tooLate.data.err, { coin: SOL }).code).toBe('too_late');
  });
});

describe('what a wallet gives back', () => {
  const thief = wallet().address;
  const at = (program, n = 0) => (all) => all.filter((one) => one.program === program)[n];
  const setUnits = (one, units) => one.data.writeBigUInt64LE(BigInt(units), 1);

  it('takes other network fees and a wallet’s own checks', async () => {
    const { net, terms, buyer } = await market({ sellerHas: false });
    const attempt = await offer(net.rpc, terms);
    const allowed = {
      'nothing changed': undefined,
      'signed again as it is': () => {},
      'a higher network fee': (all) => ({ instructions: [computeLimit(400_000), computePrice(5_000_000), ...all.slice(2)] }),
      'no network fee': (all) => ({ instructions: all.slice(2) }),
      'checks at the end': (all) => ({ instructions: [...all, lighthouse(9, 0, 2), lighthouse(5, 0)] }),
      'checks in front and between': (all) => ({ instructions: [lighthouse(15, 0), ...all.slice(0, 4), lighthouse(6, 0), ...all.slice(4)] }),
      'a limit for loaded data': (all) => ({ instructions: [{ program: PROGRAM.budget, accounts: [], data: Buffer.from([4, 0, 0, 1, 0]) }, ...all] }),
    };
    for (const [name, change] of Object.entries(allowed)) {
      const back = buyer.sign(attempt.transaction, change);
      expect(accept(terms, attempt, back).wire, name).toBe(back);
      expect(readTransaction(Buffer.from(back, 'base64')).signatures[0].equals(fromBase58(accept(terms, attempt, back).signature, 64))).toBe(true);
    }
  });

  it('refuses everything else', async () => {
    const { net, terms, buyer, till, seller } = await market({ sellerHas: false });
    const attempt = await offer(net.rpc, terms);
    const token = at(COIN.program);
    const fee = at(COIN.program, 1);
    const extra = () => sendToken({ from: terms.buyerAccount, mint: COIN.mint, to: thief, owner: buyer.address, units: 5, decimals: 6, program: COIN.program, reference: terms.reference });
    const other = agree(till, { id: 'other', buyer: buyer.address, seller: seller.address, price: terms.price });
    const forbidden = {
      'another recipient': (all) => { token(all).accounts[2].address = thief; },
      'another treasury': (all) => { fee(all).accounts[2].address = thief; },
      'a smaller price': (all) => setUnits(token(all), terms.gets - 1),
      'a larger price': (all) => setUnits(token(all), terms.gets + 1),
      'a smaller fee': (all) => setUnits(fee(all), terms.fee - 1),
      'no fee': (all) => ({ instructions: all.slice(0, -1) }),
      'only the fee': (all) => ({ instructions: all.filter((one) => one !== token(all)) }),
      'the fee twice': (all) => ({ instructions: [...all, fee(all)] }),
      'one more payment': (all) => ({ instructions: [...all, extra()] }),
      'one more payment in SOL': (all) => ({ instructions: [...all, sendSol({ from: buyer.address, to: thief, lamports: 5, reference: terms.reference })] }),
      'the other order': (all) => ({ instructions: [...all.slice(0, -2), fee(all), token(all)] }),
      'another token': (all) => { for (const one of all) if (one.program === COIN.program) one.accounts[1].address = thief; },
      'the older token program': (all) => { token(all).program = PROGRAM.token; },
      'other decimals': (all) => { token(all).data[9] = 9; },
      'the unchecked kind of transfer': (all) => { token(all).data[0] = 3; },
      'another payer’s account': (all) => { token(all).accounts[0].address = thief; },
      'another reference': (all) => { token(all).accounts[4].address = other.reference; },
      'no reference': (all) => { token(all).accounts.pop(); },
      'another memo': (all) => { at(PROGRAM.memo)(all).data[0] ^= 1; },
      'an account opened for somebody else': (all) => { at(PROGRAM.tokenAccounts)(all).accounts[2].address = thief; },
      'another time limit': () => ({ blockhash: toBase58(randomBytes(32)) }),
      'a check that writes': (all) => ({ instructions: [...all, lighthouse(0, 1)] }),
      'a check that calls others': (all) => ({ instructions: [...all, lighthouse(16)] }),
      'an empty check': (all) => ({ instructions: [...all, { program: PROGRAM.lighthouse, accounts: [], data: Buffer.alloc(0) }] }),
      'an unknown budget order': (all) => ({ instructions: [...all, { program: PROGRAM.budget, accounts: [], data: Buffer.from([9]) }] }),
      'an unknown program': (all) => ({ instructions: [...all, { program: thief, accounts: [], data: Buffer.alloc(1) }] }),
      'a nonce, which never runs out': (all) => ({ instructions: [{ program: PROGRAM.system, accounts: [{ address: thief, writable: true }], data: Buffer.from([4, 0, 0, 0]) }, ...all] }),
    };
    for (const [name, change] of Object.entries(forbidden)) expect(await refusal(() => accept(terms, attempt, buyer.sign(attempt.transaction, change))), name).toBe('payment_changed');

    const sealedByOther = Buffer.from(buyer.sign(attempt.transaction), 'base64');
    sealedByOther[10] ^= 1;
    expect(await refusal(() => accept(terms, attempt, sealedByOther.toString('base64')))).toBe('not_signed');
    expect(await refusal(() => accept(terms, attempt, attempt.transaction))).toBe('not_signed');
    expect(await refusal(() => accept(terms, attempt, wallet().sign(attempt.transaction)))).toBe('not_signed');
    for (const junk of ['', 'AA==', '!!', randomBytes(300).toString('base64'), Buffer.alloc(5000, 1).toString('base64')]) expect(await refusal(() => accept(terms, attempt, junk))).toBe('payment_changed');
    // A payment for one sale is none for another, not even of the same things.
    expect(await refusal(() => accept(other, attempt, buyer.sign(attempt.transaction)))).toBe('payment_changed');
    const another = wallet();
    expect(await refusal(() => accept(terms, attempt, another.sign(attempt.transaction, (all) => ({ instructions: all, payer: another.address }))))).toBe('payment_changed');
  });

  it('refuses one more payment in SOL too', async () => {
    const { net, terms, buyer } = await market({ sol: true });
    const attempt = await offer(net.rpc, terms);
    const refused = async (change) => expect(await refusal(() => accept(terms, attempt, buyer.sign(attempt.transaction, change)))).toBe('payment_changed');
    await refused((all) => ({ instructions: [...all, sendSol({ from: buyer.address, to: thief, lamports: 1, reference: terms.reference })] }));
    await refused((all) => ({ instructions: all.slice(0, -1) }));
    await refused((all) => { all.at(-1).accounts[1].address = thief; });
    await refused((all) => { all.at(-1).data[4] ^= 1; });
  });
});

describe('following a payment', () => {
  it('reads real answers', async () => {
    const { signature, tx } = devnet.payment;
    const clock = { ...devnet.epochInfo, absoluteSlot: tx.slot, blockHeight: 100 };
    const rpc = async (method) => ({ getEpochInfo: clock, getSignatureStatuses: devnet.statuses, getSignaturesForAddress: devnet.signatures }[method]);
    const attempts = ['a', 'b', 'c'].map((name) => ({ signature: name, lastBlock: 50 }));
    expect(await look(rpc, { coin: COIN }, attempts)).toEqual({ state: 'paid', signature: 'a', slot: devnet.statuses.value[0].slot });
    // The real payment moved this much to one account and nothing anywhere else.
    const [post] = tx.meta.postTokenBalances;
    const to = { coin: COIN, sellerAccount: tx.transaction.message.accountKeys[post.accountIndex], treasuryAccount: tx.transaction.message.accountKeys[post.accountIndex] };
    expect(arrived({ ...to, gets: 5_036_715_247_386, fee: 1 }, tx)).toBe(true);
    expect(arrived({ ...to, gets: 5_036_715_247_387, fee: 1 }, tx)).toBe(false);
    expect(arrived({ ...to, treasuryAccount: signature, gets: 1, fee: 1 }, tx)).toBe(false);
    expect(arrived({ ...to, coin: { ...COIN, mint: PROGRAM.memo }, gets: 1, fee: 1 }, tx)).toBe(false);
  });

  it('calls a payment dead only when it can never land', async () => {
    const { net, terms, buyer } = await market();
    const attempt = await offer(net.rpc, terms);
    const { signature, wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
    for (const attempts of [[{ ...attempt, signature }], [{ ...attempt, signature: null }]]) {
      net.height = attempt.lastBlock + SAFE_BLOCKS;
      const seen = await look(net.rpc, terms, attempts);
      expect(seen).toMatchObject({ state: 'waiting', left: 0 });
      expect(verdict({ attempts, until: 0, cancelled: true }, seen)).toBe('wait');
      net.grow();
      expect((await look(net.rpc, terms, attempts)).state).toBe('dead');
      expect(net.land(wire)).toBe(false);
    }
  });

  it('lets a payment win that lands in the very last block', async () => {
    const { net, terms, buyer } = await market();
    const attempt = await offer(net.rpc, terms);
    const { wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
    net.height = attempt.lastBlock - 1;
    expect(net.land(wire)).toBe(true);
    net.grow(1000);
    // The browser was closed before it told us, so there is no signature to ask for.
    const seen = await look(net.rpc, terms, [{ ...attempt, signature: null }]);
    expect(seen.state).toBe('paid');
    expect(verdict({ attempts: [attempt], until: 0 }, seen)).toBe('hand over');
  });

  it('finds a payment that a wallet changed and sent by itself', async () => {
    const { net, terms, buyer } = await market();
    const attempt = await offer(net.rpc, terms);
    const own = buyer.sign(attempt.transaction, (all) => ({ instructions: [computeLimit(300_000), ...all.slice(2)] }));
    net.land(own);
    expect((await look(net.rpc, terms, [{ ...attempt, signature: null }])).state).toBe('paid');
  });

  it('is not paid by a reference on something else', async () => {
    const { net, terms, buyer, seller, till } = await market();
    const attempt = await offer(net.rpc, terms);
    const cheap = agree(till, { id: 'cheap', buyer: buyer.address, seller: seller.address, price: 100 });
    const small = await offer(net.rpc, { ...cheap, reference: terms.reference });
    net.land(buyer.sign(small.transaction));
    const attempts = [{ ...attempt, signature: null }];
    expect((await look(net.rpc, terms, attempts)).state).toBe('waiting');
    net.grow(500);
    expect((await look(net.rpc, terms, attempts)).state).toBe('dead');
  });

  it('knows when a payment landed and failed, and still waits', async () => {
    const { net, terms, buyer } = await market();
    const attempt = await offer(net.rpc, terms);
    const { signature, wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
    net.held.get(terms.sellerAccount).state = 2;
    expect((await send(net.rpc, terms, attempt, wire)).code).toBe('frozen');
    net.land(wire);
    const seen = await look(net.rpc, terms, [{ ...attempt, signature }]);
    expect(seen).toMatchObject({ state: 'waiting', failed: { code: 'frozen' } });
    expect(net.units(terms.buyer)).toBe(10n ** 13n);
    net.grow(300);
    expect(await look(net.rpc, terms, [{ ...attempt, signature }])).toMatchObject({ state: 'dead', failed: { code: 'frozen' } });
  });

  it('takes silence and old answers for no answer', async () => {
    const { net, terms, buyer } = await market();
    const attempt = await offer(net.rpc, terms);
    const { signature, wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
    net.height = attempt.lastBlock - 1;
    net.land(wire);
    net.grow(SAFE_BLOCKS + 10);
    const known = [{ ...attempt, signature }];
    const unknown = [{ ...attempt, signature: null }];
    // The clock comes from a node that is up to date, everything else from one that has not seen the payment yet.
    net.lag = (method) => (method === 'getEpochInfo' ? 0 : SAFE_BLOCKS + 20);
    for (const attempts of [known, unknown]) expect((await look(net.rpc, terms, attempts)).state).toBe('waiting');
    net.lag = 0;
    for (const silent of ['getEpochInfo', 'getSignatureStatuses']) {
      net.down = (method) => method === silent;
      expect((await look(net.rpc, terms, known)).state).toBe('waiting');
    }
    for (const silent of ['getEpochInfo', 'getSignaturesForAddress', 'getTransaction']) {
      net.down = (method) => method === silent;
      expect((await look(net.rpc, terms, unknown)).state).toBe('waiting');
    }
    net.down = false;
    // One node says it does not know the signature, and the list has it after all.
    const forgetful = async (method, params) => (method === 'getSignatureStatuses' ? { context: { slot: 1e9 }, value: [null] } : net.rpc(method, params));
    expect((await look(forgetful, terms, known)).state).toBe('paid');
    // The answer about the signature is old, and the list of payments is behind although its node is not.
    const behind = async (method) => ({ getEpochInfo: { absoluteSlot: 900, blockHeight: 1e6 }, getSignatureStatuses: { context: { slot: 899 }, value: [null] }, getSignaturesForAddress: [] }[method]);
    expect((await look(behind, terms, known)).state).toBe('waiting');
    net.unsure = true;
    expect((await look(net.rpc, terms, known)).state).toBe('waiting');
  });

  it('reads on when a reference is on more than a thousand transactions', async () => {
    const { net, terms, buyer } = await market();
    const attempt = await offer(net.rpc, terms);
    net.land(buyer.sign(attempt.transaction));
    for (let i = 0; i < 2100; i += 1) net.landed.unshift({ signature: `junk${i}`, height: net.height, slot: 1, err: { InstructionError: [0, 'x'] }, keys: [terms.reference] });
    expect((await look(net.rpc, terms, [{ ...attempt, signature: null }])).state).toBe('paid');
  });

  it('sends again without harm', async () => {
    const { net, terms, buyer, seller } = await market();
    const attempt = await offer(net.rpc, terms);
    const { wire } = accept(terms, attempt, buyer.sign(attempt.transaction));
    for (let i = 0; i < 3; i += 1) {
      expect(await send(net.rpc, terms, attempt, wire, { again: i > 0 })).toBeNull();
      net.land(wire);
    }
    expect(net.units(seller.address)).toBe(BigInt(terms.gets));
    net.down = true;
    expect(await send(net.rpc, terms, attempt, wire)).toBeNull();
  });
});

describe('never paid with nothing received', () => {
  /** The rules of the design, with only what a database would keep between two steps. */
  function keeper(net, till) {
    const listings = [];
    const sales = [];
    const spent = new Set();
    const handOver = (sale, { signature }) => {
      if (sale.over) return;
      // The database's unique index.
      if (spent.has(signature)) throw new Error('one payment for two sales');
      spent.add(signature);
      sale.over = 'handed over';
      const listing = listings[sale.listing];
      expect(listing.state).toBe('held');
      expect(listing.sale).toBe(sale.id);
      Object.assign(listing, { state: 'sold', to: sale.terms.buyer });
    };
    return {
      listings, sales,
      list: (seller, price) => listings.push({ id: listings.length, seller, price, state: 'listed' }),
      hold(listing, buyer, now) {
        if (listings[listing].state !== 'listed' || listings[listing].seller === buyer) return null;
        const id = sales.length;
        sales.push({ id, listing, terms: agree(till, { id, buyer, seller: listings[listing].seller, price: listings[listing].price }), attempts: [], until: now + 400, over: null });
        Object.assign(listings[listing], { state: 'held', sale: id });
        return sales[id];
      },
      async offer(sale, now) {
        if (sale.over || now >= sale.until || sale.cancelled) return null;
        // Each transaction leaves the server once. A wallet that got it twice could sign, and send, two different ones.
        if (sale.attempts.length && (await look(net.rpc, sale.terms, sale.attempts)).state !== 'dead') return null;
        const attempt = await offer(net.rpc, sale.terms).catch(() => null);
        if (attempt) sale.attempts.push({ ...attempt, signature: null, wire: null });
        return attempt && sale.attempts.at(-1);
      },
      async take(sale, attempt, back) {
        if (sale.over || attempt.signature) return;
        let good;
        try { good = accept(sale.terms, attempt, back); } catch { return; }
        Object.assign(attempt, good);
        attempt.refused = await send(net.rpc, sale.terms, attempt, good.wire);
      },
      async step(now) {
        for (const sale of sales.filter((one) => !one.over)) {
          const seen = sale.attempts.length ? await look(net.rpc, sale.terms, sale.attempts) : null;
          const what = verdict(sale, seen, now);
          if (what === 'hand over') handOver(sale, seen);
          if (what === 'release') {
            sale.over = 'released';
            Object.assign(listings[sale.listing], { state: 'listed', sale: null });
          }
          const last = sale.attempts.at(-1);
          if (what === 'wait' && last?.wire && !last.refused && seen.left) await send(net.rpc, sale.terms, last, last.wire, { again: true });
        }
      },
    };
  }

  it('holds through three hundred markets full of trouble', async () => {
    const chance = (p) => Math.random() < p;
    const pick = (list) => list[randomInt(list.length)];
    const seen = { sold: 0, released: 0, found: 0, late: 0, failed: 0 };
    for (let round = 0; round < 300; round += 1) {
      const sol = chance(0.3);
      const { net, till, buyer, seller, treasury } = await market({ sol, sellerHas: chance(0.7) });
      const people = [buyer, seller, wallet()];
      for (const one of people) {
        net.fund(one.address, RICH);
        if (!sol && one !== seller) net.give(one.address, 10 ** 10);
      }
      let shop = keeper(net, till);
      for (let i = 0; i < 3; i += 1) shop.list(pick(people).address, randomInt(5_000_000, 90_000_000));
      const pockets = [];
      const trouble = round % 5;
      for (let t = 0; t < 90; t += 1) {
        const now = net.height;
        net.lag = chance(0.2) ? () => randomInt(0, 60) : 0;
        net.down = trouble === 1 && chance(0.3) ? () => chance(0.5) : false;
        if (chance(0.25)) {
          const by = pick(people);
          const sale = shop.hold(randomInt(3), by.address, now);
          if (sale) sale.by = people.indexOf(by);
        }
        const open = shop.sales.filter((one) => !one.over);
        if (open.length && chance(0.5)) {
          const sale = pick(open);
          const attempt = await shop.offer(sale, now);
          if (attempt && chance(0.8)) {
            const back = people[sale.by].sign(attempt.transaction, pick([undefined, undefined, (all) => ({ instructions: [...all, lighthouse(9, chance(0.2) ? 99 : 0)] }), (all) => ({ instructions: [computePrice(77), ...all.slice(2)] })]));
            // Some browsers close here. Some wallets send by themselves, at any time.
            if (chance(0.7)) await shop.take(sale, attempt, back);
            else if (chance(0.6)) pockets.push(back);
          }
        }
        if (open.length && chance(0.05)) pick(open).cancelled = true;
        if (!sol && chance(0.05)) for (const account of net.held.values()) if (account.owner !== treasury.address) account.state = chance(0.2) ? 2 : 1;
        for (const wire of [...net.sent, ...pockets]) if (chance(0.15) && net.land(wire)) seen.found += pockets.includes(wire) ? 1 : 0;
        net.sent = net.sent.filter(() => chance(0.6));
        net.grow(randomInt(0, 25));
        if (chance(0.7)) await shop.step(net.height);
        // The server restarts: only what was saved is left.
        if (chance(0.05)) shop = restart(shop, net, till);
      }
      net.down = false;
      net.lag = 0;
      for (const account of net.held.values()) account.state = 1;
      for (let t = 0; t < 4; t += 1) {
        for (const wire of pockets) if (net.land(wire)) seen.found += 1;
        await shop.step(net.height);
        net.grow(300);
      }
      for (const wire of [...net.sent, ...pockets]) if (!net.land(wire)) seen.late += 1;
      await shop.step(net.height + 1000);

      for (const sale of shop.sales) {
        expect(sale.over).toBeTruthy();
        const paid = net.landed.filter((one) => !one.err && one.keys.includes(sale.terms.reference));
        expect(paid).toHaveLength(sale.over === 'handed over' ? 1 : 0);
        expect(paid.every((one) => arrived(sale.terms, one.tx))).toBe(true);
        if (sale.over === 'handed over') expect(shop.listings[sale.listing]).toMatchObject({ state: 'sold', to: sale.terms.buyer, sale: sale.id });
        seen[sale.over === 'handed over' ? 'sold' : 'released'] += 1;
        seen.failed += net.landed.filter((one) => one.err && one.keys.includes(sale.terms.reference)).length;
      }
      const fees = shop.sales.filter((one) => one.over === 'handed over').reduce((sum, one) => sum + one.terms.fee, 0);
      expect(sol ? net.wallets.get(treasury.address) - RICH : Number(net.units(treasury.address))).toBe(fees);
    }
    // The troubles did happen.
    for (const [what, times] of Object.entries(seen)) expect(times, what).toBeGreaterThan(5);
  });

  /** A new keeper with the old one's saved rows, as they come back from a database. */
  function restart({ listings, sales }, net, till) {
    const next = keeper(net, till);
    next.listings.push(...structuredClone(listings));
    next.sales.push(...structuredClone(sales));
    return next;
  }
});

describe('the one function that talks to a node', () => {
  it('tells an answer from a refusal and from silence, and keeps the address to itself', async () => {
    let reply;
    const server = createServer((req, res) => reply(req, res));
    await new Promise((done) => { server.listen(0, '127.0.0.1', done); });
    const url = `http://127.0.0.1:${server.address().port}/?api-key=very-secret`;
    const rpc = solanaRpc(url, { timeoutMs: 200 });
    const says = (status, text) => { reply = (_, res) => res.writeHead(status).end(text); };
    const failure = () => rpc('getSlot').then(() => null, (err) => err);
    says(200, '{"jsonrpc":"2.0","id":1,"result":5}');
    expect(await rpc('getSlot')).toBe(5);
    says(200, '{"jsonrpc":"2.0","id":1,"result":null}');
    expect(await rpc('getSlot')).toBeNull();
    says(200, JSON.stringify({ error: { code: -32002, message: 'no', data: { err: 'BlockhashNotFound' } } }));
    expect(await failure()).toMatchObject({ code: -32002, data: { err: 'BlockhashNotFound' } });
    for (const [status, text] of [[429, '{"error":{"code":429,"message":"x"}}'], [502, '<html>'], [200, ''], [200, '{}']]) {
      says(status, text);
      expect(await failure()).toBeInstanceOf(RpcError);
      expect((await failure()).code).toBeNull();
    }
    says(302, '');
    expect((await failure()).code).toBeNull();
    reply = () => {};
    const slow = await failure();
    expect(slow.message).toBe('getSlot: no answer in time');
    server.closeAllConnections();
    server.close();
    const gone = await failure();
    expect(`${gone.message}${slow.message}`).not.toMatch(/secret|127/);
  });
});
