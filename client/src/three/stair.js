import { clamp, lerp, smoothstep } from './kit.js';

export const STAIR = { n: 7, rise: 0.34, run: 0.68 };

/** Up to five fit side by side between the stair rails. Larger parties take two staggered rows. */
export function stairLane(i, count) {
  if (count <= 5) return { lane: (i - (count - 1) / 2) * .82, row: 0 };
  const front = Math.ceil(count / 2);
  const row = i >= front ? 1 : 0;
  const width = row ? count - front : front;
  const lane = (i % front) - (width - 1) / 2;
  return { lane: lane + (row ? .12 : -.12), row };
}

/** Visual positions only. The room clock moves the party together even on slow frames or a reconnect. */
export function stairPosition(hall, from, lane, progress, row = 0) {
  const { n, rise, run } = STAIR;
  const foot = hall.az - hall.r;
  const approach = clamp(progress / 0.46, 0, 1);
  const climb = clamp((Math.min(1, progress) - 0.46 - row * .08) / 0.54, 0, 1);
  const z = lerp(from.z, foot, approach) - climb * (n * run + 0.7);
  // Lift the foot just before each edge, then plant it on the tread.
  const step = clamp((foot - z) / run + 0.66, 0, n);
  const y = (Math.floor(step) + smoothstep(step % 1, 0, 0.92)) * rise;
  const x = lerp(from.x, hall.ax + lane, smoothstep(approach, 0, 1));
  return { x, y, z };
}
