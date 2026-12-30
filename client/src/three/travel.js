import { JUMP_TIME } from '@ascension/shared';

// Jump height belongs to the skeleton. Shadows, collisions and camera tracking stay on the ground.
export function beginJump(body, elapsed = 0) {
  if (!body || body.jumpTime != null || elapsed >= JUMP_TIME) return false;
  body.jumpTime = Math.max(0, elapsed);
  return true;
}

export function advanceJump(body, dt) {
  if (body.jumpTime == null) return 0;
  body.jumpTime += dt;
  if (body.jumpTime >= JUMP_TIME) body.jumpTime = null;
  return body.jumpTime / JUMP_TIME;
}

export function jumpHeight(phase) {
  const t = Math.max(0, Math.min(1, (phase - 0.08) / 0.78));
  return 4.2 * t * (1 - t);
}

// Layer the takeoff, tuck and landing over either the armed stance or the town gait.
export function travelPose(j, phase, sprint, swing) {
  if (sprint) {
    j.chest.rotation.x += 0.22 * sprint;
    j.head.rotation.x -= 0.16 * sprint;
    j.armR.rotation.x += 0.32 * swing * sprint;
    j.armL.rotation.x -= 0.32 * swing * sprint;
    const fold = (j.hem ? .14 : .52) * sprint;
    j.shinR.rotation.x += Math.max(0, -swing) * fold;
    j.shinL.rotation.x += Math.max(0, swing) * fold;
  }
  if (!phase) return;
  const height = jumpHeight(phase);
  const bend = phase < 0.08 ? Math.sin(Math.PI * phase / 0.08)
    : phase > 0.86 ? Math.sin(Math.PI * (phase - 0.86) / 0.14) : 0;
  const tuck = Math.min(1, height * 1.6);
  j.body.position.y += height - bend * 0.1;
  j.chest.rotation.x += bend * 0.3 + tuck * 0.1;
  j.armR.rotation.x += tuck * 0.65;
  j.armL.rotation.x -= tuck * 0.65;
  j.armR.rotation.z -= height * 0.38;
  j.armL.rotation.z += height * 0.38;
  const leg = (joint, target, crouch) => {
    const r = joint.rotation;
    r.x += (target - r.x) * tuck + crouch * bend;
  };
  leg(j.legR, -1.18, -0.48);
  leg(j.shinR, 1.14, 0.96);
  leg(j.legL, 0.21, -0.48);
  leg(j.shinL, 1.05, 0.96);
}
