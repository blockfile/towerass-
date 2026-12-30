import { useSyncExternalStore } from 'react';

// Zero leaves scheduling entirely to the browser.
export const FRAME_LIMITS = [30, 60, 90, 120, 0];
const KEY = 'ascension.performance';
export function preferences(value, touch) {
  return {
    limit: FRAME_LIMITS.includes(value?.limit) ? value.limit : touch ? 60 : 0,
    adaptive: value?.adaptive !== false,
    meter: value?.meter === true,
  };
}
function read() {
  try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
}
let current = preferences(read(), typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches);
const listeners = new Set();
function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export const usePerformance = () => useSyncExternalStore(subscribe, () => current);
export function setPerformance(patch) {
  current = preferences({ ...current, ...patch });
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* Keep the session setting. */ }
  for (const fn of listeners) fn();
}

// Carry fractional display ticks over to the next deadline (e.g. 90 on
// 120 Hz). Never run catch-up frames after a long main-thread stall.
export class FramePacer {
  next = 0;
  previous = null;
  refresh = 60;
  intervals = [];
  due(now, limit) {
    const gap = now - this.previous;
    if (this.previous !== null && gap > 0 && gap < 100) {
      this.intervals.push(gap);
      if (this.intervals.length === 60) {
        // Sample browser callbacks BEFORE limiting. Ignore slow outliers and
        // avoid chasing 120 on a panel currently delivering 60 callbacks.
        this.intervals.sort((a, b) => a - b);
        this.refresh = Math.max(60, Math.min(240, Math.round(1000 / this.intervals[9])));
        this.intervals.length = 0;
      }
    }
    this.previous = now;
    if (this.limit !== limit) {
      this.next = now;
      this.limit = limit;
    }
    if (!limit) return true;
    if (now + .55 < this.next) return false;
    const step = 1000 / limit;
    this.next = (now - this.next >= step ? now : this.next) + step;
    return true;
  }
  get target() {
    return Math.min(this.limit || this.refresh, this.refresh);
  }
}

// Only cosmetic work scales. Enemy silhouettes, attack paths and the HUD
// have a separate rendering path and keep their full fidelity.
export function detailFor(pressure, crowdedBoss, adaptive) {
  if (!adaptive) return 0;
  return Math.min(2, pressure + (crowdedBoss ? 1 : 0));
}
const VIEW_RANGE = [1, .82, .66];
export function sceneryDistance(distance, detail) {
  return Math.min(distance, Math.max(14, distance * VIEW_RANGE[detail]));
}
export const PARTICLES = [1, .68, .4];
