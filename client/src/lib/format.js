import { CLASSES, STATS, SKILLS } from '@ascension/shared';

export const number = (n) => Math.round(n).toLocaleString('en-US');
export const statValue = (id, v) => `${(Math.round(v * 10) / 10).toLocaleString('en-US')}${STATS[id].pct ? '%' : ''}`;
export const signed = (id, v) => `${v > 0 ? '+' : v < 0 ? '−' : '±'}${statValue(id, Math.abs(v))}`;
export const className = (id) => CLASSES[id].name;

/** "14 mana, every 6 seconds" */
export function skillCost(id) {
  const { mana, cd } = SKILLS[id];
  const parts = [mana ? `${mana} mana` : 'Free'];
  if (cd >= 1) parts.push(`every ${cd} seconds`);
  return parts.join(', ');
}
export const listOf = (words) => new Intl.ListFormat('en', { type: 'conjunction' }).format(words);
export const cx = (...c) => c.filter(Boolean).join(' ');
