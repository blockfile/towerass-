/**
 * Lastlight as the player lives in it. The scenery is three/town.js; this class is everyone and everything that acts:
 *   - my hero walks at once and tells the server where it is; the server may put it back,
 *   - other heroes are shown a moment in the past, between two known places, so they walk evenly,
 *   - townsfolk stand at their places, turn to whoever comes near and speak when spoken to,
 *   - the camera, pointing and clicking, names and speech, the view from above.
 * Used by pages/Town.jsx like Game in pages/Fight.jsx: rehearse() once, update() before each picture, rendered() after it,
 * close() at the end. What the screen shows goes through the store.
 */
import * as THREE from 'three';
import { doorSound } from '../fight/sound.js';
import {
  CHAT_LIMIT, EMOTE_IDS, PLACES, TOWNSFOLK, JUMP_TIME, SPRINT, TOWN_SPAWN, TOWN_SPEED, placeAt, placeOf, seatNear, townHeight, townPath, townStep, yawTo,
} from '@ascension/shared';
import { beginJump, jumpHeight } from '../three/travel.js';
import { lookOf } from '../three/actor.js';
import { damp } from '../three/kit.js';
import { Vfx } from '../three/vfx.js';
import { queryClient } from '../lib/me.js';
import { toast } from '../lib/toast.js';
import { ELSEWHERE, net } from '../net/socket.js';
import { TownCamera } from './camera.js';
import { Crowd } from './crowd.js';
import { DRESS } from './folkDress.js';
import { TownInput } from './input.js';
import { Labels } from './labels.js';
import { placeOnSeat } from './seating.js';
import { firstWall, middleOf } from './sight.js';
import { addChat, isMuted, setMuted, useMuted, useTown } from './store.js';

/** Seconds between two reports of my position: never more than twelve a second. */
const REPORT = 0.086;
/** The next report follows the server's next frame, so that each of its frames holds one step of mine; without one it goes after this long. */
const UNPROMPTED = 0.14;
/** Others are drawn this far in the past, two of the server's ten frames a second. */
const BEHIND = 0.2;
const TICK = 0.1;
/** Seconds without an answer until the town opens without the others, and between further tries. */
const PATIENCE = 1.5;
const RETRY = 4;
/** After a dropped connection the others stay this long, in case it comes straight back. */
const LINGER = 5;
/** Past this line, between the pillars, a hero is walking into the Tower. */
const GATE = { z: 25.9, half: 3.6 };
const TALK = 2.9;
/** Names stand over the painted signs of the buildings. */
const SIGN = { gate: [0, 9.6, 23.5], forge: [-21.2, 7, 84], market: [21.9, 6.9, 84], still: [17.2, 6.6, 95], hall: [-18.8, 6.4, 108.8], vault: [23.7, 6.2, 57], inn: [17.7, 5.7, 110.2], arena: [0, 8, 123] };
const VISITED = 'ascension.arrived';

const V = new THREE.Vector3();
const A = new THREE.Vector3();
const B = new THREE.Vector3();
const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const ray = new THREE.Raycaster();
const lerp = (a, b, k) => a + (b - a) * k;
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;
const round = (n) => Math.round(n * 100) / 100;
const clock = () => performance.now() / 1000;

/** The first visit since the site was opened in this tab. */
function firstVisit() {
  try {
    const first = !sessionStorage.getItem(VISITED);
    sessionStorage.setItem(VISITED, '1');
    return first;
  } catch {
    return false;
  }
}

function ringMesh(inner, outer, color, opacity) {
  const m = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false;
  m.renderOrder = 2;
  return m;
}

