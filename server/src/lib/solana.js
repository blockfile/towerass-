import { createPublicKey, verify } from 'node:crypto';
import { siwsText } from '@ascension/shared';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ED25519_KEY = Buffer.from('302a300506032b6570032100', 'hex');
/** How an off-chain message starts: its mark, version 1, one signer. The signer's key and the text follow. */
const WRAPPER = Buffer.from('ff736f6c616e61206f6666636861696e0101', 'hex');

/** Small-order keys, sign bit cleared. Anyone can make signatures that Node accepts for these. */
const WEAK_KEYS = new Set([
  '0000000000000000000000000000000000000000000000000000000000000000',
  '0100000000000000000000000000000000000000000000000000000000000000',
  '26e8958fc2b227b045c3f489f2ef98f0d5dfac05d3c63339b13802886d53fc05',
  'c7176a703d4dd84fba3c0b760d10670f2a2053fa2c39ccc64ec7fd7792ac037a',
  'ecffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f',
  'edffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f',
  'eeffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff7f',
]);

/** The 32 key bytes of a base58 address, or null when it is not one or belongs to a weak key. */
export function decodeAddress(address) {
  if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address)) return null;
  const zeros = address.match(/^1*/)[0].length;
  let n = 0n;
  for (const letter of address) n = n * 58n + BigInt(ALPHABET.indexOf(letter));
  const hex = n ? n.toString(16) : '';
  const key = Buffer.concat([Buffer.alloc(zeros), Buffer.from(hex.padStart(hex.length + (hex.length % 2), '0'), 'hex')]);
  if (key.length !== 32) return null;
  const unsigned = Buffer.from(key);
  unsigned[31] &= 0x7f;
  return WEAK_KEYS.has(unsigned.toString('hex')) ? null : key;
}

/**
 * The address that signed the text for `input`, or null. `signed` is what the wallet says it signed: the text itself or
 * its off-chain wrapper. The wallet chooses the address, so it is read from there, and then every byte is compared.
 */
export function solanaSigner(input, signed, signature) {
  if (signature.length !== 64) return null;
  const wrapped = signed.subarray(0, WRAPPER.length).equals(WRAPPER);
  const text = wrapped ? signed.subarray(WRAPPER.length + 32) : signed;
  const address = text.toString('utf8').split('\n', 2)[1] ?? '';
  const key = decodeAddress(address);
  if (!key || !text.equals(Buffer.from(siwsText(input, address)))) return null;
  if (wrapped && !signed.subarray(WRAPPER.length, WRAPPER.length + 32).equals(key)) return null;
  const publicKey = createPublicKey({ key: Buffer.concat([ED25519_KEY, key]), format: 'der', type: 'spki' });
  return verify(null, signed, publicKey, signature) ? address : null;
}
