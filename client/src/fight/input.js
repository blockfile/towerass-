/**
 * Keyboard, mouse and touch, turned into held state and presses.
 *   move   [x, z] of length 0..1 in screen directions     attack, sprint: held
 *   aim    { x, y } in canvas pixels, or null to aim at the nearest enemy
 *   order  which key each skill of the fight lies on, see keyOrder in keys.js
 *   press(what, timeStamp) is called for dodge, parry, skill1..8 as the fight counts them, and draughts
 */
import { ITEM_KEYS } from '@ascension/shared';
import { SLOT_KEYS } from '../lib/format.js';
import { rotateMove } from './trailCamera.js';
import { keyOrder, POTION_KEYS } from './keys.js';

const KEYS = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  Tab: 'sprint', Space: 'dodge', ShiftLeft: 'dodge', ShiftRight: 'dodge', KeyF: 'parry', KeyK: 'parry', KeyJ: 'attack',
  ...Object.fromEntries(SLOT_KEYS.map((key, i) => [(/^[0-9]$/.test(key) ? 'Digit' : 'Key') + key, 'skill' + (i + 1)])),
  ...Object.fromEntries(ITEM_KEYS.map((key, i) => ['Digit' + key, 'item' + i])),
  ...Object.fromEntries(Object.entries(POTION_KEYS).map(([id, key]) => ['Key' + key, id])),
  KeyB: 'camera',
};
const DIRECTIONS = ['up', 'down', 'left', 'right'];
const HELD = new Set([...DIRECTIONS, 'attack', 'sprint']);

export class Input {
  constructor(el, press, travelling, view) {
    this.view = view;
    this.travelling = travelling;
    this.el = el;
    this.press = press;
    this.held = new Set();
    this.stick = [0, 0];
    this.aim = null;
    this.touch = false;
    this.order = keyOrder([]);
    this.off = new AbortController();
    const o = { signal: this.off.signal };
    window.addEventListener('keydown', (e) => this.key(e, true), o);
    window.addEventListener('keyup', (e) => this.key(e, false), o);
    window.addEventListener('blur', () => this.clear(), o);
    document.addEventListener('focusin', e => {
      if (e.target.closest?.('[data-party-chat]')) this.clear();
    }, o);
    document.addEventListener('visibilitychange', () => document.hidden && this.clear(), o);
    // The keys lie over the arena and take the mouse only to say what they do. A click on one is meant for the arena.
    const root = el.closest('.fight');
    const onArena = (e) => !e.target.closest('[data-support]') && (el.contains(e.target) || e.target.closest('div.skill, [data-inspect]'));
    root.addEventListener('contextmenu', (e) => onArena(e) && e.preventDefault(), o);
    root.addEventListener('pointerdown', e => {
      const orbit = e.pointerType === 'touch' ? e.target.matches('.pad') || el.contains(e.target)
        : onArena(e) && (e.button === 1 || e.button === 0 && e.altKey);
      if (!view || !orbit || this.drag) return;
      e.preventDefault();
      e.target.setPointerCapture(e.pointerId);
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.aim = null;
    }, o);
    root.addEventListener('pointermove', e => {
      const d = this.drag;
      if (d && e.pointerId === d.id) {
        view.turn(e.clientX - d.x, e.clientY - d.y, el.clientWidth);
        d.x = e.clientX;
        d.y = e.clientY;
      } else if (onArena(e)) this.point(e);
    }, o);
    const stop = e => { if (e.pointerId === this.drag?.id) this.drag = null; };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) root.addEventListener(name, stop, o);
    root.addEventListener('wheel', e => {
      if (view?.close && onArena(e) && !e.ctrlKey) {
        e.preventDefault();
        view.scroll(e.deltaY * (e.deltaMode ? 16 : 1));
      }
    }, { ...o, passive: false });
    window.addEventListener('pointerdown', (e) => (this.pointer = e.pointerType), { ...o, capture: true });
    // Mouse events, not pointer events: a second button pressed while the first is held fires no pointerdown, and
    // parrying in the middle of an attack must always register.
    root.addEventListener('mousedown', (e) => {
      if (this.pointer === 'touch' || !onArena(e)) return;
      e.preventDefault();
      document.activeElement?.blur?.();
      if (e.button === 0 && !e.altKey) {
        this.point(e);
        this.held.add('attack');
        // A short click may start and finish between render frames.
        this.press('attack', e.timeStamp);
      }
      if (e.button === 2) this.press('parry', e.timeStamp);
    }, o);
    window.addEventListener('mouseup', (e) => e.button === 0 && this.held.delete('attack'), o);
  }
  point(e) {
    if (e.pointerType === 'touch') return;
    this.touch = false;
    const r = this.el.getBoundingClientRect();
    this.aim = { x: e.clientX - r.left, y: e.clientY - r.top };
  }
  key(e, down) {
    const travel = this.travelling?.();
    const key = e.code === 'Space' && travel ? 'jump' : KEYS[e.code];
    const what = key?.startsWith('skill') ? 'skill' + (this.order.indexOf(Number(key.slice(5)) - 1) + 1) : key;
    if (!down && e.code === 'Space') this.held.delete('dodge');
    if (what === 'sprint' && down && (!travel || e.shiftKey)) return;
    // Typing in a field, using a dialog or pressing a browser shortcut is not playing.
    if (!what || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.closest?.('input, textarea, select')) {
      if (!down && what) this.held.delete(what);
      return;
    }
    if (e.target.closest?.('[data-support] button') && e.code === 'Space') return;
    if (e.target.closest?.('button, a') && (e.code === 'Space' || e.code === 'Enter')) e.target.blur();
    e.preventDefault();
    if (what === 'camera') {
      if (down && !e.repeat) this.view?.switchView();
      return;
    }
    if (what === 'dodge' || what.startsWith('skill')) {
      if (!down) this.held.delete(what);
      else if (!e.repeat) this.held.add(what);
    }
    if (down && e.repeat && DIRECTIONS.includes(what)) return;
    if (what === 'attack' && down && !e.repeat) this.press(what, e.timeStamp);
    if (HELD.has(what)) return void (down ? this.held.add(what) : this.held.delete(what));
    if (down && !e.repeat) this.press(what, e.timeStamp);
  }
  /** From the on-screen controls. */
  hold(what, value) {
    this.touch = true;
    this.aim = null;
    if (value) this.held.add(what);
    else this.held.delete(what);
  }
  tap(what, timeStamp) {
    this.touch = true;
    this.aim = null;
    this.press(what, timeStamp);
  }
  steer(x, z, sprint = false) {
    this.hold('stickSprint', sprint);
    this.stick = [x, z];
  }
  // A route click takes over from movement already held. A fresh press
  // or a new joystick gesture still gives manual control back immediately.
  releaseMovement() {
    this.held.delete('stickSprint');
    for (const key of DIRECTIONS) this.held.delete(key);
    this.stick = [0, 0];
  }
  get move() {
    const h = this.held;
    let x = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0) + this.stick[0];
    let z = (h.has('down') ? 1 : 0) - (h.has('up') ? 1 : 0) + this.stick[1];
    const d = Math.hypot(x, z);
    if (d > 1) [x, z] = [x / d, z / d];
    return rotateMove(x, z, this.view?.yaw);
  }
  clear() {
    this.drag = null;
    this.held.clear();
    this.stick = [0, 0];
  }
  close() {
    this.off.abort();
  }
}
