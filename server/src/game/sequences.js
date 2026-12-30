import { CHAIN_TIME, PER_POINT, isStrong, supportPower } from '@ascension/shared';

// One short history per hero. Only the original cast can contribute, even
// when it sends several missiles, lands in waves or hits a whole crowd.
const MAX_LINKS = 5;
export function linkCast(fight, job) {
  const { h, skill } = job;
  if (!job.direct || !h.job || h.down || h.gone) return;
  job.direct = false;
  const prior = h.sequence;
  const fresh = !prior || prior.until < fight.now || prior.keys.has(skill.id);
  const keys = fresh ? new Set() : prior.keys;
  const depth = keys.size;
  const reacted = [...job.judged.values()].some(({ combo }) => combo && isStrong(combo));
  const emit = (effect) => fight.emit('sequence', { id: h.id, s: skill.id, effect, count: depth + 1 });

  // Spend early on recovery. Only recipients of this cast benefit.
  if (depth >= 2 && skill.advanced && skill.kind === 'aid') {
    h.sequence = null;
    const aid = skill.aid[0];
    for (const target of fight.receivers(aid, job)) {
      if (aid.who === 'party') {
        if (target.charges < target.maxCharges) {
          target.charges++;
          fight.emit('ready', { id: target.id, ready: {}, charges: target.charges });
        }
      } else if (aid.heal) fight.fillMana(target, .014 * depth);
      else fight.shield(target, aid.shield.power * supportPower(h) * (1 + .12 * depth), aid.shield.time);
    }
    emit(aid.shield ? 'shelter' : 'restore');
    return;
  }

  // The middle attack can either end a short string or carry a successful
  // elemental reaction into a longer string. No free casts or extra crit rolls.
  if (depth >= 2 && (skill.finish || (skill.bridge && !reacted))) {
    h.sequence = null;
    job.sequenceBonus = (skill.finish ? .09 : .055) * depth;
    if (skill.finish && depth >= 4) fight.makeReady(h, [h.master], 1.5);
    emit('finish');
    return;
  }
  if (depth && reacted && (skill.advanced || prior.advanced)) {
    fight.fillMana(h, .025);
    emit('link');
  }

  if (depth === MAX_LINKS) keys.delete(keys.values().next().value);
  keys.add(skill.id);
  const window = CHAIN_TIME + PER_POINT.chain * (h.attrs?.dex ?? 0) + .6;
  h.sequence = {
    keys, advanced: skill.advanced || (!fresh && prior.advanced),
    until: fight.now + window, window,
  };
  // Later pulses can keep this link alive, but never create extra links.
  if (skill.channel) job.sequence = h.sequence;
}
