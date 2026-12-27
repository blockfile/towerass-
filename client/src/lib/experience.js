import { FIRST_JOB, JOB_BASE, JOB_MAX, canPromote } from '@ascension/shared';
import { number } from './format.js';

/** At the first job cap the server still returns the next threshold. EXP beyond the cap is saved until promotion. */
function track(name, level, amount, next, bank) {
  if (bank) {
    return { name, level, amount, full: true, text: number(amount) + ' saved', brief: 'Saved', note: bank };
  }
  if (!next || !Number.isFinite(next)) {
    return { name, level, amount, full: true, text: 'Max level', brief: 'Max', note: 'Highest ' + name.toLowerCase() + ' level reached.' };
  }
  const percent = Math.floor(100 * amount / next);
  return {
    name, level, amount, next, text: number(amount) + ' / ' + number(next), brief: percent + '%',
    note: number(next - amount) + ' EXP to ' + name.toLowerCase() + ' level ' + (level + 1) + '.',
  };
}

export function experience(c) {
  const saved = !c.job && c.jobLevel === FIRST_JOB;
  const promotion = canPromote(c) ? 'Choose a superior job in Job & stats to use your saved EXP.' : 'Saved until you choose a superior job at base level ' + JOB_BASE + '.';
  return [
    track('Base', c.level, c.exp, c.expToNext),
    track('Job', c.jobLevel, c.jobExp, c.jobLevel >= JOB_MAX ? null : c.jobExpToNext, saved && promotion),
  ];
}
