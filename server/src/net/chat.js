import { CHAT_LIMIT } from '@ascension/shared';
import { illegal } from '../lib/errors.js';

const BREAKS = /[\t\n\v\f\r\u0085\u2028\u2029]/g;
/** Control, zero-width, bidirectional, private and unassigned characters, stray surrogates, and letters that draw nothing. */
const UNSEEN = /[\p{C}\p{Default_Ignorable_Code_Point}\u2800]/gu;
/** Marks piled on one letter until they cover the lines around it. Real writing needs three at most. */
const PILED = /(\p{M}{3})\p{M}+/gu;

const DOT = /\s*[([{]\s*(?:\.|dot|punkt)\s*[)\]}]\s*|\s+dot\s+(?=[a-z]{2,})|[。｡]/giu;
const ENDINGS = 'com|net|org|info|biz|io|gg|xyz|app|dev|co|ru|cn|top|site|online|website|shop|store|club|live|link|click|fun|finance|money|cash|exchange|trade|market|gift|games|game|vip|pro|tk|ml|ly|tv|cc|ai|eth|sol|crypto|nft|wallet|uk|de|fr|eu|jp|br|onion';
const LINK = [
  /[a-z0-9]:\/\//i,
  /\bwww\./i,
  new RegExp(`[\\p{L}\\p{N}-]\\.(?:${ENDINGS})(?![\\p{L}\\p{N}-])`, 'iu'),
  // Any other host is only a link with something behind it: t.me/name.
  /[\p{L}\p{N}-]\.\p{L}{2,}\/\S/u,
];

const HEX_ADDRESS = /0x[0-9a-f]{40}/i;
const BASE58 = /[1-9A-HJ-NP-Za-km-z]{32,}/g;
/** A long shout ("nooooo...") is base58 too, but an address has digits or a great many different letters. */
const isAddress = (run) => /\d/.test(run) || new Set(run).size >= 12;

/** What a player wrote, made safe to show, or an error that says why it cannot be sent. */
export function chatText(raw) {
  const text = raw.normalize('NFC').replace(BREAKS, ' ').replace(UNSEEN, '').replace(PILED, '$1').replace(/\s+/g, ' ').trim();
  if (!text) throw illegal('empty', 'Write something first.');
  if ([...text].length > CHAT_LIMIT) throw illegal('too_long', `That is too long. Use at most ${CHAT_LIMIT} characters.`);

  // Judged in its plainest form, so that wide letters and spelled-out dots do not get past.
  const plain = text.normalize('NFKC');
  if (HEX_ADDRESS.test(plain.replace(/[\s_.,|-]/g, '')) || (plain.match(BASE58) ?? []).some(isAddress)) {
    throw illegal('no_addresses', 'Wallet addresses can’t be sent in chat. It keeps everyone safe from scams.');
  }
  const dotted = plain.replace(DOT, '.');
  if (LINK.some((r) => r.test(dotted))) throw illegal('no_links', 'Links can’t be sent in chat. It keeps everyone safe from scams.');
  return text;
}
