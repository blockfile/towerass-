/**
 * Names, speech bubbles and map marks: HTML over the scene, so that text stays sharp and wraps by itself.
 * Sizes are read once per text and everything else is transform and opacity, so moving a crowd of tags needs no layout.
 * Where tags would cover each other the nearest one wins; the rest fade until there is room.
 */
import * as THREE from 'three';
import { clamp } from '../three/kit.js';
import { firstWall } from './sight.js';
import { CHAT_PREVIEW_MS } from '../lib/chatPreview.js';
import './labels.css';

const PARTY = '<svg viewBox="0 0 24 24"><path d="M8.5 2l3.4 2.2v4.1l-1.7 2.4 5 2.5v8.3H1.8v-8.3l5-2.5-1.7-2.4V4.2z"/><path d="M16 4l3 2v3.4l-1.4 1.9 4.9 2.2v8h-5.6v-9.2l-3-1.6V6z" opacity=".75"/></svg>';
/** Fully readable up to `near`, a little fainter towards `far`, and not there beyond it: a name is legible or absent. */
const REACH = { hero: { near: 20, far: 42 }, folk: { near: 16, far: 30 }, me: { near: 99, far: 100 }, place: { near: 34, far: 62 } };
const FAINTEST = 0.7;
/** The one place that is marked can be seen from the far end of town. */
const MARKED = { near: 34, far: 140 };
/** Most names of heroes at once. In a crowd the nearest are the ones that matter. */
const NAMES = 14;
/** How often the slower questions are asked: who covers whom, who stands behind a wall. */
const SORT = 0.12;
const V = new THREE.Vector3();

const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};
const touching = (a, b, pad) => Math.abs(a.x - b.x) * 2 < a.w + b.w + pad && a.y - a.h < b.y + pad / 2 && b.y - b.h < a.y + pad / 2;
/** The room a tag takes with everything its hero is saying. */
const whole = (t) => ({ x: t.x, y: t.y, w: t.wide, h: t.high });

export class Labels {
  constructor(layer) {
    this.layer = layer;
    this.box = make('div', 'town-names');
    layer.append(this.box);
    this.tags = new Set();
    this.corners = [];
    this.sortAt = 0;
    // Widths change once the real typeface has arrived.
    document.fonts?.ready.then(() => {
      for (const t of this.tags) t.w = 0;
    });
  }

  /** kind: hero | folk | me | place. `owner` comes back from hit(). */
  add(kind, owner, { name, sub = '', party = false }) {
    const el = make('div', `town-tag is-${kind} is-off`);
    const t = { kind, owner, el, says: make('div', 'town-says'), label: make('span', 'town-name'), small: make('small'), lines: [], at: new THREE.Vector3(), x: 0, y: 0, w: 0, h: 0, wide: 0, high: 0, px: NaN, py: NaN, shown: false, clear: true, room: true, aloud: true, alpha: '', z: 0, d: 0, lit: false, far: false };
    el.append(t.says, t.label, t.small, make('i', 'town-dot'));
    this.set(t, { name, sub, party });
    this.box.append(el);
    this.tags.add(t);
    return t;
  }
  /** `count` is news waiting behind a door. */
  set(t, { name, sub, party, count = 0 }) {
    t.label.textContent = name;
    if (t.kind === 'place') {
      const art = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const sign = document.createElementNS(art.namespaceURI, 'use');
      sign.setAttribute('href', '#ll-' + t.owner.place);
      art.setAttribute('viewBox', '0 0 48 48');
      art.append(sign);
      t.label.prepend(art);
    }
    if (count) t.label.append(make('b', 'town-count', count));
    if (party) t.label.insertAdjacentHTML('afterbegin', PARTY);
    t.small.textContent = sub;
    t.el.classList.toggle('is-party', !!party);
    t.w = 0;
  }
  remove(t) {
    this.tags.delete(t);
    t.el.remove();
  }
  /** Keep signs clear of the HUD and a small flame over the suggested destination. */
  mark(placeId, corners) {
    this.corners = corners;
    this.flame ??= make('i', 'town-flame');
    this.marked = [...this.tags].find((t) => t.kind === 'place' && t.owner.place === placeId);
    if (this.marked) this.marked.label.before(this.flame);
    else this.flame.remove();
    for (const t of this.tags) if (t.kind === 'place') t.w = 0;
    this.sortAt = 0;
  }
  reach(t) {
    return t === this.marked ? MARKED : REACH[t.kind];
  }
  light(t, on) {
    if (!t || t.lit === on) return;
    t.lit = on;
    t.el.classList.toggle('is-lit', on);
    this.sortAt = 0;
  }

  say(t, text) {
    const el = make('p', 'town-say', text);
    t.says.append(el);
    t.lines.push({ el, until: performance.now() + CHAT_PREVIEW_MS });
    while (t.lines.length > 2) t.lines.shift().el.remove();
    t.w = 0;
    this.sortAt = 0;
  }
  hush(t) {
    for (const l of t.lines) l.el.remove();
    t.lines = [];
    t.w = 0;
  }

