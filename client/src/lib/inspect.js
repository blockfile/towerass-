import { BUFFS, windEvasion, raisedPower, buffLabel, cardSkill, skillBuff, ELEMENTS, LOAN_PRICE, healingPower, usesHealingPower, targetedAid, cooldownSeconds, POTIONS, SKILLS, STATUSES, channelDuration, skillOf, skillText, spellTiming } from '@ascension/shared';

const round = (n) => Math.round(n * 100) / 100;
const percent = (v) => round(v * 100) + '%';

// Attribute bonuses and party-wide status grants share a badge in the skill tree and HUD.
export function buffInfo(skill) {
  const buff = skillBuff(skill);
  if (buff) return { ...buff, party: BUFFS[buff.id].party, attribute: true };
  const grant = skill.aid?.find(a => a.who === 'party')?.grant?.[0];
  return grant ? { ...grant, party: true } : null;
}

/** Use the same scaled values as the selected skill, including live haste and cooldown buffs. */
export function skillInfo(id, rank, stats, { swift = 0, tempo = 0, free } = {}) {
  const level = rank || (SKILLS[id].lent ? LOAN_PRICE : 1);
  const hero = { attrs: stats?.attrs };
  const base = skillOf(hero, id, level);
  const skill = cardSkill(base, stats?.cards, stats?.cardPace);
  const text = skillText(id, level, () => skill).map((p) => typeof p === 'string' ? p : p.now).join('');
  const passive = skill.kind === 'passive';
  const kind = passive ? 'Passive' : ELEMENTS[skill.element]?.name ?? 'Skill';
  const facts = [];
  if (!passive && skill.kind !== 'chain') {
    const cd = cooldownSeconds(skill, stats, tempo);
    if (skill.mana || skill.cd) facts.push(['Mana', free ? 'Free' : skill.mana || 'Free']);
    if (skill.gainEvery && !free) facts.push(['Hit refund', skill.gain + ' MP / ' + skill.gainEvery + 's']);
    if (cd) facts.push(['Cooldown', free && free.kind !== 'paid' ? 'None' : round(cd) + 's']);
    if (skill.attackPaced && stats?.speed) facts.push(['ASPD interval', Math.round(spellTiming(skill, stats, swift).dur * 1000) / 1000 + 's']);
    if (skill.castTime && free?.kind !== 'answer') {
      const wind = spellTiming(skill, stats ?? { speed: 100, attrs: {} }, swift).wind;
      facts.push(['Cast', Math.round(wind * 1000) / 1000 + 's']);
    }
    const target = targetedAid(skill);
    const buff = buffInfo(skill);
    if (buff) facts.push(['Buff', buff.party ? 'Entire party' : 'Self']);
    if (skill.links) facts.push(['Links', free?.linked ? `${free.linked.length} / ${free.limit}` : skill.links]);
    else if (target) facts.push(['Target', target.enemy ? 'Ally or foe' : target.others ? 'Teammate' : 'One hero']);
    if (stats?.attrs && usesHealingPower(skill)) facts.push(['Healing power', healingPower(stats.attrs)]);
    if (skill.channel) facts.push(['Channel', round(channelDuration(skill)) + 's']);
  }
  if (free?.linked) {
    const oath = skill.again.aid[0].grant[0];
    return { name: free.name, kind, level, facts,
      text: `Select another teammate and use Stormwall again. You take ${percent(oath.value)} of their damage for ${oath.time} s. The taunt and lightning strike only happen on the first cast.` };
  }
  return { name: skill.name, kind, level, text, facts };
}

export function draughtText(id, binding) {
  const potion = POTIONS[id];
  if (!binding) return potion.desc;
  const amount = potion.manaPct ?? binding.first ?? potion.hpPct;
  return 'Recover ' + percent(amount / (binding.sips ?? 1)) + ' of maximum ' + (potion.hpPct ? 'HP.' : 'mana.');
}

/** v comes from the server after defense and scaling. A boss reacts differently to control effects. */
export function statusText(id, v, foe = false, count = 1) {
  const status = STATUSES[id];
  if (id === 'shield') return v ? 'Absorbs up to ' + Math.ceil(v) + ' damage before you lose HP.' : 'Absorbs damage before you lose HP.';
  if (foe) return status.boss ?? status.foe ?? status.desc;
  if (id === 'stun') return 'Cannot move, attack, dodge or use skills and items.';
  if (id === 'frightened') return 'Forces the affected hero to flee and prevents all actions.';
  if (!v) return status.desc;
  if (BUFFS[id]) return buffLabel(id, v) + '. ' + status.desc;
  switch (id) {
    case 'bleed': case 'poison': case 'burn':
      return round(v) + ' damage per second. This effect cannot remove the last HP.';
    case 'slow': return 'Reduces movement speed by ' + percent(v) + '.';
    case 'weaken': return 'Reduces damage dealt by ' + percent(v) + '.';
    case 'wraith': return 'Your summons share ' + percent(v * raisedPower(count)) + ' shadow damage every 1.2 s. They prefer cursed enemies within 13 m.';
    case 'oath': return 'Your protector takes ' + percent(v) + ' of incoming damage.';
    case 'guard': return 'Reduces damage from direct hits by ' + percent(v) + '.';
    case 'regen': return 'Restores ' + round(v) + ' HP per second.';
    case 'aegis': return 'Blocks the next ' + (v === 1 ? 'hit.' : v + ' hits.');
    case 'focus': case 'might': case 'verve': return 'Increases damage by ' + percent(v) + '.';
    case 'windWalker': return 'Movement speed +' + percent(v) + '. Automatic evasion +' + percent(windEvasion(v)) + ' against ordinary attacks. Boss attacks bypass it.';
    case 'swift': return 'Increases movement and attack speed by ' + percent(v) + '.';
    case 'keen': return 'Increases critical chance by ' + percent(v) + '.';
    case 'sway': return 'Increases Break damage by ' + percent(v) + '.';
    case 'tempo': return 'Cooldowns recover ' + percent(v) + ' faster.';
    case 'flow': return 'Mana regenerates ' + percent(v) + ' faster.';
    default: return status.desc;
  }
}
