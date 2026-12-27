import { clamp, lerp, smoothstep } from '../three/kit.js';
import { STAIR, stairLane, stairPosition } from '../three/stair.js';

/** Keep the authoritative positions at the gate. Only the actors and camera travel outside the walkable ground. */
function startClimb(game) {
  const { lab: { stair }, gate } = game.path;
  const veil = document.createElement('div');
  veil.className = 'stair-veil';
  game.layer.append(veil);
  game.layer.classList.add('is-climbing');
  game.footing.visible = false;
  const lanes = gate.list.map(([id], i) => {
    const u = game.units.get(id);
    if (!u) return null;
    const { lane, row } = stairLane(i, gate.list.length);
    const { x, z, yaw } = u;
    // A late party member still in a different room joins the group at the entrance to the final hall.
    const late = Math.hypot(x - stair.ax, z - stair.az) > stair.r + 0.5;
    const from = late ? { x: stair.ax + lane, z: stair.az + 3 } : { x, z };
    return { id, from, lane, row, yaw, late };
  }).filter(Boolean);
  return { veil, lanes, late: lanes.some((h) => h.id === game.me.id && h.late) };
}

export function climb(game, now) {
  const w = game.path;
  const { gate, lab: { stair } } = w;
  const scene = w.climb ??= startClimb(game);
  const t = scene.t = clamp((now - gate.climb) / (gate.at - gate.climb), 0, 1);
  scene.veil.style.opacity = Math.max(scene.late ? 1 - smoothstep(t, 0, 0.12) : 0, smoothstep(t, 0.83, 0.985));
  for (const { id, from, lane, row, yaw } of scene.lanes) {
    const u = game.units.get(id);
    if (!u) continue;
    const { x, y, z } = stairPosition(stair, from, lane, t, row);
    const heading = Math.atan2(stair.ax + lane - from.x, stair.az - stair.r - from.z);
    const face = lerp(heading < 0 ? heading + Math.PI * 2 : heading, Math.PI, smoothstep(t, 0.3, 0.46));
    u.actor.object.position.set(x, y, z);
    u.actor.object.rotation.y = yaw + Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)) * smoothstep(t, 0, 0.1);
    u.actor.running = t < 1 ? 1 : 0;
  }
  game.reticle.visible = false;
}

export function frameClimb(game) {
  const { camera, path: { climb: { t, late }, lab: { stair } } } = game;
  const { x, z } = game.me.u.actor.object.position;
  const foot = stair.az - stair.r;
  if (game.calm) {
    // A single wide shot keeps the full climb in view with no tracking or zoom.
    camera.position.set(stair.ax, 20, foot + 16.7);
    camera.lookAt(stair.ax, 1, foot + 1.8);
  } else {
    // Track the slope, smoothing out individual footfalls.
    const y = clamp((foot - z) / STAIR.run + 0.5, 0, STAIR.n) * STAIR.rise;
    const startX = camera.position.x;
    const join = late ? 1 : smoothstep(t, 0, 0.53);
    const back = clamp(0.84 / camera.aspect, 1, 1.7);
    const center = lerp(x, stair.ax, 0.65);
    const swivel = Math.sin(Math.PI * t) * 1.6;
    camera.position.x = lerp(camera.position.x, center + swivel, join);
    camera.position.y = lerp(camera.position.y, y + 5.2 * back, join);
    camera.position.z = lerp(camera.position.z, z + 7.5 * back, join);
    camera.lookAt(lerp(startX, center, join), lerp(0.4, y + 1.5, join), lerp(game.focus.z, z - 1.25, join));
  }
  camera.updateMatrixWorld();
}

export function finishClimb(game, reveal) {
  const { veil } = game.path.climb;
  game.layer.classList.remove('is-climbing');
  game.footing.visible = true;
  for (const u of game.heroes()) {
    u.actor.object.position.y = 0;
    u.actor.running = 0;
  }
  if (!reveal) return veil.remove();
  // Interpolating old labyrinth coordinates with the first arena snapshot would sweep allies across the screen.
  game.frames.splice(0, game.frames.length - 1);
  veil.style.opacity = 1;
  veil.animate({ opacity: [1, 0] }, { duration: game.calm ? 140 : 320, easing: 'ease-out' }).onfinish = () => veil.remove();
}
