import { BODY } from '@ascension/shared';

/** How much of a hero's body counts when something might touch it. */
export const PAD = BODY * 0.6;

/** Keep the line within the entrance hall, including the two outer heroes in a full party. */
export const formationX = (i, n) => (i - (n - 1) / 2) * Math.min(1.7, 6.8 / Math.max(1, n - 1));

export const lerp = (a, b, t) => a + (b - a) * t;
export const r2 = (n) => Math.round(n * 100) / 100;
export const r3 = (n) => Math.round(n * 1000) / 1000;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
// A long shot can land beyond normal awareness. Only its shooter extends
// pursuit, so another scout doesn't pull the pack from the next lane.
export function localTarget(foe, h) {
  const { home } = foe;
  if (!home) return true;
  if (home.chief) return dist(h, home) < home.r;
  const pursued = home.shooter != null && home.shooter === h.id;
  return dist(h, home) < (pursued ? 32 : 17);
}
export const tidyShape = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : k === 'spots' ? v.map((p) => p.map(r2)) : v]));
/** What a hero's passive skills add under this name. */
export const mod = (h, name) => h.mods[name] ?? 0;
