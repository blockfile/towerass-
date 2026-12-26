/** Ethereum-type wallets: found through EIP-6963, asked for an address and then for a personal_sign. */
import { card, keep, look } from './detect.js';
import { walletError } from './errors.js';

const ROBINHOOD = 'com.robinhood.wallet';
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;
/** Wallets that announce themselves do so at once. Only when none did is window.ethereum worth a look. */
const LAST_RESORT_MS = 300;
const CHAIN_MS = 3000;

const announced = [];
const cards = () => announced.map((a) => a.card);

function onAnnounce(event) {
  look(() => {
    const { info, provider } = event.detail;
    const { uuid, rdns } = info; // rdns is only what the wallet says about itself: good for a label, not for telling two apart
    if (typeof uuid !== 'string' || typeof provider.request !== 'function') return;
    // The first announcement wins: a later one must not take the place of a wallet already shown.
    if (announced.some((a) => a.uuid === uuid || a.provider === provider)) return;
    const made = card('evm', info, 'provider', provider, { robinhood: rdns === ROBINHOOD });
    if (!made) return;
    announced.push({ uuid, provider, card: made });
    keep('evm', cards());
  });
}

let last = null;
function lastResort() {
  if (announced.length) return;
  look(() => {
    const provider = window.ethereum;
    if (typeof provider?.request !== 'function') return;
    if (last?.provider !== provider) {
      const robinhood = provider.isRobinhoodMobileWallet === true;
      last = card('evm', { name: robinhood ? 'Robinhood Wallet' : 'Browser wallet' }, 'provider', provider, { robinhood });
    }
    keep('evm', [last]);
  });
}

const lastResortSoon = () => setTimeout(lastResort, LAST_RESORT_MS);

let since = null;
export function findEvm() {
  if (since === null) {
    since = performance.now();
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    // Sent by some wallets that set window.ethereum late.
    window.addEventListener('ethereum#initialized', lastResortSoon);
  }
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  if (performance.now() - since > LAST_RESORT_MS) lastResort();
  else lastResortSoon();
}

const hex = (text) => `0x${Array.from(new TextEncoder().encode(text), (b) => b.toString(16).padStart(2, '0')).join('')}`;

/** The network is only a label in the signed text, so a wallet that does not name one is not turned away. */
async function chainOf(provider, ask) {
  const id = await ask(null, () => provider.request({ method: 'eth_chainId' }), CHAIN_MS).then(Number).catch(() => 1);
  return Number.isSafeInteger(id) && id > 0 ? id : 1;
}

/**
 * `challengeFor({ address, chainId })` gets the text from the server, `ask(step, fn)` puts one question to the wallet.
 * Resolves to { nonce, signature }.
 */
export async function signEvm({ provider, name }, challengeFor, ask) {
  const address = (await ask('connect', () => provider.request({ method: 'eth_requestAccounts' })))?.[0];
  if (!ADDRESS.test(address)) throw walletError('no_account', name);
  const chainId = await chainOf(provider, ask);
  const { nonce, message } = await challengeFor({ address, chainId });
  const signature = await ask('sign', () => provider.request({ method: 'personal_sign', params: [hex(message), address] }));
  // Any length: a contract wallet's is not 65 bytes, and the server has words for that.
  if (typeof signature !== 'string' || !/^0x[0-9a-fA-F]*$/.test(signature)) throw new TypeError('No signature.');
  return { nonce, signature };
}