  /** view = { eye, map (0..1), hidden }. Every tag's `at` is where it belongs in the world. */
  update(time, camera, size, view) {
    const map = view.map > 0.5;
    if (map !== this.map) {
      this.map = map;
      this.layer.classList.toggle('town-map', map);
      for (const t of this.tags) t.w = 0;
      this.sortAt = 0;
    }
    // All reading first, then all writing: one layout at most, and only when a text is new.
    for (const t of this.tags) {
      if (t.w) continue;
      t.w = Math.max(t.label.offsetWidth, t.small.offsetWidth, 1);
      t.h = t.label.offsetHeight + t.small.offsetHeight + (t === this.marked ? this.flame.offsetHeight : 0);
      t.wide = t.el.offsetWidth;
      t.high = t.el.offsetHeight;
    }
    const now = performance.now();
    for (const t of this.tags) {
      if (t.lines.length) this.age(t, now);
      V.copy(t.at).project(camera);
      t.d = view.eye.distanceTo(t.at);
      t.ahead = V.z < 1 && Math.abs(V.x) < 1.03 && V.y > -1.1 && V.y < 1.25;
      // Nothing is cut off at the side: the words stay on the screen as long as their owner does.
      const half = Math.min(size.width / 2, (t.lines.length ? t.wide : t.w) / 2 + 6);
      t.x = clamp(((V.x + 1) / 2) * size.width, half, size.width - half);
      t.y = ((1 - V.y) / 2) * size.height;
      if (t.kind === 'place' && !map && t.ahead) {
        let top = 0;
        for (const box of this.corners) {
          if (t.x + half > box.left && t.x - half < box.right) top = Math.max(top, box.bottom);
        }
        // Let distant signs leave the view instead of pinning them to the controls.
        const below = top + t.h + 6;
        if (t === this.marked || t.lit || below - t.y < 96) t.y = Math.max(t.y, below);
        else t.ahead = false;
      }
    }
    if (time > this.sortAt || time < this.sortAt - 1) {
      this.sortAt = time + SORT;
      this.sort(view, map);
    }
    for (const t of this.tags) this.draw(t, view, map, now);
  }

  age(t, now) {
    t.lines = t.lines.filter((l) => {
      if (now < l.until) return true;
      l.el.classList.add('is-gone');
      if (now < l.until + 260) return true;
      l.el.remove();
      t.w = 0;
      return false;
    });
  }

  sort(view, map) {
    // My own words are always shown, so everything else keeps clear of them.
    const placed = map ? [] : [...this.tags].filter((t) => t.kind === 'me' && t.lines.length).map(whole);
    const seen = [...this.tags].filter((t) => t.ahead && t.kind !== 'me').sort((a, b) => a.d - (a.lit ? 1000 : 0) - b.d + (b.lit ? 1000 : 0));
    for (const t of seen) t.clear = map || t.lit || (t.d < this.reach(t).far && firstWall(view.eye, t.at).t > 0.97);
    // Speech first, the nearest speaker before the others. Words without room can still be read in the chat.
    for (const t of seen) {
      if (!t.lines.length) continue;
      const box = whole(t);
      const aloud = t.clear && !map && !placed.some((p) => touching(box, p, t.aloud ? -8 : 8));
      if (aloud) placed.push(box);
      if (aloud !== t.aloud) t.says.classList.toggle('is-off', !(t.aloud = aloud));
    }
    let names = 0;
    for (const t of seen) {
      if (map || !t.clear) {
        t.room = map;
        continue;
      }
      const speaking = t.lines.length > 0 && t.aloud;
      // A tag that is showing holds its place a little more stubbornly than a new one claims it, so nothing flickers.
      const few = t.kind !== 'hero' || names < NAMES + (t.room ? 2 : 0);
      t.room = t.lit || speaking || (few && !placed.some((p) => touching(t, p, t.room ? 2 : 14)));
      if (t.room && t.kind === 'hero') names += 1;
      if (t.room && !speaking) placed.push({ x: t.x, y: t.y, w: t.w, h: t.h });
      const far = t.d > 19 && !t.lit;
      if (far !== t.far) {
        t.far = far;
        t.el.classList.toggle('is-far', far);
        t.w = 0;
      }
    }
    for (const t of seen) {
      const z = t.lit || t.lines.length ? 900 - Math.min(400, Math.round(t.d)) : t.kind === 'place' ? 2 : 1;
      if (z !== t.z) t.el.style.zIndex = t.z = z;
    }
  }

  draw(t, view, map, now) {
    const { near, far } = this.reach(t);
    let alpha = 0;
    if (t.ahead && !view.hidden && !t.off) {
      if (map) alpha = 1;
      else if (t.kind === 'me') alpha = t.lines.length ? 1 : 0;
      else if (t.clear && t.room) alpha = t.lit ? 1 : 1 - (1 - FAINTEST) * Math.max(0, (t.d - near) / (far - near));
      if (!map && t.d > far && !t.lit) alpha = 0;
    }
    const shown = alpha > 0;
    if (shown !== t.shown) {
      t.shown = shown;
      t.el.classList.toggle('is-off', !shown);
      t.offAt = now;
    }
    // Keep following until the fade is over, then leave it where it is.
    if (!shown && now - (t.offAt ?? 0) > 220) return;
    if (shown) {
      const a = alpha.toFixed(1);
      if (a !== t.alpha) t.el.style.opacity = t.alpha = a;
    }
    if (Math.abs(t.x - t.px) + Math.abs(t.y - t.py) < 0.15) return;
    t.px = t.x;
    t.py = t.y;
    t.el.style.transform = `translate(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px) translate(-50%, ${map ? '-50%' : '-100%'})`;
  }

  /** The tag under a point on the screen, for pointing at names instead of people. */
  hit({ x, y }) {
    let best = null;
    for (const t of this.tags) {
      if (!t.shown || (best && best.d < t.d)) continue;
      const mid = this.map ? t.y : t.y - t.h / 2;
      if (Math.abs(x - t.x) < t.w / 2 + 6 && Math.abs(y - mid) < t.h / 2 + 5) best = t;
    }
    return best;
  }

  close() {
    this.box.remove();
    this.layer.classList.remove('town-map');
    this.tags.clear();
  }
}
