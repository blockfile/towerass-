import { secp256k1 } from '@noble/curves/secp256k1.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { bytesToHex, concatBytes, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

/** The one spelling of an address (EIP-55): letters are capital where the hash of the lower-case text says so. */
function checksummed(address) {
  const hex = address.slice(2).toLowerCase();
  const hash = bytesToHex(keccak_256(utf8ToBytes(hex)));
  return `0x${[...hex].map((c, i) => (parseInt(hash[i], 16) >= 8 ? c.toUpperCase() : c)).join('')}`;
}

/** An address in its one spelling, or null. Mixed case has to be right: anything else is a typing error. */
export function parseAddress(address) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return null;
  const good = checksummed(address);
  const digits = address.slice(2);
  return digits === digits.toLowerCase() || digits === digits.toUpperCase() || address === good ? good : null;
}

/** What a wallet signs for personal_sign (ERC-191). */
export function hashPersonalMessage(text) {
  const bytes = utf8ToBytes(text);
  return keccak_256(concatBytes(utf8ToBytes(`\x19Ethereum Signed Message:\n${bytes.length}`), bytes));
}

/** The address whose normal key made a 65-byte personal_sign signature, or null. */
export function recoverSigner(text, signature) {
  if (!/^0x[0-9a-fA-F]{130}$/.test(signature)) return null;
  const bytes = hexToBytes(signature.slice(2));
  // Wallets write 27 and 28; some hardware ones 0 and 1.
  const recovery = bytes[64] >= 27 ? bytes[64] - 27 : bytes[64];
  if (recovery > 1) return null;
  try {
    const sig = secp256k1.Signature.fromBytes(bytes.subarray(0, 64), 'compact');
    // Every signature has a second form with a high s, which the library would accept.
    if (sig.hasHighS()) return null;
    const key = sig.addRecoveryBit(recovery).recoverPublicKey(hashPersonalMessage(text)).toBytes(false);
    return checksummed(`0x${bytesToHex(keccak_256(key.subarray(1)).subarray(12))}`);
  } catch {
    return null;
  }
}

/** The sign-in text of ERC-4361. The server writes it and keeps it, so nobody ever has to read one. */
export function siweText({ origin, address, statement, chainId, nonce, issuedAt, expiresAt }) {
  const { protocol, host } = new URL(origin);
  // Without a scheme the standard assumes https.
  const domain = protocol === 'https:' ? host : `${protocol}//${host}`;
  return [
    `${domain} wants you to sign in with your Ethereum account:`, address, '', statement, '',
    `URI: ${origin}/`, 'Version: 1', `Chain ID: ${chainId}`, `Nonce: ${nonce}`,
    `Issued At: ${issuedAt.toISOString()}`, `Expiration Time: ${expiresAt.toISOString()}`,
  ].join('\n');
}
