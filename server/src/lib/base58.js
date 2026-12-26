const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

export function toBase58(bytes) {
  const buffer = Buffer.from(bytes);
  let text = '';
  for (let n = buffer.length ? BigInt(`0x${buffer.toString('hex')}`) : 0n; n; n /= 58n) text = ALPHABET[Number(n % 58n)] + text;
  let zeros = 0;
  while (buffer[zeros] === 0) zeros += 1;
  return '1'.repeat(zeros) + text;
}

/** The bytes, or null when a letter is not base58 or there are not exactly `length` of them. */
export function fromBase58(text, length) {
  if (typeof text !== 'string' || text.length > length * 2) return null;
  let n = 0n;
  for (const letter of text) {
    const digit = ALPHABET.indexOf(letter);
    if (digit < 0) return null;
    n = n * 58n + BigInt(digit);
  }
  const hex = n ? n.toString(16) : '';
  const bytes = Buffer.concat([Buffer.alloc(text.match(/^1*/)[0].length), Buffer.from(hex.padStart(hex.length + (hex.length % 2), '0'), 'hex')]);
  return bytes.length === length ? bytes : null;
}
