import { fromBase58, toBase58 } from '../../src/lib/base58.js';
import { RpcError } from '../../src/lib/solanaRpc.js';
import { PROGRAM, readTransaction, tokenAccountOf } from '../../src/lib/solanaTx.js';
import devnet from './devnet.json' with { type: 'json' };

const SPAN = 150;
const LEAST = 329_600;
const base64 = (bytes) => [Buffer.from(bytes).toString('base64'), 'base64'];

/**
 * A stand-in for a Solana node and the chain behind it, answering in the form the real one does (devnet.json). It knows
 * the rules that matter to a sale: a transaction lands once and only while its blockhash is young, and moves everything
 * or nothing. `lag` makes the node answer from a few blocks ago, `down` makes it silent.
 */
export function chain({ coin = null, genesis = devnet.genesis } = {}) {
  const wallets = new Map();
  const held = new Map();
  const born = new Map();
  const landed = [];
  const self = { height: 1000, lag: 0, down: false, sent: [], wallets, held, landed };
  // Slots run ahead of blocks, because some stay empty.
  const slotOf = (height) => height + 5000;

  self.fund = (address, lamports) => wallets.set(address, (wallets.get(address) ?? 0) + lamports);
  self.give = (owner, units, more = {}) => {
    const address = tokenAccountOf(owner, coin.mint, coin.program);
    held.set(address, { owner, units: BigInt(units), state: 1, ...more });
    return address;
  };
  self.units = (owner) => held.get(tokenAccountOf(owner, coin.mint, coin.program))?.units ?? 0n;
  self.grow = (blocks = 1) => { self.height += blocks; };

  function tokenBytes({ owner, units, state, extras = [] }) {
    const fixed = Buffer.alloc(165);
    fromBase58(coin.mint, 32).copy(fixed, 0);
    fromBase58(owner, 32).copy(fixed, 32);
    fixed.writeBigUInt64LE(units, 64);
    fixed[108] = state;
    if (coin.program === PROGRAM.token) return fixed;
    return Buffer.concat([fixed, Buffer.from([2, 7, 0, 0, 0]), ...extras]);
  }

  /** Runs a transaction on copies. Returns what the network would say, and the new state when it works. */
  function run(tx) {
    const purse = new Map(wallets);
    const box = new Map([...held].map(([address, account]) => [address, { ...account }]));
    const payer = tx.keys[0];
    if (!purse.has(payer)) return { err: 'InvalidAccountForFee' };
    if (purse.get(payer) < 7000) return { err: 'InsufficientFundsForFee' };
    purse.set(payer, purse.get(payer) - 7000);
    const costs = new Map(purse);
    for (const [i, { program, accounts, data }] of tx.instructions.entries()) {
      const fail = (Custom) => ({ err: { InstructionError: [i, { Custom }] }, costs });
      if (program === PROGRAM.lighthouse && data[1] === 99) return fail(6001);
      if (program === PROGRAM.system) {
        const [from, to] = accounts;
        const lamports = Number(data.readBigUInt64LE(4));
        if (purse.get(from) < lamports) return fail(1);
        purse.set(from, purse.get(from) - lamports);
        purse.set(to, (purse.get(to) ?? 0) + lamports);
      } else if (program === PROGRAM.tokenAccounts) {
        const [from, account, owner] = accounts;
        if (box.has(account)) continue;
        purse.set(from, purse.get(from) - 767_350);
        box.set(account, { owner, units: 0n, state: 1 });
      } else if (program === coin?.program) {
        const [from, mint, to, owner] = accounts;
        const units = data.readBigUInt64LE(1);
        const [a, b] = [box.get(from), box.get(to)];
        if (!a || !b || mint !== coin.mint || a.owner !== owner) return fail(3);
        if (a.state === 2 || b.state === 2) return fail(17);
        if (a.units < units) return fail(1);
        a.units -= units;
        b.units += units;
      }
    }
    for (const [address, lamports] of purse) if (lamports && lamports < LEAST) return { err: { InsufficientFundsForRent: { account_index: tx.keys.indexOf(address) } }, costs };
    return { err: null, purse, box };
  }

  /** Puts a signed transaction into the next block. False when the network would drop it. */
  self.land = (wire) => {
    const tx = readTransaction(Buffer.from(wire, 'base64'));
    const signature = toBase58(tx.signatures[0]);
    const age = self.height + 1 - (born.get(tx.blockhash) ?? -Infinity);
    if (age > SPAN || landed.some((one) => one.signature === signature)) return false;
    self.grow();
    const before = { wallets: new Map(wallets), held: new Map([...held].map(([k, v]) => [k, v.units])) };
    const { err, purse, box, costs } = run(tx);
    if (!purse && !costs) return false;
    for (const [address, lamports] of purse ?? costs) wallets.set(address, lamports);
    for (const [address, account] of box ?? []) held.set(address, account);
    const amounts = (units) => tx.keys.flatMap((address, accountIndex) => (units.has(address) ? [{ accountIndex, mint: coin.mint, uiTokenAmount: { amount: String(units.get(address)) } }] : []));
    landed.unshift({
      signature, height: self.height, slot: slotOf(self.height), err, keys: tx.keys,
      tx: {
        slot: slotOf(self.height), version: 0, transaction: { signatures: [signature], message: { accountKeys: tx.keys } },
        meta: {
          err, loadedAddresses: { writable: [], readonly: [] },
          preBalances: tx.keys.map((a) => before.wallets.get(a) ?? 0), postBalances: tx.keys.map((a) => wallets.get(a) ?? 0),
          preTokenBalances: amounts(before.held), postTokenBalances: amounts(new Map([...held].map(([k, v]) => [k, v.units]))),
        },
      },
    });
    return true;
  };

  const answers = {
    getGenesisHash: () => genesis,
    getMinimumBalanceForRentExemption: ([size]) => (size + 128) * 2575,
    getRecentPrioritizationFees: () => [{ slot: 1, prioritizationFee: 0 }],
    getEpochInfo: (_, height) => ({ ...devnet.epochInfo, absoluteSlot: slotOf(height), blockHeight: height }),
    getLatestBlockhash(_, height) {
      const blockhash = toBase58(Buffer.from(`${height}`.padStart(32, '7')));
      born.set(blockhash, height);
      return { context: { slot: slotOf(height) }, value: { blockhash, lastValidBlockHeight: height + SPAN } };
    },
    getMultipleAccounts: ([addresses]) => ({
      context: { slot: slotOf(self.height) },
      value: addresses.map((address) => {
        if (coin && address === coin.mint) return devnet.coin.accounts.value[0];
        if (held.has(address)) return { owner: coin.program, lamports: 767_350, executable: false, data: base64(tokenBytes(held.get(address))) };
        return wallets.has(address) ? { owner: PROGRAM.system, lamports: wallets.get(address), executable: false, data: base64('') } : null;
      }),
    }),
    simulateTransaction: ([wire]) => ({ value: { err: run(readTransaction(Buffer.from(wire, 'base64'))).err } }),
    sendTransaction([wire, { skipPreflight }]) {
      const tx = readTransaction(Buffer.from(wire, 'base64'));
      if (!skipPreflight) {
        const err = self.height + 1 - (born.get(tx.blockhash) ?? -Infinity) > SPAN ? 'BlockhashNotFound' : run(tx).err;
        if (err) throw new RpcError('sendTransaction', 'Transaction simulation failed', -32002, { err });
      }
      self.sent.push(wire);
      return toBase58(tx.signatures[0]);
    },
    getSignatureStatuses: ([signatures], height) => ({
      context: { slot: slotOf(height) },
      value: signatures.map((signature) => {
        const one = landed.find((x) => x.signature === signature && x.height <= height);
        return one ? { slot: one.slot, err: one.err, confirmations: null, confirmationStatus: self.unsure ? 'processed' : 'finalized' } : null;
      }),
    }),
    getSignaturesForAddress: ([address, { limit, before }], height) => {
      const all = landed.filter((x) => x.keys.includes(address) && x.height <= height);
      const from = before ? all.findIndex((x) => x.signature === before) + 1 : 0;
      return all.slice(from, from + limit).map(({ signature, slot, err }) => ({ signature, slot, err, memo: null, confirmationStatus: 'finalized' }));
    },
    getTransaction: ([signature], height) => landed.find((x) => x.signature === signature && x.height <= height)?.tx ?? null,
  };

  self.rpc = async (method, params = []) => {
    if (typeof self.down === 'function' ? self.down(method) : self.down) throw new RpcError(method, 'could not be reached');
    // The node behind a service's address changes from question to question.
    const height = self.height - (typeof self.lag === 'function' ? self.lag(method) : self.lag);
    if (params.at?.(-1)?.minContextSlot > slotOf(height)) throw new RpcError(method, 'Minimum context slot has not been reached', -32016);
    return structuredClone(answers[method](params, height));
  };
  return self;
}
