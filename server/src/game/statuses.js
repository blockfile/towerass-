import { cardDefense, durationFactor, tickFactor } from './cardSupport.js';
import { attackStat } from '@ascension/shared';
/**
 * Statuses of heroes and enemies. Methods of Fight.
 *
 * A unit has at most one of each kind: { until, value, dps, h, by, song, paid }
 *   value  its strength   dps  damage or healing per second instead   h  the hero it comes from   by  the enemy it comes from
 *   song   the song that keeps it going, if one does                  paid  until when its damage or healing was given
 *   told   the end players were last told                            since  when it began, or last began anew
 *
 * Whatever takes away an enemy's choices tires: see TAKES and TIRED in shared/src/effects.js. The enemy keeps count
 * per kind in `tired`: { [word]: { n, until } }, so nothing can hold it for ever.
 */
import { BUFFS, combatStats, CONTROL_RECOVERY, stopsHero, yawTo, EFFECT, PUTS_OUT, STATUSES, TAKES, TIRED, attackOf, healingPower, barred, mitigation } from '@ascension/shared';
import { mod, r3 } from './measure.js';

/** Damage and healing over time are given once per second. */
const PAY_EVERY = 1;
// Divide first so a full bar stays exactly full when HP is rounded up for the HUD.
const rescale = (amount, from, to) => from === to ? amount : (amount / from) * to;
const strength = (st) => st.dps || st.value;
/** What lasts less than this many seconds longer is not announced again. */
const WORTH_TELLING = 0.3;

