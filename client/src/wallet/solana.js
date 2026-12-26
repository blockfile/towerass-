/** Solana wallets: found through Wallet Standard, asked to sign in, or to connect and sign the same text. */
import { getWallets as registry } from '@wallet-standard/app';
import { siwsText } from '@ascension/shared';
import { card, keep, look } from './detect.js';
import { walletError } from './errors.js';

const SIGN_IN = 'solana:signIn';
const SIGN_MESSAGE = 'solana:signMessage';
const CONNECT = 'standard:connect';
const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const onSolana = (thing) => Array.isArray(thing.chains) && thing.chains.some((id) => typeof id === 'string' && id.startsWith('solana:'));
const canSign = ({ features }) =>
  typeof features[SIGN_IN]?.signIn === 'function' ||
  (typeof features[CONNECT]?.connect === 'function' && typeof features[SIGN_MESSAGE]?.signMessage === 'function');

const cards = new WeakMap();
function cardOf(wallet) {
  if (!cards.has(wallet)) {
    const made = onSolana(wallet) && canSign(wallet) && card('solana', wallet, 'wallet', wallet);
    if (!made) return null;
    cards.set(wallet, made);
  }
  return cards.get(wallet);
}
const read = () => keep('solana', registry().get().map((wallet) => look(() => cardOf(wallet))).filter(Boolean));

let listening = false;
export function findSolana() {
  if (!listening) {
    listening = true;
    registry().on('register', read);
    registry().on('unregister', read);
  }
  read();
}

function base64(bytes, max) {
  if (typeof bytes !== 'object' || !(bytes.length > 0 && bytes.length <= max)) throw new TypeError('No bytes.');
  return btoa(String.fromCharCode(...Uint8Array.from(bytes)));
}
const proofOf = (nonce, out) => ({ nonce, signature: base64(out.signature, 64), signedMessage: base64(out.signedMessage, 4096) });

/** `ask(step, fn)` puts one question to the wallet. Resolves to { nonce, signature, signedMessage }. */
export async function signSolana({ wallet, name }, input, ask) {
  const { [SIGN_IN]: signIn, [CONNECT]: connect, [SIGN_MESSAGE]: signMessage } = wallet.features;
  if (typeof signIn?.signIn === 'function') {
    // Hardware wallets sign text only in its off-chain wrapper, which sign-in knows from version 1.1 on.
    const wrapped = /^1\.[1-9]/.test(signIn.version) && { useOffchainMessage: { messageVersion: 1 } };
    const [out] = await ask('sign', () => signIn.signIn({ ...input, ...wrapped }));
    return proofOf(input.nonce, out);
  }
  const shared = (await ask('connect', () => connect.connect()))?.accounts;
  const account = [...(shared?.length ? shared : (wallet.accounts ?? []))].find(onSolana);
  if (!ADDRESS.test(account?.address)) throw walletError('no_account', name);
  const message = new TextEncoder().encode(siwsText(input, account.address));
  const [out] = await ask('sign', () => signMessage.signMessage({ account, message }));
  return proofOf(input.nonce, out);
}
