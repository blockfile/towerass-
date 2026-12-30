// Status IDs are stable for the HUD. Only the source skill is trainable or assignable.
// A party bonus accompanies the cast without changing the original skill's targets.
function buff(skill, name, attrs, time, desc, party = false) {
  return { skill, name, attrs, time, desc, party };
}

export const BUFFS = {
  stillFlame: buff('fury', 'Still flame', ['str','int'], 12, 'Increases melee damage and mental focus.'),
  mountainWind: buff('stoneStance', 'Mountain wind', ['vit'], 10, 'Increases party HP and defense.', true),
  marrowWard: buff('boneMantle', 'Marrow ward', ['int', 'vit'], 10, 'Improves spell damage, maximum HP and defense.'),
  ghostChoir: buff('wakeBell', 'Ghost choir', ['luk'], 14, 'Improves critical hits and widens the Perfect Dodge window.', true),
  hawkFocus: buff('longDraw', 'Improve Concentration', ['dex', 'agi'], 9, 'Improves bow damage, accuracy and attack speed.'),
  trailWind: buff('windstep', 'Trail wind', ['agi'], 10, 'Increases attack speed, movement and evasion.', true),
  quiverRhythm: buff('steadyGrip', 'Quiver rhythm', ['luk'], 6, 'Every third Quick arrow fires a second arrow and renews this bonus.'),
  ironRoots: buff('ironResolve', 'Iron roots', ['vit', 'str'], 11, 'Raises maximum HP, defense and melee damage.'),
  warCry: buff('battleTrance', 'War cry', ['str'], 16, 'Strengthens melee attacks and increases maximum HP.', true),
  knifeDance: buff('smokeVeil', 'Knife dance', ['agi', 'str'], 10, 'Increases attack speed, evasion and melee damage.'),
  blackClover: buff('venomCloud', 'Black clover', ['luk'], 10, 'Improves critical hits and widens the Perfect Dodge window.', true),
  clearMind: buff('manaWard', 'Clear mind', ['int', 'dex'], 10, 'Strengthens spells and shortens casts and cooldowns.'),
  astralLink: buff('spellweave', 'Astral link', ['int'], 19, 'Improves spell damage, healing and maximum mana.', true),
  innerLight: buff('renewal', 'Inner light', ['int', 'vit'], 8, 'Improves healing, maximum HP and defense.'),
  sanctuaryBell: buff('sanctuary', 'Sanctuary bell', ['vit'], 16, 'Raises maximum HP and defense.', true),
  heartBeat: buff('hearthsong', 'Heartbeat', ['int', 'luk'], 15, 'Improves healing and critical hits.'),
  tuningCall: buff('quickstep', 'Tuning call', ['dex'], 15, 'Improves accuracy and shortens casts and cooldowns.', true),
};

const bySkill = new Map(Object.entries(BUFFS).map(([id, b]) => [b.skill, id]));
export const buffLabel = (id, value) => '+' + value + ' ' + BUFFS[id].attrs.join(' / ').toUpperCase();

/** Match the original endpoints over the source's ranks. Borrowed copies have distinct IDs. */
export function skillBuff(skill) {
  const id = bySkill.get(skill.id);
  if (!id || skill.part) return null;
  const { time, party } = BUFFS[id];
  const value = (party ? 4 : 6) + Math.round(8 * (skill.level - 1) / (skill.max - 1));
  return { id, value, time };
}
