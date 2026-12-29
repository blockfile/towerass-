// Public arenas share the Tower's movement, cast keys and combat clock.
export const PVP_MODES = ['golem', 'free'];
export const PVP = {
  golem: { name: 'Golem Guard', floor: 4, capacity: 8 },
  free: { name: 'Free-for-all', floor: 3, capacity: 8 },
};
export const GUARDS = [
  { id: 9, team: 'dawn', name: 'Dawn', x: -8, color: '#61e7ff' },
  { id: 10, team: 'dusk', name: 'Dusk', x: 8, color: '#ff9072' },
];
export const GUARD_RADIUS = 5;
export const GUARD_TIME = 480;
export const RESPAWN_TIME = 5;
