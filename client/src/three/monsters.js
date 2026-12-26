/**
 * Bodies for everything that is not humanoid: normal creatures and the forms bosses are built from.
 *   MONSTERS[model]({ palette, adorn }) -> { object, materials, height, radius, animate(p) }   contract in actor.js
 *   palette  { main, dark, accent, glow }  replaces the body's own colours
 *   adorn    any of ADORNMENTS: crown, horns, halo, spikes, wings, chains, crystals, banner
 */
import * as beasts from './monsters/beasts.js';
import * as forest from './monsters/forest.js';
import * as halls from './monsters/halls.js';
import * as lords from './monsters/lords.js';
import * as spiders from './monsters/spiders.js';

export { ADORNMENTS } from './monsters/common.js';
export const MONSTERS = { ...halls, ...forest, ...spiders, ...beasts, ...lords };