export const statuses = {
  refreshStats(h, boon) {
    const base = boon ?? h.unbuffed ?? h.stats;
    const stats = combatStats(base, h.statuses, h.cardState?.strong ? h.cards.maybeTree : 0);
    h.unbuffed = stats === base ? null : base;
    // Preserve resource fractions. Refreshing or stripping a buff cannot refill a bar.
    h.hp = boon ? h.hp + stats.hp - h.stats.hp : rescale(h.hp, h.stats.hp, stats.hp);
    h.mana = rescale(h.mana, h.stats.mana, stats.mana);
    h.stats = stats;
    h.attrs = stats.attrs;
    h.book.clear();
    this.emit('stats', { id: h.id, stats });
  },

  value(u, id) {
    return u.statuses.get(id)?.value ?? 0;
  },

  /** The stronger one of a kind stays, an equal one lasts longer. A song may always change what it gave itself. */
  give(u, id, { until, value = 0, dps = 0, h = null, by = null, song = null, run, attack, origin, cardTick, links }) {
    const foe = !u.characterId;
    const old = u.statuses.get(id);
    if (foe && barred(id, u.statuses)) return;
    if (foe && TAKES[id]) {
      until = this.endure(u, id, until, old);
      if (until === null) return;
    }
    if (id === 'veil') {
      const veil = this.hide(u, until, value);
      if (!veil) return;
      ({ until, value } = veil);
    } else if (id === 'taunt') this.reveal(u);
    const st = { until, value, dps, attack, h, by, song, run, origin, cardTick, paid: this.now, told: old?.told ?? 0, since: this.now };
    const more = old ? strength(st) - strength(old) : 1;
    const equal = Math.abs(more) < 1e-6;
    if (old) {
      const own = song && old.song === song;
      if (!own && (equal ? until <= old.until : more < 0)) return;
      if (equal) st.paid = old.paid;
      else if (old.dps) this.pay(u, id, old, this.now);
      if (u.dead) return;
    }
    if (id === 'wraith') {
      st.raised = this.raiseFormation(u);
      if (old) Object.assign(st, { next: old.next, turn: old.turn });
    }
    if (id === 'oath' && origin === 'stormwall') {
      if (!h.online || h.gone || h.down) return;
      // Overlapping casts can refresh an ally, but may never exceed the rank's cap.
      const previous = this.heroes.filter(o => {
        const link = o.statuses.get('oath');
        return o !== u && link?.h === h && link.origin === origin && link.until > this.now;
      });
      if (previous.length >= links) {
        previous.sort((a, b) => a.statuses.get('oath').since - b.statuses.get('oath').since);
        for (const ally of previous.slice(0, previous.length - links + 1)) this.strip(ally, 'oath');
      }
    }
    u.statuses.set(id, st);
    if (BUFFS[id] && !equal) this.refreshStats(u);
    if (id === 'veil' && !old) this.vanish(u);
    if (!(equal && song && old.song === song) && !(foe && equal && !song && until - st.told < WORTH_TELLING)) this.tellStatus(u, id, st);
    if (!foe) return;
    for (const gone of PUTS_OUT[id] ?? []) this.strip(u, gone);
    this.takeEffect(u, id);
  },

  /**
   * How long an effect that tires really lasts on this enemy: until when, or null if it changes nothing. Each one soon
   * after the last of its kind lasts less, and one too many does nothing at all.
   */
  endure(foe, id, until, old) {
    const word = TAKES[id].tires;
    const share = this.patience(foe, word);
    const end = this.now + (until - this.now) * share;
    if (!share) this.emit('shrug', { id: foe.id, s: id });
    if (!share || (old && end <= old.until)) return null;
    this.tire(foe, word, end);
    return end;
  },
  /** What share of its time the next effect of this kind would last. */
  patience(foe, word) {
    const past = foe.tired[word];
    return past && this.now < past.until ? (TIRED.share[+foe.boss][past.n] ?? 0) : 1;
  },
  tire(foe, word, end) {
    const n = this.patience(foe, word) === 1 ? 0 : foe.tired[word].n;
    foe.tired[word] = { n: n + 1, until: end + TIRED.forget };
  },
  /** What happens to an enemy the moment an effect takes hold. */
  takeEffect(foe, id) {
    if (TAKES[id]?.hold) {
      if (!foe.boss) this.interrupt(foe);
    } else if (id === 'rooted' || id === 'silenced') this.callOff(foe, (p) => !this.able(foe, p));
    else if (id === 'frightened' && !foe.boss) this.callOff(foe);
    else if (id === 'shocked' && !foe.boss && this.patience(foe, 'shocked') > 0) {
      this.tire(foe, 'shocked', this.now);
      this.callOff(foe);
    }
  },
  /** Cannot do anything at all. */
  held(foe) {
    return !foe.boss && (foe.statuses.has('stun') || foe.statuses.has('frozen'));
  },
  /** How much slower a boss is for what would hold a lesser enemy. */
  drag(foe) {
    let most = 0;
    if (foe.boss) for (const [id, { drag = 0 }] of Object.entries(TAKES)) if (drag > most && foe.statuses.has(id)) most = drag;
    return most;
  },
  /** Share of its turning speed an enemy has left. */
  agility(foe) {
    return (1 - this.drag(foe)) * (foe.statuses.has('wet') ? EFFECT.wet[+foe.boss] : 1);
  },
  /** Share of its walking speed an enemy has left. */
  footing(foe) {
    return (1 - this.value(foe, 'slow')) * (1 - this.drag(foe)) * (foe.statuses.has('rooted') ? EFFECT.rooted[+foe.boss] : 1);
  },

  /** A status from a hero's skill, as strong as that hero makes it. */
  grant(u, s, h, { time = s.time, beat = 1, song = null, run, skill } = {}) {
    if (!u.characterId && s.id === 'poison') time += mod(h, 'greenFlood');
    const other = u.characterId && u !== h;
    const attack = u.characterId ? healingPower(h.attrs) : skill ? attackOf(h.stats, skill) : h.stats.atk;
    const c = h.cards;
    let bonus = 0;
    if (u.characterId) {
      if (BUFFS[s.id]?.party) time *= 1 + ((c?.warlordKesh ?? 0) + (other ? c?.eighthChair ?? 0 : 0)) / 100;
      if (s.id === 'warCry') time += c?.howlHollow ?? 0;
      if (skill?.id === 'windstep') time += c?.turnedWindsock ?? 0;
      if (other && u.cards?.gossip && !STATUSES[s.id]?.bad) u.cardState.buffed = this.now;
    } else if (c) {
      if (s.id === 'poison') { time += c.gardenShears ?? 0; bonus += c.broodmother ?? 0; }
      if (s.id === 'burn') { time += c.strikeAnywhere ?? 0; bonus += c.lampkeeper ?? 0; }
      if (s.id === 'bleed') bonus += c.mesaQueen ?? 0;
      if (s.id === 'slow') time += c.cobwebMoth ?? 0;
      if (skill && attackStat(skill) === 'matk') bonus += c.tidewarden ?? 0;
    }
    this.give(u, s.id, {
      run, attack, origin: skill?.id, links: skill?.links,
      until: this.now + time * (other ? 1 + mod(h, 'buffTime') : 1),
      value: (s.value ?? 0) * beat,
      dps: (s.power ?? 0) * beat * attack * (u.characterId ? 1 : 1 + mod(h, 'dot') + bonus / 100),
      h, song,
    });
  },

  /** A status an enemy's blow leaves on the hero it hurt. */
  inflict(h, s, foe) {
    if (stopsHero(s.id) && this.now < h.controlReadyAt) return;
    const until = this.now + s.time * durationFactor(this, h, s.id);
    if (stopsHero(s.id)) {
      h.controlReadyAt = until + CONTROL_RECOVERY;
      h.controlledThrough = this.now;
      // Leave time to take a step after losing control, even in a volley.
      h.mercyUntil = Math.max(h.mercyUntil, until + 0.15);
      h.reviving = null;
      h.parryUntil = h.glideUntil = h.extra = h.slack = 0;
      const cancelled = this.cancelCast(h);
      if (cancelled) this.tellCancel(h, cancelled, true);
      if (s.id === 'frightened') h.yaw = yawTo(foe.x, foe.z, h.x, h.z);
    }
    const value = s.id === 'slow' ? s.value * (1 - (h.cards?.bananaPeel ?? 0) / 100)
      : s.id === 'weaken' ? s.value * (1 - (h.cards?.shushingMarmot ?? 0) / 100) : s.value;
    this.give(h, s.id, { until, value, dps: (s.power ?? 0) * foe.atk * (1 - mitigation(cardDefense(this, h), foe.level)), by: foe.id });
  },

  /** Take a status away before its time. Of a fallen enemy nobody needs to hear it. */
  strip(u, id) {
    if (!u.statuses.delete(id)) return;
    if (BUFFS[id]) this.refreshStats(u);
    if (!u.dead) this.emit('st', { id: u.id, s: id, until: 0, v: 0 });
  },
  cleanse(h) {
    const before = h.statuses.size;
    for (const id of h.statuses.keys()) if (STATUSES[id].bad) this.strip(h, id);
    if (h.cards && before > h.statuses.size) h.cardState.cleansed = this.now;
    return before - h.statuses.size;
  },

  /** The song has stopped for this hero or enemy: what it gave fades by itself. */
  fade(u, song) {
    for (const [id, st] of u.statuses) {
      if (st.song !== song) continue;
      st.song = null;
      this.tellStatus(u, id, st);
    }
  },

  tickStatuses(u) {
    for (const [id, st] of u.statuses) {
      const over = this.now >= st.until;
      if (st.dps && (over || this.now - st.paid >= PAY_EVERY - 1e-6)) this.pay(u, id, st, Math.min(this.now, st.until));
      if (u.dead) return;
      if (over) {
        u.statuses.delete(id);
        if (id === 'focus' && u.cards) u.cardState.focusEnd = this.now;
        if (BUFFS[id]) this.refreshStats(u);
      }
    }
  },
  /** Damage or healing for the time since the last payment. */
  pay(u, id, st, until) {
    const seconds = until - st.paid;
    if (seconds < 1e-3) return;
    st.paid = until;
    const amount = st.dps * seconds;
    if (!u.characterId) this.wound(u, st.h, st.cardTick ? amount : amount * this.force(st.h, u), {
      dot:id, final:st.cardTick, stat:u.def.traits && st.origin ? attackStat({id:st.origin}) : undefined,
    });
    else if (STATUSES[id].bad) {
      const harm = this.keepOath(u, amount * tickFactor(u, id), st.by, id);
      this.lose(u, harm, st.by, { dot: id });
    }
    else this.heal(u, amount, st.h, false, { periodic: true, song: st.song, skill: { id: st.origin } });
  },

  statusList(u) {
    return [...u.statuses].map(([id, st]) => ({ ...this.statusView(id, st), ...(!st.song && st.paused == null && { span: r3(st.until - st.since) }) }));
  },
  statusView(id, st) {
    if (id === 'wraith') return { s: id, until: st.paused == null ? r3(st.until) : null, v: r3(st.value), raised: st.raised };
    return { s: id, until: st.song ? null : r3(st.until), v: r3(strength(st)), ...((id === 'oath' || (st.h && STATUSES[id].bad)) && { by: st.h.id }) };
  },
  tellStatus(u, id, st) {
    st.told = st.until;
    this.emit('st', { id: u.id, ...this.statusView(id, st) });
  },
};