export class Town {
  constructor({ layer, scene, calm = false, from = null }) {
    this.layer = layer;
    this.scene = scene;
    this.calm = calm;
    this.from = placeOf(from) ? from : null;
    this.root = new THREE.Group();
    /** Where my hero is. The scenery's light follows it. */
    this.focus = new THREE.Vector3();
    this.crowd = new Crowd(this.root);
    this.vfx = new Vfx();
    // The town has lights of its own; one more would cost every surface in it.
    this.vfx.light.removeFromParent();
    this.root.add(this.vfx.object);
    this.view = new TownCamera({ calm, touch: window.matchMedia('(hover: none) and (pointer: coarse)').matches });
    this.labels = new Labels(layer);
    this.glow = document.createElement('div');
    this.glow.className = 'town-glow';
    layer.append(this.glow);
    this.chosen = ringMesh(0.78, 0.9, new THREE.Color('#ff9447').multiplyScalar(1.5), 0.9);
    this.pointed = ringMesh(0.78, 0.86, '#f1e7d3', 0.6);
    this.goal = ringMesh(0.42, 0.55, new THREE.Color('#ffd9a0').multiplyScalar(1.3), 0.9);
    this.root.add(this.chosen, this.pointed, this.goal);

    this.input = new TownInput(scene, {
      use: () => this.use(),
      jump: () => this.jump(),
      click: (p) => this.click(p),
      turn: (dx, dy) => {
        this.led = false;
        this.view.turn(dx, dy);
      },
      zoom: (k) => this.view.zoom(k),
      wake: () => this.view.skip(),
    });

    const start = this.from ? this.outside(this.from) : TOWN_SPAWN;
    const { character } = queryClient.getQueryData(['me']);
    this.me = { ...start, ox: 0, oz: 0, pace: 0, dx: 0, dz: 0, characterId: character.id, name: character.name };
    this.me.body = this.crowd.add({ classId: character.classId, look: { ...lookOf(character.items), job: character.job, gender: character.gender }, ...start }, { now: true });
    this.me.body.hidden = true;
    this.me.tag = this.labels.add('me', this.me, { name: 'You' });
    this.focus.set(start.x, 0, start.z);
    this.view.behind(start.x, start.z, start.yaw);

    this.folk = TOWNSFOLK.map((f) => {
      const body = this.crowd.add({ classId: f.model, look: DRESS[f.id], armed: f.id === 'warden', x: f.x, z: f.z, yaw: f.yaw }, { now: true, grown: true });
      const tag = this.labels.add('folk', { folk: f.id }, { name: f.name, sub: 'Townsfolk' });
      tag.at.set(f.x, body.fig.height + 0.3, f.z);
      return { ...f, home: f.yaw, body, tag, said: -1 };
    });
    this.signs = PLACES.map((p) => {
      const tag = this.labels.add('place', { place: p.id }, { name: p.name, sub: p.does });
      const { x, z } = middleOf(p.id);
      // On the map a name lies on its roof, clear of the heroes in the street.
      const roof = p.id === 'gate' ? new THREE.Vector3(0, 7, 27) : new THREE.Vector3(x, 7, p.id === 'arena' ? 121 : z);
      return { id: p.id, tag, high: new THREE.Vector3(...SIGN[p.id]), roof };
    });

    /** n -> { n, view, body, tag, samples, x, z, yaw }; the same people by characterId */
    this.people = new Map();
    this.byId = new Map();
    this.sent = { x: 0, z: 0, yaw: 0, at: 0 };
    /** Seconds between two frames of the server, as measured. */
    this.pace = TICK;
    this.usedAt = 0;
    /** Units walked, until it is clear that the player knows how. */
    this.walked = 0;
    this.off = [
      net.on('town.state', (m) => this.load(m)),
      net.on('town.join', ({ hero }) => this.join(hero, true)),
      net.on('town.left', ({ n, via }) => this.left(n, via)),
      net.on('town.f', ({ u }) => this.receive(u)),
      net.on('town.hero', ({ hero }) => this.refresh(hero)),
      net.on('town.say', (m) => this.heard(m)),
      net.on('town.seat', ({ n, seat, taken }) => {
        const person = n === this.n ? this.me : this.people.get(n);
        if (person) person.seat = seat;
        if (taken) toast('Someone just took that seat.');
      }),
      net.on('town.jump', ({ n }) => beginJump(this.people.get(n)?.body)),
      net.on('town.emote', ({ n, id }) => n !== this.n && this.gesture(this.people.get(n)?.body, id)),
      net.on('town.put', (m) => this.put(m)),
      net.on('town.counts', ({ counts }) => useTown.setState({ counts })),
      net.on('party.invite', ({ from: who, code, floorId, difficultyId }) => !isMuted(who.characterId) && useTown.setState({ invite: { from: who, code, floorId, difficultyId } })),
      net.on('party.invited', ({ name }) => addChat({ note: `You asked ${name} to join your party.` })),
      net.on('party.declined', ({ name }) => addChat({ note: `${name} turned your invitation down.` })),
      net.on('error', (m) => this.trouble(m)),
      net.on('open', () => this.enter()),
      net.on('close', (e) => this.cut(e)),
    ];
  }

  // ================================================================ coming and going

