// Keep held movement in the frame of the camera at the start of a turn.
// Reapplying a held left/right input to the moving camera would run in circles.
export class TravelHeading {
  angle = null;
  origin = null;

  reset() {
    this.angle = this.origin = null;
  }

  // x,z are already in world space. Only forward travel (null) can hand
  // steering over to the road. Backpedalling keeps the camera still.
  steer(x, z, yaw, dt) {
    const forward = -x * Math.sin(yaw) - z * Math.cos(yaw);
    const side = x * Math.cos(yaw) - z * Math.sin(yaw);
    const strength = Math.hypot(x, z);
    if (strength < .15 || forward >= strength * .94 || forward < -strength * .25) {
      this.reset();
      return forward >= strength * .94 ? null : [x, z];
    }

    const offset = Math.atan2(-side, forward);
    // Allow thumbstick drift. A deliberate change starts from the new view.
    if (this.origin === null || Math.abs(offset - this.start) > .38) {
      this.origin = yaw;
      this.start = offset;
      this.age = 0;
    }
    this.age += dt;
    // A quick tap is a sidestep. Ease both ends of a sustained turn.
    const t = Math.max(0, Math.min(1, (this.age - .08) / .44));
    this.angle = this.origin + offset * t * t * (3 - 2 * t);
    if (yaw === this.origin) return [x, z];
    const c = Math.cos(this.origin), s = Math.sin(this.origin);
    return [side * c - forward * s, -side * s - forward * c];
  }
}
