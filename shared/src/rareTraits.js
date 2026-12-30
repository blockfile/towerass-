// The elemental multiplier applies to the monster's existing matchup.
// Physical and magic protections are separate from the weapon's element.
export const RARE_TRAITS = {
  flameborn: {
    name: 'Flameborn', color: '#ff985c', resist: 'fire', factor: .6,
    burn: { id: 'burn', time: 3, power: .05 },
    desc: 'Takes 40% less Fire damage. Hits that reach your HP burn you for 3s.',
  },
  frostbound: {
    name: 'Frostbound', color: '#83e4ff', resist: 'ice', factor: .6,
    slow: { id: 'slow', time: 2, value: .2 }, cooldown: 5,
    desc: 'Takes 40% less Ice damage. Direct hits against it slow the attacker by 20% for 2s, once every 5s per hero.',
  },
  armored: {
    name: 'Armored', color: '#ffdd8a', factor: .7,
    desc: 'Takes 30% less physical damage, including shots with elemental arrows.',
  },
  arcaneShield: {
    name: 'Arcane Shield', color: '#cdb0ff', factor: .7,
    desc: 'Takes 30% less magic damage.',
  },
  vampiric: {
    name: 'Vampiric', color: '#ff728a', drain: .2, limit: .02,
    desc: 'Heals for 20% of HP lost to its direct hits, up to 2% of its max HP per hit. Shields block the drain.',
  },
  swift: {
    name: 'Swift', color: '#6ff2e6', movement: 1.2, tempo: 1.15,
    desc: 'Moves 20% faster and attacks 15% faster.',
  },
  berserker: {
    name: 'Berserker', color: '#ff704d', threshold: .3, damage: 1.25, tempo: 1.2,
    desc: 'Below 30% HP, enrages once for the rest of the fight. Deals 25% more damage and attacks 20% faster.',
  },
  regenerating: {
    name: 'Regenerating', color: '#94ef91', rate: .005,
    desc: 'Recovers 0.5% of max HP per second while fighting.',
  },
};
export const RARE_HEAL_CAP = .15;
const exclusive = {
  vampiric: 'regenerating', regenerating: 'vampiric',
  armored: 'arcaneShield', arcaneShield: 'armored',
};

export function rollRareTraits(floor, rng) {
  const count = floor <= 30 ? 1 : floor <= 70 ? 2 : 3;
  const options = Object.keys(RARE_TRAITS);
  const result = [];
  while (result.length < count) {
    const [id] = options.splice(rng.int(0, options.length - 1), 1);
    result.push(id);
    // One source of healing, and leave one of physical or magic damage open.
    if (exclusive[id]) options.splice(options.indexOf(exclusive[id]), 1);
  }
  return result;
}
