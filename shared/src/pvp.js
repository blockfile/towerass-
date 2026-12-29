import { ground } from './labyrinth.js';

// Keep the original /arena/golem link for the smaller team queue.
export const PVP = {
  golem: { name: 'Golem Guard · 4v4', floor: 4, capacity: 8, teamSize: 4 },
  golem8: { name: 'Golem Guard · 8v8', floor: 4, capacity: 16, teamSize: 8 },
  free: { name: 'Free-for-all', floor: 3, capacity: 8 },
};
export const PVP_MODES = Object.keys(PVP);
export const PVP_LIMIT = Math.max(...Object.values(PVP).map(p => p.capacity));
export const GUARDS = [
  { id: PVP_LIMIT + 1, team: 'dawn', name: 'Dawn', x: -62, color: '#61e7ff' },
  { id: PVP_LIMIT + 2, team: 'dusk', name: 'Dusk', x: 62, color: '#ff9072' },
];
export const GUARD_RADIUS = 5;
export const BOULDER = { range: 17, radius: 3, flight: 1.6, cooldown: 4 };
export const GUARD_TIME = 480;
export const RESPAWN_TIME = 5;

// The Shattered Span. Both simulations, the scenery and the map use the
// same walkable bridges. Open air between bridges lets missiles fly across.
const span = (ax, az, bx, bz, r) => ({ ax, az, bx, bz, r });
export const SPAN = ground([
  span(-62, 0, 62, 0, 7),
  span(0, 0, 0, 0, 12),
  ...GUARDS.map(({ x }) => span(x, 0, x, 0, 14)),
  ...[-1, 1].flatMap(s => [
    span(-34, 29 * s, 34, 29 * s, 7),
    span(19 * s, -29, 19 * s, 29, 5),
    ...[-1, 1].map(k => span(56 * k, 0, 34 * k, 29 * s, 7)),
  ]),
]);
