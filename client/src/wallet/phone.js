/** Phones have no wallet extensions: there a website meets a wallet only inside the wallet's own browser. */

/** iPads call themselves Macs, but no Mac has a touch screen. */
export function isPhone() {
  const { userAgent, maxTouchPoints } = navigator;
  return /android|iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && maxTouchPoints > 1);
}

/**
 * Where the player is, given the wallets found so far:
 * 'computer', 'phone' (an ordinary phone browser, no wallet can be reached), or 'wallet' (a phone browser that has one).
 */
export function placeOf(wallets) {
  if (!isPhone()) return 'computer';
  return wallets.length ? 'wallet' : 'phone';
}

/**
 * Links that open the game inside a wallet app: [{ name, kinds, href }], for the player to tap.
 * That browser has its own cookies, so the player signs in again there. `path` is where they arrive. The apps open
 * public https addresses only, so on a developer's own machine the links lead nowhere.
 * Robinhood Wallet has no such link: its browser has to be opened by hand.
 */
export function openInLinks(path = window.location.pathname) {
  const { origin } = window.location;
  const tail = `${encodeURIComponent(origin + path)}?ref=${encodeURIComponent(origin)}`;
  return [
    { name: 'Phantom', kinds: ['solana', 'evm'], href: `https://phantom.com/ul/browse/${tail}` },
    { name: 'Solflare', kinds: ['solana'], href: `https://solflare.com/ul/v1/browse/${tail}` },
  ];
}
