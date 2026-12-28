import * as THREE from 'three';
import { ENEMIES, PATTERNS, WRAITH } from '@ascension/shared';

const SOUL = '#50ffcf';
const EMPTY = [];

// A formation belongs to its caster, outside the list of targetable units.
// Track each death by its original unit id, even for two monsters of one kind.
export function raisedMonsters(root, owner, Actor) {
  const bodies = new Map();
  const follow = owner.actor.object.position;
  const anchor = new THREE.Vector3();
  let formation = EMPTY;
  const sigil = new THREE.RingGeometry(.91, 1, 32);
  const light = new THREE.MeshBasicMaterial({ color: SOUL, transparent: true, opacity: .92, depthWrite: false });

  function raise({ enemyId, id, at, x, z }, now) {
    const def = ENEMIES[enemyId];
    const actor = new Actor(enemyId, { scale: Math.min(.8, .62 / def.radius), phase: id * 1.7 });
    const near = at != null && now - at < 15 && Math.hypot(x - follow.x, z - follow.z) < 18;
    actor.place(near ? x : follow.x, near ? z : follow.z, owner.actor.object.rotation.y);
    const ring = new THREE.Mesh(sigil, light);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = .045;
    ring.scale.setScalar(Math.max(.43, actor.radius * 1.15));
    actor.object.add(ring);
    actor.flash(SOUL, .85);
    root.add(actor.object);
    const step = PATTERNS[def.patterns[0]].steps[0];
    return { actor, age: 0, clip: step.clip || 'attack', ranged: !!(step.shots || step.sky || step.clip?.startsWith('cast')) };
  }

  function sync(now) {
    const list = !owner.down && !owner.gone && owner.has('wraith') ? owner.st.get('wraith')?.raised ?? EMPTY : EMPTY;
    if (formation === list) return;
    formation = list;
    for (const [id, body] of bodies) {
      if (list.some(member => member.id === id && member.enemyId === body.actor.kind)) continue;
      body.actor.dispose();
      bodies.delete(id);
    }
    for (const member of list) if (!bodies.has(member.id)) bodies.set(member.id, raise(member, now));
  }

  return {
    update(dt, time, now) {
      sync(now);
      for (const [i, { id }] of formation.entries()) {
        const body = bodies.get(id);
        const { actor, target } = body;
        const obj = actor.object, pos = obj.position;
        obj.visible = owner.actor.object.visible;
        body.age += dt;
        const rise = Math.min(1, body.age / .38);
        const side = i % 2 === 0 ? -1 : 1;
        const row = Math.floor(i / 2);
        const theta = owner.actor.object.rotation.y;
        const across = row === 2 ? 0 : side * (1.32 + 1.08 * row);
        const back = .35 + row * 1.18;
        anchor.set(follow.x + across * Math.cos(theta) - back * Math.sin(theta), follow.y,
          follow.z - across * Math.sin(theta) - back * Math.cos(theta));
        const foe = target && !target.gone && now < body.returnAt ? target.actor.object.position : null;
        if (foe && !body.ranged && follow.distanceTo(foe) <= WRAITH.reach + (target.radius ?? 0) + 1) {
          const toward = Math.atan2(follow.x - foe.x, follow.z - foe.z) + side * (.36 + .54 * row);
          const gap = (target.radius ?? .55) + actor.radius + .16;
          anchor.set(foe.x + gap * Math.sin(toward), 0, foe.z + gap * Math.cos(toward));
        }
        const distance = Math.hypot(anchor.x - pos.x, anchor.z - pos.z);
        const angle = foe ? Math.atan2(foe.x - pos.x, foe.z - pos.z)
          : distance > .4 ? Math.atan2(anchor.x - pos.x, anchor.z - pos.z) : theta;
        const delta = angle - obj.rotation.y;
        obj.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 17));
        // Stay at the death spot for the rise, then catch up. Snap across room teleports.
        const speed = distance > 18 ? 1 : rise < .82 ? 0 : 1 - Math.exp(-dt * (foe ? 9 : 6));
        pos.lerp(anchor, speed);
        pos.y = anchor.y - (1 - rise) ** 2 * actor.height * .82;
        obj.scale.setScalar(.14 + .86 * Math.sin(rise * Math.PI / 2));
        actor.running = distance > .32 && rise === 1 ? 1 : 0;
        actor.update(dt, time, now);
      }
    },
    strike(vfx, foe, id, now) {
      sync(now);
      const body = bodies.get(id);
      if (!body) return;
      const { actor } = body;
      body.target = foe;
      body.returnAt = now + WRAITH.interval + .3;
      actor.play(body.clip);
      const start = actor.at(.6), end = foe.actor.at(.55);
      actor.object.rotation.y = Math.atan2(end.x - start.x, end.z - start.z);
      const color = actor.throws?.tint ?? SOUL;
      if (body.ranged || start.distanceTo(end) > 2.6) {
        vfx.beam(start, end, color, { width: .13, power: 1, life: .18 });
      } else {
        vfx.arc(end, SOUL, { size: .66, life: .18 });
      }
    },
    dispose() {
      for (const { actor } of bodies.values()) actor.dispose();
      bodies.clear();
      sigil.dispose();
      light.dispose();
    },
  };
}
