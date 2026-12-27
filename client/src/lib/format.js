import { CLASSES, STATS, skillAt } from '@ascension/shared';

export const number = (n) => Math.round(n).toLocaleString('en-US');
export function runTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}

/** "62%", "2.5%" */
export const percent = (n) => `${(Math.round(n * 10) / 10).toLocaleString('en-US')}%`;
export const statValue = (id, v) => `${(Math.round(v * 10) / 10).toLocaleString('en-US')}${STATS[id].pct ? '%' : ''}`;
export const signed = (id, v) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${statValue(id, Math.abs(v))}`;
export const className = (id) => CLASSES[id].name;
/** "a warrior", "an assassin" */
export const aClass = (id) => `${/^[AEIOU]/.test(CLASSES[id].name) ? 'an' : 'a'} ${CLASSES[id].name.toLowerCase()}`;
export const capital = (text) => text[0].toUpperCase() + text.slice(1);

/** The keys of the skill slots, first to last. */
export const SLOT_KEYS = ['1', '2', '3', '4', 'Q', 'R', 'C', 'V'];
/** "14 mana, every 6 seconds" */
export function skillCost(id, level = 1) {
  const { kind, mana, cd } = skillAt(id, level);
  if (kind === 'passive') return 'Always active';
  const parts = [mana ? `${mana} mana` : 'Free'];
  if (cd >= 1) parts.push(`every ${cd} seconds`);
  return parts.join(', ');
}
export const listOf = (words) => new Intl.ListFormat('en', { type: 'conjunction' }).format(words);
export const cx = (...c) => c.filter(Boolean).join(' ');
