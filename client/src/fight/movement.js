// Keep a 20 Hz budget without rounding every interval up to a whole frame.
// After a stall send just the current position, never a backlog of inputs.
const REPORT = 1 / 20;
export function nextReport(last, now) {
  if (now - last < REPORT - .0001) return last;
  return now - last >= 2 * REPORT ? now : last + REPORT;
}

// Keep movement at real speed on 10-20 fps phones. The ground solver checks
// intermediate positions. Never convert a background pause into a long stride.
export const movementTime = dt => Math.min(dt, .125);

// Cross the top of the ring to start sprinting. Keep steering around bends
// until the thumb comes back inside. The gap avoids flicker near the rim.
export function stickMotion(dx, dy, canSprint, sprinting, radius = 64) {
  const d = Math.hypot(dx, dy);
  if (d <= 8) return { x: 0, z: 0, sprint: false };
  const push = Math.min(1, (d - 8) / (radius * .8125 - 8));
  const sprint = canSprint && (sprinting
    ? d >= radius * .875
    : d >= radius + 10 && -dy >= Math.abs(dx) * .85);
  return { x: (dx / d) * push, z: (dy / d) * push, sprint };
}

// Server frames repeat the last accepted position when a phone has no new
// input. Average around the playback time, using the existing render buffer.
// This is only for other heroes. Never project them beyond a reported point.
export function remotePosition(frames, index, id, k, out) {
  const a = frames[index];
  const b = frames[index + 1];
  const first = a.rows.get(id);
  const second = b?.rows.get(id);
  if (!first || !second || b.t <= a.t || b.t - a.t > .1) return false;
  let x = 0, z = 0;
  let left = first, right = second;
  if (Math.hypot(first[1] - second[1], first[2] - second[2]) > 2) return false;
  for (let offset = 1; offset <= 2; offset++) {
    const prev = frames[index - offset];
    const next = frames[index + 1 + offset];
    const l = prev?.rows.get(id) ?? left;
    const r = next?.rows.get(id) ?? right;
    // Keep warps, respawns and long network gaps out of the smoothing window.
    if ((prev && a.t - prev.t > .12) || (next && next.t - b.t > .12) ||
        Math.hypot(l[1] - left[1], l[2] - left[2]) > 2 ||
        Math.hypot(r[1] - right[1], r[2] - right[2]) > 2) return false;
    const weight = offset === 1 ? 2 : 1;
    x += weight * ((1 - k) * (l[1] + right[1]) + k * (left[1] + r[1]));
    z += weight * ((1 - k) * (l[2] + right[2]) + k * (left[2] + r[2]));
    left = l;
    right = r;
  }
  out.x = (x + 2 * ((1 - k) * first[1] + k * second[1])) / 8;
  out.z = (z + 2 * ((1 - k) * first[2] + k * second[2])) / 8;
  return true;
}
