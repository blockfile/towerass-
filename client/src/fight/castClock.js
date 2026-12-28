/** Holding repeats the paid shot. Only a tap takes the free chain step. */
export function castOffer(offer, now, held) {
  return offer?.until > now && !(held && offer.kind === 'chain') ? offer : null;
}

/** A cancellation can arrive after the local cast bar filled, while a falling spell is still in flight. */
export function trackCast(game, u, skill, e) {
  u.casting = e;
  const pending = u.pendingSpells ??= new Map();
  pending.set(e.s, e);
  game.at(e.channelUntil ?? e.hit, () => {
    if (u.casting === e) u.casting = null;
  });
  game.at(e.channelUntil ?? (e.hit + (skill.delay ?? 0) + (skill.hits - 1) * skill.every), () => {
    if (pending.get(e.s) === e) pending.delete(e.s);
  });
}

export function stopCast(u, event = u?.casting) {
  if (!event) return;
  const cast = u?.pendingSpells?.get(event.s);
  if (!cast || event.at !== cast.at) return;
  cast.cancelled = true;
  u.pendingSpells.delete(cast.s);
  if (u.casting !== cast) return;
  u.casting = null;
  u.actor.relax();
}
