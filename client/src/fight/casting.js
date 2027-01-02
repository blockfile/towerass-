/** Plays what a hero does: the clip, and the skill's look from spells.js, on time for its effect on the server's clock. And what comes of it when a skill meets the right effect, or the wrong one. */
import * as THREE from 'three';
import { net } from '../net/socket.js';
import { FALL, castFx, fxOf } from '../three/spells.js';
import { brushCast } from '../three/brush.js';
import { COMBO_FX } from '../three/vfxCombos.js';
import { GRAND, richness } from '../three/vfxGrand.js';
import { sfx } from './sound.js';
import { trackCast } from './castClock.js';

const SWINGS = new Set(['slash', 'holy', 'impact', 'venom', 'rend', 'rupture', 'whirl', 'execute']);

/** `e` is a cast event: { x, z, yaw, tx, tz, hit, allyId? }. */
export function showCast(game, u, s, e) {
  const { vfx } = game;
  const a = u.actor;
  const own = u === game.me.u;
  const until = e.channelUntil ?? e.hit;
  if (e.duration) {
    a.playBasic(s.clip, e);
  } else if (s.castTime && until > net.now()) {
    trackCast(game, u, s, e);
    if (own && e.hit - net.now() > 0.16) sfx.charge(s);
    a.threaten(s.clip, e.at, e.at, until);
  } else {
    const clip = a.play(s.clip);
    a.clipTime = Math.max(0, clip.at - Math.max(0.02, e.hit - net.now()));
  }
  const fx = castFx(s);
  const rich = richness(s.level);
  /** What flies is announced by itself and looks like the skill it came from. */
  u.lastCast = { fx: s.fx, rich };
  const spot = new THREE.Vector3(e.tx, 0, e.tz);
  const start = new THREE.Vector3(e.x, 0, e.z);
  /** Everyone's effects at full strength would bury the warnings: only your own are bright. */
  const show = (fn) => (own ? vfx.dimly(1 + rich * 0.1, 1 + rich * 0.25, fn) : vfx.dimly(0.42, 0.4, fn));
  const travels = s.kind === 'dash' || s.kind === 'blink' || s.kind === 'leap';
  const context = (i) => ({ a, at: travels ? start : a.object.position.clone().setY(0), spot, yaw: e.yaw, s, i, rich, color: fx.color, spark: fx.spark, ground: fx.ground ?? fx.color });
  const grand = (visual) => {
    if (rich) GRAND[s.kind]?.(vfx, visual);
    // Echo the lancet windows on the first pulse of a committed spell.
    if (game.floorId !== 1 || game.arenaMode || !own || game.calm || visual.i || !s.castTime) return;
    const origin = a.at(.51);
    vfx.arc(origin, fx.spark, { size: 1.08, roll: .67, life: .34 });
    vfx.arc(origin, fx.color, { size: 1.08, roll: -.67, life: .34 });
    vfx.chunks(origin, fx.color, { n: 7, size: .043, up: 2.9, speed: 2.25, long: 2.3, life: .43 });
  };
  // Rejoining an ongoing channel should only play its remaining pulses.
  const resumed = e.channelUntil ? Math.min(net.now(), until) : -Infinity;
  const at = (t, fn) => {
    if (t >= resumed) game.at(t, () => !game.closed && !e.cancelled && fn());
  };
  const times = (each) => {
    // A single projectile starts the volley. Each confirmed hit draws a bolt at the target.
    for (let i = 0; i < (s.bolts ? 1 : s.hits); i++) at(e.hit + (s.delay ?? 0) + i * s.every, () => each(i));
  };

  if (s.kind === 'zone') {
    const land = e.hit + s.delay;
    const from = net.now();
    if (land > from) vfx.ground.add('aim', { at: spot, reach: s.r, color: fx.ground, power: own ? 0.9 : 0.5, step: (o) => {
      const now = net.now();
      o.state[1] = Math.min(1, (now - from) / (land - from));
      o.fade = Math.min(1, (now - from) / 0.12);
      o.gone = !!e.cancelled || now >= land;
    } });
    for (let i = 0; i < s.hits; i++) at(land + i * s.every - (s.castTime ? Math.min(FALL, s.delay) : FALL), () => show(() => fx.fall?.(vfx, context(i))));
    times((i) => {
      show(() => {
        vfx.dimly(i ? 0.7 : 1, i ? 0.6 : 1, () => fx.land(vfx, context(i)));
        brushCast(vfx, context(i));
        grand(context(i));
      });
      if (own && (!s.channel || !i)) game.jolt(Math.min(0.6, s.r * 0.08));
      sfx.skill(s, own, i);
    });
    if (s.delay > 0) at(e.hit, () => sfx.release(own));
    return;
  }
  // Hear the weapon moving before it connects. A miss still swishes, while only server damage plays contact.
  const swing = own && !s.castTime && s.kind !== 'leap' && SWINGS.has(s.fx);
  if (swing) at(Math.max(e.at, e.hit - 0.08), () => !u.down && sfx.skill(s, true));
  times((i) => {
    if (u.down) return;
    show(() => {
      const visual = context(i);
      // The caster keeps their animation. Place the healing or blessing on the moving recipient.
      const ally = e.allyId != null && game.units.get(e.allyId);
      if (ally && ally !== u) {
        if (s.aid[0]?.who === 'self' || s.keepSong) {
          vfx.ring(ally.actor.at(0.15), fx.color, { from: 1.35, to: 0.5, life: 0.45, width: 0.08 });
          vfx.flare(ally.actor.at(0.8), fx.spark, 1.2, 0.3);
        } else {
          visual.a = ally.actor;
          visual.at = ally.actor.object.position.clone().setY(0);
        }
      }
      (s.kind === 'leap' ? fx.land : fx.cast)?.(vfx, visual);
      // Enemy effects still radiate from the caster.
      if (s.kind === 'aid' && s.r) vfx.ring(a.at(0).setY(0.08), '#c9c4ff', { to: s.r, life: 0.6, width: 0.1, power: 1.2 });
      // Asura's cone only acquires a target. The hit event draws the punch.
      if (s.fx !== 'asura') {
        brushCast(vfx, visual);
        grand(visual);
      }
    });
    if (!swing || i) sfx.skill(s, own, i);
    if (own && (s.kind === 'leap' || (s.kind === 'nova' && s.poise > 9 && !i) || s.kind === 'line')) game.jolt(0.3);
  });
}

