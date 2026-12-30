import { KEEPER_CHANCE, Rng, SECRET_KEEPERS, VARIANT_CHANCE, VARIANT_HUNTS, rollRareTraits } from '@ascension/shared';
import { r2 } from './measure.js';

const HOLD = 1.5;
const RANGE = 1.6;
const wayKinds = { hunter: 'tracks', variant: 'spoor', hidden: 'keeper', mimic: 'chest' };
const choices = {
  chest: ['Lost strongbox', 'Open for 20% more gold. A mimic may follow you.'],
  merchant: ['Wandering merchant', 'Trade the jar’s gold for 40% HP and mana, plus 50% more embers.'],
  shrine: ['Cursed shrine', 'Boss hits 10% harder for 25% more gold and 50% more embers.'],
  hunter: ['Roaming hunter', 'Lure it into the next room for 40% more gold.'],
  variant: ['Rare tracks', 'Call a rare monster into the next room for a chance at its card.'],
  hidden: ['Hidden keeper', 'Challenge the keeper in the next room for a chance at its necklace.'],
};
const caught = {
  mimic: ['Biting mimic', 'The strongbox woke up. Defeat it for 30% more gold.'],
  hunter: ['Roaming hunter', 'Defeat the hunter for 40% more gold.'],
  variant: ['', 'Defeat the variant for a chance at its card.'],
  hidden: ['', 'Defeat the keeper for a chance at its necklace.'],
};

export function drawDiscovery(floor, beforeFight, rng) {
  if (floor <= 2) return 'chest';
  if (beforeFight) {
    if (VARIANT_HUNTS[floor] && rng.chance(VARIANT_CHANCE)) return 'variant';
    if (SECRET_KEEPERS[floor] && rng.chance(KEEPER_CHANCE)) return 'hidden';
    if (rng.chance(.08)) return 'hunter';
  }
  if (rng.chance(.28)) return 'merchant';
  if (floor >= 6 && rng.chance(.28)) return 'shrine';
  return beforeFight && rng.chance(.25) ? 'mimic' : 'chest';
}

// Patrol the dead end but never cross the main passage. The marker and the
// server's proximity test move together. Stand still to finish a challenge.
function location(d, now) {
  if (!d.lane || d.held || !['hunter', 'merchant'].includes(d.kind)) return d.at;
  const t = (d.kind === 'hunter' ? .32 : .055) * (1 - Math.cos(Math.floor(now * 8) * .7 / 8));
  return { x: r2(d.jar.x + (d.lane.ax - d.jar.x) * t), z: r2(d.jar.z + (d.lane.az - d.jar.z) * t) };
}

