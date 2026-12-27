/** Base levels, job levels and trainable attributes. Everything a page, the server and the simulated players must agree on. */
import { expToNext } from './economy.js';
import { ANSWER_LEVEL, CLASS_ANSWER, SUPERIOR } from './superior.js';

/** A hero needs both thresholds before choosing a superior job. */
export const FIRST_JOB = 40;
export const JOB_MAX = 70;
export const JOB_BASE = 40;
/** Job EXP per base EXP, on ordinary floors and where a master waits. */
export const JOB_SHARE = 0.5;
export const MASTER_SHARE = 1.5;
export const isMaster = (floorId) => floorId % 5 === 3;
/** [job level, base level at which it is due]. The curve follows from this and expToNext. */
const DUE = [[1, 1], [2, 1.6], [10, 8.5], [20, 19.5], [30, 34.5], [35, 37], [45, 43], [50, 48], [60, 67], [70, 99]];
/** Job EXP a hero collects per base EXP on average: (4 x 0.5 + 1.5) / 5. */
const PACE = 0.7;
export function dueAt(n) {
  const i = Math.max(1, DUE.findIndex(([k]) => n <= k));
  const [[a, b], [c, d]] = [DUE[i - 1], DUE[i]];
  return b + ((d - b) * (n - a)) / (c - a);
}
const sums = [0, 0];
/** Base EXP from level 1 to a level, which may lie between two. */
export function expSum(x) {
  while (sums.length <= 100) sums.push(sums.at(-1) + expToNext(sums.length - 1));
  const f = Math.floor(x);
  return f >= 100 ? sums[100] : sums[f] + (x - f) * (sums[f + 1] - sums[f]);
}
export const jobExpToNext = (n) => (n >= JOB_MAX ? Infinity : Math.round((PACE * (expSum(dueAt(n + 1)) - expSum(dueAt(n)))) / 5) * 5);
/** Unpromoted characters keep all EXP earned beyond their first job cap. */
export function gainJobExp({ jobLevel, jobExp, job }, amount) {
  let l = jobLevel;
  let e = jobExp + amount;
  const top = job ? JOB_MAX : FIRST_JOB;
  while (l < top && e >= jobExpToNext(l)) {
    e -= jobExpToNext(l);
    l += 1;
  }
  return { jobLevel: l, jobExp: l >= JOB_MAX ? 0 : Math.round(e) };
}
/** First promotion grants one level before any saved EXP is spent. */
export const promotionProgress = ({ jobExp = 0 }, job) => gainJobExp({ jobLevel: FIRST_JOB + 1, jobExp, job }, 0);

/** Heroes saved before jobs keep their current level up to the promotion gate. */
export const oldJobLevel = (level) => Math.min(level, FIRST_JOB);
export const oldJobExp = (level) => Math.max(0, Math.round(PACE * (expSum(level) - expSum(dueAt(FIRST_JOB)))));
export const canPromote = ({ level, jobLevel }) => level >= JOB_BASE && jobLevel >= FIRST_JOB;
export const jobChangeCost = ({ level, job }) => job ? 100 * level : 0;
export const jobsOf = (classId) => Object.values(SUPERIOR).filter((j) => j.classId === classId);
export function jobReward(exp, floorId, won, crown = 0) {
  const master = won && isMaster(floorId);
  const base = Math.round(exp * (master ? MASTER_SHARE : JOB_SHARE));
  const crownJobExp = won ? Math.round(base * 0.4 * crown) : 0;
  return { master, crownJobExp, jobExp: base + crownJobExp };
}

// ---------------------------------------------------------------- stats
export const ATTRS = ['str', 'agi', 'vit', 'int', 'dex', 'luk'];
export const ATTR_MAX = 100;
// Three more points per level after 45 let a focused build reach two 99s at base 100.
export const statPoints = (level) =>
  3 * (level - 1) + 3 * Math.max(0, level - 45) + 4 * Math.max(0, Math.floor(level / 10) - 3);
