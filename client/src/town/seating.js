import { JUMP_TIME, TOWN_SEATS } from '@ascension/shared';
import { jumpHeight } from '../three/travel.js';

// Walking, pathfinding and network updates keep a safe point on the ground.
// Apply the same short step onto the furniture to local and remote figures.
export function placeOnSeat(body, seat, dt) {
  const spot = TOWN_SEATS[seat?.id];
  const { fig } = body;
  if (spot) {
    body.seatSpot = spot;
    body.seatMix = Math.min(1, (body.seatMix ?? 0) + dt / 0.23);
    body.yaw = spot.yaw;
    body.speed = 0;
    if (fig?.clip === 'sit') fig.stop();
  } else if (body.seatSpot) {
    body.seatMix = Math.max(0, body.seatMix - dt / 0.22);
    if (!body.seatMix) body.seatSpot = null;
  } else return;

  if (seat?.sitting && body.jumpTime == null) {
    if (fig && (fig.clip !== 'perch' || fig.rising)) fig.play('perch');
  } else if (fig?.clip === 'perch') fig.stop();

  if (!body.seatSpot) return;
  const { x, y, z } = body.seatSpot;
  const t = body.seatMix;
  const weight = t * t * (3 - 2 * t);
  body.x += (x - body.x) * weight;
  body.z += (z - body.z) * weight;
  // The jump clip already raises the skeleton. Let the feet meet the capstone
  // as the arc descends.
  const arc = spot ? jumpHeight((body.jumpTime ?? 0) / JUMP_TIME) : 0;
  body.y += Math.max(0, (y - body.y) * weight - arc);
}
