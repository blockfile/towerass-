// Offsets and lengths in milliseconds in combat.wav, with a short silence between clips.
export const clips = {
  critical: [0, 208],
  flurry: [214, 128],
  roar: [348, 2198],
  ratAttack: [2552, 357],
  ratHurt: [2915, 208],
  ratDown: [3129, 488],
  beastAttack: [3623, 384],
  beastHurt: [4013, 208],
  beastDown: [4227, 703],
  humanoidAttack: [4936, 418],
  humanoidHurt: [5360, 208],
  humanoidDown: [5574, 772],
  aquaticAttack: [6352, 435],
  aquaticHurt: [6793, 208],
  aquaticDown: [7007, 768],
  constructAttack: [7781, 416],
  constructHurt: [8203, 230],
  constructDown: [8439, 697],
  plantAttack: [9142, 487],
  plantHurt: [9635, 173],
  plantDown: [9814, 667],
  undeadAttack: [10487, 410],
  undeadHurt: [10903, 208],
  undeadDown: [11117, 764],
  demonAttack: [11887, 480],
  demonHurt: [12373, 208],
  demonDown: [12587, 946],
  dragonAttack: [13539, 463],
  dragonHurt: [14008, 208],
  dragonDown: [14222, 759],
  spiritAttack: [14987, 629],
  spiritHurt: [15622, 321],
  spiritDown: [15949, 1188],
  celestialAttack: [17143, 736],
  celestialHurt: [17885, 321],
  celestialDown: [18212, 1336],
};

const smallBeasts = new Set(['cellarRat', 'altarHare', 'shushingMarmot', 'moonMole', 'churchMouse', 'rabbitFoot']);

/** Keep one register per creature, with lighter squeaks for the tiny beasts. */
export function voiceOf(enemy) {
  const family = smallBeasts.has(enemy.id) ? 'rat' : enemy.race;
  let colour = 0;
  for (const char of enemy.id) colour = (colour * 31 + char.charCodeAt(0)) & 255;
  const pitch = enemy.rank === 'boss' ? .79 : enemy.size === 'large' ? .89 : enemy.size === 'small' ? 1.12 : 1;
  return { family, rate: pitch * (.92 + .16 * colour / 255) };
}
