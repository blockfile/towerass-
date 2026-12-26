/**
 * Statuses of heroes and enemies. Methods of Fight.
 *
 * A unit has at most one of each kind: { until, value, dps, h, by, song, paid }
 *   value  its strength   dps  damage or healing per second instead   h  the hero it comes from   by  the enemy it comes from
 *   song   the song that keeps it going, if one does                  paid  until when its damage or healing was given
 */
import { STATUSES, mitigation } from '@ascension/shared';
import { mod, r3 } from './measure.js';

/** Damage and healing over time are given once per second. */
const PAY_EVERY = 1;
const strength = (st) => st.dps || st.value;

export const statuses = {
  value(u, id) {
    return u.statuses.get(id)?.value ?? 0;
  },

  /** The stronger one of a kind stays, an equal one lasts longer. A song may always change what it gave itself. */
  give(u, id, { until, value = 0, dps = 0, h = null, by = null, song = null }) {
    const st = { until, value, dps, h, by, song, paid: this.now };
    const old = u.statuses.get(id);
    const more = old ? strength(st) - strength(old) : 1;
    const equal = Math.abs(more) < 1e-6;
    if (old) {
      const own = song && old.song === song;
      if (!own && (equal ? until <= old.until : more < 0)) return;
      if (equal) st.paid = old.paid;
      else if (old.dps) this.pay(u, id, old, this.now);
      if (u.dead) return;
    }
    u.statuses.set(id, st);
    if (u.characterId && !(equal && song && old.song === song)) this.tellStatus(u, id, st);
    if (id === 'stun') this.interrupt(u);
  },

  /** A status from a hero's skill, as strong as that hero makes it. */
  grant(u, s, h, { time = s.time, beat = 1, song = null } = {}) {
    const other = u.characterId && u !== h;
    this.give(u, s.id, {
      until: this.now + time * (other ? 1 + mod(h, 'buffTime') : 1),
      value: (s.value ?? 0) * beat,
      dps: (s.power ?? 0) * beat * h.stats.atk * (u.characterId ? 1 : 1 + mod(h, 'dot')),
      h, song,
    });
  },

  /** A status an enemy's blow leaves on the hero it hurt. */
  inflict(h, s, foe) {
    this.give(h, s.id, { until: this.now + s.time, value: s.value, dps: (s.power ?? 0) * foe.atk * (1 - mitigation(h.stats.def, foe.level)), by: foe.id });
  },

  /** Take a status away before its time. */
  strip(u, id) {
    if (u.statuses.delete(id) && u.characterId) this.emit('st', { id: u.id, s: id, until: 0, v: 0 });
  },
  cleanse(h) {
    for (const id of h.statuses.keys()) if (STATUSES[id].bad) this.strip(h, id);
  },

  /** The song has stopped for this hero: what it gave fades by itself. */
  fade(h, song) {
    for (const [id, st] of h.statuses) {
      if (st.song !== song) continue;
      st.song = null;
      this.tellStatus(h, id, st);
    }
  },

  tickStatuses(u) {
    for (const [id, st] of u.statuses) {
      const over = this.now >= st.until;
      if (st.dps && (over || this.now - st.paid >= PAY_EVERY - 1e-6)) this.pay(u, id, st, Math.min(this.now, st.until));
      if (u.dead) return;
      if (over) u.statuses.delete(id);
    }
  },
  /** Damage or healing for the time since the last payment. */
  pay(u, id, st, until) {
    const seconds = until - st.paid;
    if (seconds < 1e-3) return;
    st.paid = until;
    const amount = st.dps * seconds;
    if (!u.characterId) this.wound(u, st.h, amount * this.force(st.h, u), { dot: id });
    else if (STATUSES[id].bad) this.lose(u, amount, st.by, { dot: id });
    else this.heal(u, amount, st.h);
  },

  statusView(id, st) {
    return { s: id, until: st.song ? null : r3(st.until), v: r3(strength(st)), ...(id === 'oath' && { by: st.h.id }) };
  },
  tellStatus(h, id, st) {
    this.emit('st', { id: h.id, ...this.statusView(id, st) });
  },
};
