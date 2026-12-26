/**
 * Amounts of a token. They are whole numbers of its smallest unit everywhere, and become text with a decimal point only
 * on the way to and from the screen. Never a float: 0.1 has no exact one.
 */

/** Prices above this would no longer be exact as a number in the database or in JSON. */
export const MOST_UNITS = Number.MAX_SAFE_INTEGER;

/** "12.5" as units, or null when it is not a plain amount with at most `decimals` places. No commas: they mean two things. */
export function unitsOf(text, decimals) {
  const [, whole, part = ''] = /^(\d{1,16})(?:\.(\d*))?$/.exec(text.trim()) ?? [];
  if (whole === undefined) return null;
  const places = part.replace(/0+$/, '');
  if (places.length > decimals) return null;
  const units = BigInt(whole + places.padEnd(decimals, '0'));
  return units > MOST_UNITS ? null : Number(units);
}

/** Units as text: 1250000 with six decimals is "1.25". Nothing is rounded away. */
export function unitsText(units, decimals) {
  const digits = String(units).padStart(decimals + 1, '0');
  const cut = digits.length - decimals;
  const whole = digits.slice(0, cut).replace(/\B(?=(\d{3})+$)/g, ',');
  const part = digits.slice(cut).replace(/0+$/, '');
  return part ? `${whole}.${part}` : whole;
}

/** A public page about a payment or an address. `network` is mainnet, devnet or testnet. */
export const chainUrl = (network, what, id) =>
  `https://explorer.solana.com/${what}/${id}${network === 'mainnet' ? '' : `?cluster=${network}`}`;
