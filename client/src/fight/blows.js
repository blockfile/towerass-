import { COMBOS, ELEMENTS } from '@ascension/shared';

/** A critical roll is independent of how the element met the enemy. */
export function blowStyle({ e, c, up, a, low, crit, echo, rate = 100 }) {
  return {
    tone: low || rate < 100 ? 'low' : up || a || rate > 100 ? 'strong' : 'damage',
    color: low ? '' : ELEMENTS[e ?? COMBOS[c]?.with]?.color,
    tag: echo ? 'Echo' : crit ? 'CRIT' : null,
  };
}

/**
 * Put successive numbers beside the target, leaving the middle for its tell and
 * the combo name. Use the live floats' anchors, so even simultaneous hits on
 * neighbouring enemies can spread out without measuring animated DOM nodes.
 */
export function placeBlow({ x, y }, { width, height }, occupied, boss = false, top = 0) {
  const compact = Math.min(width, height) < 640;
  const space = compact ? 84 : 112;
  const gap = boss ? space + 12 : space * 0.5;
  const side = x > width / 2 ? -1 : 1;
  const base = Math.max(top + 66, y + (boss ? 24 : 8));
  const step = compact ? 56 : 66;
  const potions = width < height ? height - 260 : Infinity;
  let first;
  for (const row of [0, 1, -1, 2]) {
    const cy = base + row * step;
    if (cy < top + 60 || cy > height - 20) continue;
    const offsets = [gap, -gap, gap + space, -gap - space];
    // On a small phone, a third row would overlap the potions. Use the
    // middle below the first row once both sides are full.
    if (row > 0 && cy + step > potions) offsets.push(0);
    for (const dx of offsets) {
      const cx = x + side * dx;
      if (cy > potions && cx > width - 132) continue;
      if (cx < space / 2 || cx > width - space / 2) continue;
      const spot = { x: cx, y: cy };
      first ??= spot;
      if (!occupied.some((p) => Math.abs(cx - p.x) < space - 6 && Math.abs(cy - p.y) < step - 4)) return spot;
    }
  }
  // In a crowded fight, stay by the correct target.
  return first ?? { x, y };
}
