/**
 * Gestures for the jointed humanoid, in the form of the clips in humanoid.js: joint -> [[time, x, y, z], ...].
 * Made to be read from across a square: whole arms, the whole body, never just a hand.
 *   free   the hero may walk on while doing it; the joints it uses keep the gesture
 *   hold   stays in the last pose until the hero moves
 */
const TAU = Math.PI * 2;
/** `n` keys from `t0`, `gap` apart; pose(i) gives the joint's rotation at each. */
const beats = (t0, gap, n, pose) => Array.from({ length: n }, (_, i) => [t0 + i * gap, ...pose(i)]);
const even = (i) => i % 2 === 0;

const SWAY = 0.26;
const wave = { dur: 2.7, at: 0.3, free: true, keys: {
  armR: [[0.3, -0.15, 0, -2.85], [2.3, -0.15, 0, -2.85]],
  foreR: beats(0.34, SWAY, 8, (i) => [-0.1, 0, even(i) ? 0.95 : -0.45]),
  handR: beats(0.34, SWAY, 8, (i) => [0, 0, even(i) ? 0.35 : -0.3]),
  chest: beats(0.34, SWAY, 8, (i) => [-0.05, -0.1, even(i) ? 0.08 : 0.2]),
  head: beats(0.34, SWAY, 8, (i) => [-0.12, 0.1, even(i) ? -0.06 : -0.22]),
} };

/** Three jumps with both fists up. */
const HOP = 0.62;
const cheer = { dur: 0.3 + HOP * 3 + 0.35, at: 0.5, keys: {
  body: [0, 1, 2].flatMap((i) => [[0.2 + i * HOP, 0, -0.17, 0], [0.45 + i * HOP, 0, 0.5, 0], [0.7 + i * HOP, 0, -0.06, 0]]),
  armR: beats(0.2, HOP / 2, 7, (i) => (even(i) ? [-2.1, 0, -0.5] : [-3.05, 0, -0.35])),
  armL: beats(0.2, HOP / 2, 7, (i) => (even(i) ? [-2.1, 0, 0.5] : [-3.05, 0, 0.35])),
  foreR: beats(0.2, HOP / 2, 7, (i) => [even(i) ? -1.5 : -0.1, 0, 0]),
  foreL: beats(0.2, HOP / 2, 7, (i) => [even(i) ? -1.5 : -0.1, 0, 0]),
  chest: beats(0.2, HOP / 2, 7, (i) => [even(i) ? 0.15 : -0.2, 0, 0]),
  head: beats(0.2, HOP / 2, 7, (i) => [even(i) ? 0 : -0.35, 0, 0]),
  legR: beats(0.2, HOP / 2, 7, (i) => [even(i) ? -0.55 : 0.35, 0, -0.1]),
  legL: beats(0.2, HOP / 2, 7, (i) => [even(i) ? -0.55 : -0.45, 0, 0.1]),
  shinR: beats(0.2, HOP / 2, 7, (i) => [even(i) ? 0.95 : 1.1, 0, 0]),
  shinL: beats(0.2, HOP / 2, 7, (i) => [even(i) ? 0.95 : 0.7, 0, 0]),
} };

/** One arm sweeps wide, then folds across the body on the way down. */
const bow = { dur: 2.6, at: 0.9, keys: {
  body: [[0.9, 0, -0.05, -0.12], [1.7, 0, -0.05, -0.12]],
  chest: [[0.35, -0.15, -0.15, 0], [0.9, 1.05, 0, 0], [1.7, 1.05, 0, 0]],
  head: [[0.35, -0.1, 0, 0], [0.9, 0.45, 0, 0], [1.7, 0.45, 0, 0]],
  armR: [[0.35, -0.9, 0, -1.5], [0.9, -0.75, 0, 0.55], [1.7, -0.75, 0, 0.55]],
  foreR: [[0.35, -0.2, 0, 0], [0.9, -1.35, 0, 0.5], [1.7, -1.35, 0, 0.5]],
  armL: [[0.35, 0, 0, 0.5], [0.9, 0.55, 0, 1.15], [1.7, 0.55, 0, 1.15]],
  foreL: [[0.9, -0.1, 0, 0], [1.7, -0.1, 0, 0]],
  legL: [[0.9, -0.42, 0, 0.05], [1.7, -0.42, 0, 0.05]],
  legR: [[0.9, 0.3, 0, -0.05], [1.7, 0.3, 0, -0.05]],
  shinL: [[0.9, 0.05, 0, 0], [1.7, 0.05, 0, 0]],
  shinR: [[0.9, 0.3, 0, 0], [1.7, 0.3, 0, 0]],
} };

