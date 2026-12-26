/** Pictures of the skills granted by worn gear. The painter lives in art/skills/bound.js. */
import { BOUND_IDS } from '@ascension/shared';
import { skillArt } from './index.js';

export const boundArt = Object.fromEntries(BOUND_IDS.map((id) => [id, skillArt(id)]));
