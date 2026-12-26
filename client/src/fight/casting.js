/** Plays what a hero does: the clip, and the skill's look from spells.js, on time for its effect on the server's clock. */
import * as THREE from 'three';
import { net } from '../net/socket.js';
import { FALL, fxOf } from '../three/spells.js';
import { sfx } from './sound.js';

/** `e` is a cast event: { x, z, yaw, tx, tz, hit }. */
export function showCast(game, u, s, e) {
  const { vfx } = game;
  const a = u.actor;
  const own = u === game.me.u;
  const clip = a.play(s.clip);
  // Fit the clip to the skill: it must reach its impact when the skill does.
  a.clipTime = Math.max(0, clip.at - Math.max(0.02, e.hit - net.now()));
  const fx = fxOf(s.fx);
  const spot = new THREE.Vector3(e.tx, 0, e.tz);
  const start = new THREE.Vector3(e.x, 0, e.z);
  /** Everyone's effects at full strength would bury the warnings: only your own are bright. */
  const show = (fn) => (own ? fn() : vfx.dimly(0.42, 0.4, fn));
  const travels = s.kind === 'dash' || s.kind === 'blink' || s.kind === 'leap';
  const context = (i) => ({ a, at: travels ? start : a.object.position.clone().setY(0), spot, yaw: e.yaw, s, i });
  const at = (t, fn) => game.at(t, () => !game.closed && fn());
  const times = (each) => {
    for (let i = 0; i < s.hits; i++) at(e.hit + (s.delay ?? 0) + i * s.every, () => each(i));
  };

  if (s.kind === 'zone') {
    const land = e.hit + s.delay;
    const from = net.now();
    vfx.ground.add('aim', { at: spot, reach: s.r, color: fx.ground, power: own ? 0.9 : 0.5, step: (o) => {
      const now = net.now();
      o.state[1] = Math.min(1, (now - from) / (land - from));
      o.fade = Math.min(1, (now - from) / 0.12);
      o.gone = now >= land;
    } });
    for (let i = 0; i < s.hits; i++) at(land + i * s.every - FALL, () => show(() => fx.fall?.(vfx, context(i))));
    times((i) => {
      show(() => vfx.dimly(i ? 0.7 : 1, i ? 0.6 : 1, () => fx.land(vfx, context(i))));
      if (own) game.jolt(Math.min(0.6, s.r * 0.08));
      sfx.skill(s.fx, own, 'land');
    });
    at(e.hit, () => sfx.skill('spell', own));
    return;
  }
  times((i) => {
    if (u.down) return;
    show(() => (s.kind === 'leap' ? fx.land : fx.cast)?.(vfx, context(i)));
    if (!i || s.every > 0.15) sfx.skill(s.fx, own);
    if (own && (s.kind === 'leap' || (s.kind === 'nova' && s.poise > 9 && !i) || s.kind === 'line')) game.jolt(0.3);
  });
}
