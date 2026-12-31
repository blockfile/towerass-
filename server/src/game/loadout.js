import {
  EQUIPMENT_SWAP, QUIVER_SWAP, ITEM_TEMPLATES, POTION_IDS, SIGNS, arrowStock, boundOn, cardValues,
  cleanKeys, cleanSlots, grantedByUsher, huntBonuses, modsOf, withBoon,
} from '@ascension/shared';
import { bindings } from './bound.js';

export function initLoadout(h, source) {
  h.entry = { stats: h.stats, look: h.look, gear: source.gear ?? [] };
  h.itemKeys = source.itemKeys ?? [];
  // Keep the same eight positions across swaps, including when reconnecting.
  const hasUsher = h.cards?.usher || h.itemKeys.some(k => !k?.missing && k?.stats?.cards?.usher);
  h.grantedSkill = grantedByUsher(h.skills, hasUsher);
  h.keys = cleanKeys(h.classId, h.skills, source.slots, h.grantedSkill);
  h.slots = cleanSlots(h.classId, h.skills, source.slots, h.grantedSkill);
  if (h.grantedSkill && h.slots.includes(h.grantedSkill)) h.skills = { ...h.skills, [h.grantedSkill]: 1 };
  h.activeSet = null;
  h.gearReady = h.quiverReady = 0;
  h.arrows = arrowStock(source.arrows);
  h.arrowsUsed = {};
  h.quiver = h.arrows[source.quiver] ? source.quiver : null;
  h.partial = {};
}

export function barView(h) {
  return {
    keys: h.itemKeys.map(k => k?.ids ? {
      name: k.name, missing: k.missing, gear: k.gear?.map(({ templateId, rarity }) => ({ templateId, rarity })),
    } : k),
    active: h.activeSet, gearReady: h.gearReady, quiverReady: h.quiverReady,
    arrows: { ...h.arrows }, quiver: h.quiver, imprint: h.weapon?.imprint ?? null,
  };
}

// Charge at release. A partially supplied volley finishes with ordinary arrows.
export function spendArrows(room, h, requested) {
  const element = h.quiver;
  if (h.classId !== 'archer' || !element || !requested) return 0;
  const n = Math.min(requested, h.arrows[element]);
  h.arrowsUsed[element] = (h.arrowsUsed[element] ?? 0) + n;
  h.arrows[element] -= n;
  if (!h.arrows[element]) h.quiver = null;
  room.emit('quiver', { id: h.id, element, left: h.arrows[element], selected: h.quiver, ready: h.quiverReady });
  return n;
}

// A partially drunk bottle stays open while the Small Sips item is off.
function changeDraughts(h, next) {
  const before = h.bound.draught?.sips ?? 1;
  const after = next.draught?.sips ?? 1;
  if (before === after) return;
  for (const id of POTION_IDS) {
    if (before > 1) h.partial[id] = h.potions[id] % before;
    h.potions[id] = Math.floor(h.potions[id] / before) * after + (after > 1 ? h.partial[id] ?? 0 : 0);
  }
}

export function useItem(room, h, m) {
  if (h.down || !h.online || room.shut) return;
  const key = m.t === 'quiver' ? m.element : h.itemKeys[m.index];
  const deny = message => room.emit('itemBlocked', { id: h.id, message });
  if (h.casting) return deny('Finish casting first');
  if (m.t === 'quiver' || typeof key === 'string') {
    if (h.classId !== 'archer' || room.now < h.quiverReady) return;
    const element = m.t === 'item' && h.quiver === key ? null : key;
    if (element && !h.arrows[element]) return deny('Out of arrows');
    if (element === h.quiver) return;
    h.quiver = element;
    h.quiverReady = room.now + QUIVER_SWAP;
    room.emit('quiver', { id: h.id, selected: element, ready: h.quiverReady });
    return;
  }
  if (!key || key.missing || !key.gear) return deny('Set unavailable');
  if (room.now < h.gearReady) return;
  if (room.now < h.busyUntil || room.now < h.glideUntil || room.now < h.parryUntil ||
      room.shots.some(s => s.h === h) || room.effects.some(e => e.h === h)) {
    return deny('Finish the current attack first');
  }
  h.activeSet = h.activeSet === m.index ? null : m.index;
  const { stats, gear, look } = h.activeSet == null ? h.entry : key;
  const bound = bindings(boundOn(gear));
  changeDraughts(h, bound);
  h.bound = bound;
  h.decoy = null;
  h.weapon = gear.find(i => ITEM_TEMPLATES[i.templateId]?.slot === 'weapon');
  h.look = look;
  h.mods = modsOf(h.skills, gear);
  const cards = stats.cards ?? cardValues(gear);
  h.cards = Object.keys(cards).length ? cards : null;
  h.hunt = h.cards ? huntBonuses(cards) : null;
  // Proc clocks, dodge charges, paid casts and all skill cooldowns belong to the hero.
  h.cardState.strong = !!cards.maybeTree && h.hp > h.stats.hp / 2;
  h.unbuffed = stats;
  for (const id of room.finds ?? []) if (SIGNS[id]) h.unbuffed = withBoon(h.unbuffed, id, room.share);
  room.refreshStats(h);
  h.gearReady = room.now + EQUIPMENT_SWAP;
  room.emit('equipment', {
    id: h.id, look, bound, mods: h.mods, potions: { ...h.potions }, baseAttrs: (h.unbuffed ?? h.stats).attrs,
    active: h.activeSet, ready: h.gearReady, imprint: h.weapon?.imprint ?? null,
  });
}
