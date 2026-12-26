/** Painted pictures of equipment, things and skills, made by `npm run art`. An address, or undefined where there is none yet. */
const files = import.meta.glob(['./items/*.webp', './things/*.webp', './skills/*.webp'], { eager: true, query: '?url&no-inline', import: 'default' });
const from = (folder) => (id) => files[`./${folder}/${id}.webp`];

export const itemArt = from('items');
export const thingArt = from('things');
export const skillArt = from('skills');
