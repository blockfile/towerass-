// Each rare hunt belongs to a specific floor. The base monster provides its
// body, race and elemental affinity. Only the named visitor drops this card.
export const VARIANT_HUNTS = {
  8:  { id: 'moonHare', name: 'Moonlit hare', base: 'altarHare', slot: 'boots', stats: ['agi', 'int'], value: 2, move: 'fork' },
  19: { id: 'scarletDaughter', name: 'Scarlet daughter', base: 'nineHundredth', slot: 'gloves', stats: ['str', 'dex'], value: 2, move: 'whirl' },
  30: { id: 'pearlCourtier', name: 'Pearl courtier', base: 'puffedCourtier', slot: 'helmet', stats: ['vit', 'luk'], value: 2, move: 'ripple' },
  37: { id: 'borealFox', name: 'Boreal fox fire', base: 'foxFire', slot: 'armor', stats: ['vit', 'agi'], value: 3, move: 'fork' },
  48: { id: 'solarSpring', name: 'Solar spring', base: 'restlessSpring', slot: 'ring', stats: ['int', 'dex'], value: 3, move: 'scatter' },
  66: { id: 'sableSwan', name: 'Sable swan', base: 'crystalSwan', slot: 'gloves', stats: ['str', 'luk'], value: 3, move: 'pounces' },
  83: { id: 'twilightBark', name: 'Twilight bark', base: 'emptyBark', slot: 'armor', stats: ['int', 'vit'], value: 4, move: 'tremors' },
  97: { id: 'gildedPlan', name: 'Gilded plan', base: 'foldedPlan', slot: 'ring', stats: ['dex', 'luk'], value: 4, move: 'grid' },
};

export const SECRET_KEEPERS = {
  60: { name: 'The Furnace Boar', base: 'coalHog', moves: ['charge', 'scatter', 'tremors'], gear: 'secret.cinder', title: 'Coalheart torque', lean: 'def', power: 'poise defPct' },
  98: { name: 'The First Echo', base: 'hollowReed', moves: ['nova', 'spiral', 'inout'], gear: 'secret.echo', title: 'The silent chime', lean: 'mana', power: 'cooldown castSpeed' },
};

// Independent personal rolls on a floor clear following the visitor's defeat.
export const VARIANT_CHANCE = .15;
export const KEEPER_CHANCE = .12;
export const VARIANT_CARD_RATE = .04;
export const KEEPER_GEAR_RATE = .25;
