import { BODY } from '@ascension/shared';

/** How much of a hero's body counts when something might touch it. */
export const PAD = BODY * 0.6;

export const lerp = (a, b, t) => a + (b - a) * t;
export const r2 = (n) => Math.round(n * 100) / 100;
export const r3 = (n) => Math.round(n * 1000) / 1000;
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const tidyShape = (s) => Object.fromEntries(Object.entries(s).map(([k, v]) => [k, typeof v === 'number' ? r2(v) : k === 'spots' ? v.map((p) => p.map(r2)) : v]));
/** What a hero's passive skills add under this name. */
export const mod = (h, name) => h.mods[name] ?? 0;
