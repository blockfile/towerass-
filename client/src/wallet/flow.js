/**
 * Proving to the server that a wallet belongs to the player: a text from the server, a signature, an answer.
 * Screens need this file and phone.js, nothing else of this folder.
 *
 *   const wallets = useWallets();
 *   useEffect(() => prepare('link'), []);                  // when wallets are shown
 *   const { me } = await prove({ kind, wallet, purpose: 'link', signal, onStep });
 */
import { useSyncExternalStore } from 'react';
import { api } from '../lib/api.js';
import { getWallets, onWallets } from './detect.js';
import { explain, walletError } from './errors.js';
import { findEvm, signEvm } from './evm.js';
import { findSolana, signSolana } from './solana.js';

export { getWallets };

const SERVER_MS = 20_000;
const WALLET_MS = 5 * 60_000;
/** The server keeps a text for 5 minutes. This leaves the player one of them to sign. */
const FRESH_MS = 4 * 60_000;

/** Look for wallets again. New ones also announce themselves. */
export function findWallets() {
  findSolana();
  findEvm();
}
export function subscribeWallets(fn) {
  const stop = onWallets(fn);
  findWallets();
  return stop;
}
/**
 * Wallets on this page: { id, kind, name, icon }, with `robinhood` for the kind 'evm'. `icon` is null or for an <img>.
 * A wallet that does both kinds is there once under each. Pass an entry on as it is: a copy loses the wallet itself.
 */
export const useWallets = () => useSyncExternalStore(subscribeWallets, getWallets);

/** `work(signal)` with a time limit and a way out. After either, `signal` is aborted and the outcome is ignored. */
async function within(work, ms, late, leaving) {
  if (leaving?.aborted) throw walletError('abandoned');
  const stop = new AbortController();
  let timer;
  let leave;
  const end = new Promise((_, reject) => {
    timer = setTimeout(() => reject(late()), ms);
    leave = () => reject(walletError('abandoned'));
    leaving?.addEventListener('abort', leave);
  });
  try {
    return await Promise.race([new Promise((done) => done(work(stop.signal))), end]);
  } finally {
    clearTimeout(timer);
    leaving?.removeEventListener('abort', leave);
    stop.abort();
  }
}
const slow = () => walletError('slow');

// ---- the text to sign

let asking = Promise.resolve();
/**
 * One request at a time, and never dropped when the player leaves: the server keeps only the newest text of a kind, and
 * two first requests at once would each bring their own cookie.
 */
function challenge(body) {
  const mine = asking.then(() => within(() => api.post('/wallet/challenge', body), SERVER_MS, slow));
  asking = mine.catch(() => {});
  return mine;
}

let open = false;
/** The Solana text fetched before it is needed: { purpose, ready, done, input, at }. */
let ahead = null;

/**
 * Fetch the text before the click that opens the wallet, so that a phone sees click and wallet window as one. Call it
 * when wallets are shown, and again after a failed attempt. `purpose` is 'link' or 'login'. Only Solana's text can be
 * fetched early: the other kind has to contain the address.
 */
export function prepare(purpose) {
  // A newer text would make the server forget the one being signed.
  if (open || (ahead?.purpose === purpose && !ahead.done)) return;
  const mine = { purpose, done: false, input: null, at: 0 };
  mine.ready = challenge({ kind: 'solana', purpose })
    .then(({ input }) => Object.assign(mine, { input, at: Date.now() }))
    .catch(() => {}) // the click asks again, and reports what is wrong
    .finally(() => (mine.done = true));
  ahead = mine;
}

async function solanaInput(purpose) {
  const mine = ahead;
  ahead = null;
  if (mine?.purpose === purpose) {
    await mine.ready;
    const age = Date.now() - mine.at;
    if (mine.input && age >= 0 && age < FRESH_MS) return mine.input;
  }
  return (await challenge({ kind: 'solana', purpose })).input;
}

// ---- the proof

const STEPS = {
  text: () => ({ waitingFor: 'server', text: 'Getting the text to sign.' }),
  connect: (w) => ({ waitingFor: 'wallet', text: `Open ${w} and choose the account to use.` }),
  sign: (w) => ({ waitingFor: 'wallet', text: `Read the text in ${w} and approve it.` }),
  check: () => ({ waitingFor: 'server', text: 'Checking the signature.' }),
};

/**
 * `wallet` is an entry of the list, `purpose` 'link' or 'login'. `onStep({ waitingFor: 'server' | 'wallet', text })`
 * says what is being waited for. Resolves to the server's answer: { me }, or for a login with a wallet nobody has used
 * { unknown: true, kind, address }.
 *
 * Rejects with a WalletError (errors.js): show its message. Abort `signal` when the player leaves: the promise then
 * rejects at once with the code 'abandoned', and nothing the wallet or the server says later has any effect.
 */
export async function prove({ kind, wallet, purpose, signal, onStep }) {
  const { name } = wallet;
  if (open) throw walletError('busy');
  open = true;
  let sent = false;
  const run = (step, work, ms, late) => {
    if (step && !signal?.aborted) onStep?.(STEPS[step](name));
    return within(work, ms, late, signal);
  };
  const ask = (step, question, ms = WALLET_MS) => run(step, question, ms, () => walletError('no_answer', name));
  const text = (get) => run('text', get, 2 * SERVER_MS, slow);
  try {
    const proof =
      kind === 'solana'
        ? await signSolana(wallet, await text(() => solanaInput(purpose)), ask)
        : await signEvm(wallet, (account) => text(() => challenge({ kind, purpose, ...account })), ask);
    const answer = (stop) => {
      sent = true;
      return api.post(`/wallet/${purpose}`, { kind, name, ...proof }, { signal: stop });
    };
    return await run('check', answer, SERVER_MS, slow);
  } catch (err) {
    const known = explain(err, name);
    known.unsure = sent && !known.status;
    throw known;
  } finally {
    open = false;
  }
}
