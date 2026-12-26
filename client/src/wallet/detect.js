/**
 * The wallets found on this page, of both kinds, in one list that keeps its identity until something changes.
 *
 * What a wallet says about itself comes from a browser extension nobody here has checked: it may have the wrong shape,
 * be huge, or throw when it is merely looked at. Everything the screens get to see is a cleaned copy.
 */
const LIMIT = 20;
const ICON_LIMIT = 300_000;

const found = { solana: [], evm: [] };
let all = [];
let next = 1;
const listeners = new Set();

export const getWallets = () => all;
export function onWallets(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Replace the wallets of one kind. */
export function keep(kind, list) {
  const now = list.slice(0, LIMIT);
  if (now.length === found[kind].length && now.every((w, i) => w === found[kind][i])) return;
  found[kind] = now;
  all = [...found.solana, ...found.evm];
  for (const fn of [...listeners]) fn();
}

/** What `fn` returns, or undefined when looking at the wallet throws. */
export function look(fn) {
  try {
    return fn();
  } catch {
    return undefined;
  }
}

/** One line of at most 40 visible characters, or '' for anything that is no name. */
function plainName(name) {
  if (typeof name !== 'string') return '';
  const line = name.slice(0, 200).replace(/\p{C}/gu, ' ').replace(/\s+/g, ' ').trim();
  return line.slice(0, 40).replace(/\p{Cs}/gu, '').trim();
}

/**
 * What the screens show: { id, kind, name, icon, ...more }, or null for a wallet without a name.
 * `icon` is null or a data:image/ address, for an <img> only: an SVG placed in the page could run scripts.
 * The wallet's own object is there under `handle` ('wallet' or 'provider') but is not enumerable: in development React
 * goes through props that changed, and a wallet that throws when it is read would stop the whole page.
 */
export function card(kind, { name, icon }, handle, raw, more) {
  const plain = plainName(name);
  if (!plain) return null;
  const picture = typeof icon === 'string' && icon.length <= ICON_LIMIT && icon.startsWith('data:image/') ? icon : null;
  return Object.freeze(Object.defineProperty({ id: `${kind}-${next++}`, kind, name: plain, icon: picture, ...more }, handle, { value: raw }));
}