/** Side to side with alternating arms, then a full turn on the last beats of each half. */
const BEAT = 0.4;
const STEPS = 16;
const turning = (i) => i % 8 >= 6;
const side = (i) => (even(i) ? 1 : -1);
const dance = { dur: BEAT * (STEPS + 1.5), at: BEAT, keys: {
  body: beats(BEAT / 2, BEAT / 2, STEPS * 2, (i) => [0.13 * side(i >> 1), even(i) ? -0.09 : 0.07, 0]),
  hips: [0, 8].flatMap((from) => [
    ...beats((from + 1) * BEAT, BEAT, 6, (i) => [0, 0.35 * side(i), 0.13 * side(i)]),
    [(from + 8) * BEAT, 0, TAU, 0], [(from + 8) * BEAT + 0.001, 0, 0, 0],
  ]),
  chest: beats(BEAT, BEAT, STEPS, (i) => (turning(i) ? [-0.12, 0, 0] : [0.05, -0.3 * side(i), -0.2 * side(i)])),
  head: beats(BEAT, BEAT, STEPS, (i) => (turning(i) ? [-0.2, 0, 0] : [0, 0.1 * side(i), 0.16 * side(i)])),
  armR: beats(BEAT, BEAT, STEPS, (i) => (turning(i) ? [-0.2, 0, -1.75] : even(i) ? [-2.7, 0, -0.55] : [-0.3, 0, -1.0])),
  armL: beats(BEAT, BEAT, STEPS, (i) => (turning(i) ? [-0.2, 0, 1.75] : even(i) ? [-0.3, 0, 1.0] : [-2.7, 0, 0.55])),
  foreR: beats(BEAT, BEAT, STEPS, (i) => [turning(i) ? -0.2 : even(i) ? -0.35 : -1.3, 0, 0]),
  foreL: beats(BEAT, BEAT, STEPS, (i) => [turning(i) ? -0.2 : even(i) ? -1.3 : -0.35, 0, 0]),
  legR: beats(BEAT, BEAT, STEPS, (i) => (even(i) ? [-0.6, 0, -0.22] : [0.05, 0, -0.12])),
  legL: beats(BEAT, BEAT, STEPS, (i) => (even(i) ? [0.05, 0, 0.12] : [-0.6, 0, 0.22])),
  shinR: beats(BEAT, BEAT, STEPS, (i) => [even(i) ? 0.95 : 0.12, 0, 0]),
  shinL: beats(BEAT, BEAT, STEPS, (i) => [even(i) ? 0.12 : 0.95, 0, 0]),
} };

/** Cross-legged, hands on the knees. */
const sit = { dur: 0.8, at: 0.8, hold: true, keys: {
  body: [[0.35, 0, -0.35, -0.12], [0.8, 0, -0.7, -0.1]],
  hips: [[0.35, 0.25, 0, 0], [0.8, -0.08, 0, 0]],
  chest: [[0.35, 0.35, 0, 0], [0.8, 0.1, 0, 0]],
  head: [[0.35, -0.2, 0, 0], [0.8, 0, 0, 0]],
  legR: [[0.35, -1.2, 0, -0.3], [0.8, -1.5, 0, -0.85]],
  legL: [[0.35, -1.2, 0, 0.3], [0.8, -1.5, 0, 0.85]],
  shinR: [[0.35, 1.7, 0, 0], [0.8, 1.35, 0, 1.75]],
  shinL: [[0.35, 1.7, 0, 0], [0.8, 1.35, 0, -1.75]],
  armR: [[0.35, -0.7, 0, -0.35], [0.8, -0.6, 0, -0.42]],
  armL: [[0.35, -0.7, 0, 0.35], [0.8, -0.6, 0, 0.42]],
  foreR: [[0.35, -0.4, 0, 0], [0.8, -0.5, 0, 0.25]],
  foreL: [[0.35, -0.4, 0, 0], [0.8, -0.5, 0, -0.25]],
} };

/** Hips on the edge, hands on the thighs and boots hanging over the lip. */
const perch = { dur: 0.55, at: 0.55, hold: true, keys: {
  body: [[0.22, 0, -0.25, 0.05], [0.55, 0, -0.71, 0]],
  chest: [[0.22, 0.38, 0, 0], [0.55, 0.1, 0, 0]],
  head: [[0.22, -0.25, 0, 0], [0.55, -0.08, 0, 0]],
  legR: [[0.22, -0.92, 0, -0.07], [0.55, -1.58, 0, -0.1]],
  legL: [[0.22, -0.92, 0, 0.07], [0.55, -1.58, 0, 0.1]],
  shinR: [[0.22, 1.35, 0, 0], [0.55, 1.49, 0, 0]],
  shinL: [[0.22, 1.35, 0, 0], [0.55, 1.56, 0, 0]],
  armR: [[0.22, -0.7, 0, -0.22], [0.55, -0.14, 0, -0.06]],
  armL: [[0.22, -0.7, 0, 0.22], [0.55, -0.14, 0, 0.06]],
  foreR: [[0.55, -0.95, 0, 0.38]],
  foreL: [[0.55, -0.95, 0, -0.38]],
} };

export const EMOTE_CLIPS = { wave, cheer, bow, dance, sit, perch };
