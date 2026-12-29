/** Rules the party can read before committing to a gate. No random rolls on the client. */
export const OBJECTIVES = {
  clear: { name: 'Extermination', hint: 'Defeat every enemy to open the gate.' },
  survive: { name: 'Survival', hint: 'Hold out against reinforcements or clear all three waves.' },
  defend: { name: 'Crystal defense', hint: 'Intercept attackers or stand at the crystal to repair it. Save it for +10% gold.' },
  hunt: { name: 'Bounty hunt', hint: 'Take down the marked quarry. Its escorts will flee.' },
  rescue: { name: 'Rescue', hint: 'Stand near each captive or kill the guards before time runs out for +10% gold.' },
  rush: { name: 'Boss rush', hint: 'Duel the champions in succession. Each one is faster.' },
  vault: { name: 'Forbidden vault', hint: 'Hold the vault between blasts for +35% gold and +50% embers. Clear the guards to leave.' },
  seals: { name: 'Seal destruction', hint: 'Shoot the seals or stand on them. Each one cuts boss HP by 2%.' },
};

const cycle = ['hunt', 'defend', 'seals', 'survive', 'rescue', 'rush', 'clear'];
export function objectiveAt(floor, stop, lane, fork) {
  // Teach the basic route first. A vault is always a choice, never compulsory.
  if (floor === 1) return 'clear';
  if (fork && floor > 3 && (floor + stop) % 3 === 0 && lane === (floor % 2)) return 'vault';
  const slot = (floor + Math.floor(floor / 7) + stop * 2 + lane) % cycle.length;
  return cycle[slot];
}
export const REGION_RULES = {
  entrance: ['Hidden cache', 'Trigger the switch and reach the chest before the fight ends.'],
  forest: ['Thorn grove', 'Break the roots to stop poison. Watch the flanks for an ambush.'],
  wastes: ['Shifting dunes', 'Stay in the eye of the storm. The bridge gives way underfoot.'],
  abyss: ['Rising tide', 'Escape the flood, dodge the waves and avoid submerged traps.'],
  frost: ['Black ice', 'Shatter the ice or slide into a freeze.'],
  celestial: ['Skyfall', 'Use the paired gates to reach a floating platform before gravity surges.'],
  kings: ['Siege', 'Capture a banner while the enemy advances for +10% gold.'],
  unknown: ['Fractured reality', 'Find the true refuge as the arena changes. Ignore its echoes.'],
};
export const RAID_NAMES = {
  81: 'Light the darkness', 85: 'Stolen skills', 86: 'Find the fifth corner', 90: 'Judgment',
  93: 'Interrupt the choir', 94: 'The double lock',
  95: 'Mirror party', 99: 'Collapsing arena', 100: 'Three stages of the Summit',
};
