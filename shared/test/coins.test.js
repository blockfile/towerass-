import assert from 'node:assert/strict';
import test from 'node:test';
import { MOST_UNITS, chainUrl, unitsOf, unitsText } from '../src/coins.js';

test('amounts keep every digit in both directions', () => {
  assert.equal(unitsOf('0.1', 9), 100_000_000);
  assert.equal(unitsOf(' 12.500000 ', 6), 12_500_000);
  assert.equal(unitsOf('7', 0), 7);
  assert.equal(unitsOf('7.0', 0), 7);
  assert.equal(unitsText(1_234_567_890_123, 6), '1,234,567.890123');
  assert.equal(unitsText(1, 9), '0.000000001');
  assert.equal(unitsText(1000, 0), '1,000');
  assert.equal(unitsText(0, 6), '0');
  for (let i = 0; i < 20_000; i += 1) {
    const decimals = i % 10;
    const units = Math.floor(Math.random() ** 4 * MOST_UNITS);
    assert.equal(unitsOf(unitsText(units, decimals).replaceAll(',', ''), decimals), units);
  }
  assert.equal(unitsOf(unitsText(MOST_UNITS, 6).replaceAll(',', ''), 6), MOST_UNITS);
});

test('what is not a plain amount is refused, never guessed', () => {
  for (const text of ['', '.', '.5', '1,5', '1,000', '-1', '+1', '1e3', '0x10', 'NaN', '1.2.3', '1 000', '١', '99999999999999999']) assert.equal(unitsOf(text, 6), null, text);
  assert.equal(unitsOf('0.0000001', 6), null, 'more places than the token has');
  assert.equal(unitsOf('9007199255', 6), null, 'more than a number holds exactly');
});

test('links lead to the network they are about', () => {
  assert.equal(chainUrl('mainnet', 'tx', 'S'), 'https://explorer.solana.com/tx/S');
  assert.equal(chainUrl('devnet', 'address', 'A'), 'https://explorer.solana.com/address/A?cluster=devnet');
});
