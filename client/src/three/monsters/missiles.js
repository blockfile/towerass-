/** What lesser enemies throw, as data for the fight: the bodies show the throw, the fight draws what flies and where it lands. */
import { ENEMIES } from '@ascension/shared';

/**
 *   tint    the glow around what flies; `spark` the colour of its trail and of the bits it breaks into. A palette's glow replaces both
 *   size    times the usual shot;  trail  particles for each frame of flight
 *   mouth   [height, ahead]: where it leaves the body, in world units at scale 1
 *   lands   what a cast leaves on the ground it hits: splash | spores
 */
const MISSILES = {
  candle: { tint: '#58b4ff', spark: '#c4f0ff', size: 1.05, trail: 1.1, mouth: [1.2, 0.45], lands: 'spores' },
  toad: { tint: '#b8d94e', spark: '#e4f59a', size: 1.5, trail: 0.6, mouth: [0.5, 0.65], lands: 'splash' },
  snail: { tint: '#cfe08a', spark: '#ffcf7a', size: 1.4, trail: 0.6, mouth: [0.7, 0.75], lands: 'splash' },
  mimic: { tint: '#ffc85a', spark: '#fff0c0', size: 0.85, trail: 0.3, mouth: [0.85, 0.35] },
  crow: { tint: '#7f8fd0', spark: '#c8d2ff', size: 0.9, trail: 0.4, mouth: [0.95, 0.65] },
  bellcap: { tint: '#a8f070', spark: '#e4ffb0', size: 1, trail: 0.8, mouth: [0.6, 0.3], lands: 'spores' },
  moth: { tint: '#ffc65a', spark: '#ffedb8', size: 1.15, trail: 1.4, mouth: [1.0, 0.5] },
};

/** The look of an enemy's shots in its own colours, or null: then it throws nothing of its own. */
export function missileOf(enemyId) {
  const { model, palette, scale } = ENEMIES[enemyId] ?? {};
  const look = MISSILES[model];
  if (!look) return null;
  return { ...look, ...(palette && { tint: palette.glow, spark: palette.glow }), mouth: look.mouth.map((n) => n * scale) };
}