/** Points one step costs that ends at `n`: 1 up to 25, then 2, 3, 4. */
export const stepPrice = (n) => 1 + Math.floor((n - 1) / 25);
/** Suggested training. Some paths need different stats for their regular attacks and their superior job skills. */
export const PATH_STATS = {
  ...Object.fromEntries(Object.values(SUPERIOR).map((j) => [j.path, j.stats])),
  venom: ['dex', 'str'],
  shadow: ['str', 'luk'],
  hymns: ['int', 'dex'],
};
/** Each class's basic attack uses one stat. */
export const BASIC_STATS = { warrior: ['str'], assassin: ['str'], mage: ['int'], cleric: ['int'], bard: ['int'], archer: ['dex'] };
const FIRST_BONUS = { warrior: ['str', 'agi', 'str', 'dex'], assassin: ['agi', 'dex', 'luk'], mage: ['int', 'dex', 'int', 'agi'], cleric: ['int', 'str', 'int', 'dex'], bard: ['dex', 'int', 'luk', 'agi'], archer: ['dex', 'agi', 'dex', 'luk'] };
/** One point free with every third job level, beyond price and limit. */
export function jobBonus(classId, jobLevel, job) {
  const out = Object.fromEntries(ATTRS.map((k) => [k, 0]));
  const give = (from, to, list) => { for (let n = from, i = 0; n <= to; n += 3, i++) out[list[i % list.length]] += 1; };
  give(3, Math.min(jobLevel, FIRST_JOB), FIRST_BONUS[classId]);
  // The first superior bonus is still on a multiple of three (42).
  if (job) give(FIRST_JOB - FIRST_JOB % 3 + 3, jobLevel, SUPERIOR[job].stats);
  return out;
}
/** Spend points so that the stats keep the weights of `plan`: [[stat, weight]]. */
export function spendStats(points, plan, from = Object.fromEntries(ATTRS.map((k) => [k, 1]))) {
  const s = { ...from };
  let left = points;
  for (;;) {
    const next = plan.filter(([k]) => s[k] < ATTR_MAX && stepPrice(s[k] + 1) <= left).sort((a, b) => s[a[0]] / a[1] - s[b[0]] / b[1])[0];
    if (!next) return s;
    s[next[0]] += 1;
    left -= stepPrice(s[next[0]]);
  }
}
export const PER_POINT = { hp: 0.0015, vitHp: 0.004, vitDef: 1, poise: 0.003, speed: 0.3, dodge: 0.002, mana: 0.004, cooldown: 0.001, chain: 0.004, crit: 0.15, critDmg: 0.2, one: 0.006, two: 0.004 };
/** A small base keeps healing useful before the first stat allocation. */
export const HEALING = { base: 15, perInt: 5 };
export const healingPower = (attrs) => HEALING.base + HEALING.perInt * (attrs?.int ?? 1);
/** Attack-based shields grow at one third of the damage rate. */
export const HELP_SHARE = 1 / 3;
export const statFactor = (attrs, stats) => 1 + stats.reduce((n, k) => n + (attrs[k] ?? 0), 0) * (stats.length > 1 ? PER_POINT.two : PER_POINT.one);
/** One Answer at a time: the first one of the class from job level 10, and in its place that of the superior job. */
export const answersOf = (classId, job, jobLevel) => (jobLevel >= ANSWER_LEVEL ? [job ? SUPERIOR[job].answer : CLASS_ANSWER[classId]] : []);

export const startingAttrs = () => Object.fromEntries(ATTRS.map((k) => [k, 1]));
export function statCost(attrs) {
  let spent = 0;
  for (const k of ATTRS) for (let n = 2; n <= attrs[k]; n++) spent += stepPrice(n);
  return spent;
}
export const statPointsLeft = ({ level, attrs }) => statPoints(level) - statCost(attrs);
export function totalAttrs({ classId, jobLevel, job, attrs }) {
  const bonus = jobBonus(classId, jobLevel, job);
  return Object.fromEntries(ATTRS.map((k) => [k, (attrs?.[k] ?? 1) + bonus[k]]));
}
