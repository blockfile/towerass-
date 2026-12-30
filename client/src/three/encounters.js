import * as THREE from 'three';
import { ENEMIES, MINIBOSS_SCALE, packPoint, patrolPoint } from '@ascension/shared';
import { CLEAR, clearing } from './clear.js';
import { encounterModel } from './encounterProps.js';
import { rareAura } from './rareAura.js';
import { clamp, solidMaterial } from './kit.js';
import { roomMask, roomShader } from './roomMask.js';

// Each family also has its own linework. A hostile field keeps a red, barbed
// edge even on a blue tide or a green pool, while a refuge has a double rim.
const families = {
  seek: ['switch', 'chest', 'vault', 'merchant', 'shrine', 'secret', 'brazier', 'star', 'choir', 'tracks', 'spoor', 'keeper'],
  protect: ['crystal', 'captive', 'courier', 'snare', 'portal', 'platform', 'banner', 'flame', 'torch', 'safe'],
  destroy: ['root', 'seal', 'ice', 'cannon'],
  prey: ['hunt', 'elite', 'hunter', 'variant', 'hidden', 'mimic', 'mirror'],
};
const familyOf = new Map(Object.entries(families).flatMap(([family, kinds]) => kinds.map(k => [k, family])));
const rim = { seek: '#ffcd54', protect: '#45ffe2', destroy: '#ff68e8', prey: '#ffa449', hazard: '#ff334f' };
const atlasColors = { atlasCamp: '#ffbf63', atlasMini: '#df9dff', atlasTrap: '#ff5465', atlasExit: '#6bffdd', atlasCache: '#a7ef82' };
const trapPattern = { press: 11, tide: 1, frost: 4, arc: 9, web: 4, eclipse: 6, fire: 5 };
const patrol = kind => kind === 'atlasCamp' || kind === 'atlasMini';
const ink = {
  poison: '#a8df46', water: '#239cfd', frost: '#9ddaff', sand: '#ff9c43', crack: '#ff680b', bridge: '#e24d18',
  gravity: '#8462ff', rift: '#dd52fb', ambush: '#e14e84', collapse: '#991b5e', judgment: '#f04237', nova: '#ff6aaf',
  merchant: '#ff9859', shrine: '#e765ff', choir: '#fcb1ff', mirror: '#71c7ff', flame: '#ffb443',
};
const effect = {
  water: 1, sand: 2, poison: 3, frost: 4, crack: 5, bridge: 10, gravity: 6, rift: 6, portal: 6,
  collapse: 5, nova: 7, judgment: 8, trap: 8, ambush: 9,
};
const vertexShader = /* glsl */ `
  varying vec3 world;
  varying vec2 p;
  void main() {
    vec4 v = modelMatrix * vec4(position, 1.0);
    world = v.xyz;
    p = v.xz - modelMatrix[3].xz;
    gl_Position = projectionMatrix * viewMatrix * v;
  }
`;
const fragmentShader = /* glsl */ `
  ${roomShader}
  ${CLEAR}
  varying vec2 p;
  varying vec3 world;
  uniform float radius, time, elapsed;
  uniform vec3 tint, edge;
  uniform int style, pattern;
  uniform bool outside;
  const float TAU = 6.2831853;

  float textureAt(float r, float a) {
    if (pattern == 1) {
      // Waves at adjoining tiles run in the same direction and meet at their edges.
      float surge = outside ? r * 4. + time * 2. : world.z * 4. - time * 4. + .9 * sin(world.x * 1.8 + time);
      return smoothstep(.53,1.,sin(surge));
    }
    if (pattern == 2) return .5 + .5 * sin(6. * p.y + 1.6 * sin(p.x * 2. - time) + time * 3.);
    if (pattern == 3) {
      vec2 q = p * 1.7;
      float pulse = .5 + .5 * sin(time * 2. + dot(floor(q), vec2(2.4, 3.3)));
      return (1. - smoothstep(.025,.085,abs(length(fract(q) - .5) - .32 * pulse))) * pulse;
    }
    if (pattern == 4) return smoothstep(.96,1.,cos(6. * a)) + .4 * smoothstep(.85,1.,cos(5. * r));
    if (pattern == 5 || pattern == 10) {
      float seam = a * 15. + 1.3 * sin(4. * a) + .7 * sin(r * 3. + 12. * a) + .25 * sin(r * 8. + 5. * a);
      float width = .94 + .045 * sin(a * 9. + r * 3.);
      return smoothstep(width, 1., cos(seam));
    }
    if (pattern == 6) return smoothstep(.32,.99,sin(a * 4. + r * 4. + time * 2.));
    if (pattern == 7) return 1. - smoothstep(.02,.12,abs(r / radius - .58 - .19 * cos(a * 5. + time)));
    if (pattern == 8) return 1. - smoothstep(.012,.08,abs(abs(p.x) - abs(p.y)));
    if (pattern == 9) return 1. - smoothstep(.03,.1,abs((abs(p.y) + .28 * p.x * p.x) / radius - .28));
    return 0.;
  }

  void main() {
    float r = length(p);
    float a = r < .001 ? 0. : atan(p.x, -p.y);
    float d = outside ? radius - r : r - radius;
    float px = max(.008, fwidth(r));
    if (d > .19 + px || edgeDistance(world.xz) > .08) discard;
    float inside = 1. - smoothstep(-px, px, d);
    float line = 1. - smoothstep(.036, .036 + px, abs(d + .036));
    float tick = fract(a / TAU + 1.);
    float inner = 1. - smoothstep(.014,.014 + px, abs(d + .19));
    float decoration = textureAt(r,a);
    float pulse = .5 + .5 * sin(time * 2.6);
    float fill = .09 + .16 * decoration + .14 * exp(-abs(d) * 4.);
    if (style == 5) {
      // The patrol boundary is a quiet broken line. Its interior remains
      // legible under friendly abilities and hostile attack warnings.
      float dotted = smoothstep(-.55, .18, cos(a * 31.));
      line *= .22 + .66 * dotted;
      fill = .034 * exp(-abs(d) * 2.);
    } else if (style == 6) {
      // The barbs always trace the full hit radius. An inset shadow or
      // advancing arc forecasts the mechanism even without colour cues.
      float phase = clamp(elapsed, 0., 1.);
      float tip = abs(fract(tick * 16.) - .5);
      line += .84 * inside * step(-.24, d) * step(tip, .45 + 1.8 * d);
      float swept = pattern == 11 ? max(abs(p.x), abs(p.y)) * 1.4142 : r;
      float advancing = 1. - smoothstep(.0, .08, abs(swept - phase * radius));
      fill = .17 + .24 * phase + .17 * decoration + .45 * advancing;
      if (pattern == 11 && swept < phase * radius) fill += .3;
      if (elapsed >= 1.) fill = .78;
    } else if (style == 0) {
      // Barbs point into the unsafe side, including outside a shrinking arena.
      float tips = abs(fract(tick * max(8.,floor(radius * 4.))) - .5);
      line += .76 * inside * step(-.34,d) * step(tips, .44 + 1.25 * d);
      fill += .09 + .1 * pulse;
      if (elapsed >= 0.) fill += .15 * step(-d, elapsed * radius);
    } else if (style == 1) {
      line += .85 * inner;
    } else if (style == 2) {
      float bars = smoothstep(.15,.85,cos(a * 8. + time * .65));
      line *= .55 + .45 * bars;
      line += inner * (1. - bars);
      fill += step(abs(abs(p.x) - abs(p.y)),.06) * .33;
    } else if (style == 3) {
      line *= smoothstep(-.35,.1,cos(4. * a));
      line += inner * smoothstep(.1,.65,cos(4. * a));
      fill *= .45;
    } else {
      line += inner * smoothstep(-.25, .2, cos(12. * a + time * .8));
    }
    float progress = elapsed < 0. ? 0. : step(tick,elapsed) * inner;
    float stud = length(vec2(min(abs(p.x),abs(p.y)), d));
    line = max(line, 1. - smoothstep(.085,.085 + px,stud));
    vec3 groundColor = tint + (.22 + tint) * decoration;
    if (pattern == 10) {
      // Boards split progressively under the heroes, beneath the barbed rim and countdown.
      float plank = floor(p.y * 2.);
      float seams = abs(fract(p.y * 2.) - .5);
      float wood = 1. - smoothstep(.41,.48,seams);
      float rail = 1. - smoothstep(.055,.10,abs(abs(p.x) - 1.44));
      vec3 boards = vec3(.47,.18,.058) * wood * (.83 + .16 * sin(plank * 2.));
      groundColor = mix(boards + rail * vec3(.28,.12,.05),vec3(1.42,.14,.01),decoration);
      fill = max(fill, .64);
    }
    if (pattern == 5 && elapsed >= 1.) {
      groundColor = mix(vec3(.02,.005,.03),vec3(1.7,.14,.04),decoration);
      fill += .22;
    }
    vec3 color = mix(groundColor, edge, clamp(line,0.,1.)) * (1. + .36 * line);
    color += .82 * progress + .45 * max(0.,line - .65);
    float alpha = clamp(fill * inside + .84 * line + progress, 0., .98);
    gl_FragColor = vec4(color, alpha * mix(clearOf(world), 1., .55 * min(1.,line)));
  }
`;

