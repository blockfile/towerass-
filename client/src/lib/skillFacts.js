import { BUFFS, windEvasion, skillBuff, STATUSES, skillAt, skillMilestones, skillReach } from '@ascension/shared';

const fine = (n) => Math.round(n * (n < 10 ? 10 : 1)) / (n < 10 ? 10 : 1);
const pct = (n) => `${fine(n * 100)}%`;
const secs = (n) => `${Math.round(n * 10) / 10} s`;
const metres = (n) => `${Math.round(n * 100) / 100} m`;

/** Everything about a skill at `level` that can be put as a number: { name: words }, damage first. */
function facts(id, level, lookup) {
  const s = lookup(id, level);
  const out = {};
  const put = (name, value, words) => value && !(name in out) && (out[name] = words(value));
  put(s.kind === 'field' ? 'Damage per second' : s.n > 1 ? 'Damage each' : 'Damage', s.power, pct);
  if (s.bolts) put('Bolts', s.hits, String);
  if (s.links) put('Linked allies', s.links, String);
  if (s.execute) put('Damage to the wounded', s.execute.power, pct);
  put('Extra for what is left', s.rupture, pct);
  for (const r of skillReach(id, level)) put(r.name, r.now, metres);
  for (const { id: e, power, value, time } of s.to) {
    put(`${STATUSES[e].name} per second`, power, pct);
    put(STATUSES[e].name, e !== 'cursed' && value, pct);
    if (s.kind !== 'field' && s.kind !== 'song') put(`${STATUSES[e].name} lasts`, time, secs);
  }
  for (const { heal, shield, grant = [], raise } of s.aid) {
    if (heal) put('Healing', heal.power, pct);
    if (raise) put('HP after revival', raise.hp, pct);
    if (shield) put('Shield', shield.power || shield.hpPct || shield.ownHpPct, pct);
    for (const g of grant) {
      // A song lasts as long as it is sung; anything else has an end to add up to, as in the text of the skill.
      if (s.kind === 'song') put(`${STATUSES[g.id].name} per second`, g.power, pct);
      else put(`${STATUSES[g.id].name} in all`, g.power && g.power * g.time, pct);
      if (g.id === 'windWalker') {
        put('Movement speed', g.value, pct);
        put('Evasion', windEvasion(g.value), pct);
      } else if (g.id === 'oath') put('Damage redirected', g.value, pct);
      else put(g.id === 'veil' ? 'Ambush adds' : STATUSES[g.id].name, g.id !== 'aegis' && g.value, pct);
    }
    if (s.kind !== 'song') for (const { time } of [shield, ...grant].filter(Boolean)) put('Lasts', time, secs);
  }
  if (s.kind === 'field') put('Lasts', s.time, secs);
  const buff = skillBuff(s);
  if (buff) for (const k of BUFFS[buff.id].attrs) put(k.toUpperCase(), buff.value, n => '+' + n);
  if (s.castTime) put('Cast time', s.castSeconds ?? s.wind, v => Math.round(v * 1000) / 1000 + ' s');
  if (s.cd >= 1) put('Ready again after', s.cd, secs);
  return out;
}

/** What differs between these levels of a skill: [{ name, at: [words for each level] }]. What not every level has is left to gains(). */
export function compare(id, levels, lookup = skillAt) {
  const all = levels.map((l) => facts(id, l, lookup));
  return Object.keys(all[0]).map((name) => ({ name, at: all.map((f) => f[name]) })).filter(({ at }) => at.every(Boolean) && at.some((x) => x !== at[0]));
}
/** What the levels after `from` up to `to` add in words. */
export const gains = (id, from, to) => skillMilestones(id).filter(([level]) => level > from && level <= to).map(([, words]) => words);