export const discoveries = {
  startDiscoveries() {
    const jar = this.lab.jars[0];
    if (!jar) return;
    // No change to normal rooms' enemy and attack rolls for parties that skip it.
    const rng = new Rng(this.rng.state ^ 0x2a72a9df);
    const kind = drawDiscovery(this.floorId, jar.leg < this.lab.need, rng);
    const lane = this.lab.legs[jar.leg].find(c => c.k === 'lane' && c.bx === jar.x && c.bz === jar.z);
    this.discovery = { jar, kind, lane, at: { x: jar.x, z: jar.z }, held: 0, accepted: false };
  },

  tickDiscoveries(dt) {
    const d = this.discovery;
    if (!d || d.accepted) return;
    this.discoveryView = null;
    if (this.stage !== 'way' || this.shut || this.picks.length !== d.jar.leg) {
      d.held = 0;
      return;
    }
    const living = this.standing().filter(h => h.online);
    // A clue at the mouth of the side passage. Reveal its contents party-wide
    // once somebody turns off the main path. A late join sees the same state.
    if (!d.revealed && d.lane) {
      const { ax, az } = d.lane;
      d.revealed = living.some(h => Math.hypot(h.x - d.jar.x, h.z - d.jar.z) < 7.5);
      if (!d.revealed) {
        this.discoveryView = {
          title: 'Secret passage', hint: 'Follow the glint to the jar or continue to the gate.',
          markers: [{ id: 'glint', kind: 'secret', x: r2((ax + d.jar.x) / 2), z: r2((az + d.jar.z) / 2), r: 1.4, label: 'Explore' }],
        };
        return;
      }
    }
    const needed = Math.floor(living.length / 2) + 1;
    const at = d.at = location(d, this.now);
    const near = living.filter(h => Math.hypot(h.x - at.x, h.z - at.z) <= RANGE).length;
    const kind = d.kind === 'mimic' ? 'chest' : d.kind;
    const [title, hint] = choices[kind];
    const trading = kind === 'merchant';
    const ready = near >= needed && (!trading || this.foundJars.includes(0));
    d.held = ready ? d.held + dt : 0;
    const progress = ready ? Math.floor(10 * d.held / HOLD) * 10 + '%'
      : trading && near && !this.foundJars.includes(0) ? 'Pick up the jar'
      : (needed > 1 ? needed + ' heroes · ' : '') + 'Stand here 1.5s';
    this.discoveryView = {
      title, hint, progress,
      markers: [{ id: 'nook', kind: wayKinds[kind] ?? kind, ...at, r: RANGE, label: title }],
    };
    if (d.held + 1e-8 < HOLD) return;
    d.accepted = true;
    this.discoveryView = null;
    if (trading) {
      for (const h of living) {
        this.heal(h, h.stats.hp * .4, null, true);
        this.fillMana(h, .4);
      }
      this.findBonus('merchant', 'Jar traded · HP and mana restored');
    } else if (d.kind === 'chest') this.findBonus('treasure', 'Treasure · +20% gold on victory');
    else if (d.kind === 'shrine') this.findBonus('shrine', 'Cursed · Boss damage +10%');
    else {
      d.pending = true;
      this.discoveryView = { title: 'Ambush ahead', hint: 'An extra enemy awaits in the next room.', markers: [] };
    }
  },

  applyDiscovery(foe) {
    if (foe.boss && this.finds.includes('shrine')) foe.atk *= 1.1;
  },

  spawnDiscovery(at = this.ground) {
    const d = this.discovery;
    if (!d?.pending) return;
    d.pending = false;
    const { kind } = d;
    const keeper = kind === 'hidden' && SECRET_KEEPERS[this.floorId];
    const visitor = kind === 'variant' && VARIANT_HUNTS[this.floorId];
    const enemy = keeper?.base ?? visitor?.base ?? (kind === 'mimic' ? 'footlocker' : this.kinds[0]);
    const { x, z } = at;
    const foe = this.spawn(enemy, x, z, 1.1, false, {
      ...(visitor && { traits:rollRareTraits(this.floorId,this.rareDice), rareName:visitor.name }),
      hpScale: keeper ? 3.8 : kind === 'hunter' ? 2.2 : 1.5,
      speedScale: kind === 'hunter' ? 1.35 : 1.1,
      atkScale: keeper ? 1.15 : 1,
    });
    // A side visitor is never the floor boss. It cannot clear the whole floor,
    // pay a normal monster card a second time, or substitute for an objective.
    foe.discovery = true;
    const moves = keeper?.moves ?? (visitor ? [visitor.move] : kind === 'mimic' ? ['pounces'] : ['charge', 'triple']);
    foe.def = { ...foe.def, patterns: [...new Set([...foe.def.patterns, ...moves])] };
    foe.poiseMax *= keeper ? 2.5 : 1.5;
    const [fallback, hint] = caught[kind];
    const title = keeper?.name ?? visitor?.name ?? fallback;
    this.discoveryView = { title, hint, markers: [{ id: 'visitor', kind, x, z, r: foe.radius + .55, target: foe.id, label: title,
      ...(visitor && { traits:foe.def.traits, enemyId:enemy }) }] };
  },

  endDiscovery(foe) {
    if (!foe.discovery) return;
    this.discoveryView = null;
    this.findBonus(this.discovery.kind, 'Hunt complete · Clear the floor to claim your reward');
  },
};
