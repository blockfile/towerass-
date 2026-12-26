/** Painted pictures of equipment, things and skills, made by `npm run art`. An address, or undefined where there is none yet. */
const files = import.meta.glob(['./items/*.webp', './things/*.webp', './skills/*.webp'], { eager: true, query: '?url&no-inline', import: 'default' });
const from = (folder) => (id) => files[`./${folder}/${id}.webp`];

export const itemArt = from('items');
export const thingArt = from('things');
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
