import { useSyncExternalStore } from 'react';

const KEY = 'ascension.graphics';
export const PRESETS = {
  Saver: { density: 1, samples: 0, shadows: false, bloom: false, description: 'Lower resolution and fewer effects to save power.' },
  Balanced: { density: 1.25, samples: 0, shadows: true, bloom: true, description: 'Soft lighting at a lower resolution.' },
  High: { density: 1.75, samples: 4, shadows: true, bloom: true, description: 'Sharper edges, higher resolution and full lighting.' },
};

export function resolveGraphics(choice, touch, memory, cores) {
  if (Object.hasOwn(PRESETS, choice)) return choice;
  if (!touch) return 'High';
  return memory <= 4 || cores <= 4 ? 'Saver' : 'Balanced';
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