function field(kind) {
  const family = familyOf.get(kind) ?? 'hazard';
  const atlas = atlasColors[kind];
  const style = patrol(kind) ? 5 : kind === 'atlasTrap' ? 6 : atlas ? 4
    : { hazard: 0, protect: 1, destroy: 2, prey: 3, seek: 4 }[family];
  const uniforms = {
    ...clearing, ...roomMask,
    radius: { value: 1 }, time: { value: 0 }, elapsed: { value: -1 }, outside: { value: false },
    tint: { value: new THREE.Color(atlas ?? ink[kind] ?? rim[family]) }, edge: { value: new THREE.Color(atlas ?? rim[family]) },
    style: { value: style },
    pattern: { value: effect[kind] ?? 0 },
  };
  return new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, depthWrite: false, transparent: true, toneMapped: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
}

/** One quad per marker. Baked faceted models and their materials live for the fight. */
export function createEncounters(game, Actor) {
  const root = new THREE.Group();
  game.root.add(root);
  const quad = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  const solid = solidMaterial();
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const models = new Map();
  const active = new Map();
  const auras = new Map();
  let frame = 0;

  function make(kind, type) {
    const group = new THREE.Group();
    group.name = kind;
    const ring = new THREE.Mesh(quad, field(kind));
    ring.position.y = .026;
    ring.renderOrder = 1;
    group.add(ring);
    const theme = ({ 6: 'web', 55: 'mint', 91: 'lens' })[game.path?.lab?.floorId] ?? 'royal';
    const skin = kind === 'atlasTrap' ? 'trap:' + type : kind === 'atlasCache' ? 'chest'
      : kind === 'atlasMini' ? 'atlasMini:' + theme : kind;
    if (!models.has(skin)) models.set(skin, encounterModel(skin, solid, glow));
    const prop = models.get(skin)?.clone();
    if (prop) group.add(prop);
    root.add(group);
    return { kind, type, group, ring, prop, body: prop?.getObjectByName('body'), floating: prop?.getObjectByName('floating') };
  }
  function retirePreview(marker) {
    if (!marker.actor) return;
    marker.actor.object.removeFromParent();
    marker.actor.dispose();
    marker.actor = null;
  }
  function remove(marker) {
    marker.group.removeFromParent();
    marker.ring?.material.dispose();
    retirePreview(marker);
  }

  function preview(marker, m, now, time) {
    if (marker.claimed) return;
    const { x,z } = m.index == null ? m : patrolPoint(m, now);
    const pos = marker.group.position;
    const dt = clamp(now - (marker.at ?? now), 0, .1);
    marker.at = now;
    if (game.me && Math.hypot(game.me.x - x, game.me.z - z) > 36) {
      marker.group.visible = false;
      if (marker.actor) marker.actor.object.visible = false;
      pos.set(x, 0, z);
      return;
    }
    marker.group.visible = true;
    if (!marker.actor && Actor && m.enemyId) {
      marker.actor = new Actor(m.enemyId, { elite: m.kind === 'atlasMini' || !!m.rare || !!m.elite, scale:m.kind === 'atlasMini' ? MINIBOSS_SCALE : 1 });
      root.add(marker.actor.object);
      pos.set(x, 0, z);
    }
    const dx = x - pos.x, dz = z - pos.z;
    const approach = Math.hypot(dx, dz) > 2 ? 1 : 1 - Math.exp(-dt * 16);
    pos.x += dx * approach;
    pos.z += dz * approach;
    const actor = marker.actor;
    if (actor) {
      actor.object.visible = true;
      actor.object.position.copy(pos);
      if (Math.hypot(dx, dz) > .013) actor.object.rotation.y = Math.atan2(dx, dz);
      actor.running = game.calm ? 0 : Math.min(1, Math.hypot(dx, dz) * 4.4);
      actor.update(dt, time, now);
    }
    if (m.kind === 'atlasCamp') marker.prop.position.y = (actor?.height ?? 1.4) + .44 + .068 * Math.sin(time * 2.1);
  }

  // The same actors go from walking their route to reacting to a hit.
  function showRare(key, m, now, time) {
    const atlas = game.path?.lab?.atlas;
    const unit = m.target != null ? game.units.get(m.target) : null;
    if (unit ? unit.gone || unit.down : m.active || !atlas?.lanes?.[m.lane]) return;
    const point = unit ?? packPoint(atlas, m.lane, 0, now);
    if (game.me && Math.hypot(game.me.x - point.x, game.me.z - point.z) > 32) return;
    let aura = auras.get(key);
    if (!aura) {
      aura = rareAura(root, m.traits, ENEMIES[m.enemyId].radius);
      auras.set(key, aura);
    }
    aura.frame = frame;
    aura.update(point, time, unit?.view?.berserk);
  }

  function roaming(key, pack, now, time) {
    const camp = pack.kind === 'atlasCamp';
    if (pack.active || (!camp && !game.path?.lab?.atlas?.lanes?.[pack.lane])) return;
    if (game.me && Math.hypot(game.me.x - pack.x, game.me.z - pack.z) > 32) return;
    // The camp leader already has its own marker.
    for (let i = camp ? 1 : 0; i < (camp ? pack.members?.length : pack.count); i++) {
      const id = key + ':' + i;
      let marker = active.get(id);
      if (!marker) {
        marker = { group:new THREE.Group() };
        active.set(id, marker);
      }
      marker.frame = frame;
      const point = camp ? patrolPoint(pack, now, i) : packPoint(game.path.lab.atlas, pack.lane, i, now);
      const enemyId = camp ? pack.members[i] : i % 2 ? pack.other : pack.enemyId;
      preview(marker, { ...point, enemyId, rare:pack.rare && !i }, now, time);
    }
  }

  function chief(marker, m, target, time) {
    // Once alerted, the real fighter replaces the scout. Never show an
    // aggro perimeter or a second body around a fighting or fallen chief.
    marker.ring.visible = !m.active;
    if (m.active) {
      retirePreview(marker);
      marker.group.visible = !!target && !target.gone && !target.down;
      if (!marker.group.visible) return;
      marker.group.position.set(target.x, 0, target.z);
    }
    const actor = m.active ? target.actor : marker.actor;
    const radius = clamp((actor?.radius ?? .55) + .45, .88, 1.45);
    const urgent = m.hp != null && m.hp <= 50;
    marker.body.scale.set(radius, 1, radius);
    marker.body.rotation.y = time * (urgent ? .89 : .31);
    const y = (actor?.height ?? 1.3) + (actor?.object?.position?.y ?? 0);
    marker.floating.position.set(0, y + (m.active ? .034 : .23) + .057 * Math.sin(time * (urgent ? 4 : 2)), .38);
    marker.floating.scale.set(radius, 1, 1);
  }

  return {
    claim(key) {
      const marker = active.get(key);
      if (!marker) return;
      const actor = marker.actor;
      marker.actor = null;
      marker.claimed = true;
      return actor;
    },
    // Touch and keyboard aim can see the same patrols as mouse players.
    aim(x, z, best, reach = 24) {
      let range = best ? Math.hypot(x-best.x,z-best.z) - best.radius : Infinity;
      for (const { actor, kind } of active.values()) {
        if (!actor?.object.visible || kind === 'atlasMini') continue;
        const point = actor.object.position;
        const radius = ENEMIES[actor.kind].radius;
        const dx = point.x - x, dz = point.z - z, d = Math.hypot(dx,dz);
        if (d > reach + radius || d - radius >= range || (d > .01 && game.ground.edge(x,z,dx/d,dz/d,0) < d)) continue;
        range = d - radius;
        best = {x:point.x,z:point.z,radius,yaw:actor.object.rotation.y};
      }
      return best;
    },
    update(view, now) {
      frame++;
      const time = game.calm ? 0 : now;
      for (let i = 0; i < (view?.length ?? 0); i++) {
        for (const m of view[i]?.markers ?? []) {
          const key = view[i].atlas ? m.id : i + ':' + m.id;
          const kind = m.kind;
          if (m.traits) showRare(key, m, now, time);
          if (kind === 'atlasPack') {
            roaming(key, m, now, time);
            continue;
          }
          if (atlasColors[kind] && (m.done || kind === 'atlasCamp' && m.active)) continue;
          if (kind === 'atlasCamp') roaming(key, m, now, time);
          let marker = active.get(key);
          if (marker?.kind !== kind || marker.type !== m.type) {
            if (marker) remove(marker);
            marker = make(kind, m.type);
            active.set(key, marker);
          }
          marker.frame = frame;
          const { group, ring, prop, floating } = marker;
          const u = ring.material.uniforms;
          // Follow rendered units until the server clears target to lock the strike location.
          const target = m.target != null ? game.units.get(m.target) : null;
          const x = target?.x ?? m.x, z = target?.z ?? m.z;
          if (patrol(kind) && !m.active) preview(marker, m, now, time);
          else group.position.set(x, 0, z);
          u.time.value = time;
          u.radius.value = m.r;
          u.outside.value = !!m.outer;
          const progress = m.fill ?? (m.until > m.start ? (now - m.start) / (m.until - m.start) : null);
          u.elapsed.value = progress == null ? -1 : clamp(progress, 0, 1);
          const reach = m.outer ? game.ground.reach + Math.hypot(x - game.ground.x, z - game.ground.z) : m.r;
          ring.scale.setScalar(reach + .3);
          if (kind === 'atlasMini') {
            chief(marker, m, target, time);
            continue;
          }
          if (kind === 'atlasTrap') {
            const fill = m.hot ? 1 : clamp(m.fill ?? 0, 0, .999);
            prop.rotation.y = m.yaw ?? 0;
            prop.scale.set(m.r, 1, m.r);
            // The first few ticks of cooldown are the impact itself.
            ring.visible = fill > 0;
            u.elapsed.value = fill;
            u.pattern.value = trapPattern[m.type] ?? 8;
            u.tint.value.set(m.hot ? '#ff542d' : m.type === 'press' ? '#350e25' : '#e64328');
            floating.visible = !!m.hot || !m.cool;
            if (m.type === 'press') floating.position.y = m.hot ? -.08 : fill * .94;
            else {
              floating.scale.y = m.hot ? 1.32 : .055 + fill * .29;
              if (m.type === 'eclipse' || m.type === 'tide') floating.rotation.y = fill * 2.1;
            }
            continue;
          }
          if (prop && m.id === 'nook' && kind !== 'tracks') prop.position.set(1.2, 0, -.15);
          if (kind === 'shell' && prop && !game.calm) {
            // The warning stays at the server's impact point. Only the shell flies.
            const gun = view[i].markers.find(other => other.kind === 'cannon');
            if (gun) {
              const left = 1 - u.elapsed.value;
              prop.position.set((gun.x - x) * left, 1.48 * left + 13 * left * (1 - left), (gun.z - z) * left);
            }
          }
          if (floating) {
            floating.position.y = (m.kind === 'platform' ? .14 : .064) * Math.sin(time * 2.6);
            if (m.kind === 'crystal') floating.rotation.y = time * .83;
            if (m.kind === 'platform') {
              floating.scale.set(m.r / 3.2, 1, m.r / 3.2);
              floating.rotation.y = time * .19;
            }
            if (m.kind === 'flame' || m.kind === 'torch') floating.scale.y = 1 + .057 * Math.sin(time * 7.4);
          }
        }
      }
      for (const [key, marker] of active) if (marker.frame !== frame) {
        remove(marker);
        active.delete(key);
      }
      for (const [key, aura] of auras) if (aura.frame !== frame) {
        aura.dispose();
        auras.delete(key);
      }
    },
    dispose() {
      root.removeFromParent();
      for (const marker of active.values()) remove(marker);
      active.clear();
      for (const aura of auras.values()) aura.dispose();
      auras.clear();
      for (const model of models.values()) model?.traverse(o => o.geometry?.dispose());
      models.clear();
      quad.dispose();
      solid.dispose();
      glow.dispose();
    },
  };
}
