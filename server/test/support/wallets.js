import { generateKeyPairSync, sign } from 'node:crypto';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, hexToBytes } from '@noble/hashes/utils.js';
import { siwsText } from '@ascension/shared';
import { hashPersonalMessage, parseAddress } from '../../src/lib/evm.js';

const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function base58(bytes) {
  const first = bytes.findIndex((b) => b);
  let out = '';
  for (let n = BigInt(`0x${bytes.toString('hex')}`); n > 0n; n /= 58n) out = ALPHABET[Number(n % 58n)] + out;
  return '1'.repeat(first < 0 ? bytes.length : first) + out;
}

const base64 = (bytes) => Buffer.from(bytes).toString('base64');
const MARK = Buffer.from('ff736f6c616e61206f6666636861696e', 'hex');

/** A Solana wallet with its own new key. `sign` answers a challenge the way the browser part does. */
export function solanaWallet() {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const key = publicKey.export({ format: 'der', type: 'spki' }).subarray(12);
  const address = base58(key);
  const answer = (nonce, signed) => ({ kind: 'solana', nonce, signedMessage: base64(signed), signature: base64(sign(null, signed, privateKey)) });
  return {
    kind: 'solana', address, key, ask: {}, answer,
    /** `change` is what a dishonest page or wallet would alter in the text. */
    sign: ({ nonce, input }, change = {}) => answer(nonce, Buffer.from(siwsText({ ...input, ...change }, address))),
    /** The off-chain wrapper that hardware wallets use. */
    wrap({ nonce, input }, { version = 1, signers = [key] } = {}) {
      return answer(nonce, Buffer.concat([MARK, Buffer.from([version, signers.length]), ...signers, Buffer.from(siwsText(input, address))]));
    },
  };
}

/** An Ethereum-type wallet with its own new key. */
export function evmWallet() {
  const secret = secp256k1.utils.randomSecretKey();
  const address = parseAddress(`0x${bytesToHex(keccak_256(secp256k1.getPublicKey(secret, false).subarray(1)).subarray(12))}`);
  /** `base` 27 or 0 is how wallets number the recovery bit. `high` gives the second form of the same signature. */
  function signText(text, { base = 27, high = false } = {}) {
    const [bit, ...rs] = secp256k1.sign(hashPersonalMessage(text), secret, { prehash: false, format: 'recovered' });
    const hex = bytesToHex(Uint8Array.from(rs));
    if (!high) return `0x${hex}${(bit + base).toString(16).padStart(2, '0')}`;
    const s = secp256k1.Point.Fn.ORDER - BigInt(`0x${hex.slice(64)}`);
    return `0x${hex.slice(0, 64)}${s.toString(16).padStart(64, '0')}${((bit ^ 1) + base).toString(16).padStart(2, '0')}`;
  }
  return {
    kind: 'evm', address, ask: { address: address.toLowerCase(), chainId: 4663 }, signText,
    sign: ({ nonce, message }, options) => ({ kind: 'evm', nonce, signature: signText(message, options) }),
  };
}

/** The signer according to the library alone, without our own checks. */
export function librarySigner(text, signature) {
  const [bit, rs] = [Number.parseInt(signature.slice(-2), 16) - 27, hexToBytes(signature.slice(2, -2))];
  const key = secp256k1.Point.fromBytes(secp256k1.recoverPublicKey(Uint8Array.of(bit, ...rs), hashPersonalMessage(text), { prehash: false }));
  return parseAddress(`0x${bytesToHex(keccak_256(key.toBytes(false).subarray(1)).subarray(12))}`);
}
