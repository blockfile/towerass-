/** Painted pictures of equipment, things and skills, made by `npm run art`. An address, or undefined where there is none yet. */
import { variantFile, variantKey } from './variant.js';

const files = import.meta.glob(['./items/*.webp', './things/*.webp', './things/fullMana.svg', './skills/*.webp'], { eager: true, query: '?url&no-inline', import: 'default' });
const from = (folder) => (id) => files[`./${folder}/${id}.webp`];

const commonArt = from('items');
export function itemArt(id, rarity) {
  const original = commonArt(id);
  const variant = original && variantKey(id, rarity);
  return variant ? import.meta.env.BASE_URL + variantFile(variant) : original;
}
const things = from('things');
export const thingArt = id => id === 'fullMana' ? files['./things/fullMana.svg'] : things(id);
export const skillArt = from('skills');

/** Kept, so that the browser does not drop them before they are shown. */
const ready = new Map();
/** Loads and unpacks pictures ahead: loadArt(ids.map(skillArt)). Settles when all are there; one that fails is left out. */
export const loadArt = (addresses) => Promise.all(addresses.filter(Boolean).map((src) => {
  if (!ready.has(src)) {
    const img = new Image();
    img.src = src;
    ready.set(src, img.decode().catch(() => ready.delete(src)).then(() => img));
  }
  return ready.get(src);
}));
