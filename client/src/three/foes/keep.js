import { creature } from './kit.js';
/** For floors that keep one of the first bodies: monsters/ and humanoid.js, in the size and dress of their one owner. */
import { buildGatekeeper, buildHero, buildHollow, buildPriest } from '../humanoid.js';

/** `colors` is [main, dark, accent, glow] and replaces the body's own; `adorn` lists ADORNMENTS from monsters/common.js. */
export const keep = (build, { size = 1, colors, adorn = [] } = {}) => (decorate) => {
  const palette = colors && { main: colors[0], dark: colors[1], accent: colors[2], glow: colors[3] };
  const body = build({ palette, adorn });
  if (palette && body.throws) Object.assign(body.throws, { tint: palette.glow, spark: palette.glow });
  // The four original multipiece bodies lack a shared skeleton. Give
  // their ornaments one independent rig, driven by the same pose clock.
  if (typeof decorate === 'function') {
    const trim = creature(rig => decorate(rig, body.height, size), { light:1.45 })();
    body.object.add(trim.object);
    body.materials.push(...trim.materials);
    const hook = body.humanoid ? 'tick' : 'animate';
    const original = body[hook];
    body[hook] = p => {
      original?.call(body,p);
      trim.animate({ guard:0, walk:0, stride:0, past:0, ...p });
    };
  }
  return { ...body, size: size * (body.size ?? 1) };
};

const worn = { rarity: 'epic', enhance: 10, region: 'unknown' };
const GEAR = { weapon: worn, armor: worn, helmet: worn, gloves: worn, boots: worn };
/** Bodies with the joints and movements of a hero. */
export const hero = (classId) => (style) => ({ humanoid: true, ...buildHero(classId, GEAR, style) });
export const hollow = (style) => ({ humanoid: true, ...buildHollow(style) });
export const gatekeeper = (style) => ({ humanoid: true, size: 1.2, ...buildGatekeeper(style) });
export const priest = (style) => ({ humanoid: true, size: 1.2, ...buildPriest(style) });
