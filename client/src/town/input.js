/**
 * Keyboard, mouse and touch in the town.
 *   move          [x, z] of length 0..1 in screen directions, from the keys and the on-screen stick (steer)
 *   on.use()      E
 *   on.click(p)   a short press that did not move, p = { x, y } in canvas pixels
 *   on.turn(dx, dy), on.zoom(factor)   dragging, wheel and pinch
 *   on.wake()     any key or press at all; returning true keeps a click from meaning anything else
 *   pointer       where the mouse is, or null (touch has no hover)
 */
const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyE: 'use', Space: 'jump', Tab: 'sprint' };
/** Pixels a finger or mouse may slip before a click becomes a drag. */
const SLIP = 7;

export class TownInput {
  constructor(el, on) {
    this.el = el;
    this.on = on;
    this.held = new Set();
    this.stick = [0, 0];
    this.pointer = null;
    /** pointerId -> { x, y, sx, sy, at, button, moved, spent } */
    this.presses = new Map();
    this.off = new AbortController();
    const o = { signal: this.off.signal };
    window.addEventListener('keydown', (e) => this.key(e, true), o);
    window.addEventListener('keyup', (e) => this.key(e, false), o);
    window.addEventListener('blur', () => this.clear(), o);
    document.addEventListener('visibilitychange', () => document.hidden && this.clear(), o);
    el.addEventListener('contextmenu', (e) => e.preventDefault(), o);
    el.addEventListener('pointerdown', (e) => this.down(e), o);
    el.addEventListener('pointermove', (e) => this.moveTo(e), o);
    el.addEventListener('pointerup', (e) => this.up(e), o);
    el.addEventListener('pointercancel', (e) => this.presses.delete(e.pointerId), o);
    el.addEventListener('pointerleave', () => (this.pointer = null), o);
    el.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.on.wake();
      this.on.zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * 0.0014));
    }, { ...o, passive: false });
    this.before = { touch: el.style.touchAction, cursor: el.style.cursor };
    el.style.touchAction = 'none';
  }

  key(e, down) {
    const what = KEYS[e.code];
    // Typing in a field, using a dialog or pressing a browser shortcut is not walking.
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select')) {
      if (!down && what) this.held.delete(what);
      return;
    }
    if (down && (what === 'jump' || what === 'sprint') && (e.shiftKey || e.target.closest?.('button, a, [contenteditable]'))) return;
    const waking = down && !e.repeat && this.on.wake();
    if (!what) return;
    e.preventDefault();
    if (what === 'jump') {
      if (down && !waking && !e.repeat) this.on.jump();
    } else if (what === 'use') {
      if (down && !e.repeat) this.on.use();
    } else if (down) this.held.add(what);
    else this.held.delete(what);
  }

  spot(e) {
    const r = this.el.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  down(e) {
    document.activeElement?.blur?.();
    const spent = this.on.wake() === true;
    const p = this.spot(e);
    this.presses.set(e.pointerId, { ...p, sx: p.x, sy: p.y, at: e.timeStamp, button: e.button, moved: false, spent });
    this.el.setPointerCapture?.(e.pointerId);
    this.pinch = null;
    // Two fingers never mean "walk there".
    if (this.presses.size > 1) for (const press of this.presses.values()) press.moved = true;
  }
  moveTo(e) {
    const p = this.spot(e);
    if (e.pointerType !== 'touch') this.pointer = p;
    const press = this.presses.get(e.pointerId);
    if (!press) return;
    const [dx, dy] = [p.x - press.x, p.y - press.y];
    Object.assign(press, p);
    if (!press.moved && Math.hypot(p.x - press.sx, p.y - press.sy) < SLIP) return;
    press.moved = true;
    if (this.presses.size === 1) {
      const k = e.pointerType === 'touch' ? 1.5 : 1;
      this.on.turn(dx * k, dy * k);
      return;
    }
    const [a, b] = this.presses.values();
    const wide = Math.hypot(a.x - b.x, a.y - b.y);
    if (this.pinch) this.on.zoom(this.pinch / Math.max(20, wide));
    this.pinch = wide;
  }
  up(e) {
    const press = this.presses.get(e.pointerId);
    this.presses.delete(e.pointerId);
    this.pinch = null;
    if (!press || press.moved || press.spent || press.button !== 0 || e.timeStamp - press.at > 600) return;
    this.on.click({ x: press.x, y: press.y });
  }
  get dragging() {
    for (const p of this.presses.values()) if (p.moved) return true;
    return false;
  }

  /** From the on-screen stick. */
  steer(x, z, sprint = false) {
    if (!this.stick[0] && !this.stick[1] && (x || z)) this.on.wake();
    if (sprint) this.held.add('stickSprint');
    else this.held.delete('stickSprint');
    this.stick = [x, z];
  }
  get move() {
    const h = this.held;
    let x = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0) + this.stick[0];
    let z = (h.has('down') ? 1 : 0) - (h.has('up') ? 1 : 0) + this.stick[1];
    const d = Math.hypot(x, z);
    if (d > 1) [x, z] = [x / d, z / d];
    return [x, z];
  }
  clear() {
    this.held.clear();
    this.presses.clear();
    this.stick = [0, 0];
  }
  close() {
    this.off.abort();
    this.el.style.touchAction = this.before.touch;
    this.el.style.cursor = this.before.cursor;
  }
}