  /** Draw one of everything behind the loading screen, so that nothing stutters when it first appears. */
  rehearse() {
    const { body } = this.me;
    body.hidden = false;
    body.fig.mesh.frustumCulled = false;
    const at = V.set(this.me.x, 0.05, this.me.z).clone();
    this.vfx.ring(at, '#ffd9a0');
    this.vfx.pillar(at, '#ffd9a0');
    this.vfx.flare(at, '#ffd9a0');
    for (const r of [this.chosen, this.pointed, this.goal]) r.visible = true;
    // Finding a way needs a grid, made on first use.
    townPath(0, 97, 0, 40);
    this.drawn = 0;
    this.rehearsing = true;
  }
  /** Called after each picture has been drawn. */
  rendered(gl) {
    if (!this.rehearsing || this.closed || ++this.drawn < 3) return;
    this.rehearsing = false;
    // Reading a pixel back waits until the graphics card has really finished.
    const c = gl.getContext();
    c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(4));
    this.vfx.settle();
    for (const r of [this.chosen, this.pointed, this.goal]) r.visible = false;
    this.me.body.fig.mesh.frustumCulled = true;
    this.me.body.hidden = true;
    this.me.body.grow = 0;
    this.ready = true;
    useTown.setState({ phase: 'joining' });
    this.enter();
  }

  outside(id) {
    const { out, yaw } = placeOf(id);
    return { x: out[0], z: out[1], yaw };
  }

  /** Ask the server for a place in the town, and go on without it when it does not answer. */
  enter() {
    clearTimeout(this.retry);
    if (!this.ready || this.closed || this.leaving) return;
    if (net.aside()) return void useTown.setState({ problem: ELSEWHERE });
    net.send({ t: 'town.enter', ...(this.from && { from: this.from }) });
    this.retry = setTimeout(() => {
      this.alone();
      this.enter();
    }, (this.live ? RETRY : PATIENCE) * 1000);
  }
  alone() {
    this.here = false;
    useTown.setState({ offline: true });
    if (!this.live) this.appear(this.me);
  }
  /** The curtain rises: my hero stands in the town. */
  appear({ x, z, yaw }) {
    const { me } = this;
    this.live = true;
    this.led = false;
    Object.assign(me, { x, z, yaw, ox: 0, oz: 0 });
    Object.assign(me.body, { x, z, yaw, facing: yaw, hidden: false, grow: 0 });
    this.view.behind(x, z, yaw);
    if (!this.calm && !this.from && firstVisit()) this.view.arrive();
    else this.shine(x, z);
    useTown.setState({ phase: 'live', arriving: this.view.arriving });
  }

  /** The server's answer: where I am and who else is here. */
  load({ n, x, z, yaw, seat, heroes, counts }) {
    clearTimeout(this.retry);
    clearTimeout(this.lingering);
    this.n = n;
    this.here = true;
    this.me.seat = seat;
    this.seatInput = null;
    if (!this.live) this.appear({ x, z, yaw });
    else this.put({ x, z, yaw });
    this.from = null;
    this.sent = { x: round(x), z: round(z), yaw: round(yaw), at: 0 };
    // After a reconnect most of them are still where they were; only the numbers are new.
    const still = new Set(heroes.map((h) => h.characterId));
    for (const p of [...this.people.values()]) if (!still.has(p.view.characterId)) this.forget(p);
    this.people.clear();
    for (const h of heroes) this.join(h, false);
    useTown.setState({ offline: false, problem: null, counts });
    this.listPeople = true;
  }
  cut(e) {
    // Every failed try to come back is told as a cut too. The others wait from the first one on.
    const was = this.here;
    this.here = false;
    clearTimeout(this.retry);
    if (e?.code === 4000) {
      useTown.setState({ problem: ELSEWHERE });
      return;
    }
    if (this.live) useTown.setState({ offline: true });
    else if (this.ready) this.enter();
    if (was) this.lingering = setTimeout(() => {
      for (const p of [...this.people.values()]) this.forget(p);
    }, LINGER * 1000);
  }
  trouble({ re, code, message }) {
    if (re === 'town.enter') {
      this.alone();
      // An older server does not know the town; that is no news for the player.
      if (code !== 'invalid' && message !== this.lastTrouble) toast(message, 'bad');
      this.lastTrouble = message;
      return;
    }
    // The chat field and the player card show their own; net/socket.js shows those about parties.
    if (!/^(party|town\.(say|invite))/.test(re)) toast(message, 'bad');
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    if (this.here && !this.leaving) net.send({ t: 'town.leave' });
    for (const f of this.off) f();
    for (const t of [this.retry, this.lingering, this.goneTimer]) clearTimeout(t);
    this.input.close();
    this.crowd.dispose();
    this.vfx.dispose();
    this.labels.close();
    for (const r of [this.chosen, this.pointed, this.goal]) {
      r.geometry.dispose();
      r.material.dispose();
    }
    this.people.clear();
    this.byId.clear();
    this.layer.replaceChildren();
    if (this.fog) Object.assign(this.fog.it, { near: this.fog.near, far: this.fog.far });
  }

  // ================================================================ other heroes

  join(hero, news) {
    const old = this.byId.get(hero.characterId);
    if (old) {
      // The same person under a new number, after a reconnect on either side.
      this.people.delete(old.n);
      old.n = hero.n;
      this.people.set(hero.n, old);
      this.refresh(hero);
      this.moved(old, hero.x, hero.z, hero.yaw, clock());
      return;
    }
    const { x, z, yaw } = hero;
    const p = { n: hero.n, view: hero, seat: hero.seat, x, z, yaw, samples: [[clock(), x, z, yaw]] };
    p.body = this.crowd.add({ classId: hero.classId, look: hero.look, x, y: townHeight(x, z), z, yaw });
    p.tag = this.labels.add('hero', p, this.tagOf(hero));
    this.people.set(hero.n, p);
    this.byId.set(hero.characterId, p);
    if (news) this.shine(x, z);
    this.listPeople = true;
  }
  tagOf(hero) {
    return { name: hero.name, sub: `Level ${hero.level}`, party: hero.party };
  }
  refresh(hero) {
    const p = this.byId.get(hero.characterId);
    if (!p) return;
    const old = p.view;
    p.view = hero;
    p.seat = hero.seat;
    if (JSON.stringify(old.look) !== JSON.stringify(hero.look)) this.crowd.dress(p.body, hero.look);
    if (old.level !== hero.level || old.party !== hero.party || old.name !== hero.name) this.labels.set(p.tag, this.tagOf(hero));
    this.listPeople = true;
  }
  left(n, via) {
    const p = this.people.get(n);
    if (!p) return;
    if (via === 'gate') this.vfx.flare(V.set(p.x, 2.6, 23), '#ffb066', 7, 0.6);
    else this.vfx.emit({ at: V.set(p.x, townHeight(p.x, p.z) + 0.8, p.z).clone(), n: 16, color: '#a99bc7', power: 1.6, speed: 1.6, up: 1.6, gravity: -0.4, drag: 2.4, life: 0.7, size: 0.05, spread: 0.4 });
    this.forget(p);
  }
  forget(p) {
    this.people.delete(p.n);
    this.byId.delete(p.view.characterId);
    this.crowd.remove(p.body);
    this.labels.remove(p.tag);
    if (this.target === p) this.select(null);
    if (this.hovered?.who === p) this.hover(null);
    if (this.way?.who === p) this.stand();
    this.listPeople = true;
  }

  receive(rows) {
    // Frames leave the server on a steady beat but arrive unevenly: put them back on the beat. A server's tenth of a
    // second can be a little longer than ours, so the pace is learned.
    const now = clock();
    const beats = this.beat ? Math.max(1, Math.round((now - this.beat) / this.pace)) : 99;
    let at = now;
    if (beats < 12) {
      const off = now - (this.beat + beats * this.pace);
      this.pace = Math.min(TICK * 1.3, Math.max(TICK * 0.9, this.pace + (off / beats) * 0.04));
      at = now - off * 0.88;
    }
    this.beat = at;
    this.prompted = true;
    for (const [n, x, z, yaw] of rows) {
      const p = this.people.get(n);
      if (p) this.moved(p, x, z, yaw, at);
    }
  }
  moved(p, x, z, yaw, at) {
    const last = p.samples.at(-1);
    // Nothing is sent about people who stand still, so a first step must not be stretched over the whole wait.
    if (at - last[0] > this.pace * 2.6) p.samples.push([at - this.pace, last[1], last[2], last[3]]);
    p.samples.push([Math.max(at, p.samples.at(-1)[0] + 0.001), x, z, yaw]);
    if (p.samples.length > 40) p.samples.splice(0, p.samples.length - 40);
  }
  follow(dt) {
    const then = clock() - BEHIND;
    for (const p of this.people.values()) {
      const s = p.samples;
      while (s.length > 1 && s[1][0] <= then) s.shift();
      const [a, b] = [s[0], s[1] ?? s[0]];
      const k = a === b ? 0 : Math.min(1, Math.max(0, (then - a[0]) / (b[0] - a[0])));
      const [px, pz] = [p.x, p.z];
      const [gx, gz] = [lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
      p.yaw = turnTo(a[3], b[3], k);
      // After a gap in the news they hurry a little to catch up instead of leaping.
      const behind = Math.hypot(gx - px, gz - pz);
      const share = behind > 4 ? 1 : Math.min(1, (Math.max(TOWN_SPEED * SPRINT * 1.1, behind * 6) * dt) / (behind || 1));
      p.x = lerp(px, gx, share);
      p.z = lerp(pz, gz, share);
      const step = Math.hypot(p.x - px, p.z - pz);
      const { body } = p;
      if (step > 4) this.shine(p.x, p.z);
      Object.assign(body, { x: p.x, z: p.z, y: townHeight(p.x, p.z), yaw: p.yaw });
      body.speed = step > 4 ? 0 : damp(body.speed, step / Math.max(dt, 0.001), 14, dt);
      placeOnSeat(body, p.seat, dt);
      p.tag.at.set(body.x, body.y + this.headOf(body), body.z);
    }
  }
  /** Tags hang over the head, and come down with a hero who sits. */
  headOf(body) {
    const low = (body.fig?.clip === 'sit' || body.fig?.clip === 'perch') && !body.fig.rising ? 0.7 : 0;
    body.head = body.head === undefined ? 2.25 : body.head + ((body.fig?.height ?? 1.95) + 0.3 - low - body.head) * 0.12;
    return body.head + jumpHeight((body.jumpTime ?? 0) / JUMP_TIME);
  }

  // ================================================================ talk

  heard({ n, characterId, name, text }) {
    if (isMuted(characterId)) return;
    const mine = n === this.n;
    addChat({ characterId, name, text, mine });
    const tag = mine ? this.me.tag : this.people.get(n)?.tag;
    if (tag) this.labels.say(tag, text);
  }
  say(text) {
    const words = text.trim().slice(0, CHAT_LIMIT);
    if (!words) return false;
    if (this.here && net.send({ t: 'town.say', text: words })) return true;
    toast('Nobody can hear you until the connection is back.', 'bad');
    return false;
  }
  emote(id) {
    if (!this.live || this.leaving || !EMOTE_IDS.includes(id)) return;
    if (id === 'sit' && (this.me.seat || this.availableSeat())) return this.sit();
    if (this.me.seat?.sitting) this.setSeat({ ...this.me.seat, sitting: false });
    if (id !== 'wave') this.stand();
    this.gesture(this.me.body, id);
    if (this.here) net.send({ t: 'town.emote', id });
  }
  gesture(body, id) {
    if (!body?.fig) return;
    // Sitting down twice is getting up.
    if (id === 'sit' && body.fig.clip === 'sit') body.fig.stop();
    else body.fig.play(id);
  }
  invite(characterId) {
    if (!this.here || !net.send({ t: 'town.invite', characterId })) toast('You are not connected. Try again in a moment.', 'bad');
  }
  mute(characterId, on) {
    const p = this.byId.get(characterId);
    const name = p?.view.name ?? useMuted.getState()[characterId] ?? useTown.getState().chat.find((c) => c.characterId === characterId)?.name ?? '';
    setMuted(characterId, name, on);
    if (on && p) this.labels.hush(p.tag);
  }

  /** Townsfolk say their lines one after the other. The screen shows the words until the hero walks away. */
  talk(f) {
    f.said = (f.said + 1) % f.lines.length;
    if (!f.greeted) f.body.fig.play(f.id === 'smith' ? 'wave' : 'bow');
    f.greeted = true;
    this.near = f;
    useTown.setState({ folk: { id: f.id, name: f.name, role: f.role }, line: f.lines[f.said] });
  }

  // ================================================================ where my hero goes

  select(characterId) {
    const p = characterId ? (this.byId.get(characterId) ?? null) : null;
    this.target = p;
    const target = p?.view.characterId ?? null;
    if (useTown.getState().target !== target) useTown.setState({ target });
  }
  /** Walk up to another hero and face them. */
  approach(characterId) {
    const who = this.byId.get(characterId);
    if (!who) return;
    this.map(false);
    this.walk(who.x, who.z, { who, stop: 1.9 });
  }
  /**
   * To a door and in. `wait`: only up to it, for whoever chose the building and not its name; the gate is always walked
   * through. `search` and `state` go to whoever listens in onUse.
   */
  goTo(placeId, { wait = false, search, state } = {}) {
    const p = placeOf(placeId);
    if (!p) return;
    this.map(false);
    const door = { id: placeId, search, state };
    if (placeId === 'gate') this.walk(0, 25.2, { yaw: Math.PI, mark: [0, 27.2], door });
    else this.walk(...p.door, { yaw: p.yaw + Math.PI, door: wait ? null : door });
  }
  /** Leaves the flame over the name of a place, or takes it away. See labels.js. */
  mark(placeId, corners) {
    this.labels.mark(placeId, corners);
  }
  /**
   * `door`: what to go in by at the end. The rest is for again(): `puts`, how often the server moved the hero without their
   * getting nearer than `least`, and `freed`, whether they were stuck.
   */
  walk(x, z, { who = null, stop = 0.06, yaw = null, then = null, mark = null, door = null, puts = 0, least = Infinity, freed = false } = {}) {
    if (!this.live || this.leaving) return;
    const corners = townPath(this.me.x, this.me.z, x, z);
    if (!corners.length) return;
    const [gx, gz] = corners.at(-1);
    this.later = null;
    this.way = { x, z, corners, who, stop, yaw, then, mark, door, puts, least, freed, stuck: 0, planned: clock(), gx, gz };
    this.led = !!who || yaw !== null;
    const destination = door?.id ?? null;
    if (useTown.getState().destination !== destination) useTown.setState({ destination });
    this.goal.visible = !who && (!then || !!mark);
    this.goal.position.set(mark?.[0] ?? gx, townHeight(gx, mark?.[1] ?? gz) + 0.05, mark?.[1] ?? gz);
    this.goal.scale.setScalar(this.calm ? 1 : 2.2);
  }
  /** The same way once more, from where the hero is now. */
  again(way) {
    const { x, z } = way.who ?? way;
    const size = this.goal.scale.x;
    this.stand();
    this.walk(x, z, way);
    this.goal.scale.setScalar(size);
  }
  /** A panel can open mid-stride. Cancel both keyboard movement and any pending walk through a door. */
  pauseWalk() {
    this.stand();
    this.input.clear();
    this.me.pace = 0;
  }
  stand() {
    if (useTown.getState().destination) useTown.setState({ destination: null });
    this.way = null;
    this.later = null;
    this.goal.visible = false;
  }
  /** Whoever is on the way through a door thinks better of it. */
  halt() {
    if ((this.way ?? this.later?.way)?.door) this.stand();
  }

  use() {
    if (!this.live || this.leaving || this.view.arriving || clock() - this.usedAt < 0.25) return;
    this.usedAt = clock();
    this.halt();
    if (this.near) this.talk(this.near);
    else if (this.place) this.goIn(this.place.id);
    else this.sit();
  }
  onUse(fn) {
    this.used = fn;
  }
  goIn(id, door) {
    if (this.leaving) return;
    this.stand();
    doorSound(id);
    // Opening Hero at the inn keeps this visit and the multiplayer session alive.
    if (id === 'inn') return this.used?.(id, door);
    this.leaving = { id, door, t: 0 };
    if (this.here) net.send({ t: 'town.leave', via: id });
    if (id !== 'gate') return void this.gone();
    useTown.setState({ phase: 'entering' });
    this.vfx.flare(V.set(0, 4.2, 22.5), '#ffb066', this.calm ? 5 : 15, 0.9);
    this.vfx.pillar(V.set(this.me.x, 0, this.me.z), '#ffd9a0', { radius: 0.8, height: 7, life: 0.8 });
    this.glow.classList.add('is-on');
  }
  gone() {
    this.leaving.told = true;
    // If nobody takes the hero elsewhere, they come back out.
    this.goneTimer = setTimeout(() => this.comeBack(), 4000);
    this.used?.(this.leaving.id, this.leaving.door);
  }
  comeBack() {
    if (this.closed) return;
    const { id } = this.leaving;
    this.leaving = null;
    this.from = id;
    this.glow.classList.remove('is-on');
    this.live = false;
    this.appear(this.outside(id));
    this.enter();
  }

  /** The server has me somewhere else. Slide there; only a long way is a jump. */
  put({ x, z, yaw }) {
    const { me } = this;
    const [dx, dz] = [me.x + me.ox - x, me.z + me.oz - z];
    const far = Math.hypot(dx, dz) > 6;
    Object.assign(me, { x, z, ox: far ? 0 : dx, oz: far ? 0 : dz });
    this.sent = { ...this.sent, x: round(x), z: round(z) };
    // Whoever is on their way goes on from the new spot, but not for ever when that brings them no nearer.
    const way = this.way ?? this.later?.way;
    if (this.way) {
      const left = Math.hypot(way.x - x, way.z - z);
      Object.assign(way, left < way.least - 0.5 ? { puts: 0, least: left } : { puts: way.puts + 1 });
    }
    const on = way?.puts < 5;
    if (on && !far) this.again(way);
    else this.stand();
    if (!far) return;
    if (on) this.later = { way, at: clock() + 0.3 };
    this.led = false;
    me.yaw = yaw;
    this.view.behind(x, z, yaw);
    this.shine(x, z);
  }

  steer(dt) {
    const { me } = this;
    let want = 0;
    let most = Infinity;
    if (this.leaving) {
      this.view.heading.reset();
      me.pace = this.leaving.id === 'gate' ? 4 : 0;
      this.leaving.t += dt;
      if (this.leaving.id === 'gate') {
        me.z -= me.pace * dt;
        me.x = damp(me.x, 0, 2, dt);
        me.yaw = Math.PI;
        me.body.hidden = me.z < 21.6;
        if (!this.leaving.told && this.leaving.t > (this.calm ? 0.25 : 0.7)) this.gone();
      }
      return me.pace;
    }
    const [ix, iz] = this.view.arriving ? [0, 0] : this.input.move;
    const push = Math.hypot(ix, iz);
    if (push <= 0.12 || me.seat) this.view.heading.reset();
    if (me.seat) {
      // Holding forward through a landing must not immediately step back off.
      if (push <= 0.12) this.seatInput = null;
      const held = this.seatInput && ix * this.seatInput[0] + iz * this.seatInput[1] > 0.7 * push;
      if (!this.way && (held || push <= 0.12)) return 0;
      this.setSeat(null);
    }
    if (this.later && clock() > this.later.at) this.again(this.later.way);
    if (push > 0.12) {
      this.stand();
      this.led = false;
      const [gx, gz] = this.view.toGround(ix / push, iz / push, dt);
      Object.assign(me, { dx: gx, dz: gz, yaw: Math.atan2(gx, gz) });
      want = TOWN_SPEED * push;
    } else if (this.way) {
      const w = this.way;
      if (w.who && clock() - w.planned > 0.4 && Math.hypot(w.who.x - w.gx, w.who.z - w.gz) > 0.8) {
        this.walk(w.who.x, w.who.z, w);
        if (!this.way) return 0;
      }
      const { corners } = this.way;
      while (corners.length > 1 && Math.hypot(corners[0][0] - me.x, corners[0][1] - me.z) < 0.08) corners.shift();
      const [cx, cz] = corners[0];
      const left = Math.hypot(cx - me.x, cz - me.z);
      const end = Math.hypot(this.way.gx - me.x, this.way.gz - me.z);
      if (end <= this.way.stop) this.arrive();
      else {
        Object.assign(me, { dx: (cx - me.x) / left, dz: (cz - me.z) / left });
        me.yaw = Math.atan2(me.dx, me.dz);
        want = TOWN_SPEED;
        most = left;
      }
    }
    if (this.input.held.has('sprint') || this.input.held.has('stickSprint')) want *= SPRINT;
    me.pace = damp(me.pace, want, want ? 13 : 20, dt);
    if (me.pace < 0.05) return (me.pace = 0);
    const step = Math.min(me.pace * dt, most);
    let [x, z] = townStep(me.x, me.z, me.dx * step, me.dz * step);
    // Whoever runs at the post beside the gate slides along it into the opening.
    if (!this.way && z < GATE.z && Math.abs(x) >= GATE.half && me.dz < -0.5 && me.z - z < step * 0.3) [x, z] = townStep(x, z, -Math.sign(x) * step, 0);
    const gone = Math.hypot(x - me.x, z - me.z);
    [me.x, me.z] = [x, z];
    if (this.way) {
      this.way.stuck = gone < step * 0.3 ? this.way.stuck + dt : 0;
      if (this.way.stuck > 0.5) this.way.freed ? this.stand() : this.again({ ...this.way, freed: true });
    }
    if (this.walked < 2 && (this.walked += gone) >= 2) useTown.setState({ walked: true });
    if (want && me.z < GATE.z && Math.abs(me.x) < GATE.half && me.dz < -0.2) this.goIn('gate', this.way?.door);
    // Pushing against a wall is not running.
    return gone / Math.max(dt, 0.001);
  }
  arrive() {
    const { who, yaw, then, door } = this.way;
    this.stand();
    if (who) this.me.yaw = yawTo(this.me.x, this.me.z, who.x, who.z);
    else if (yaw !== null) this.me.yaw = yaw;
    if (door) this.goIn(door.id, door);
    then?.();
  }

  availableSeat() {
    return seatNear(this.me.x, this.me.z, (id) => {
      for (const p of this.people.values()) if (p.seat?.id === id) return true;
      return false;
    });
  }
  setSeat(seat) {
    const { me } = this;
    if (seat && !me.seat) {
      this.stand();
      this.report(true);
      me.pace = 0;
      const [x, z] = this.input.move;
      const strength = Math.hypot(x, z);
      this.seatInput = strength > 0.12 ? [x / strength, z / strength] : null;
    }
    me.seat = seat;
    if (this.here) net.send({ t: 'town.seat', seat });
  }
  sit() {
    const current = this.me.seat;
    const spot = current ?? this.availableSeat();
    if (spot) this.setSeat({ id: spot.id, sitting: !current?.sitting });
  }
  landOnSeat() {
    const { me } = this;
    const phase = me.body.jumpTime / JUMP_TIME;
    if (me.seat || this.jumpedOff || !(phase >= 0.22 && phase <= 0.68)) return;
    const spot = this.availableSeat();
    if (!spot) return;
    if (me.pace > 0.5 && (spot.x - me.x) * me.dx + (spot.z - me.z) * me.dz < 0.15) return;
    this.setSeat({ id: spot.id, sitting: false });
  }
  jump() {
    if (!this.live || this.leaving || this.view.arriving || this.view.mapOn || !beginJump(this.me.body)) return;
    this.jumpedOff = !!this.me.seat;
    if (this.jumpedOff) this.setSeat(null);
    if (this.here) net.send({ t: 'town.jump' });
  }

  report(force = false) {
    if (!this.here || this.leaving || !net.online()) return;
    const now = clock();
    if (!force && now - this.sent.at < (this.prompted ? REPORT : UNPROMPTED)) return;
    const [x, z] = [round(this.me.x), round(this.me.z)];
    const yaw = round(Math.atan2(Math.sin(this.me.yaw), Math.cos(this.me.yaw)));
    if (x === this.sent.x && z === this.sent.z && yaw === this.sent.yaw) return;
    if (net.send({ t: 'town.go', x, z, yaw, sprint: this.me.pace > TOWN_SPEED })) Object.assign(this, { sent: { x, z, yaw, at: now }, prompted: false });
  }

  /** The door I stand at and the townsperson in reach. Only one of them is offered, the nearer. */
  look() {
    const { me } = this;
    let near = null;
    let least = TALK;
    for (const f of this.folk) {
      const d = Math.hypot(f.x - me.x, f.z - me.z);
      if (d < least) [near, least] = [f, d];
    }
    let place = placeAt(me.x, me.z);
    if (me.seat) near = place = null;
    const seat = me.seat ? (me.seat.sitting ? 'sitting' : 'standing') : this.availableSeat()?.kind ?? null;
    if (seat !== this.seatPrompt) {
      this.seatPrompt = seat;
      useTown.setState({ seat });
    }
    if (near && place) {
      if (least <= Math.hypot(place.door[0] - me.x, place.door[1] - me.z)) place = null;
      else near = null;
    }
    if (near !== this.near) {
      this.near = near;
      useTown.setState({ folk: near && { id: near.id, name: near.name, role: near.role }, line: null });
    }
    if (place !== this.place) {
      this.place = place;
      useTown.setState({ place: place?.id ?? null });
    }
  }

  // ================================================================ the map, and pointing at things

  map(on) {
    if (this.view.mapOn === on || (on && (!this.live || this.leaving))) return;
    this.view.skip();
    this.view.mapOn = on;
    this.hover(null);
    useTown.setState({ map: on });
  }
  /** Positive steps back, negative comes closer; 1 is one notch of a wheel. */
  zoom(delta) {
    this.view.zoom(Math.exp(delta * 0.17));
  }

  /** What is under a point of the screen: { who }, { folk }, { place } or { x, z }; null for the sky. */
  pick(p) {
    const named = this.labels.hit(p)?.owner;
    if (named?.view) return { who: named };
    if (named?.folk) return { folk: this.folk.find((f) => f.id === named.folk) };
    if (named?.place) return { place: named.place, named: true };
    if (!this.camera) return null;
    ray.setFromCamera({ x: (p.x / this.size.width) * 2 - 1, y: 1 - (p.y / this.size.height) * 2 }, this.camera);
    const { origin, direction } = ray.ray;
    let best = null;
    let least = Infinity;
    // People are easier to hit than they are wide, most of all from far away.
    const people = [...[...this.people.values()].map((who) => ({ who, body: who.body })), ...this.folk.map((folk) => ({ folk, body: folk.body }))];
    for (const { body, ...it } of people) {
      if (!body.seen) continue;
      const reach = 0.5 + body.d * 0.012;
      const off = ray.ray.distanceSqToSegment(A.set(body.x, body.y + 0.3, body.z), B.set(body.x, body.y + 1.8, body.z), V);
      const d = V.distanceTo(origin);
      if (off < reach * reach && d < least) [best, least] = [it, d];
    }
    let floor = null;
    for (let i = 0, y = 0; i < 3; i++) {
      ground.constant = -y;
      if (!ray.ray.intersectPlane(ground, V)) break;
      floor = { x: V.x, z: V.z, d: V.distanceTo(origin) };
      y = townHeight(V.x, V.z);
    }
    const end = floor ? A.set(floor.x, 0, floor.z) : A.copy(origin).addScaledVector(direction, 260);
    const long = end.distanceTo(origin);
    const wall = firstWall(origin, end);
    if (wall.t < 1) {
      if (wall.t * long >= least) return best;
      // High up on the Tower is only a view.
      return wall.place && wall.y < 22 ? { place: wall.place } : null;
    }
    if (best && (!floor || least < floor.d + 1)) return best;
    return floor && floor.d < 220 ? { x: floor.x, z: floor.z } : null;
  }
  /** So many sales nobody has looked at yet: it stands on the Market's door. */
  sold(count) {
    const { name, does } = PLACES.find((p) => p.id === 'market');
    this.labels.set(this.signs.find((s) => s.id === 'market').tag, { name, sub: does, count });
  }
  hover(it) {
    const tagOf = (h) => h?.who?.tag ?? h?.folk?.tag ?? (h?.place ? this.signs.find((s) => s.id === h.place).tag : null);
    const [old, now] = [tagOf(this.hovered), tagOf(it)];
    if (old !== now) {
      this.labels.light(old, false);
      this.labels.light(now, true);
    }
    this.hovered = it;
    const cursor = this.input.dragging ? 'grabbing' : now ? 'pointer' : '';
    if (cursor !== this.cursor) this.scene.style.cursor = this.cursor = cursor;
  }
  click(p) {
    if (!this.live || this.leaving) return;
    const it = this.pick(p);
    if (!it) return;
    const above = this.view.mapOn;
    if (it.who) return void this.select(it.who.view.characterId);
    this.select(null);
    if (it.folk) {
      const f = it.folk;
      this.map(false);
      if (Math.hypot(f.x - this.me.x, f.z - this.me.z) < TALK) {
        this.me.yaw = yawTo(this.me.x, this.me.z, f.x, f.z);
        this.talk(f);
      } else this.walk(f.x + Math.sin(f.home) * 1.7, f.z + Math.cos(f.home) * 1.7, { yaw: f.home + Math.PI, then: () => this.talk(f) });
    } else if (it.place) this.goTo(it.place, { wait: !it.named && !above });
    else {
      this.map(false);
      this.walk(it.x, it.z);
    }
  }

  // ================================================================ every frame

  update(rawDt, time, camera, size) {
    if (this.closed) return;
    this.camera = camera;
    this.size = size;
    this.vfx.camera = camera;
    const dt = Math.min(rawDt, 0.05);
    const { me } = this;

    // Advance low-frame-rate phones in small collision-checked steps.
    let speed = 0;
    if (this.live) {
      const elapsed = Math.min(rawDt, .125);
      const steps = Math.max(1, Math.ceil(elapsed / .05));
      for (let i = 0; i < steps && this.live; i++) speed = this.steer(elapsed / steps);
    }
    if (this.live && me.body.jumpTime != null) this.landOnSeat();
    const settle = Math.exp(-9 * dt);
    me.ox *= settle;
    me.oz *= settle;
    const ground = this.leaving?.id === 'gate' ? 1.6 : townHeight(me.x, me.z);
    Object.assign(me.body, { x: me.x + me.ox, y: ground, z: me.z + me.oz, yaw: me.yaw, speed });
    placeOnSeat(me.body, me.seat, dt);
    const { y } = me.body;
    this.focus.set(me.body.x, y, me.body.z);
    me.tag.at.set(me.body.x, y + this.headOf(me.body), me.body.z);
    this.report();
    this.follow(dt);
    this.tend(dt, time);
    if (this.live) this.look();

    const arriving = this.view.arriving;
    this.view.update(dt, camera, size, { x: me.body.x, y, z: me.body.z, yaw: me.yaw, speed, sent: this.led, seat: me.seat });
    this.drawCompass?.(me, this.way);
    if (this.live && !this.leaving) me.body.hidden = this.view.inside && this.view.above < 0.2;
    if (arriving && !this.view.arriving) useTown.setState({ arriving: false });
    this.spread();

    this.crowd.update(dt, time, camera, this.focus);
    this.vfx.update(dt, time);
    this.place3d(dt, time);
    if (this.input.pointer && !this.view.arriving && time - (this.hoverAt ?? -1) > 0.05) {
      this.hoverAt = time;
      this.hover(this.input.dragging ? null : this.pick(this.input.pointer));
    } else if (!this.input.pointer && this.hovered) this.hover(null);
    const map = this.view.above;
    for (const s of this.signs) {
      s.tag.at.copy(map > 0.5 ? s.roof : s.high);
      // From far away the gate's name stands over the arch and leaves its light free.
      if (s.id === 'gate' && map <= 0.5) s.tag.at.y += Math.min(6, Math.max(0, s.tag.d - 34) * 0.2);
      // Whoever stands at a door has a prompt to read instead.
      s.tag.off = map <= 0.5 && this.place?.id === s.id;
    }
    this.labels.update(time, camera, size, { eye: camera.position, map, hidden: !this.live || !!this.view.arriving || !!this.leaving });

    if (this.listPeople) {
      this.listPeople = false;
      useTown.setState({ people: [...this.people.values()].map(({ view: { n, characterId, name, classId, role, level, job, jobLevel, power, look, top, party } }) => ({ n, characterId, name, classId, role, level, job, jobLevel, power, look, top, party })) });
    }
  }

  /** Townsfolk turn to a hero who comes close and back to their work afterwards. */
  tend(dt, time) {
    for (const [index, f] of this.folk.entries()) {
      const d = Math.hypot(f.x - this.me.x, f.z - this.me.z);
      f.body.speed = 0;
      if (d < 5.5) f.body.yaw = yawTo(f.x, f.z, this.me.x, this.me.z);
      else if (d > 7) {
        f.body.yaw = f.home;
        f.greeted &&= d < 30;
        // Stay near the shop. Hold position while the player approaches an NPC.
        if (this.calm || this.way?.then) continue;
        const home = TOWNSFOLK[index];
        const offset = 1.75 * Math.sin(time * .42 + index * 1.8);
        const dx = home.x + Math.cos(f.home) * offset - f.x;
        const dz = home.z - Math.sin(f.home) * offset - f.z;
        const k = Math.min(1, dt / Math.max(.001, Math.hypot(dx, dz)));
        const [x,z] = townStep(f.x, f.z, k * dx, k * dz);
        const speed = Math.hypot(x - f.x, z - f.z) / Math.max(.001, dt);
        if (speed > .08) f.body.yaw = yawTo(f.x, f.z, x, z);
        Object.assign(f.body, { x, z, speed });
        f.x = f.tag.at.x = x;
        f.z = f.tag.at.z = z;
      }
    }
  }

  /** Seen from high up, the haze must not swallow the town. */
  spread() {
    const fog = this.root.parent?.fog;
    if (!fog?.isFog) return;
    if (this.fog?.it !== fog) this.fog = { it: fog, near: fog.near, far: fog.far };
    const out = this.view.above * Math.max(0, this.camera.position.y);
    fog.near = this.fog.near + out;
    fog.far = this.fog.far + out * 2;
  }

  place3d(dt, time) {
    const put = (ring, body) => {
      ring.visible = !!body && !!body.fig;
      if (body) ring.position.set(body.x, body.y + 0.05, body.z);
    };
    put(this.chosen, this.target?.body);
    this.chosen.rotation.y = this.calm ? 0 : time * 0.5;
    const over = this.hovered?.who ?? this.hovered?.folk;
    put(this.pointed, over && over !== this.target ? over.body : null);
    if (this.goal.visible) {
      const k = damp(this.goal.scale.x, 1, 9, dt);
      this.goal.scale.setScalar(k);
      this.goal.material.opacity = 0.65 + (this.calm ? 0 : 0.25 * Math.sin(time * 6));
    }
  }

  shine(x, z) {
    const at = V.set(x, townHeight(x, z), z).clone();
    this.vfx.pillar(at, '#ffd9a0', { radius: 0.55, height: 5, life: 0.75 });
    this.vfx.emit({ at: at.setY(at.y + 0.5), n: this.calm ? 6 : 20, color: '#ffc37a', power: 1.7, speed: 1.3, up: 2.6, gravity: -0.5, drag: 2, life: 0.9, size: 0.05, spread: 0.5 });
  }
}
