import assert from 'node:assert/strict';
import test from 'node:test';
import { ROBINHOOD_CHAIN, explorerUrl, shortAddress, siwsText } from '../src/index.js';

test('the Solana sign-in text has the standard layout', () => {
  const input = {
    domain: 'play.example', statement: 'Sign in.', uri: 'https://play.example', version: '1',
    nonce: 'abcdef0123456789', issuedAt: '2026-12-26T10:00:00.000Z', expirationTime: '2026-12-26T10:05:00.000Z',
  };
  assert.equal(siwsText(input, 'So11111111111111111111111111111111111111112'), [
    'play.example wants you to sign in with your Solana account:', 'So11111111111111111111111111111111111111112', '', 'Sign in.', '',
    'URI: https://play.example', 'Version: 1', 'Nonce: abcdef0123456789',
    'Issued At: 2026-12-26T10:00:00.000Z', 'Expiration Time: 2026-12-26T10:05:00.000Z',
  ].join('\n'));
});

test('addresses are shortened and linked by kind', () => {
  assert.equal(shortAddress('So11111111111111111111111111111111111111112'), 'So11…1112');
  assert.equal(shortAddress('0x52908400098527886E0F7030069857D2E4169EE7'), '0x5290…9EE7');
  assert.equal(explorerUrl('solana', 'A'), 'https://explorer.solana.com/address/A');
  assert.equal(explorerUrl('evm', '0xA'), 'https://robinhoodchain.blockscout.com/address/0xA');
  assert.equal(Number(ROBINHOOD_CHAIN.chainId), ROBINHOOD_CHAIN.id);
});
