import { createHash, createPublicKey, verify } from 'node:crypto';
import { ed25519 } from '@noble/curves/ed25519.js';
import { fromBase58, toBase58 } from './base58.js';

/**
 * Solana transactions as bytes: the few instructions a sale needs, the version 0 format, and addresses made from others.
 * Addresses are base58 text here, so that they compare with ===.
 */

export const PROGRAM = {
  system: '11111111111111111111111111111111',
  token: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
  token2022: 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb',
  tokenAccounts: 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL',
  memo: 'MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr',
  budget: 'ComputeBudget111111111111111111111111111111',
  /** Wallets add its checks, which can stop a transaction and do nothing else. */
  lighthouse: 'L2TExMFKdjpN9kozasaurPirfHy9P8sbXoAN1qA3S95',
  metadata: 'metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s',
};
/** The largest transaction in this format. */
export const MOST_BYTES = 1232;

const key = (address) => {
  const bytes = fromBase58(address, 32);
  if (!bytes) throw new Error(`"${address}" is not a Solana address.`);
  return bytes;
};

/** Whether an address can have a private key. The others belong to programs. */
export function hasKey(address) {
  try {
    ed25519.Point.fromBytes(key(address), true);
    return true;
  } catch {
    return false;
  }
}

function derived(program, ...seeds) {
  for (let bump = 255; bump >= 0; bump -= 1) {
    const hash = createHash('sha256');
    for (const seed of seeds) hash.update(seed);
    const address = toBase58(hash.update(Buffer.from([bump])).update(key(program)).update('ProgramDerivedAddress').digest());
    if (!hasKey(address)) return address;
  }
  throw new Error('No address found.');
}

/** The one account in which a wallet keeps a token. `program` is the token program the token was made with. */
export const tokenAccountOf = (wallet, mint, program) => derived(PROGRAM.tokenAccounts, key(wallet), key(program), key(mint));
/** Where tokens without a name of their own have it. */
export const metadataOf = (mint) => derived(PROGRAM.metadata, 'metadata', key(PROGRAM.metadata), key(mint));

const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
const reads = (address) => ({ address });
const writes = (address) => ({ address, writable: true });
const signs = (address) => ({ address, writable: true, signer: true });

export const computeLimit = (units) => ({ program: PROGRAM.budget, accounts: [], data: Buffer.concat([Buffer.from([2]), u32(units)]) });
/** `price` is in millionths of a lamport for each unit of the limit. */
export const computePrice = (price) => ({ program: PROGRAM.budget, accounts: [], data: Buffer.concat([Buffer.from([3]), u64(price)]) });
export const memo = (text) => ({ program: PROGRAM.memo, accounts: [], data: Buffer.from(text) });

/** `reference` is an address nobody owns. It does nothing but let us find the payment again. */
export const sendSol = ({ from, to, lamports, reference }) => ({
  program: PROGRAM.system, accounts: [signs(from), writes(to), reads(reference)], data: Buffer.concat([u32(2), u64(lamports)]),
});
/** The checked kind: the token program itself compares the token and its decimals. */
export const sendToken = ({ from, mint, to, owner, units, decimals, program, reference }) => ({
  program,
  accounts: [writes(from), reads(mint), writes(to), { address: owner, signer: true }, reads(reference)],
  data: Buffer.concat([Buffer.from([12]), u64(units), Buffer.from([decimals])]),
});
/** Does nothing when the account is there already. */
export const openTokenAccount = ({ payer, account, owner, mint, program }) => ({
  program: PROGRAM.tokenAccounts,
  accounts: [signs(payer), writes(account), reads(owner), reads(mint), reads(PROGRAM.system), reads(program)],
  data: Buffer.from([1]),
});

/** Lengths take one to three bytes. */
function length(n) {
  const bytes = [];
  for (; n > 0x7f; n >>= 7) bytes.push((n & 0x7f) | 0x80);
  return Buffer.from([...bytes, n]);
}

/** A version 0 message without lookup tables. */
export function message({ payer, blockhash, instructions }) {
  const uses = new Map([[payer, { signer: true, writable: true }]]);
  const add = ({ address, signer = false, writable = false }) => {
    const use = uses.get(address) ?? { signer: false, writable: false };
    uses.set(address, { signer: use.signer || signer, writable: use.writable || writable });
  };
  for (const { program, accounts } of instructions) {
    accounts.forEach(add);
    add({ address: program });
  }
  const order = ({ signer, writable }) => (signer ? 0 : 2) + (writable ? 0 : 1);
  // Sorting keeps the order of equals, so whoever pays stays first.
  const keys = [...uses].sort(([, a], [, b]) => order(a) - order(b));
  const index = new Map(keys.map(([address], i) => [address, i]));
  const howMany = (test) => keys.filter(([, use]) => test(use)).length;
  return Buffer.concat([
    Buffer.from([0x80, howMany((u) => u.signer), howMany((u) => u.signer && !u.writable), howMany((u) => !u.signer && !u.writable)]),
    length(keys.length), ...keys.map(([address]) => key(address)),
    key(blockhash),
    length(instructions.length),
    ...instructions.flatMap(({ program, accounts, data }) => [
      Buffer.from([index.get(program)]), length(accounts.length), Buffer.from(accounts.map(({ address }) => index.get(address))), length(data.length), data,
    ]),
    length(0),
  ]);
}

/** A message with room for its one signature, which is how a wallet wants to get it. */
export const unsigned = (bytes) => Buffer.concat([length(1), Buffer.alloc(64), bytes]);

/** What is in a version 0 transaction, read as strictly as the network reads it. Throws for anything else. */
export function readTransaction(bytes) {
  if (bytes.length > MOST_BYTES) throw new Error('too large');
  let at = 0;
  const take = (n) => {
    if (at + n > bytes.length) throw new Error('cut short');
    at += n;
    return bytes.subarray(at - n, at);
  };
  const count = () => {
    let n = 0;
    for (let i = 0; i < 3; i += 1) {
      const [byte] = take(1);
      n |= (byte & 0x7f) << (7 * i);
      if (byte & 0x80) continue;
      if (i && !byte) throw new Error('a length in a longer form than needed');
      return n;
    }
    throw new Error('a length that never ends');
  };
  const list = (read) => Array.from({ length: count() }, read);

  const signatures = list(() => take(64));
  const signed = bytes.subarray(at);
  if (take(1)[0] !== 0x80) throw new Error('not version 0');
  const [signers] = take(3);
  const keys = list(() => toBase58(take(32)));
  const named = (i) => {
    if (i >= keys.length) throw new Error('an account that is not there');
    return keys[i];
  };
  const blockhash = toBase58(take(32));
  const instructions = list(() => {
    const program = named(take(1)[0]);
    const accounts = [...take(count())].map(named);
    return { program, accounts, data: take(count()) };
  });
  const lookups = count();
  if (lookups) throw new Error('lookup tables');
  if (at !== bytes.length) throw new Error('something after its end');
  if (signatures.length !== signers) throw new Error('a missing signature');
  return { signatures, signed, keys, blockhash, instructions };
}

const ED25519_KEY = Buffer.from('302a300506032b6570032100', 'hex');
export const signedBy = (address, bytes, signature) =>
  verify(null, bytes, createPublicKey({ key: Buffer.concat([ED25519_KEY, key(address)]), format: 'der', type: 'spki' }), signature);
