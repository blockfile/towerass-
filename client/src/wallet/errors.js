/** Everything that can go wrong with a wallet, in words for the player. */
import { ApiError } from '../lib/api.js';
import { look } from './detect.js';

/**
 * `code` is one of the names below or the server's own code, `message` is ready to show, `status` is the server's.
 * `unsure` is true when the proof was sent and no answer came back: the server may have acted on it, so ask for /me.
 */
export class WalletError extends Error {
  unsure = false;
  status = null;
  constructor(code, message, cause) {
    super(message, { cause });
    this.code = code;
  }
}

const SAY = {
  abandoned: () => 'You stopped before it was finished.',
  busy: () => 'Another wallet request is still open. Finish it or cancel it first.',
  refused: (w) => `You turned the request down in ${w}. Nothing was changed.`,
  pending: (w) => `${w} already has a request open. Open the wallet, answer it, then try again.`,
  no_account: (w) => `${w} did not share an account. Unlock it, allow this site, and try again.`,
  cannot_sign: (w) => `${w} cannot sign text for this site. Try another wallet.`,
  disconnected: (w) => `${w} has no connection to its network. Check it in the wallet and try again.`,
  not_accepted: (w) => `${w} did not accept the text to sign. Check that the clock of this device is right, then try again.`,
  too_many: (w) => `${w} has had too many requests. Wait a minute and try again.`,
  no_answer: (w) => `${w} did not answer in time. Open the wallet to see if it is waiting, then try again.`,
  failed: (w) => `${w} could not sign. Try again. If the account is on a hardware wallet, try a normal one.`,
  slow: () => 'The server did not answer in time. Try again in a moment.',
};
export const walletError = (code, wallet, cause) => new WalletError(code, SAY[code](wallet), cause);

/** EIP-1193, EIP-1474, CAIP-25 and Phantom's list, which use the same numbers, and one word some libraries put instead. */
const CODES = new Map([
  ['ACTION_REJECTED', 'refused'], [4001, 'refused'], [5000, 'refused'], [5001, 'refused'], [5002, 'refused'], [5003, 'refused'], [4100, 'no_account'], [4200, 'cannot_sign'], [4900, 'disconnected'], [4901, 'disconnected'], [4902, 'disconnected'],
  [-32000, 'not_accepted'], [-32002, 'pending'], [-32004, 'cannot_sign'], [-32005, 'too_many'], [-32600, 'not_accepted'],
  [-32601, 'cannot_sign'], [-32602, 'not_accepted'],
].map(([code, name]) => [String(code), name]));
/** Some wallets wrap the real error in another one, and some give only a sentence. */
const PATHS = [(e) => e.data.originalError.code, (e) => e.cause.code, (e) => e.rpcCode, (e) => e.code];
const REFUSAL = /reject|denied|declin|cancel|(user|plugin) closed/i;

function nameOf(err) {
  for (const path of PATHS) {
    const name = look(() => CODES.get(String(path(err))));
    if (name) return name;
  }
  return look(() => REFUSAL.test(String(err.message ?? err).slice(0, 300))) ? 'refused' : 'failed';
}

/** Any error from a wallet, the server or this folder, as a WalletError. `wallet` is the wallet's name. */
export function explain(err, wallet) {
  if (look(() => err instanceof WalletError)) return err;
  if (look(() => err instanceof ApiError)) return Object.assign(new WalletError(err.code, err.message, err), { status: err.status });
  return walletError(nameOf(err), wallet, err);
}