/** A shot that bursts, exactly as wide as it hurts. */
export function showBlast(game, at, shot, r, own) {
  const { vfx } = game;
  const fx = fxOf(shot?.fx ?? 'fire');
  const rich = shot?.rich ?? 0;
  vfx.dimly(own ? 0.8 + rich * 0.1 : 0.35, own ? 1 + rich * 0.3 : 0.4, () => {
    fx.burst(vfx, at, r);
    if (rich) GRAND.zone(vfx, { i: 0, spot: at, s: { r }, rich, color: fx.color, spark: fx.spark, ground: '#ffb48a' });
  });
  sfx.burst(own);
}

/** One cast that sets off the same on many enemies shows it on each, but only the first is loud. */
const TOGETHER = 0.12;

/** `e` is a combo event: { c, by, to? }; `u` the enemy it happened to. */
export function showCombo(game, u, e) {
  const fx = COMBO_FX[e.c];
  const { vfx } = game;
  // Before the first picture there is nobody to show it to.
  if (!vfx.camera) return;
  const a = u.actor;
  const by = game.units.get(e.by);
  const own = e.by === game.me.id || e.with === game.me.id;
  const at = a.at(0.52);
  const toEye = new THREE.Vector3(0, 0, 1).applyQuaternion(vfx.camera.quaternion).multiplyScalar(a.radius * 0.9 + 0.2);
  const dir = by ? new THREE.Vector3(u.x - by.x, 0, u.z - by.z) : new THREE.Vector3(0, 0, 1);
  if (dir.lengthSq() > 0.001) dir.normalize();
  const others = (e.to ?? []).map((id) => game.units.get(id)?.actor).filter(Boolean);
  const now = net.now();
  const first = game.comboAt?.c !== e.c || now > game.comboAt.t + TOGETHER;
  if (first) game.comboAt = { c: e.c, t: now, n: 0 };
  // Seven at once would be one white screen: each further one is a little quieter.
  const further = 1 / (1 + game.comboAt.n++ * 0.3);
  vfx.dimly((own ? 0.75 : 0.42) * (0.55 + 0.45 * further), (own ? 1 : 0.5) * further, () => fx.play(vfx, { a, by: by?.actor, others, r: a.radius, h: a.height, at, foot: a.object.position.clone().setY(0), front: at.clone().add(toEye), toEye, dir }));
  a.flash(fx.tint, u.view.boss ? 0.5 : 0.8);
  if (e.c === 'overload') game.auras.charge(u);
  if (!first) return;
  sfx.combo(e.c, own);
  if (own) game.jolt(e.c === 'silentKill' ? 0.1 : 0.34);
}
/** A blow the enemy hardly felt: dust instead of sparks. */
export function showResisted(game, u, by) {
  const at = u.actor.at(0.6);
  if (by) at.lerp(new THREE.Vector3(by.x, at.y, by.z), Math.min(0.5, u.actor.radius / Math.max(1, Math.hypot(by.x - u.x, by.z - u.z))));
  game.vfx.emit({ at, n: 7, color: '#8d8a99', power: 0.75, speed: 1.6, up: 0.5, gravity: 7, life: 0.4, size: 0.045 });
  game.vfx.ring(at, '#a5a2b4', { to: 0.75, life: 0.24, vertical: true, width: 0.06, power: 0.6 });
}
