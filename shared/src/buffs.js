// Each cast leaves one timed status, even when it raises two attributes.
// The same skill from multiple party members follows the usual strongest-wins rule.
function buff(classId, unlock, name, attrs, emblem, clip, fx, desc) {
  const party = unlock === 'party';
  return { classId, opens: party ? 15 : unlock, name, attrs, emblem, clip, fx, desc, party };
}

export const BUFFS = {
  hawkFocus: buff('archer', 5, 'Hawk focus', ['dex', 'agi'], 'longDraw', 'guard', 'weave', 'Improves bow damage, accuracy and attack speed.'),
  trailWind: buff('archer', 'party', 'Trail wind', ['agi'], 'windstep', 'shout', 'banner', 'Increases attack speed, movement and evasion.'),
  quiverRhythm: buff('archer', 30, 'Quiver rhythm', ['luk'], 'splitVolley', 'guard', 'fury', 'Every third Quick arrow fires a second arrow.'),
  ironRoots: buff('warrior', 5, 'Iron roots', ['vit', 'str'], 'ironResolve', 'guard', 'ward', 'Raises maximum HP, defense and melee damage.'),
  warCry: buff('warrior', 'party', 'War cry', ['str'], 'battleTrance', 'shout', 'banner', 'Strengthens melee attacks and increases maximum HP.'),
  knifeDance: buff('assassin', 5, 'Knife dance', ['agi', 'str'], 'fanOfKnives', 'shout', 'fury', 'Increases attack speed, evasion and melee damage.'),
  blackClover: buff('assassin', 'party', 'Black clover', ['luk'], 'smokeVeil', 'shout', 'weave', 'Improves critical hits and widens the Perfect Dodge window.'),
  clearMind: buff('mage', 5, 'Clear mind', ['int', 'dex'], 'spellweave', 'castBig', 'weave', 'Strengthens spells and shortens casts and cooldowns.'),
  astralLink: buff('mage', 'party', 'Astral link', ['int'], 'manaWard', 'castBig', 'arcane', 'Improves spell damage, healing and maximum mana.'),
  innerLight: buff('cleric', 5, 'Inner light', ['int', 'vit'], 'renewal', 'cast', 'renew', 'Improves healing, maximum HP and defense.'),
  sanctuaryBell: buff('cleric', 'party', 'Sanctuary bell', ['vit'], 'aegis', 'castBig', 'bless', 'Raises maximum HP and defense.'),
  heartBeat: buff('bard', 5, 'Heartbeat', ['int', 'luk'], 'hearthsong', 'strum', 'songHearth', 'Improves healing and critical hits.'),
  tuningCall: buff('bard', 'party', 'Tuning call', ['dex'], 'quickstep', 'strumBig', 'anthem', 'Improves accuracy and shortens casts and cooldowns.'),
};

export const classBuffs = classId => Object.keys(BUFFS).filter(id => BUFFS[id].classId === classId);
export const buffLabel = (id, value) => '+' + value + ' ' + BUFFS[id].attrs.join(' / ').toUpperCase();

export const BUFF_ROWS = Object.entries(BUFFS).map(([id, b]) => {
  const { name, party, emblem, clip, fx, desc } = b;
  const who = party ? 'party' : 'self';
  const grant = [{ id, value: party ? 4 : 6, up: 2, more: 1, time: party ? 25 : 15 }];
  const target = party ? 'You and all active party members gain' : 'Only you gain';
  return {
    id, name, kind: 'aid', max: 5, opens: b.opens, clip, fx, emblem,
    text: target + ' ' + buffLabel(id, '{aid.0.grant.0.value}') + ' for {aid.0.grant.0.time} s. ' + desc,
    wind: .15, dur: .4, mana: party ? 18 : 12, cd: party ? 40 : 28,
    aid: [{ who, grant }],
    three: ['Costs {mana} mana.', s => { s.mana -= 4; }],
    five: ['Base cooldown falls to {cd} s.', s => { s.cd -= 4; }],
  };
});
