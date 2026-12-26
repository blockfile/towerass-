import { shortAddress } from '@ascension/shared';
import { fromBase58, toBase58 } from './base58.js';
import { PROGRAM, metadataOf } from './solanaTx.js';

/** Accounts as they lie on the chain: what a token is, and what is in a wallet's account for it. */

const MINT = 82;
const ACCOUNT = 165;
export const SOL = { mint: null, program: null, decimals: 9, symbol: 'SOL', name: 'SOL' };

/** What a token may carry: its name, and that it belongs to a group. These move no money. */
const HARMLESS = new Set([18, 19, 20, 21, 22, 23]);
/** Everything else could make "price less fee" untrue, now or later. Named, because the owner has to understand the refusal. */
const HARMFUL = {
  1: 'takes a fee of its own from every transfer',
  3: 'can be closed by its maker',
  4: 'can hide amounts',
  6: 'can lock every new account',
  9: 'cannot be passed on',
  10: 'shows other amounts than are there (interest)',
  12: 'lets its maker take it out of any wallet',
  14: 'runs another program with every transfer',
  16: 'takes a hidden fee from transfers',
  24: 'can be made and burned in secret',
  25: 'shows other amounts than are there (scaled)',
  26: 'can be stopped by its maker at any time',
  28: 'needs its maker’s consent to be burned',
};

/** The parts a token program adds behind the fixed ones: [type, content]. `mark` says what they belong to. */
function parts(data, mark) {
  if (data.length === ACCOUNT || data.length === MINT) return [];
  if (data.length < 166 || data[165] !== mark) return null;
  const found = [];
  for (let at = 166; at + 4 <= data.length;) {
    const type = data.readUInt16LE(at);
    const size = data.readUInt16LE(at + 2);
    if (!type) break;
    if (at + 4 + size > data.length) return null;
    found.push([type, data.subarray(at + 4, at + 4 + size)]);
    at += 4 + size;
  }
  return found;
}

const bytesOf = (account) => Buffer.from(account.data[0], 'base64');
const isZero = (bytes) => bytes.every((byte) => byte === 0);
const optional = (data, at) => (data.readUInt32LE(at) ? toBase58(data.subarray(at + 4, at + 36)) : null);

/** A name chosen by whoever made the token, reduced to letters that cannot play tricks. */
const plain = (text, most) =>
  [...text.replace(/[^\p{L}\p{N}\p{P}\p{S} ]|\p{Default_Ignorable_Code_Point}/gu, '').replace(/ +/g, ' ').trim()].slice(0, most).join('').trim();

/** Both kinds of metadata put the name, then the symbol, each behind its length. */
function names(data, at) {
  const text = () => {
    const size = data.readUInt32LE(at);
    at += 4 + size;
    if (at > data.length) throw new RangeError('cut short');
    return data.subarray(at - size, at).toString('utf8');
  };
  return { name: plain(text(), 32), symbol: plain(text(), 13) };
}

/**
 * What the chain says about a token, or `{ no }`: why it cannot be a currency here. `warnings` are for the owner.
 */
export async function readCoin(rpc, mint) {
  const [account, metadata] = (await rpc('getMultipleAccounts', [[mint, metadataOf(mint)], { encoding: 'base64', commitment: 'finalized' }])).value;
  if (!account) return { no: 'there is nothing at this address on this network' };
  if (account.owner !== PROGRAM.token && account.owner !== PROGRAM.token2022) return { no: 'this address is not a token' };
  const data = bytesOf(account);
  const extras = data.length >= MINT && data.length !== ACCOUNT ? parts(data, 1) : null;
  if (!extras || data[45] !== 1) return { no: 'this address is not a token. It may be an account that holds one' };
  const harmful = extras.filter(([type]) => !HARMLESS.has(type)).map(([type]) => HARMFUL[type] ?? `has a part this game does not know (${type})`);
  if (harmful.length) return { no: `this token ${harmful.join(', and ')}` };

  const warnings = [];
  if (optional(data, 0)) warnings.push('More of this token can still be made by whoever holds its mint authority.');
  if (optional(data, 46)) warnings.push('Accounts of this token can be frozen by whoever holds its freeze authority. A sale with a frozen account fails and nobody pays.');
  const own = extras.find(([type]) => type === 19)?.[1];
  const pointer = extras.find(([type]) => type === 18)?.[1];
  let said = { name: '', symbol: '' };
  let mutable = false;
  try {
    // Another mint's text could be copied here, so both have to name this one.
    if (own && toBase58(own.subarray(32, 64)) === mint && pointer && toBase58(pointer.subarray(32, 64)) === mint) {
      said = names(own, 64);
      mutable = !isZero(own.subarray(0, 32));
    } else if (metadata?.owner === PROGRAM.metadata && toBase58(bytesOf(metadata).subarray(33, 65)) === mint) {
      said = names(bytesOf(metadata), 65);
      mutable = true;
    }
  } catch (err) {
    if (!(err instanceof RangeError)) throw err;
  }
  if (!said.symbol) warnings.push('This token has no name on the chain. The game shows its address instead.');
  else if (mutable) warnings.push('Somebody may still be able to change the name of this token.');
  const symbol = said.symbol || shortAddress(mint);
  return { coin: { mint, program: account.owner, decimals: data[44], symbol, name: said.name || symbol }, warnings };
}

/** What is in a wallet's account for a token. `null` when it has none; `{ bad }` when payments cannot go through it. */
export function readTokenAccount(account, { owner, coin }) {
  if (!account || (account.owner === PROGRAM.system && !account.data[0])) return null;
  const data = bytesOf(account);
  const extras = account.owner === coin.program && data.length >= ACCOUNT ? parts(data, 2) : null;
  if (!extras) return { bad: 'it is not an account of this token' };
  if (toBase58(data.subarray(0, 32)) !== coin.mint) return { bad: 'it belongs to another token' };
  if (toBase58(data.subarray(32, 64)) !== owner) return { bad: 'it was given to another wallet' };
  if (data[108] !== 1) return { bad: 'it is frozen' };
  return { units: data.readBigUInt64LE(64), needsMemo: extras.some(([type, content]) => type === 8 && content[0] === 1) };
}

export const isAddress = (text) => fromBase58(text, 32) !== null;
