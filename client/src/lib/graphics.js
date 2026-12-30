import { useSyncExternalStore } from 'react';

const KEY = 'ascension.graphics';
export const PRESETS = {
  Saver: { density: 1, samples: 0, shadows: false, bloom: false, description: 'Lower resolution and fewer effects to save power.' },
  Balanced: { density: 1.25, samples: 0, shadows: true, bloom: true, description: 'Smooth edges and soft lighting.' },
  High: { density: 1.75, samples: 4, shadows: true, bloom: true, description: 'Sharper edges, higher resolution and full lighting.' },
};

export function resolveGraphics(choice, touch, memory, cores) {
  if (Object.hasOwn(PRESETS, choice)) return choice;
  if (!touch) return 'High';
  return memory <= 4 || cores <= 4 ? 'Saver' : 'Balanced';
}

// Pixels per CSS pixel. Limit total work on tablets and foldables, where
// the same ratio as a small phone would allocate a much larger framebuffer.
const MOBILE = {
  Saver:    { min: 1.25, start: 1.5, max: 1.5, pixels: 940_000 },
  Balanced: { min: 1.5, start: 2, max: 2.25, pixels: 1_800_000 },
  High:     { min: 2.5, start: 2.5, max: 2.5, pixels: 2_150_000 },
};

export function mobileResolution(name, ratio, area) {
  const limits = MOBILE[name];
  const max = Math.max(1, Math.min(ratio, limits.max, Math.sqrt(limits.pixels / Math.max(1, area))));
  return { min: Math.min(max, limits.min), start: Math.min(max, limits.start), max };
}

// Snapshot this at scene construction. A resize or thumb press must not
// regenerate the town, road or actor meshes while someone is walking.
export function compactScene() {
  return typeof matchMedia === 'function' && currentGraphics() !== 'High' &&
    (matchMedia('(pointer: coarse)').matches || currentGraphics() === 'Saver');
}

// Measure sustained frame time after shader warmup. Change only the 3D
// buffer. Touch coordinates, labels, map and HUD remain at CSS resolution.
export class FrameBudget {
  constructor(min, max) {
    this.min = min;
    this.max = max;
    this.elapsed = this.frames = this.fast = 0;
    this.warmup = 2;
  }
  sample(dt, density) {
    if (!(dt > 0) || dt > .25) return density;
    if (this.warmup > 0) {
      this.warmup -= dt;
      return density;
    }
    this.elapsed += dt;
    this.frames++;
    if (this.elapsed < 1.5) return density;
    const fps = this.frames / this.elapsed;
    this.elapsed = this.frames = 0;
    this.fast = fps >= 55 ? this.fast + 1 : 0;
    if (fps >= 43 && this.fast < 3) return density;
    this.fast = 0;
    const next = Math.max(this.min, Math.min(this.max, density + (fps < 43 ? -.125 : .125)));
    if (next !== density) this.warmup = .65;
    return next;
  }
}

const read = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
let selected = read();
const listeners = new Set();
function listen(update) {
  listeners.add(update);
  return () => listeners.delete(update);
}
export function setGraphics(value) {
  selected = value;
  try { localStorage.setItem(KEY, value); } catch { /* The in-memory choice still works. */ }
  for (const update of listeners) update();
}
export function currentGraphics(choice = selected) {
  return resolveGraphics(choice, matchMedia('(pointer: coarse)').matches, navigator.deviceMemory, navigator.hardwareConcurrency);
}
export function useGraphics() {
  const saved = useSyncExternalStore(listen, () => selected);
  const choice = Object.hasOwn(PRESETS, saved) ? saved : 'Auto';
  const name = currentGraphics(choice);
  return { choice, name, preset: PRESETS[name] };
}
