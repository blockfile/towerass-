/** First Frost — Your breath arrives before you do. */
import { look } from '../../src/three/forge/frame.js';
import { KEEPSAKE } from '../parts/keepsakes.js';

export default {
  // A name, still warm
  'b.rimefang': () => [KEEPSAKE.name(), look({ turn: [13, -15, 6] })],
};
