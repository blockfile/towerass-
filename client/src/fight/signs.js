import { reacts, skillReactions, isStrong } from '@ascension/shared';

/** Statuses worth a glance on an ally. The most pressing come first. */
export const ALLY_SIGNS = ['stun', 'frightened', 'poison', 'burn', 'bleed', 'slow', 'weaken', 'aegis', 'oath', 'veil', 'guard', 'regen', 'might', 'swift', 'tempo', 'keen', 'flow', 'sway', 'focus'];
/** Everything an enemy can carry: first what combos are made of, then what only helps by itself. */
export const FOE_SIGNS = ['frozen', 'stun', 'frightened', 'wet', 'shocked', 'burn', 'poison', 'bleed', 'rooted', 'blinded', 'silenced', 'cursed', 'mark', 'sunder', 'weaken', 'slow'];

/** The same with the effects first that one of these skills would strike much harder on. */
export function signOrder(skills, skillOf) {
  const wanted = new Set(skills.map(skillOf).filter(reacts).flatMap((s) => skillReactions(s.id).combos.filter(isStrong).map((c) => c.on)));
  return [...FOE_SIGNS.filter((id) => wanted.has(id)), ...FOE_SIGNS.filter((id) => !wanted.has(id))];
}
