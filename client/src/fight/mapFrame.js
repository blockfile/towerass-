/** Fit the hero and all route markers inside the circular dungeon map. */
export function mapFrame(x, z, goals) {
  const xs = [x, ...goals.map(g => (g.ax + g.bx) / 2)];
  const zs = [z, ...goals.map(g => (g.az + g.bz) / 2)];
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const radius = Math.max(...xs.map((px, i) => Math.hypot(px - cx, zs[i] - cz)));
  // The map radius is 28 units. Allow six for a goal's halo and one for the rim.
  const scale = Math.max(48 / 56, radius / (28 - 7));
  return { cx, cz, span: 56 * scale, scale };
}
