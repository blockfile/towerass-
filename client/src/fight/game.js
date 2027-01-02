/**
 * The fight as the player sees it. The server decides everything; this class
 *   - moves the player's own hero at once and tells the server where it is,
 *   - shows everyone else a moment in the past, between two snapshots,
 *   - plays warnings, blows and shots on the shared clock, so what flashes on screen is what the server judges.
 */
import { frameBoss, revealBoss, updateArrival } from './threshold.js';
import { spiritArt } from './spiritArt.js';
import * as THREE from 'three';
import { BOULDER, MINIBOSS_SCALE, PVP, SPAN, canTravel } from '@ascension/shared';
import { frameRoom } from '../three/roomMask.js';
import {
  ARENA, BOUND, spiritBlock, cardSkill, buffLabel, BUFFS, exposure, pressureBonus, hpRegenRate, JUMP_TIME, SPRINT, skillOf, targetedAid, resolveAid, pointedHero, BODY, COMBOS, DODGE, ELEMENTS, ENEMIES, PARRY, POTIONS, dodgeRecharge, SKILLS, STATUSES, STATUS_ORDER, UNIT_FLAG, heroControlled, stopsHero, difficultyOf, floorOf, forward, givesWay, landsTooSoon, cooldownSeconds, spellTiming, channelDuration, isStrong, moveSpeed, skillAt, yawTo,
} from '@ascension/shared';
import { raisedMonsters } from './raised.js';
import { climb, frameClimb } from './climb.js';
import { followBends } from './bends.js';
import { TrailCamera } from './trailCamera.js';
import { keyOrder } from './keys.js';
import { movementTime, nextReport, remotePosition } from './movement.js';
import { leaveWay, loadWay, walk, wayEvent } from './way.js';
import { beginJump, jumpHeight } from '../three/travel.js';
import { Actor } from '../three/actor.js';
import { keepClear } from '../three/clear.js';
import { damp, ease, glowMaterial } from '../three/kit.js';
import { createEncounters } from '../three/encounters.js';
import { floorReady, loadFloor } from '../three/foes/index.js';
import { asuraRush, strikeWith } from '../three/spells.js';
import { Vfx } from '../three/vfx.js';
import { loadWeapons } from '../three/forge/load.js';
import { net } from '../net/socket.js';
import { Auras } from './auras.js';
import { auraColor } from '../three/buffAuras.js';
import { ATTACK_STYLE } from './attackStyle.js';
import { rageArt } from './rageArt.js';
import { BossEffects, bossImpact } from './bossEffects.js';
import { blowStyle, placeBlow } from './blows.js';
import { showBlast, showCast, showCombo, showResisted } from './casting.js';
import { castOffer, stopCast } from './castClock.js';
import { Shots, lob, showLanding } from './shots.js';
import { statusColor } from '../components/icons.jsx';
import { ALLY_SIGNS, signOrder } from './signs.js';
import { doorSound, endCombatSound, prepareCombatSound, sfx } from './sound.js';
import { useFight } from './store.js';
import { GOLD, Mark, RED } from './telegraph.js';
import { Unseen } from './unseen.js';

/** What a hero shouts out when something bad takes hold of them. */
const SUFFER = { burn: 'Burning', poison: 'Poisoned', bleed: 'Bleeding', stun: 'Stunned', frightened: 'Frightened', slow: 'Slowed', weaken: 'Weakened', sunder: 'Sundered', mark: 'Marked' };
/** What is pressed up to this long too soon, in seconds, happens as soon as it can. */
const SOON = 0.1;
/** So many signs fit above the bar of a lesser enemy; on a phone one less. */
const ABOVE_BAR = 4;
const STATUS_GLOW = { burn: '#ff8a3a', poison: '#7fd860', bleed: '#e0506a', slow: '#8fdcff', stun: '#fff0c8', guard: '#a4bcf0', aegis: '#dbe4ff', oath: '#a8c4ff', regen: '#7fe8a4', might: '#ffc49a', keen: '#fff0c8', swift: '#9fdcff', tempo: '#b9a8ff', flow: '#7fc0ff', taunt: '#d8b4c0' };
/** Drawn after everything solid and before the hero itself, and only where it is hidden. */
const GHOST = new THREE.MeshBasicMaterial({ color: '#4fd6bd', depthFunc: THREE.GreaterDepth, depthWrite: false, fog: false });
const V = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const plane = new THREE.Plane(UP, 0);
const ray = new THREE.Raycaster();
const lerp = (a, b, k) => a + (b - a) * k;
const turnTo = (from, to, k) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * k;

/** Seen from high up, a little behind: ground shapes stay readable and the arena fits. */
const VIEW = new THREE.Vector3(0, 15.5, 11.6);
/** Half the height of the picture for every unit between the camera and what it shows. */
const HALF = Math.tan(THREE.MathUtils.degToRad(20));
/** Pixels at the top and at the bottom of the screen where the boss's bar and the keys lie: with a keyboard, on a phone upright and on its side. */
const COVERED = { keys: [100, 232], upright: [180, 250], aside: [70, 20] };
/** Where the first enemies will come in, looked at before they do. */
const HALL = { x: 0, z: -5.3 };

export class Game {
  constructor({ fightId, layer, calm = false, arenaMode }) {
    prepareCombatSound();
    this.arenaMode = arenaMode;
    this.onSpan = !!PVP[arenaMode]?.teamSize;
    this.fightId = fightId;
    this.layer = layer;
    this.calm = calm;
    // Reserve the same space as Hud even before the player's first tap.
    this.touchHud = window.matchMedia('(hover: none) and (pointer: coarse)');
    this.root = new THREE.Group();
    this.encounters = [];
    this.encounterArt = createEncounters(this, Actor);
    this.ground = ARENA;
    this.spirits = spiritArt(this.root);
    this.vfx = new Vfx();
    this.root.add(this.vfx.object);
    this.vfx.calm = calm;
    this.auras = new Auras(this.vfx, calm);
    this.auras.inside = (x, z) => {
      const [px, pz] = this.ground.place(x, z, -0.4);
      return px === x && pz === z;
    };
    this.unseen = new Unseen(this);
    this.units = new Map();
    this.blows = new Set();
    this.marks = new Map();
    this.shots = new Shots(this.root);
    this.bossEffects = new BossEffects(this.root);
    this.rings = new Map();
    this.frames = [];
    this.later = [];
    this.watchers = new Set();
    /** When each key was last pressed, for the HUD. */
    this.pressed = {};
    this.view = new TrailCamera({ touch: this.touchHud.matches });
    this.focus = new THREE.Vector3(0, 0, 5.35);
    this.near = 1;
    /** Whom the camera leans to and how much, and how far it moves on to have all in the picture that must be seen. */
    this.lean = { x: 0, z: 0, share: 0, k: 0 };
    this.shift = { x: 0, z: 0 };
    this.shake = 0;
    this.sentAt = 0;
    this.hudAt = 0;
    this.me = null;
    this.over = false;
    this.input = null;
    this.buildReticle();
    this.hurt = document.createElement('div');
    this.hurt.className = 'edge is-hurt';
    layer.append(this.hurt);
    this.footing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8ff0dc', transparent: true, opacity: 0.6, depthWrite: false }));
    this.footing.visible = false;
    this.root.add(this.footing);
    this.off = [
      net.on('arena.queue', m => {
        if (!this.onSpan || m.mode !== arenaMode) return;
        if (this.me) {
          this.clear();
          this.me = null;
          this.input?.clear();
        }
        useFight.setState({ phase: 'loading', queue: m, problem: null, arena: null });
      }),
      net.on(arenaMode ? 'arena.state' : 'fight.state', (m) => this.load(m)),
      net.on(arenaMode ? 'arena.frame' : 'f', (m) => this.receive(m)),
      net.on('clock', ({ lost }) => this.turnBack(lost)),
      net.on('fight.end', ({ result }) => this.end(result)),
      net.on('error', (m) => m.re?.startsWith(arenaMode ? 'arena.' : 'fight') && this.trouble(m)),
      net.on('open', () => this.join()),
      net.on('close', () => !this.over && useFight.setState(net.aside() ? { problem: { message: 'This hero is being played in another window.' } } : { offline: true })),
    ];
    // Whoever opens a fight wants to play it here.
    net.takeOver();
  }

  // ================================================================ before the fight

  /** Runs `go` once the enemies of the floor can be drawn. */
  fetchFoes(floorId, go) {
    // The wandering strongbox can be a mimic from the Sunken Barracks.
    Promise.all([loadFloor(floorId), loadFloor(3)]).then(() => !this.closed && go(), (err) => {
      console.error(err);
      if (!this.closed) useFight.setState({ problem: {
        message: `Couldn’t load the enemies for Floor ${floorId}. Reload the game to try again.`,
        reload: true,
      } });
    });
  }

  /**
   * Draw everything this floor can show once, behind the loading screen. Only then is the server told that this
   * player is ready: nothing may stutter for the first time in the middle of a blow. `pictures` settles as true
   * when those on the keys are there, or as false when they take too long.
   */
  rehearse(floorId, pictures) {
    pictures.then((there) => (this.painted = there));
    this.fetchFoes(floorId, () => this.drawAll(floorOf(floorId)));
  }
  drawAll(floor) {
    const kinds = ['warrior', 'bard', floor.boss, ...floor.minions];
    this.troupe = kinds.map((kind, i) => {
      const actor = new Actor(kind, { vault: floor.id===1 && !this.arenaMode });
      actor.object.position.set((i - kinds.length / 2) * 2, 0, -2);
      actor.object.traverse((o) => (o.frustumCulled = false));
      this.root.add(actor.object);
      return actor;
    });
    this.haunt(this.troupe[0]);
    this.unseen.rehearse(this.troupe[1]);
    this.props = [new Mark({ k: 'circle', x: 0, z: 0, r: 2 }, RED)];
    this.props[0].uniforms.alpha.value = 1;
    this.root.add(this.props[0].object);
    this.shots.rehearse(true);
    this.reticle.visible = true;
    this.footing.visible = true;
    this.vfx.rehearse(new THREE.Vector3(0, 0.5, 0));
    // Compile the shared aura shader under the loading screen.
    const bearer = { kind: 'hero', actor: this.troupe[0], st: new Map([['guard', { until: null }]]) };
    this.auras.blessings.update([bearer], bearer, 0, this.camera ?? new THREE.Camera());
    // The browser prepares styled text on first use as well.
    this.words = ['damage', 'crit', 'hurt', 'heal', 'burn', 'poison', 'bleed', 'note', 'good', 'block', 'perfect', 'strong', 'low', 'combo', 'turn', 'unseen', 'seen', 'ambush'].map((tone, i) => {
      const el = document.createElement('div');
      el.className = `fight-float is-${tone}`;
      el.style.cssText = `left: ${8 + i * 5}%; top: 60%; animation: none; opacity: 0.02`;
      el.innerHTML = tone === 'crit' ? '<b>CRIT</b>1234' : '0123456789<small>ms</small>';
      this.layer.append(el);
      return el;
    });
    this.hurt.style.opacity = 0.02;
    this.drawn = 0;
  }
  /** Called after each frame has been drawn. */
  rendered(gl) {
    if (this.ready || this.closed || !this.troupe || this.painted === undefined || ++this.drawn < 3) return;
    // Reading a pixel back waits until the graphics card has really finished.
    const c = gl.getContext();
    c.readPixels(0, 0, 1, 1, c.RGBA, c.UNSIGNED_BYTE, new Uint8Array(4));
    this.vfx.settle();
    this.auras.blessings.clear();
    this.unseen.settle();
    for (const a of this.troupe) {
      a.object.visible = false;
      a.object.traverse((o) => (o.frustumCulled = true));
    }
    this.props[0].object.visible = false;
    for (const el of this.words) el.remove();
    this.hurt.style.opacity = '';
    this.shots.rehearse(false);
    this.reticle.visible = false;
    this.footing.visible = false;
    this.enter();
  }
  enter() {
    this.ready = true;
    this.join();
  }

  join() {
    if (!this.ready || this.over || !net.online()) return;
    useFight.setState({ offline: false });
    net.send(this.arenaMode ? { t: 'arena.join', mode: this.arenaMode } : { t: 'fight.join', fightId: this.fightId });
  }
  trouble(m) {
    if (m.code === 'no_room') return void setTimeout(() => this.join(), 1200);
    if (!this.over) useFight.setState({ problem: { message: m.message } });
  }

  close() {
    endCombatSound();
    if (this.arenaMode && this.ready) net.send({ t: 'arena.leave', mode: this.arenaMode });
    this.closed = true;
    for (const f of this.off) f();
    net.stopClock();
    clearTimeout(this.endTimer);
    this.clear();
    this.unseen.close();
    for (const a of this.troupe ?? []) a.dispose();
    for (const p of this.props ?? []) p.dispose();
    this.encounterArt.dispose();
    this.spirits.dispose();
    this.auras.blessings.dispose();
    this.vfx.dispose();
    this.shots.dispose();
    this.bossEffects.dispose();
    for (const m of [this.reticle, this.footing]) {
      m.geometry.dispose();
      m.material.dispose();
    }
    this.layer.replaceChildren();
  }
  clear() {
    leaveWay(this);
    for (const u of this.units.values()) this.drop(u);
    this.units.clear();
    this.boss = this.miniboss = null;
    for (const m of this.marks.values()) m.mark?.dispose();
    this.marks.clear();
    for (const r of this.rings.values()) this.dropRing(r);
    this.rings.clear();
    this.shots.clear();
    this.auras.clear();
    this.unseen.clear();
    this.frames = [];
    this.later = [];
  }

  // ================================================================ state from the server

  load({ now, fight }) {
    // Without a rehearsal nobody has fetched them yet. The state is old by then: ask for it again.
    if (!floorReady(fight.floorId) || !floorReady(3)) return void this.fetchFoes(fight.floorId, () => this.join());
    net.syncClock(now);
    this.clear();
    this.floorId = fight.floorId;
    this.view.allowIso = !this.arenaMode && this.floorId === 1;
    if (!this.view.allowIso) this.view.iso = false;
    this.stage = fight.stage;
    this.encounters = fight.encounters ?? [];
    this.walked = fight.walked ?? 0;
    const floor = floorOf(fight.floorId);
    loadWay(this, floor, fight.way);
    if (this.onSpan) {
      this.ground = SPAN;
      frameRoom(SPAN);
      this.framed = false;
    }
    if (this.arenaMode) this.over = !!fight.arena?.result;
    this.team = fight.arena && fight.units.find(v => v.id === fight.me.id)?.team;
    this.largeParty = !this.arenaMode && fight.units.filter((v) => v.kind === 'hero').length > 5;
    for (const v of fight.units) this.add(v);
    this.frames.push({ t: now, rows: new Map(fight.u.map((r) => [r[0], r])) });
    for (const [id, row] of this.frames[0].rows) this.place(this.units.get(id), row);
    const u = this.units.get(fight.me.id);
    const m = fight.me;
    this.me = {
      bar: m.bar, grantedSkill: m.grantedSkill, mods: m.mods, baseAttrs: m.baseAttrs, jobBonus: m.jobBonus,
      u, id: m.id, classId: u.view.classId, attrs: m.stats.attrs, bound: m.bound ?? {}, freeCasts: m.freeCasts ?? {}, stats: m.stats, skills: m.skills, levels: m.levels, ready: { ...m.ready }, waits: {}, charges: m.charges, maxCharges: m.maxCharges, chargeAt: m.chargeAt,
      potions: { ...m.potions }, potionAt: { ...m.potionAt }, x: m.x, z: m.z, yaw: u.yaw, busyUntil: 0, givesWay: Infinity, lockUntil: 0, lastDodge: -9, rollAt: null, dash: null, buffered: null, mana: m.stats.mana, down: u.down,
    };
    if (m.casting && (m.casting.channelUntil ?? m.casting.hit) > now) {
      this.me.busyUntil = m.busy;
      showCast(this, u, this.skill(m.casting.s), m.casting);
    }
    if (m.keys && this.input) {
      this.input.order = keyOrder(m.keys.slice(1));
    }
    this.auras.me = u;
    const repeatSlot = m.skills.findIndex(id => SKILLS[id]?.attackPaced);
    if (repeatSlot > 0) this.me.repeat = { key: 'skill' + repeatSlot, id: m.skills[repeatSlot] };
    this.order = signOrder(m.skills, (id) => this.skill(id));
    this.me.allyId = null;
    this.me.helps = m.skills.some((id) => {
      const skill = this.skill(id);
      return targetedAid(skill) || this.healingCircle(skill);
    });
    for (const b of fight.blows) this.warn(b);
    for (const s of [...fight.shots, ...fight.rings]) this.on(s);
    for (const f of fight.fields) this.auras.field(f, f.by === m.id);
    for (const s of fight.songs) this.auras.song(s, s.by === m.id);
    useFight.setState({
      arena: fight.arena ?? null, phase: 'live', offline: false, problem: null, floorId: fight.floorId, monsterLevel: fight.monsterLevel, difficultyId: fight.difficultyId, boss: null,
      ...(fight.stage === 'intro' && { banner: { key: 'intro', title: floor.name, sub: `Floor ${floor.id}${fight.difficultyId === 'normal' ? '' : `, ${difficultyOf(fight.difficultyId).name}`}`, tone: 'floor' } }),
    });
    // The names say who the others are; a ring on the floor says which one is you.
    u.bar.el.remove();
    u.bar = null;
    this.footing.visible = true;
    if (this.onSpan) this.footing.material.color.set(this.team === 'dawn' ? '#61e7ff' : '#ff9072');
    this.haunt(u.actor);
    this.unseen.expect(u);
    this.refreshHud(true);
  }

  receive({ now, u, e, arena }) {
    if (!this.me) return;
    if (arena) {
      for (const g of arena.guards) {
        const unit = this.units.get(g.id);
        if (unit) unit.maxHp = g.maxHp;
      }
      if (arena.result) {
        this.over = true;
        this.input?.clear();
      }
      useFight.setState({ arena });
    }
    this.frames.push({ t: now, rows: new Map(u.map((r) => [r[0], r])) });
    while (this.frames.length > 2 && this.frames[1].t < now - 1) this.frames.shift();
    for (const ev of e) this.on(ev);
    for (const r of u) {
      const unit = this.units.get(r[0]);
      if (unit) this.apply(unit, r);
      // While the room moves a frightened hero, keep local control ready to resume at that spot.
      if (unit === this.me.u && heroControlled(unit)) Object.assign(this.me, { x: r[1], z: r[2], yaw: r[3] });
    }
    // No later snapshot will clear expired buffs or HP after the final hit.
    if (this.over || now - this.hudAt > 0.06) {
      this.hudAt = now;
      this.refreshHud();
    }
  }

  /** Room time lost some seconds. What this hero is doing goes on, and nothing waits for a moment that has moved away. */
  turnBack(lost) {
    const m = this.me;
    if (!m) return;
    const now = net.now();
    this.sentAt = 0;
    if (m.dash) m.dash.until -= lost;
    m.rollUntil -= lost;
    m.rollAt = null;
    m.lastDodge = Math.min(m.lastDodge, now);
    m.chargeAt = Math.min(m.chargeAt, now + dodgeRecharge(m.stats));
    m.lockUntil = Math.min(m.lockUntil, now + PARRY.recover);
    if (!m.u.casting) m.busyUntil = Math.min(m.busyUntil, now + 0.5);
  }

  /** Everything in a snapshot except the position, which is played back smoothly in update(). */
  apply(u, [, , , yaw, hp, shield, res, bits]) {
    Object.assign(u, { hp, shield, res, bits, rawYaw: yaw });
    const down = !!(bits & UNIT_FLAG.down);
    if (down !== u.down) {
      u.down = down;
      if (down) {
        u.st.clear();
        u.actor.move = null;
        u.actor.fall();
      } else u.actor.rise();
    }
    const share = shield / u.maxHp;
    if (share > 0 !== !!u.shielded || share > (u.shielded ?? 0) + 0.02) {
      this.auras.shield(u, share);
      u.shielded = share;
    }
    u.veiled = u.kind === 'hero' && !down && u.has('veil');
    u.actor.tired = u.kind === 'hero' ? (hp < u.maxHp * 0.3 && !down ? 1 : 0) : bits & UNIT_FLAG.broken ? 1 : 0;
    if (u.bar) {
      u.bar.fill.style.transform = `scaleX(${Math.max(0, hp / u.maxHp)})`;
      u.bar.el.classList.toggle('is-down', down);
      if (u.bar.signs) this.signs(u);
    }
  }
  place(u, [, x, z, yaw, ...rest]) {
    if (!u) return;
    Object.assign(u, { x, z, yaw });
    u.actor.object.position.set(x, 0, z);
    u.actor.object.rotation.y = yaw;
    this.apply(u, [0, 0, 0, yaw, ...rest]);
  }

  add(v, patrol) {
    this.units.get(v.id) && this.drop(this.units.get(v.id));
    const hero = v.kind === 'hero';
    // The boss was already built for the rehearsal; the minions there stay in the wings to keep their materials ready.
    const spare = v.boss ? (this.troupe ?? []).findIndex((a) => a.kind === v.enemyId) : -1;
    const reflection = v.mirrorOf && this.units.get(v.mirrorOf)?.view;
    const actor = spare >= 0 ? this.troupe.splice(spare, 1)[0] : patrol ?? new Actor(reflection?.classId ?? (hero ? v.classId : v.enemyId), { vault: this.floorId===1 && !this.arenaMode, scale: v.guardian ? 2 : v.miniboss ? MINIBOSS_SCALE : 1, look: reflection?.look ?? v.look, elite: v.crowned, phase: v.id * 1.7 });
    actor.object.visible = true;
    const u = { id: v.id, kind: v.kind, view: v, actor, st: new Map(), sums: {}, maxHp: v.maxHp, hp: v.maxHp, shield: 0, ward: v.ward ?? 0, res: 0, bits: 0, x: v.x ?? 0, z: v.z ?? 0, yaw: v.yaw ?? 0, rawYaw: v.yaw ?? 0, radius: hero ? BODY : v.radius, throws: actor.throws, down: false, name: hero ? v.name : reflection ? 'Echo of ' + reflection.name : ENEMIES[v.enemyId].name, override: null };
    // Statuses come with their times. One that runs out is not told.
    for (const s of v.st ?? []) u.st.set(s.s, { until: s.until, span: s.until - net.now(), v: s.v ?? 0, by: s.by, raised: s.raised });
    u.wardSpan = u.ward - net.now();
    u.has = (id) => { const s = u.st.get(id); return !!s && (s.until === null || s.until > net.now()); };
    u.value = (id) => (u.has(id) ? (u.st.get(id)?.v ?? 0) : 0);
    actor.object.position.set(u.x, 0, u.z);
    actor.object.rotation.y = u.yaw;
    this.root.add(actor.object);
    if (hero && v.classId === 'necromancer') u.summons = raisedMonsters(this.root, u, Actor);
    if (v.guardian) u.name = v.name;
    if (v.rareName) u.name = v.rareName;
    if (this.arenaMode) {
      u.hostile = v.team !== this.team;
      if (v.guardian) {
        for (const part of actor.base) {
          part.color.set(v.team === 'dawn' ? '#148eb0' : '#bc4221');
          part.power = .38;
        }
        actor.applyFlash();
      }
    }
    if (v.boss) this.boss = u;
    else if (v.miniboss) {
      this.miniboss = u;
      u.name = v.miniboss.name;
      u.wakeAt = v.wake;
      if (v.miniRageAt) this.enrageMini(u, v.miniRageAt);
    } else u.bar = this.makeBar(u);
    if (v.rageAt) this.showRage(u, v.rageAt);
    this.units.set(v.id, u);
    return u;
  }
  /** Where something stands in front of the player's own hero, its outline shows through. */
  haunt(actor) {
    const solid = [];
    actor.object.traverse((o) => o.isMesh && !o.material.transparent && solid.push(o));
    for (const mesh of solid) {
      const ghost = new THREE.Mesh(mesh.geometry, GHOST);
      ghost.renderOrder = 1;
      mesh.renderOrder = 2;
      mesh.add(ghost);
    }
  }
  // Split parties share a fight. Only heroes in the chamber frame its chief.
  inChamber(u) {
    const room = u?.view.miniboss;
    return !room || (this.me && Math.hypot(this.me.x - room.x, this.me.z - room.z) <= room.r + .75);
  }
  featuredBoss() {
    if (this.boss && !this.boss.gone) return this.boss;
    const mini = this.miniboss;
    return mini && !mini.gone && this.inChamber(mini) ? mini : null;
  }
  enrageMini(u, at) {
    u.miniRageAt = at;
    u.rageArt ??= rageArt(u, this);
  }
  showRage(u, until) {
    u.rageAt = u.wakeAt = until;
    u.rageArt ??= rageArt(u, this);
  }
  drop(u) {
    if (this.miniboss === u) this.miniboss = null;
    if (this.boss === u) this.boss = null;
    u.rageArt?.dispose();
    this.auras.forget(u);
    this.unseen.forget(u);
    u.summons?.dispose();
    u.actor.dispose();
    u.bar?.el.remove();
  }
  makeBar(u) {
    const el = document.createElement('div');
    el.className = `fight-bar ${u.kind === 'hero' ? 'is-hero' : 'is-foe'}`;
    if (this.arenaMode) {
      el.classList.add(u.hostile ? 'is-hostile' : 'is-friendly');
      if (this.onSpan) el.dataset.team = u.view.team;
    }
    if (u.kind === 'hero' || u.view.guardian) {
      const name = document.createElement('span');
      // Hero IDs are one-based party slots and stay the same across reconnects.
      el.classList.toggle('is-numbered', this.largeParty);
      name.textContent = this.largeParty ? u.id : this.arenaMode && !u.view.guardian ? u.name + ' · ' + u.view.level : u.name;
      el.append(name);
    }
    let signs = null;
    if (u.kind === 'foe' && !u.view.guardian) {
      const level = document.createElement('span');
      level.className = u.view.crowned ? 'enemy-level is-elite' : 'enemy-level';
      level.textContent = `${u.view.crowned && !u.view.traits ? '♛ Elite · ' : ''}Lv. ${u.view.level}`;
      el.append(level);
      signs = document.createElement('em');
      el.append(signs);
    }
    const track = document.createElement('i');
    const fill = document.createElement('b');
    track.append(fill);
    el.append(track);
    this.layer.append(el);
    return { el, fill, signs, shown: '' };
  }
  /** What an enemy carries, what one of the player's keys could use first: see lasting(). */
  carried(u, now) {
    return this.lasting(u, now).sort((a, b) => this.order.indexOf(a.id) - this.order.indexOf(b.id));
  }
  /** Small signs above an enemy's bar, each with the seconds left. The drawings are in the page once, put there by the HUD. */
  signs(u) {
    if (!this.order) return;
    const now = net.now();
    const { bar } = u;
    const list = u.gone ? [] : this.carried(u, now).slice(0, ABOVE_BAR - (this.input?.touch ? 1 : 0));
    const key = list.map((s) => s.id).join();
    if (key !== bar.shown) {
      bar.shown = key;
      bar.signs.innerHTML = list.map(({ id }) => `<span style="--sign: ${statusColor(id)}"><svg viewBox="0 0 24 24"><use href="#sign-${id}"/></svg><small></small><s></s></span>`).join('');
    }
    list.forEach(({ until, span }, i) => {
      const el = bar.signs.children[i];
      const [, text, rest] = el.children;
      const left = until === null ? null : Math.max(0, until - now);
      const words = left === null ? '' : String(Math.ceil(left));
      if (text.textContent !== words) text.textContent = words;
      rest.style.transform = `scaleX(${left === null ? 1 : Math.min(1, left / Math.max(span, 0.1)).toFixed(2)})`;
    });
  }

  // ================================================================ events

  /** Run something at a moment on the room's clock. */
  at(t, fn) {
    if (t <= net.now()) fn();
    else this.later.push({ t, fn });
  }
  banner(banner) {
    useFight.setState({ banner: { key: Math.random(), ...banner } });
  }

  monsterSound(unit, action) {
    if (!this.me || unit?.kind !== 'foe' || unit.view.mirrorOf || unit.gone || !this.inChamber(unit)) return;
    sfx.monster(ENEMIES[unit.view.enemyId], action, Math.hypot(unit.x - this.me.x, unit.z - this.me.z));
  }

  on(e) {
    const u = this.units.get(e.id);
    const mine = e.id === this.me?.id;
    const previousPuzzle = this.path?.puzzle;
    if (this.path) wayEvent(this, e);
    if (e.k === 'gate' && e.climb != null) this.endTravel();
    switch (e.k) {
      case 'puzzle':
        this.input?.clear();
        if (e.puzzle?.version === previousPuzzle?.version) break;
        if (e.puzzle?.mistake) sfx.hurt();
        else if (e.puzzle?.mode === 'reward' || e.puzzle?.mode === 'choice') sfx.found();
        break;
      case 'encounters':
        this.encounters = e.encounters;
        break;
      case 'go':
        if (this.path?.gate?.at && !e.asura) break;
        for (const [id, x, z] of e.list) {
          const who = this.units.get(id);
          if (!who) continue;
          const own = id === this.me.id;
          if (own) {
            // Acknowledge the landing immediately. Only the model interpolates.
            Object.assign(this.me, { x, z, dash: null, rollUntil: 0 });
            if (this.onSpan && !e.asura) this.framed = false;
          }
          who.actor.move = null;
          if (e.asura) {
            if (!who.down && this.inSight(who)) {
              this.vfx.dimly(own ? 1 : .48, own ? 1 : .4, () =>
                asuraRush(this.vfx, who.actor, e.asura, x, z, this.calm));
              if (own) this.jolt(.32);
            }
          } else {
            this.puff(who.x, who.z, '#b797ff', 12, 0.45);
            this.puff(x, z, '#d2bdff', 18, 0.7);
          }
        }
        break;
      case 'strokes':
        if (mine) Object.assign(this.me, { strokes: e.n, strokeUntil: e.until });
        break;
      case 'binding': {
        const color = ({ burntGround: '#ff8039', thinIce: '#92dfff', putItDown: '#81ffba', spilledCup: '#44acee' })[e.skill] ?? '#e5b1ff';
        const at = new THREE.Vector3(e.x, 0.06, e.z);
        this.vfx.ring(at, color, { to: e.r ?? 1, life: 0.55 });
        if (e.skill === 'putItDown' && e.time) this.vfx.ground.add('light', { at, reach: e.r, color, life: e.time });
        if (e.skill === 'standIn') this.vfx.pillar(at, color, { height: 1.9, life: e.time, radius: 0.45 });
        if (e.skill === 'thinIce') for (let i = 0; i < e.len; i += 0.65) {
          const p = { x: e.x + Math.sin(e.yaw) * i, z: e.z + Math.cos(e.yaw) * i };
          this.vfx.ground.add('light', { at: p, reach: e.w / 2, color, life: e.time });
        }
        if (mine && u) this.float(u, BOUND[e.skill].name, 'note');
        break;
      }
      case 'freeCasts':
        if (mine) this.me.freeCasts = e.freeCasts;
        break;
      case 'journey':
        this.float(this.me.u, e.message, 'note');
        break;
      case 'stage':
        this.onStage(e);
        break;
      case 'throwRock':
        u?.actor.play('heavy');
        break;
      case 'boulderHit':
        this.vfx.ring(new THREE.Vector3(e.x, .08, e.z), '#ff9e54', { to: BOULDER.radius, life: .4, width: .28 });
        this.puff(e.x, e.z, '#ffad63', 28, 1.4);
        if (Math.hypot(e.x - this.me.x, e.z - this.me.z) < 14) sfx.bossStrike('earth');
        break;
      case 'slam':
        if (u) {
          u.actor.play('heavy');
          this.vfx.ring(u.actor.at(0).setY(.08), '#ffb867', { to: 5, life: .42, width: .26 });
          if (Math.hypot(u.x - this.me.x, u.z - this.me.z) < 18) sfx.bossStrike('earth');
        }
        break;
      case 'spawn': {
        if (this.arenaMode && this.units.has(e.unit.id)) break;
        const s = this.add(e.unit, e.patrol ? this.encounterArt.claim(e.patrol) : undefined);
        if (e.patrol) break;
        const cinematic = e.unit.boss && !this.arenaMode;
        if (cinematic) revealBoss(this, s, e, net.now());
        else {
          this.vfx.pillar(V.set(s.x, 0, s.z), '#b48cff', { radius: s.radius * 1.3, height: 4, life: 0.8 });
          this.puff(s.x, s.z, '#b48cff', 24, s.radius);
          s.risenAt = e.at;
        }
        s.wakeAt = e.wake;
        if (e.unit.boss || (e.unit.miniboss && this.inChamber(s))) {
          const def = ENEMIES[e.unit.enemyId];
          const title = e.unit.miniboss ? 'Miniboss' : def.title;
          if (!cinematic) this.banner({ title: s.name, sub: `Lv. ${e.unit.level} · ${title}`, tone: 'boss' });
          sfx.boss();
          this.monsterSound(s, 'Attack');
          if (!cinematic) this.jolt(0.6);
          this.at(e.wake - 0.9, () => !s.gone && (!cinematic || net.now() < e.wake - .4) && this.inChamber(s) && s.actor.play('cast'));
        }
        break;
      }
      case 'die':
        if (!u) break;
        this.monsterSound(u, 'Down');
        u.gone = true;
        u.actor.relax();
        u.actor.die();
        u.bar?.el.remove();
        this.vfx.shatter(u.actor);
        this.auras.forget(u);
        if (u.view.boss || (u.view.miniboss && this.inChamber(u))) {
          this.jolt(1);
          this.vfx.ring(u.actor.at(0).setY(0.06), '#ffd9a0', { to: 10, life: 1.1, width: 0.2 });
          this.vfx.flare(u.actor.at(0.5), '#ffd9a0', 9, 0.5);
          sfx.broken();
        }
        this.later.push({ t: net.now() + 1.7, fn: () => {
          this.drop(u);
          if (this.units.get(u.id) === u) this.units.delete(u.id);
        } });
        break;
      case 'left':
        if (!u || mine) break;
        this.puff(u.x, u.z, '#a99bc7', 20, 0.5);
        this.drop(u);
        this.units.delete(u.id);
        if (this.me?.allyId === u.id) this.me.allyId = null;
        break;
      case 'warn':
        this.warn(e);
        break;
      case 'lock': {
        const m = this.marks.get(e.id);
        if (!m) break;
        m.track = false;
        if (e.aim != null) {
          m.aim = e.aim;
          break;
        }
        m.s = e.s;
        m.mark?.set(e.s);
        if (e.go) this.carry(m, e.go);
        break;
      }
      case 'cancel':
        for (const id of e.ids) this.unwarn(id);
        break;
      case 'shots':
        this.shots.add(e, e.by === this.me?.id, this.units.get(e.by));
        break;
      case 'gone': {
        const s = this.shots.take(e.id);
        const at = V.set(e.x, 0.9, e.z).clone();
        if (e.blast) {
          const own = s?.own ?? true;
          showBlast(this, at, s, e.blast, own);
        } else this.vfx.emit({ at, n: 9, color: s?.spark ?? '#fff', speed: 3.5, up: 1, life: 0.35, size: 0.045 });
        break;
      }
      case 'ring': {
        const source = this.units.get(e.by);
        const school = (source?.view.boss || source?.view.miniboss) && ENEMIES[source.view.enemyId].property;
        const tint = ATTACK_STYLE[school]?.color;
        const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.55, 56, 1, true), glowMaterial(tint ?? '#ff4a5f', 1.5, { transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
        wall.position.set(e.x, 0.27, e.z);
        const mark = new Mark({ k: 'ring', x: e.x, z: e.z, r: e.r0, w: e.width }, RED, { order: 3, tint });
        this.root.add(wall, mark.object);
        this.rings.set(e.id, { ...e, wall, mark, school, foe: source });
        break;
      }
      case 'blink':
        if (!u) break;
        this.puff(u.x, u.z, '#7c5bd6', 26, u.radius);
        this.puff(e.x, e.z, '#7c5bd6', 26, u.radius);
        Object.assign(u, { x: e.x, z: e.z, yaw: e.yaw });
        u.override = { x0: e.x, z0: e.z, x1: e.x, z1: e.z, a: 0, b: net.now(), hop: 0 };
        break;
      case 'berserk':
        if (!u || u.gone || u.view.berserk) break;
        u.view.berserk = true;
        if (this.inChamber(u)) {
          u.actor.flash('#ff704d', .9);
          this.vfx.ring(u.actor.at(0).setY(.06), '#ff704d', { to:3.4, life:.6, width:.1 });
          this.float(u, 'Berserk', 'hurt');
          this.monsterSound(u, 'Attack');
        }
        break;
      case 'miniRage':
        if (!u || u.gone || u.miniRageAt) break;
        this.enrageMini(u, e.at);
        if (this.inChamber(u)) {
          u.actor.flash('#ff8456', 1.25);
          this.vfx.ring(u.actor.at(0).setY(.06), '#ffb66b', { to:5, life:.65, width:.14 });
          this.jolt(.65);
          sfx.roar(ENEMIES[u.view.enemyId]);
        }
        break;
      case 'rage':
        if (!u) break;
        for (const [id, mark] of this.marks) if (mark.foe === u) this.unwarn(id);
        this.shots.withdraw(u.id);
        for (const [id, ring] of this.rings) if (ring.foe === u) {
          this.dropRing(ring);
          this.rings.delete(id);
        }
        u.override = null;
        u.hp = e.hp;
        this.showRage(u, e.until);
        u.actor.relax();
        u.actor.play('castBig');
        this.jolt(.65);
        sfx.roar(ENEMIES[u.view.enemyId]);
        break;
      case 'enraged':
        if (!u) break;
        u.hp = e.hp;
        u.actor.flash('#ff8456', 1.25);
        this.jolt(1);
        sfx.boss();
        break;
      case 'phase':
        if (!u) break;
        u.actor.flash('#ff5a2c', 1.4);
        // Over the floor, and not in red: that means a blow is coming.
        for (let i = 0; i < 3; i++) this.vfx.ring(u.actor.at(0).setY(0.05), '#b48cff', { from: 1, to: 6, life: 0.5, width: 0.05, delay: i * 0.12 });
        this.jolt(0.6);
        sfx.boss();
        break;
      case 'cast':
        if (mine) {
          if (e.ready) this.me.ready[e.s] = e.ready;
          const pending = u?.pendingSpells?.get(e.s);
          if (pending) pending.at = e.at;
        } else if (u) {
          const s = skillAt(e.s, e.l);
          showCast(this, u, e.link ? s.again : s, e);
        }
        break;
      case 'castCancel':
        stopCast(u, e);
        if (mine) {
          this.me.ready[e.s] = e.ready ?? 0;
          this.me.busyUntil = Math.max(this.me.lockUntil, e.busy);
          this.me.mana = e.mana;
          this.me.buffered = null;
          this.float(u, e.interrupted ? 'Interrupted' : 'Cast cancelled', e.interrupted ? 'interrupted' : 'note');
        }
        break;
      case 'dodge':
        if (!mine && u) {
          u.actor.play('roll');
          u.rollYaw = Math.atan2(e.dx, e.dz);
          u.rollUntil = e.at + DODGE.time;
        }
        break;
      case 'parry':
        if (!mine) u?.actor.play('parry');
        break;
      case 'falcon': {
        const target = this.units.get(e.target);
        if (target) {
          const at = target.actor.at(.55);
          if (!this.calm && u) this.spirits.swoop(at, Math.atan2(at.x-u.actor.object.position.x,at.z-u.actor.object.position.z));
          for (const dx of [-1, 1]) this.vfx.streak(at.clone().add(new THREE.Vector3(dx * 1.2, 2.5, .6)), at, '#fff1a6', { width: .19, life: .35, power: 1.6 });
          if (mine) this.float(target, 'Falcon', 'note');
        }
        break;
      }
      case 'miss':
        if (u && e.by === this.me?.id) this.float(u, 'MISS', 'miss');
        break;
      case 'jump':
        if (!mine && u && this.onApproach) beginJump(u.actor, net.now() - e.at);
        break;
      case 'evade':
        if (!u) break;
        if (e.passive) {
          this.float(u, 'Evaded', 'good');
          break;
        }
        if (mine && e.perfect) this.me.charges = Math.min(this.me.maxCharges, this.me.charges + 1);
        if (e.perfect) this.vfx.ring(u.actor.at(0.45), '#8ff0dc', { to: 1.9, life: 0.35, width: 0.09, vertical: true });
        if (mine) this.answered(e, 'Dodged');
        break;
      case 'parried':
        this.onParried(e, u, mine);
        break;
      case 'early':
        if (!mine) break;
        this.float(u, 'Too early', 'note');
        sfx.early();
        break;
      case 'broken': {
        if (!u) break;
        u.actor.relax();
        u.actor.play('hit');
        u.actor.flash('#ffd36a', 1.6);
        const at = u.actor.at(0.6);
        this.vfx.flare(at, '#ffd36a', u.view.boss || u.view.miniboss ? 5 : 2.8, 0.35);
        this.vfx.emit({ at, n: 50, color: '#ffc21f', speed: 6.5, up: 2.5, life: 0.9, size: 0.07 });
        this.vfx.ring(at, '#ffd36a', { to: 3.4, life: 0.5, vertical: true });
        if (this.inChamber(u)) {
          this.float(u, 'Broken', 'perfect');
          this.jolt(0.7);
          sfx.broken();
        }
        break;
      }
      case 'dmg':
        this.onDamage(e, u, mine);
        break;
      case 'sequence': {
        if (!mine || !u) break;
        const label = { link: 'Linked', restore: 'Renewed', shelter: 'Fortified', finish: 'Finisher' }[e.effect];
        this.float(u, label + ' ×' + e.count, 'combo', null, e.effect === 'finish' ? '#ffd579' : '#7ce7da');
        sfx.sequence(e.effect);
        break;
      }
      case 'combo':
        if (!u) break;
        showCombo(this, u, e);
        this.sayCombo(e, u);
        break;
      case 'ambush':
        if (u) this.unseen.ambush(e, u);
        break;
      case 'shrug':
        if (u && net.now() > (u.shrugAt ?? 0)) {
          u.shrugAt = net.now() + 1.5;
          this.float(u, 'Used to it', 'shrug');
        }
        break;
      case 'heal':
        if (u) this.onHeal(e, u, mine);
        break;
      case 'cardPace':
        if (mine) this.me.stats = { ...this.me.stats, cardPace: e.pace };
        break;
      case 'cardCharge':
        if (mine) Object.assign(this.me, { charges: e.charges, chargeAt: e.chargeAt });
        break;
      case 'equipment':
        if (u) {
          u.view.look = e.look;
          loadWeapons([e.look]).then(() => {
            if (this.units.get(e.id) === u && u.view.look === e.look) u.actor.setLook(e.look);
          });
        }
        if (mine) {
          const m = this.me;
          Object.assign(m, { bound: e.bound, mods: e.mods, potions: e.potions, baseAttrs: e.baseAttrs, glide: null });
          m.bar = { ...m.bar, active: e.active, gearReady: e.ready, imprint: e.imprint };
          m.book?.clear();
          this.float(m.u, m.bar.keys[e.active]?.name ?? 'Starting gear', 'good');
        }
        break;
      case 'itemBlocked':
        if (mine) this.float(this.me.u, e.message, 'note');
        break;
      case 'quiver':
        if (mine) {
          const m = this.me;
          const arrows = e.element ? { ...m.bar.arrows, [e.element]: e.left } : m.bar.arrows;
          m.bar = { ...m.bar, arrows, quiver: e.selected, quiverReady: e.ready };
          if (!e.element || !e.left) this.float(m.u, e.selected ? ELEMENTS[e.selected].name + ' arrows' : 'Normal arrows', 'note');
        }
        break;
      case 'stats':
        if (u) {
          u.maxHp = u.view.maxHp = e.stats.hp;
          u.view.maxMana = e.stats.mana;
        }
        if (mine) {
          this.me.mana *= e.stats.mana / this.me.stats.mana;
          this.me.stats = e.stats;
          this.me.attrs = e.stats.attrs;
          this.me.book?.clear();
        }
        break;
      case 'st':
        if (u) this.onStatus(e, u, mine);
        break;
      case 'ward':
        if (u) Object.assign(u, { ward: e.until, wardSpan: e.until - net.now() });
        break;
      case 'blocked':
        if (u) this.onBlocked(e, u, mine);
        break;
      case 'ready':
        if (!mine) break;
        Object.assign(this.me.ready, e.ready);
        if (e.charges !== undefined) this.me.charges = e.charges;
        break;
      case 'field':
        this.auras.field(e, e.by === this.me?.id);
        break;
      case 'fieldEnd':
        this.auras.endField(e.id);
        break;
      case 'song':
        if (!this.auras.songs.has(`${e.by}:${e.s}`)) sfx.song(e.s, e.by === this.me?.id);
        this.auras.song(e, e.by === this.me?.id);
        break;
      case 'songEnd':
        this.auras.endSong(e.by, e.s);
        break;
      case 'potion':
        u?.actor.play('potion');
        if (mine) {
          this.me.potions[e.kind] = e.left;
          this.me.potionAt[POTIONS[e.kind].pool] = e.ready;
          if (POTIONS[e.kind]?.manaPct) this.vfx.mana(u.actor);
        }
        break;
      case 'grace':
        if (!u) break;
        this.vfx.pillar(u.actor.object.position, '#fff0cc', { radius: 0.8, height: 7, life: 1.1 });
        this.float(u, 'Grace', 'perfect');
        break;
      case 'down':
        if (!u) break;
        stopCast(u);
        this.float(u, mine ? 'You are down' : `${u.name} is down`, 'hurt');
        sfx.down();
        break;
      case 'up':
        if (!u) break;
        this.vfx.pillar(u.actor.object.position, '#dcf8dc', { radius: 0.7, height: 7, life: 1 });
        this.vfx.mend(u.actor);
        sfx.raise();
        if (mine) Object.assign(this.me, { x: u.x, z: u.z });
        break;
      case 'pull':
        if (mine && this.path && (this.path.atlas || e.regrouped)) {
          if (e.regrouped) this.path.regrouped = true;
          this.path.auto = null;
          this.framed = false;
        }
        if (mine && Math.hypot(this.me.x - e.x, this.me.z - e.z) > 0.35) Object.assign(this.me, { x: e.x, z: e.z, dash: null });
        break;
      case 'deny':
        if (mine) this.onDeny(e);
        break;
      default:
    }
  }

  endTravel() {
    this.input?.held.delete('sprint');
    this.input?.held.delete('stickSprint');
    for (const { actor } of this.heroes()) {
      actor.jumpTime = null;
      actor.sprinting = false;
    }
  }

  onStage({ stage, walked = 0 }) {
    this.walked = walked;
    if (stage === 'breath' && stage !== this.stage) doorSound('stairs');
    const wasApproach = this.onApproach;
    this.stage = stage;
    if (wasApproach && !this.onApproach) this.endTravel();
    if (stage === 'won' || stage === 'lost') {
      for (const id of [...this.marks.keys()]) this.unwarn(id);
      this.shots.clear();
      this.over = true;
      if (stage === 'won') {
        this.at(net.now() + 0.5, () => {
          for (const u of this.units.values()) if (u.kind === 'hero' && !u.down) u.actor.play('victory');
          this.banner({ title: 'Floor cleared', tone: 'won' });
          sfx.win();
        });
      } else {
        this.banner({ title: 'You have fallen', tone: 'lost' });
        sfx.lose();
      }
    }
  }

  /** The result waits until the last blow has been seen. */
  end(result) {
    this.over = true;
    const shown = this.stage === 'won' ? 2600 : this.stage === 'lost' ? 1700 : 0;
    this.endTimer = setTimeout(() => {
      this.input?.clear();
      useFight.setState({ phase: 'over', result: result ?? { won: false, aborted: true, items: [], materials: {} }, offline: false, problem: null });
    }, shown);
  }

  answered({ perfect, ms }, word) {
    this.float(this.me.u, perfect ? 'Perfect' : word, perfect ? 'perfect' : 'good', ms ? `${ms} ms` : null);
    if (perfect) sfx.perfect();
  }

  onParried(e, u, mine) {
    const foe = this.units.get(e.by);
    if (e.blow) this.unwarn(e.blow);
    if (e.shot) this.shots.take(e.shot);
    if (!u) return;
    const at = u.actor.at(0.65);
    if (foe) at.lerp(V.set(foe.x, at.y, foe.z), Math.min(0.5, 0.9 / Math.max(1, Math.hypot(foe.x - u.x, foe.z - u.z))));
    this.vfx.flare(at, '#ffe2a0', e.perfect ? 3.2 : 2, 0.18);
    this.vfx.emit({ at, n: e.perfect ? 46 : 24, color: '#ffc21f', power: 2.6, speed: 7.5, up: 2, life: 0.5, size: 0.05 });
    this.vfx.ring(at, '#ffe9a8', { to: e.perfect ? 2.6 : 1.6, life: 0.28, vertical: true, width: 0.12 });
    this.vfx.glow(at, '#ffd36a', 40);
    if (foe && !e.shot) {
      foe.actor.relax();
      foe.actor.play('hit');
      foe.actor.flash('#ffd36a', 1.2);
    }
    if (!mine) return;
    this.me.lockUntil += PARRY.free - PARRY.recover;
    if (!this.me.u.casting) this.me.busyUntil = this.me.lockUntil;
    this.freeze = e.perfect ? 0.09 : 0.05;
    this.jolt(e.perfect ? 0.45 : 0.25);
    sfx.parry(e.perfect);
    this.float(u, e.perfect ? 'Perfect parry' : 'Parried', e.perfect ? 'perfect' : 'good', e.ms ? `${e.ms} ms` : null);
  }

  onDamage(e, u, mine) {
    if (!u) return;
    const by = this.units.get(e.by);
    if (u.kind === 'hero' && !u.hostile && e.dot) {
      this.vfx.tick(u.actor, e.dot);
      u.actor.flash(STATUS_GLOW[e.dot], 0.5);
      if (mine) this.gather(u, e.dot, e.n);
      return;
    }
    if (u.kind === 'hero' && !u.hostile) {
      u.actor.flash('#ff3b4e', 1.3);
      if (!u.actor.clip || u.actor.clip === 'hit') u.actor.play('hit');
      this.vfx.emit({ at: u.actor.at(0.55), n: 18, color: ATTACK_STYLE[e.school]?.light ?? '#ff4a5f', speed: 4, up: 1.6, life: 0.5, size: 0.055 });
      this.float(u, String(e.n), 'hurt');
      if (mine) {
        this.jolt(0.55);
        sfx.hurt();
        this.hurt.animate([{ opacity: 1 }, { opacity: 0 }], 420);
      }
      return;
    }
    const own = e.by === this.me?.id;
    if (e.dot) {
      this.vfx.dimly(1, own ? 1 : 0.5, () => this.vfx.tick(u.actor, e.dot));
      if (own) this.gather(u, e.dot, e.n);
      return;
    }
    if (e.s === 'raiseDead') by?.summons?.strike(this.vfx, u, e.summon, net.now());
    if (own) {
      sfx.hit(e, SKILLS[e.s]?.poise > 7);
      if (!e.echo && !e.c && !e.low && e.n < u.hp) this.monsterSound(u, 'Hurt');
    }
    // A rain of needles or a storm hits many times in one moment: one spark for all of it.
    const now = performance.now();
    if (e.low) {
      if (now > (u.sparkAt ?? 0)) showResisted(this, u, by);
      u.sparkAt = now + 90;
      if (own) this.tellBlow(e, u);
      return;
    }
    if (by && e.s && !e.c && now > (u.sparkAt ?? 0)) {
      u.sparkAt = now + (own ? 45 : 90);
      this.vfx.dimly(own ? 0.5 : 0.3, own ? 0.8 : 0.35, () => strikeWith(this.vfx, SKILLS[e.s]?.fx, by.actor, u.actor, SKILLS[e.s]?.bolts));
    }
    // A boss is hit all the time: a strong flash would drown the one that has to be answered.
    u.actor.flash('#ffffff', (e.crit ? 1 : 0.6) * (u.view.boss || u.view.miniboss ? 0.35 : 1));
    if (!u.view.boss && !u.view.miniboss && !u.actor.blow) u.actor.play('hit');
    // Everyone's numbers at once would bury the warnings: allies' hits only spark.
    if (!own) return;
    this.tellBlow(e, u);
    if (e.crit) this.jolt(0.12);
    if (this.floorId === 1 && !this.arenaMode && !this.calm && e.crit && now > (u.glintAt ?? 0)) {
      u.glintAt = now + 230;
      const hit = u.actor.at(.52);
      this.vfx.arc(hit, '#ffda8b', { size: .93, life: .17, roll: -.89 });
      this.vfx.chunks(hit, '#ffb759', { n: 8, speed: 3.4, up: 2.8, size: .046, life: .32, long: 3.1 });
    }
  }

  /** Keep the damage amount and its critical marker on one moving element. */
  tellBlow(e, u) {
    const { tone, color, tag } = blowStyle(e);
    // Say "Resisted" once during a flurry, but show each critical hit.
    const now = net.now();
    const notice = e.low ? 'Resisted' : e.rate > 100 ? 'WEAK ' + e.rate + '%' : e.rate < 100 ? 'RESIST ' + e.rate + '%' : null;
    const show = notice && (notice !== u.lastMatchup || now >= (u.matchupAt ?? 0));
    if (show) {
      u.lastMatchup = notice;
      u.matchupAt = now + .85;
    }
    const el = this.float(u, String(e.n), tone, show ? notice : null, color);
    if (el && tag) {
      el.classList.add(e.echo ? 'is-echo' : 'is-crit');
      const label = document.createElement('b');
      label.textContent = tag;
      el.prepend(label);
    }
  }

  /** The name of a combo over the enemy it happened to. One cast that sets off the same on many says it once. */
  sayCombo({ c, by, with: helper, s }, u) {
    const combo = COMBOS[c];
    const me = this.me.id;
    if (by !== me && helper !== me) return;
    const key = `${c} ${by} ${s}`;
    if (this.said?.key === key && net.now() < this.said.until) return;
    this.said = { key, until: net.now() + 0.5 };
    const ally = this.units.get(by === me ? helper : by)?.name;
    const small = ally ? `with ${ally}` : combo.to ? STATUSES[combo.to.id].name : null;
    // Two names on one enemy would cover each other.
    u?.word?.remove();
    const word = this.float(u, combo.name, by === me && isStrong(combo) ? 'combo' : 'turn', small, ELEMENTS[combo.with].color);
    if (word) u.word = word;
  }

  onHeal(e, u, mine) {
    const by = this.units.get(e.by);
    // Who helped whom: a light flies from one to the other.
    if (e.n > u.maxHp * 0.03) {
      const own = mine || by === this.me.u;
      this.vfx.dimly(own ? 0.8 : 0.4, own ? 1 : 0.5, () => {
        if (by && by !== u) this.vfx.wisp(by.actor.at(0.75), u.actor.at(0.6), '#b6f5c8');
        this.vfx.mend(u.actor);
      });
      if (own) sfx.heal();
    }
    if (mine || by === this.me.u || u.view.traits) this.gather(u, 'heal', e.n);
  }

  onStatus({ s, until, v = 0, by, raised }, u, mine) {
    if (until === 0) return void u.st.delete(s);
    const fresh = !u.has(s);
    u.st.set(s, { until, span: until - net.now(), v, by, raised });
    if (!fresh) return;
    if (STATUSES[s].bad) {
      u.actor.flash(STATUS_GLOW[s] ?? statusColor(s) ?? '#d89ad0', 0.8);
      if (!mine) return;
      if (stopsHero(s)) {
        Object.assign(this.me, { dash: null, glide: null, rollUntil: 0, rollAt: null, buffered: null });
      }
      this.float(u, SUFFER[s] ?? STATUSES[s].name, 'ailment', null, statusColor(s));
      sfx.curse();
    } else if (s === 'veil') this.unseen.vanish(u, mine);
    else if (until !== null && s !== 'focus') {
      if (!mine && (!this.inSight(u) || u.has('veil'))) return;
      this.vfx.dimly(mine ? 0.8 : 0.4, mine ? 1 : 0.5, () => this.vfx.ring(u.actor.at(0).setY(0.06), auraColor(s) ?? STATUS_GLOW[s] ?? '#dbe4ff', { from: 1.3, to: 0.5, life: 0.45, width: 0.08, power: 1.1 }));
      if (mine && BUFFS[s]) this.float(u, buffLabel(s, v), 'note', null, statusColor(s));
      if (mine) sfx.boon();
    }
  }

  onBlocked(e, u, mine) {
    const foe = this.units.get(e.by);
    const at = u.actor.at(0.6);
    if (foe) at.lerp(V.set(foe.x, at.y, foe.z), Math.min(0.4, 0.8 / Math.max(1, Math.hypot(foe.x - u.x, foe.z - u.z))));
    this.vfx.dimly(mine ? 1 : 0.6, mine ? 1 : 0.6, () => {
      this.vfx.flare(at, '#dbe4ff', 2.4, 0.2);
      this.vfx.ring(at, '#eef2ff', { to: 1.7, life: 0.3, vertical: true, width: 0.14 });
      this.vfx.emit({ at, n: 34, color: '#c4d2ff', speed: 5, up: 2, gravity: 7, life: 0.8, size: 0.075 });
    });
    this.float(u, 'Blocked', 'block');
    sfx.block(mine);
  }

  /** Small amounts that keep coming are added up and shown about once a second. */
  gather(u, tone, n) {
    const sum = (u.sums[tone] ??= { n: 0, since: net.now() });
    if (!sum.n) sum.since = net.now();
    sum.n += n;
    // A real blow of healing is shown at once.
    if (tone === 'heal' && n > u.maxHp * 0.03) this.pour(u, tone, sum);
  }
  pour(u, tone, sum) {
    this.float(u, tone === 'heal' ? `+${sum.n}` : String(sum.n), tone);
    sum.n = 0;
  }

  onDeny(e) {
    const m = this.me;
    if (e.what === 'dodge') {
      Object.assign(m, { charges: e.charges, chargeAt: e.chargeAt });
    } else if (e.what === 'fullMana' && e.why === 'full') {
      this.float(m.u, 'MP already full', 'note');
    } else if (SKILLS[e.what]) {
      if (m.u.casting?.s === e.what) stopCast(m.u);
      m.ready[e.what] = e.ready;
      m.busyUntil = e.busy ?? m.busyUntil;
      if (e.why === 'mana') this.float(m.u, 'Not enough mana', 'note');
      else if (e.why === 'target') this.float(m.u, 'Check ally and range', 'note');
      else if (e.what === 'asuraStrike' && e.why.includes(' ')) this.float(m.u, e.why, 'note');
      else if (e.why === 'alone') this.float(m.u, 'Nobody to help here', 'note');
    }
  }

  // ================================================================ warnings

  warn(b) {
    const foe = this.units.get(b.by);
    const gold = !!b.parry;
    const m = { ...b, foe, casts: b.clip?.startsWith('cast') ? foe?.throws : null, gold, track: !!b.track, turn: b.turn ?? 0, lit: false, landed: false, mark: b.s && new Mark(b.s, gold ? GOLD : RED, { gold, tint: ATTACK_STYLE[b.school]?.color }) };
    if (m.mark) this.root.add(m.mark.object);
    this.marks.set(b.id, m);
    if (foe && b.clip) foe.actor.threaten(b.clip, b.t0, b.flash, b.hit);
    if (b.go) this.carry(m, b.go);
  }
  /** The attacker travels with this blow: play it on the clock instead of waiting for snapshots. */
  carry(m, [x, z, a, b]) {
    if (m.foe) m.foe.override = { x0: null, z0: null, x1: x, z1: z, a, b, hop: m.track || m.s.k === 'line' ? 0 : 2.2 };
  }
  unwarn(id) {
    const m = this.marks.get(id);
    if (!m) return;
    m.mark?.dispose();
    this.marks.delete(id);
    if (m.foe && !m.foe.gone) {
      if (![...this.marks.values()].some((o) => o.foe === m.foe)) m.foe.actor.relax();
      if (m.foe.override && net.now() < m.foe.override.a) m.foe.override = null;
    }
  }

  updateMarks(now, time) {
    for (const [id, m] of this.marks) {
      const u = m.mark?.uniforms;
      if (m.track && m.foe && m.mark) {
        Object.assign(m.s, { x: m.foe.x, z: m.foe.z, yaw: m.foe.rawYaw + m.turn });
        m.mark.set(m.s);
      }
      if (!m.lit && now >= m.flash) {
        m.lit = true;
        this.flash(m);
      }
      if (!m.landed && now >= m.hit) {
        m.landed = true;
        this.blowLands(m);
      }
      if (now > m.hit + 0.18) {
        m.mark?.dispose();
        this.marks.delete(id);
        continue;
      }
      if (!u) continue;
      u.time.value = time;
      u.aiming.value = m.track && !m.lit ? 1 : 0;
      u.alpha.value = Math.max(0, Math.min(1, (now - m.t0) / .12, (m.hit + .18 - now) / .18));
      u.lit.value = m.lit ? Math.exp(-(now - m.flash) * 9) + (now > m.hit ? 0.7 : 0) : 0;
      u.shut.value = m.lit ? Math.min(1, (now - m.flash) / (m.hit - m.flash)) : 0;
    }
  }

  flash(m) {
    if (!m.foe || !this.inChamber(m.foe)) return;
    const color = m.gold ? '#ffc21f' : '#ff2f49';
    m.foe.actor.flash(color, 1.5);
    m.foe.alarm = m.hit;
    if (m.sky && m.school && m.hit > net.now()) {
      const { color, light } = ATTACK_STYLE[m.school];
      const shape = ['holy', 'undead'].includes(m.school) ? 'sword' : m.school === 'earth' ? 'rock' : 'gem';
      this.vfx.fall(m.s, color, light, { shape, life: Math.max(.04, m.hit - net.now()), size: shape === 'sword' ? .64 : .33, from: [0, 6.2, 0] });
    } else if (m.sky && m.casts && !m.school) lob(this.vfx, m.casts, m.foe, m.s, Math.max(0.05, m.hit - net.now()));
    if (m.clip) {
      const at = m.foe.actor.at(0.95);
      this.vfx.alarm(at, color, 2.4 + m.foe.radius * 1.4, 0.22);
      if (now0 !== m.flash) sfx.flash(m.gold);
      now0 = m.flash;
    }
  }

  blowLands(m) {
    if (!this.inChamber(m.foe)) return;
    if (m.clip) this.monsterSound(m.foe, 'Attack');
    if (m.school) {
      bossImpact(this, m);
      if (m.clip) {
        if (m.gold || m.go) sfx.swing();
        else sfx.bossStrike(m.school);
        if (m.s?.k === 'circle') this.jolt(.28 * Math.max(.15, 1 - Math.hypot(m.s.x - this.me.x, m.s.z - this.me.z) / 14));
      }
      return;
    }
    if (!m.s) return;
    const big = m.s.k !== 'line' && m.s.k !== 'cone';
    if (m.s.k === 'cone' && m.foe) this.vfx.sweep(V.set(m.foe.x, 0.85, m.foe.z), '#ffd9c0', { yaw: m.s.yaw, r: m.s.r, arc: m.s.arc, life: 0.22 });
    if (m.s.k === 'circle') {
      V.set(m.s.x, 0, m.s.z);
      this.vfx.ring(V.clone().setY(0.07), '#ffb08a', { to: m.s.r, life: 0.32, width: 0.14 });
      if (m.casts?.lands) showLanding(this.vfx, m.casts, m.s, m.s.r);
      else if (m.sky) {
        this.vfx.pillar(V, '#ffcf8a', { radius: m.s.r * 0.45, height: 9, life: 0.35 });
        this.vfx.emit({ at: V.clone().setY(0.4), n: 16, color: '#ffb066', speed: 6, up: 3, life: 0.55, size: 0.06 });
      } else this.vfx.rubble(V, 6, m.s.r);
    }
    if (m.s.k === 'line') {
      const [fx, fz] = forward(m.s.yaw);
      for (let d = 1; d < Math.min(m.s.len, 22); d += 2.6) {
        const [x, z] = [m.s.x + fx * d, m.s.z + fz * d];
        if (Math.hypot(x - this.ground.x, z - this.ground.z) < this.ground.reach) this.vfx.emit({ at: new THREE.Vector3(x, 0.15, z), n: 5, color: '#ff9a7a', speed: 3, up: 3.2, life: 0.45, size: 0.06, spread: m.s.w * 0.3 });
      }
    }
    if (big && m.clip) {
      sfx.slam();
      const near = Math.hypot(m.s.x - this.me.x, m.s.z - this.me.z);
      this.jolt(0.4 * Math.max(0.2, 1 - near / 14));
    } else if (m.clip) sfx.swing();
  }

  // ================================================================ what the player does

  get onApproach() {
    return (this.stage === 'way' || (this.stage === 'wave' && !!this.path?.navigation))
      && !this.path?.gate?.at && !this.path?.puzzle;
  }
  get travelling() {
    return this.onApproach && canTravel(this.stage, this.path?.lab, this.me, this.encounters.find(e => e.atlas)?.markers);
  }
  get actionsReady() {
    return !this.path || this.stage === 'wave' || this.travelling;
  }

  /** A key or button went down. `stamp` is the event's own time. */
  press(what, stamp) {
    const m = this.me;
    if (!m || this.over || m.down || heroControlled(m.u) || !net.online()) return;
    if (what.startsWith('item')) {
      const index = Number(what.slice(4));
      if (m.bar?.keys[index]) net.send({ t: 'item', index });
      return;
    }
    if (what === 'jump') {
      if (this.travelling && beginJump(m.u.actor)) net.send({ t: 'jump', at: net.now() });
      return;
    }
    if (!this.actionsReady) return;
    this.pressed[what] = net.now();
    const at = Math.min(net.now(), net.at(stamp));
    if (what === 'attack') {
      if (!m.buffered && !this.unseen.waits(this.input)) this.cast(m.skills[0], at);
    } else if (what === 'dodge') this.dodge(at);
    else if (what === 'parry') this.parry(at);
    else if (POTIONS[what]) {
      if (m.potions[what] < 1) return void this.float(m.u, `No ${POTIONS[what].name}s`, 'note');
      net.send({ t: 'potion', id: what });
    } else {
      const key = Number(what.slice(-1));
      const id = m.skills[key];
      if (id) this.cast(id, at, true);
    }
  }
  where() {
    return { x: Math.round(this.me.x * 1000) / 1000, z: Math.round(this.me.z * 1000) / 1000 };
  }

  dodge(at) {
    const m = this.me;
    const free = Math.max(m.lastDodge + DODGE.gap, m.charges < 1 ? m.chargeAt : 0);
    m.rollAt = null;
    if (at < free || m.charges < 1) {
      if (free - at < SOON) m.rollAt = free;
      return;
    }
    let [dx, dz] = this.input.move;
    const d = Math.hypot(dx, dz);
    // Standing still, step back from where you are looking.
    if (d < 0.2) [dx, dz] = forward(m.yaw + Math.PI);
    else [dx, dz] = [dx / d, dz / d];
    net.send({ t: 'dodge', ...this.where(), dx, dz, still: d < 0.2, at });
    if (m.charges === m.maxCharges) m.chargeAt = at + dodgeRecharge(m.stats);
    m.charges -= 1;
    m.lastDodge = at;
    const now = net.now();
    const b = m.bound.space;
    if (b?.id === 'elsewhere') {
      [m.x, m.z] = this.ground.place(m.x + dx * b.distance, m.z + dz * b.distance);
      m.busyUntil = Math.max(m.busyUntil, at + b.pause);
      m.givesWay = Infinity;
      sfx.dodge();
      return;
    }
    if (b?.id === 'bothFeet') {
      m.busyUntil = Math.max(m.busyUntil, at + b.land + b.pause);
      m.givesWay = Infinity;
    }
    if (b?.id === 'longGlide') m.glide = { dx, dz, until: now + DODGE.time + b.time };
    m.dash = { x: dx, z: dz, speed: (b?.distance ?? DODGE.distance) / DODGE.time + (m.stats.cardPace?.distance ?? 0) / DODGE.time, until: now + DODGE.time };
    m.rollYaw = Math.atan2(dx, dz);
    m.rollUntil = now + DODGE.time;
    m.u.actor.play('roll');
    this.puff(m.x, m.z, '#cdbfae', 8, 0.3);
    sfx.dodge();
  }

  parry(at) {
    const m = this.me;
    if (at < m.lockUntil) return;
    net.send({ t: 'parry', ...this.where(), yaw: m.yaw, at });
    m.lockUntil = at + PARRY.recover;
    m.busyUntil = Math.max(m.busyUntil, m.lockUntil);
    m.givesWay = Math.max(m.givesWay, m.lockUntil);
    m.u.actor.play('parry');
    this.vfx.arc(m.u.actor.at(0.6), '#fff0c0', { size: 0.9, life: 0.18 });
    sfx.swing();
  }

  /** A skill of this hero as they have learned it. */
  skill(id) {
    return cardSkill(skillOf(this.me, id, this.me.levels[id] ?? 1), this.me.stats.cards, this.me.stats.cardPace);
  }

  selectAlly(id) {
    const m = this.me;
    if (!m?.helps || (id != null && this.units.get(id)?.kind !== 'hero')) return;
    m.allyId = id === m.allyId ? null : id;
    this.refreshHud();
  }

  cast(id, at, pressed = false, allyId = this.me.allyId, held = false) {
    const m = this.me;
    if (!this.actionsReady) return false;
    if (id === m.grantedSkill && !m.stats.cards?.usher) {
      if (pressed) this.float(m.u, 'Equip the weapon with The Last Usher', 'note');
      return false;
    }
    if (m.glide && this.input.held.has('dodge') && !m.bound.space.strikes) return false;
    const now = net.now();
    const free = castOffer(m.freeCasts[id], now, held);
    const original = free ? skillOf(m, free.id, free.level ?? m.levels[id] ?? 1) : this.skill(id);
    let s = free?.kind === 'answer' ? { ...original, castTime: false, wind: free.wind, dur: free.dur }
      : free?.kind === 'repeat' ? original.again ?? original : original;
    const skips = free && free.kind !== 'paid';
    const basic = id === m.skills[0];
    // A skill cuts off the rest of a basic blow that has landed.
    const hands = basic ? m.busyUntil : Math.min(m.busyUntil, m.givesWay);
    const ready = skips ? 0 : m.ready[id] ?? 0;
    // One that is still cooling when the hero is free is not waited for: that would cost blows.
    if (ready > Math.max(now, m.busyUntil) + SOON) return false;
    if (m.classId === 'monk') {
      const gate = m.u.has('openGate');
      const reason = spiritBlock(s.id, m.u.value('spiritOrbs'), m.u.has('fury'), gate, m.mana);
      if (reason) {
        if (pressed) this.float(m.u, reason, 'note');
        return false;
      }
      if (gate && s.id === 'asuraStrike') s = { ...s, wind: 0, dur: s.dur - s.wind };
    }
    if (!free && m.mana < s.mana) {
      if (pressed) this.float(m.u, 'Not enough mana', 'note');
      return false;
    }
    const aid = targetedAid(s);
    let target = allyId == null ? null : this.units.get(allyId);
    if (aid) {
      const aim = allyId == null ? this.pointerPoint() : null;
      const choice = resolveAid(aid, m, this.heroes(), allyId, aim);
      target = choice.target;
      const problem = choice.problem ?? (free?.linked?.includes(target?.id) ? 'Choose a different ally'
        : target?.bits & UNIT_FLAG.offline ? 'Ally offline' : null);
      if (problem) {
        if (pressed) this.float(m.u, problem, 'note');
        return false;
      }
      // Lock a pointed hero just like a party row, including while the cast is buffered.
      allyId = target?.id;
    }
    if (now < hands || now < ready) {
      if (pressed) m.buffered = { id, allyId };
      return false;
    }
    // A placed healing circle aims at their position. It stays on the ground after casting.
    const circle = target && !target.down && this.healingCircle(s);
    const aim = (aid || circle) && target ? target : this.aimPoint();
    const yaw = aim ? yawTo(m.x, m.z, aim.x, aim.z) : m.yaw;
    let [tx, tz] = aim ? [aim.x, aim.z] : [m.x + forward(yaw)[0] * 4, m.z + forward(yaw)[1] * 4];
    const reach = Math.hypot(tx - m.x, tz - m.z);
    if (s.range && reach > s.range) [tx, tz] = [lerp(m.x, tx, s.range / reach), lerp(m.z, tz, s.range / reach)];
    [tx, tz] = this.ground.place(tx, tz);
    const swift = m.u.value('swift');
    const { wind, dur } = spellTiming(s, m.stats, swift);
    const hit = at + wind;
    // Holding through an entrance should wait for a valid shot instead of retrying every frame.
    if (s.attackPaced && this.featuredBoss()?.wakeAt > hit &&
        landsTooSoon(s, hit, this.foes().map(f => f.view.boss || f.view.miniboss ? f.wakeAt ?? 0 : 0))) return false;
    const recipient = aid && target ? { allyId } : {};
    net.send({ t: 'cast', skill: id, ...(held && { held }), ...recipient, ...this.where(), yaw, tx, tz, at });
    m.yaw = yaw;
    if (!free) m.mana -= s.mana;
    if (free) delete m.freeCasts[id];
    m.buffered = null;
    if (!skips) {
      m.waits[id] = cooldownSeconds(s, m.stats, m.u.value('tempo'));
      if (s.cd) m.ready[id] = at + m.waits[id];
    }
    m.busyUntil = Math.max(at, m.busyUntil) + dur;
    m.stride = basic ? m.bound.blow?.pace : m.bound.blow?.skills;
    m.givesWay = basic ? at + givesWay(s, wind) : Infinity;
    showCast(this, m.u, s, { s: s.id, at, x: m.x, z: m.z, yaw, tx, tz, hit, ...recipient, ...((basic || s.attackPaced) && { duration: dur }), ...(s.channel && { channelUntil: hit + channelDuration(s) }) });
    this.travel(s, yaw, tx, tz, hit);
    return true;
  }

  /** Skills that carry the hero somewhere. */
  travel(s, yaw, tx, tz, hit) {
    const m = this.me;
    const now = net.now();
    const go = (x, z, dur) => {
      const d = Math.hypot(x - m.x, z - m.z);
      if (d > 0.05) m.dash = { x: (x - m.x) / d, z: (z - m.z) / d, speed: d / dur, until: now + dur };
    };
    if (s.kind === 'dash') {
      const [fx, fz] = forward(yaw);
      let d = s.range;
      // A bash stops at what it hits; a blade runs through.
      if (s.fx === 'impact') for (const f of this.foes()) {
        const along = (f.x - m.x) * fx + (f.z - m.z) * fz;
        const off = Math.abs((f.x - m.x) * fz - (f.z - m.z) * fx);
        if (along > 0 && off < f.radius + 0.6) d = Math.min(d, Math.max(0, along - f.radius - 0.6));
      }
      go(m.x + fx * d, m.z + fz * d, 0.2);
    } else if (s.kind === 'leap') go(tx, tz, Math.max(0.15, hit - now));
    else if (s.kind === 'blink') {
      const live = this.nearest(tx, tz);
      const prey = this.path?.atlas ? this.encounterArt.aim(tx, tz, live, s.r) : live;
      if (!prey || Math.hypot(prey.x - m.x, prey.z - m.z) > s.range + 3) return;
      const [fx, fz] = forward(prey.yaw);
      const back = prey.radius + 1;
      [m.x, m.z] = this.ground.place(prey.x - fx * back, prey.z - fz * back);
      m.yaw = yawTo(m.x, m.z, prey.x, prey.z);
    }
  }

  // ================================================================ aiming

  foes() {
    return [...this.units.values()].filter(u => !u.gone && (this.arenaMode ? u.hostile && !u.down && this.inSight(u) : u.kind === 'foe'));
  }
  inSight(u) {
    return !this.onSpan || !this.me || Math.hypot(u.x - this.me.x, u.z - this.me.z) < 21;
  }
  nearest(x, z) {
    let best = null;
    let least = Infinity;
    for (const f of this.foes()) {
      const d = Math.hypot(f.x - x, f.z - z) - f.radius;
      if (d < least) [best, least] = [f, d];
    }
    return best;
  }
  pointerPoint() {
    const { aim } = this.input;
    if (aim && this.camera) {
      ray.setFromCamera({ x: (aim.x / this.size.width) * 2 - 1, y: 1 - (aim.y / this.size.height) * 2 }, this.camera);
      // At eye level a click on a head can land many metres behind its
      // owner. Pick the nearest visible vertical body before the ground.
      if (this.view.close) {
        const { origin, direction: d } = ray.ray;
        let first = Infinity, hit = null;
        for (const u of this.units.values()) {
          if (u.gone || !this.inSight(u) || u === this.me?.u) continue;
          const x = u.x-origin.x, z = u.z-origin.z;
          const along = (x*d.x + z*d.z) / Math.max(.0001, d.x*d.x+d.z*d.z);
          if (along <= 0 || along >= first) continue;
          const y = origin.y + along*d.y;
          if (y < 0 || y > u.actor.height + .1) continue;
          if (Math.hypot(x-d.x*along,z-d.z*along) > (u.radius || BODY)) continue;
          hit = u;
          first = along;
        }
        if (hit) return { x: hit.x, z: hit.z };
      }
      const p = ray.ray.intersectPlane(plane, V);
      if (p) return { x: p.x, z: p.z };
    }
    return null;
  }
  aimPoint() {
    const pointer = this.pointerPoint();
    if (pointer) return pointer;
    const { x, z } = this.me;
    const target = this.nearest(x, z);
    return this.path?.atlas ? this.encounterArt.aim(x, z, target) : target;
  }
  heroes() {
    return [...this.units.values()].filter(u => u.kind === 'hero' && !u.hostile);
  }
  healingCircle(s) {
    return (s.kind === 'zone' || s.kind === 'field') && s.range > 1 && s.aid.some((a) => a.heal);
  }

  // ================================================================ every frame

  update(rawDt, time, camera, size) {
    if (this.closed) return;
    camera = this.view.lens(this, camera);
    this.camera = camera;
    this.size = size;
    this.plateBottom = null;
    this.vfx.camera = camera;
    const dt = Math.min(rawDt, 0.05);
    const now = net.now();
    if (this.later.length) {
      const due = this.later.filter((l) => l.t <= now);
      if (due.length) {
        this.later = this.later.filter((l) => l.t > now);
        for (const l of due) l.fn();
      }
    }
    if (this.me) {
      const climbing = this.path?.gate?.climb != null && this.path.gate.list;
      if (this.input && !climbing && !this.path?.puzzle) this.steer(dt, now, movementTime(rawDt));
      else this.view.releaseSteering();
      this.follow(now, dt);
      if (climbing) climb(this, now);
    }
    this.path?.site.update(this.calm ? time * .2 : time, camera);
    this.encounterArt.update(this.encounters, now);
    this.updateMarks(now, time);
    this.shots.update(now, dt, camera, this.vfx);
    this.updateRings(now);
    this.bossEffects.update(this.marks, this.rings, now, this.calm);
    keepClear([...this.marks.values(), ...this.rings.values()].flatMap((m) => m.mark ?? []));
    this.auras.update(now, dt, this.units);
    this.spirits.update(this.units, dt, time, this.calm);
    this.unseen.update(now, dt, time, size);
    for (const u of this.units.values()) for (const [tone, sum] of Object.entries(u.sums)) if (sum.n && now - sum.since > 0.85) this.pour(u, tone, sum);
    // A clean parry stops the animation, not the clock, for an instant.
    this.freeze = Math.max(0, (this.freeze ?? 0) - rawDt);
    const slow = this.freeze > 0 ? 0.08 : 1;
    for (const u of this.units.values()) {
      // Whoever is frozen, stunned or slowed also moves like it.
      const tempo = this.auras.ailments.tempo(u);
      u.lag = (u.lag ?? 0) + dt * (1 - tempo);
      u.actor.update(dt * slow * tempo, time - u.lag, now);
      u.summons?.update(dt, time, now);
      u.rageArt?.update(now, dt);
      if (tempo < 1) u.actor.dim(dt * slow * (1 - tempo));
      this.auras.ailments.shiver(u, time);
    }
    if (this.me) this.auras.blessings.update(this.units, this.me.u, now, camera, this.vfx.particleScale, this.calm);
    this.vfx.update(dt, time);
    this.moveCamera(dt, time);
    if (this.path?.climb) frameClimb(this);
    this.moveBars();
    for (const w of this.watchers) w(now);
  }

  steer(dt, now, elapsed) {
    const m = this.me;
    m.down = m.u.down;
    if (m.charges < m.maxCharges && now >= m.chargeAt) {
      m.charges += 1;
      m.chargeAt += dodgeRecharge(m.stats);
    }
    if (m.down || this.over || heroControlled(m.u) || !net.online()) {
      this.view.releaseSteering();
      m.buffered = null;
      m.rollAt = null;
      m.u.actor.running = 0;
      m.u.actor.sprinting = false;
      return;
    }
    const aim = this.aimPoint();
    if (aim) m.yaw = yawTo(m.x, m.z, aim.x, aim.z);
    let [ix, iz] = walk(this, ...this.input.move);
    if (m.glide && (now >= m.glide.until || !this.input.held.has('dodge'))) {
      m.glide = null;
      net.send({ t: 'glide.end' });
    }
    if (m.glide && !ix && !iz) [ix, iz] = [m.glide.dx, m.glide.dz];
    const road = this.travelling;
    const free = road && !m.dash && !m.glide && now >= m.busyUntil && !this.input.held.has('attack');
    [ix, iz] = followBends(this, ix, iz, free, dt);
    if (this.view.close && free && (ix || iz)) m.yaw = Math.atan2(ix, iz);
    const sprint = road && (this.input.held.has('sprint') || this.input.held.has('stickSprint'));
    let going = 0;
    if (m.dash && now < m.dash.until) {
      m.x += m.dash.x * m.dash.speed * dt;
      m.z += m.dash.z * m.dash.speed * dt;
    } else {
      m.dash = null;
      const speed = moveSpeed(m.stats, m.u.value('swift'), m.u.value('slow'), m.u.value('windWalker')) * (now < m.lockUntil ? 0.35 : now < m.busyUntil ? (m.stride ?? 0.5) : 1) * (m.glide ? m.bound.space.pace : 1);
      const step = speed * elapsed * (road ? this.path.lab.pace : 1) * (sprint ? SPRINT : 1);
      [m.x, m.z] = this.ground.step(m.x, m.z, ix * step, iz * step);
      going = Math.hypot(ix, iz);
      for (const f of this.foes()) {
        const d = Math.hypot(m.x - f.x, m.z - f.z);
        const room = f.radius * 0.85 + BODY * 0.6;
        if (d < room && d > 0.001) {
          m.x = f.x + ((m.x - f.x) / d) * room;
          m.z = f.z + ((m.z - f.z) / d) * room;
        }
      }
    }
    [m.x, m.z] = this.ground.place(m.x, m.z);
    m.u.actor.running = going > 0.15 ? 1 : 0;
    m.u.actor.sprinting = sprint && going > 0.15;

    const waits = this.unseen.waits(this.input);
    if (m.rollAt && now >= m.rollAt) this.dodge(now);
    if (m.buffered) {
      const { id, allyId } = m.buffered;
      m.buffered = null;
      // Remembers it again as long as it has to wait.
      this.cast(id, now, true, allyId);
    }
    if (!m.buffered && !waits && now >= m.busyUntil) {
      // Keep the cycle time between frames without catching up after a stall.
      const at = Math.max(m.busyUntil, now - 1 / 30);
      const repeat = m.repeat && this.input.held.has(m.repeat.key);
      const fired = repeat && this.cast(m.repeat.id, at, false, null, true);
      if (!fired && this.input.held.has('attack')) this.cast(m.skills[0], at);
    }
    const report = nextReport(this.sentAt, now);
    if (report !== this.sentAt) {
      this.sentAt = report;
      net.send({ t: 'in', ...this.where(), ...(sprint && { sprint }), yaw: Math.round(m.yaw * 100) / 100, at: now });
    }
  }

  /** Place everyone: this hero where the player put it, the rest between the two snapshots around a moment ago. */
  follow(now, dt) {
    const m = this.me;
    const then = now - 0.075 - Math.min(0.12, (net.ping() ?? 0) / 2000);
    let i = this.frames.length - 1;
    while (i > 0 && this.frames[i].t > then) i--;
    const a = this.frames[i];
    const b = this.frames[i + 1] ?? a;
    const k = a === b ? 0 : Math.min(1, Math.max(0, (then - a.t) / (b.t - a.t)));
    for (const u of this.units.values()) {
      const o = u.actor.object;
      if (u === m.u && !u.down && !heroControlled(u)) {
        Object.assign(u, { x: m.x, z: m.z });
        u.yaw = turnTo(u.yaw, now < (m.rollUntil ?? 0) ? m.rollYaw : m.yaw, 1 - Math.exp(-24 * dt));
      } else {
        const ra = a.rows.get(u.id) ?? b.rows.get(u.id);
        const rb = b.rows.get(u.id) ?? ra;
        if (ra && !u.gone) {
          const [px, pz] = [u.x, u.z];
          const v = u.override;
          if (v && now < v.b) {
            if (now >= v.a) {
              if (v.x0 === null) [v.x0, v.z0] = [u.x, u.z];
              const t = (now - v.a) / (v.b - v.a);
              const e = v.hop ? ease(t) : t;
              Object.assign(u, { x: lerp(v.x0, v.x1, e), z: lerp(v.z0, v.z1, e) });
              o.position.y = Math.sin(t * Math.PI) * v.hop;
            }
          } else {
            if (v && then > v.b) u.override = null;
            if (u.override) Object.assign(u, { x: v.x1, z: v.z1 });
            else if (u.kind !== 'hero' || u === m.u || u.down || v || !remotePosition(this.frames, i, u.id, k, u)) {
              u.x = lerp(ra[1], rb[1], k);
              u.z = lerp(ra[2], rb[2], k);
            }
            o.position.y = 0;
          }
          const yaw = now < (u.rollUntil ?? 0) ? u.rollYaw : turnTo(ra[3], rb[3], k);
          u.yaw = turnTo(u.yaw, yaw, 1 - Math.exp(-20 * dt));
          const speed = Math.hypot(u.x - px, u.z - pz) / Math.max(dt, 0.001);
          u.pace = damp(u.pace ?? 0, speed, 12, dt);
          u.actor.sprinting = this.onApproach && u.pace > u.view.speed * this.path.lab.pace * (u.actor.sprinting ? 1.12 : 1.28);
          u.actor.running = u.pace > 0.6 && !u.override ? Math.min(1, u.pace / 3) : 0;
        }
      }
      o.position.x = u.x;
      o.position.z = u.z;
      if (this.onSpan) o.visible = this.inSight(u);
      o.rotation.y = u.actor.move?.yaw ?? u.yaw;
      if (u.arrival) {
        updateArrival(this, u, now);
      } else if (u.risenAt !== undefined) {
        const t = Math.min(1, (now - u.risenAt) / 0.7);
        o.position.y = -(1 - ease(Math.max(0, t))) * u.actor.height;
        if (t >= 1) u.risenAt = undefined;
      }
    }
    this.footing.position.set(m.u.x, 0.04, m.u.z);
    const { aim } = this.input ?? {};
    const p = this.input && !this.over && !m.down ? this.aimPoint() : null;
    this.reticle.visible = !!p && !aim;
    if (p && !aim) {
      this.reticle.position.set(p.x, 0.05, p.z);
      this.reticle.scale.setScalar((p.radius ?? 0.5) * 1.35);
    }
    this.point(p, aim);
  }
  /** A pale ring under the ally the pointer is on, for heroes who can help one. */
  point(p, aim) {
    const m = this.me;
    const selected = this.units.get(m.allyId);
    const best = !this.over && (selected ?? (m.helps && aim && pointedHero(this.heroes(), p)));
    if (!this.pointed) this.pointed = this.vfx.ground.add('feet', { at: m.u, reach: 0.95, color: '#c4f8d8', power: 1.2 });
    if (!this.pointed) return;
    this.pointed.fade = best ? 1 : 0;
    if (best) this.pointed.p.set(best.x, this.pointed.p.y, best.z);
  }

  /**
   * The view nearest to (x, z) from `far` that shows all these places [x, z, room around it] clear of the keys. It moves
   * no further than it must and steps back only when moving is not enough.
   */
  fit(places, x, z, far) {
    const { width, height } = this.size;
    const touch = this.touchHud.matches;
    const reserved = COVERED[!touch ? 'keys' : width > height ? 'aside' : 'upright'];
    const raid = touch && this.stage === 'boss' && this.encounters.length;
    const space = raid && width > height ? 58 : (touch && width <= height ? 40 : 0);
    const focus = this.featuredBoss();
    const rage = focus?.rageAt || focus?.miniRageAt ? (touch ? 12 : 56) : 0;
    const banner = this.stage === 'boss' || focus ? (touch ? 58 : 76) + rage : 0;
    const [top, bottom] = [reserved[0] + banner, reserved[1] + space].map(px => HALF * (1 - (2 * px) / height));
    const [down, back] = [VIEW.y / VIEW.length(), VIEW.z / VIEW.length()];
    const between = (v, a, b) => (a > b ? (a + b) / 2 : Math.min(b, Math.max(a, v)));
    for (let k = far; ; k += 0.03) {
      const d = VIEW.length() * k;
      const zs = [Math.max(...places.map((p) => p[1] + p[2])) - (bottom * d) / (down + back * bottom), Math.min(...places.map((p) => p[1] - p[2])) + (top * d) / (down - back * top)];
      const fz = between(z, ...zs);
      const side = (p) => HALF * (width / height) * 0.96 * (d - back * (p[1] - fz)) - p[2];
      const xs = [Math.max(...places.map((p) => p[0] - side(p))), Math.min(...places.map((p) => p[0] + side(p)))];
      if ((zs[0] <= zs[1] && xs[0] <= xs[1]) || k > far * 1.5) return [between(x, ...xs), fz, k];
    }
  }

  moveCamera(dt, time) {
    if (this.view.frame(this, dt, time)) return;
    const { camera, size, lean } = this;
    const sideways = size.width > size.height;
    const touch = this.touchHud.matches;
    // Narrow screens step back so an attack from the side is still seen coming.
    const back = Math.min(1.5, Math.max(1, 1.25 / Math.max(0.5, size.width / size.height)));
    if (this.me) {
      const { me, shift } = this;
      const foes = this.foes();
      const boss = this.featuredBoss();
      const safe = [...this.marks.values()].find((m) => m.s?.k === 'safe');
      // Whoever has just arrived is shown first.
      const news = this.onSpan ? [] : (boss ? [boss] : foes).filter((f) => net.now() < (f.wakeAt ?? 0) + 0.8 && (!this.path?.atlas || Math.hypot(f.x - me.x, f.z - me.z) < 14));
      const middle = (k) => news.reduce((a, f) => a + f[k], 0) / news.length;
      const to = safe ? null : (boss ?? (news.length ? { x: middle('x'), z: middle('z') } : this.stage === 'intro' && !this.path ? HALL : null));
      // The first picture of a fight is in its place at once. After that all goes softly, also when a boss leaps across the arena.
      const at = (from, goal, pace) => damp(from, goal, this.framed ? pace : 1e9, dt);
      if (to) {
        for (const k of ['x', 'z']) lean[k] = lean.k < 0.02 ? to[k] : at(lean[k], to[k], 6);
        lean.share = boss ? 0.52 : 0.42;
      }
      lean.k = at(lean.k, to ? 1 : 0, 2.2);
      const tx = lerp(this.path || this.onSpan ? me.x : me.x * 0.85, lerp(me.x, lean.x, 0.36), lean.k);
      // Aim below the middle: the controls cover the bottom of the screen, most of all on a phone held upright, but not on its side.
      const tz = Math.max(me.z - 3.8, lerp(this.path ? me.z - 1.8 : this.onSpan ? me.z : me.z * 0.85, lerp(me.z, lean.z, lean.share), lean.k) + (!touch ? 1.1 : sideways ? 0 : 3.2));
      // Newcomers, from the feet to the head, and the places where a blow does not reach must be seen, whatever it takes.
      // Keep the boss's weapon and face below the cast banner after the
      // opening, too. Otherwise a distant windup can be entirely hidden.
      const show = safe ? [...safe.s.spots] : (boss ? [boss] : news).flatMap((f) =>
        [[f.x, f.z, f.radius], [f.x, f.z - f.actor.height * (boss ? 1.12 : .75), .3]]);
      // Step back to frame urgent objectives. Positions of moving targets come
      // from the same rendered snapshots as their 3D markers.
      if (this.stage === 'wave' || boss) {
        for (const e of this.encounters) for (const m of e.markers) {
          if (m.outer || !['brazier','flame','star','choir','mirror','captive','courier','snare','cannon','crystal','seal','safe','platform','banner','vault','hunt'].includes(m.kind)) continue;
          const p = this.units.get(m.target) ?? m;
          show.push([p.x, p.z, Math.min(m.r, 2.2)]);
        }
      }
      const [x, z, far] = show.length ? this.fit([...show, [me.x, me.z, 0.6]], tx, tz, back) : [tx, tz, back];
      shift.x = at(shift.x, x - tx, 4);
      shift.z = at(shift.z, z - tz, 4);
      // Close by when the whole fight is close by: 1 as soon as one enemy is 10 units away. A narrow screen has no room for that.
      const reach = Math.max(0, ...foes.map((f) => Math.hypot(f.x - me.x, f.z - me.z))) || 10;
      const near = sideways && !show.length ? lerp(0.85, 1, Math.min(1, Math.max(0, (reach - 4) / 6))) : far / back;
      const exploring = this.path && (this.stage === 'way' || this.stage === 'intro');
      const travel = sideways ? 1.21 : 1.1;
      this.near = at(this.near, this.onSpan ? 1.23 : exploring ? travel : near, show.length ? 3 : 0.7);
      this.focus.x = at(this.focus.x, tx + shift.x, 5);
      this.focus.z = at(this.focus.z, tz + shift.z, 5);
      this.framed ||= dt > 0;
    }
    // On a phone held sideways the buttons cover the right side: keep the action left of them.
    const aside = touch && sideways ? 1.7 : 0;
    if (camera.isOrthographicCamera) this.view.frameIso(this, back * this.near, aside);
    else camera.position.copy(VIEW).multiplyScalar(back * this.near).add(V.set(this.focus.x + aside, 0, this.focus.z));
    if (this.shake > 0.004) {
      camera.position.x += Math.sin(time * 71) * this.shake * 0.24;
      camera.position.y += Math.sin(time * 83 + 1) * this.shake * 0.2;
      this.shake *= Math.exp(-7.5 * dt);
    }
    camera.lookAt(this.focus.x + aside, 0.4, this.focus.z);
    if (this.boss?.arrival && !this.boss.gone) frameBoss(this, this.boss, net.now(), this.focus.x + aside, this.focus.z);
    camera.updateMatrixWorld();
  }
  jolt(amount) {
    if (!this.calm) this.shake = Math.min(1.1, Math.max(this.shake, amount));
  }

  updateRings(now) {
    for (const [id, r] of this.rings) {
      if (now > r.until || r.foe?.gone) {
        this.dropRing(r);
        this.rings.delete(id);
        continue;
      }
      const radius = r.r0 + r.speed * Math.max(0, now - r.born);
      r.wall.visible = now >= r.born;
      r.wall.scale.set(radius, 1, radius);
      r.mark.uniforms.alpha.value = now >= r.born ? 1 : 0;
      r.mark.uniforms.time.value = now;
      r.mark.set({ k: 'ring', x: r.x, z: r.z, r: radius, w: r.width });
    }
  }
  dropRing(r) {
    r.wall.removeFromParent();
    r.wall.geometry.dispose();
    r.wall.material.dispose();
    r.mark.dispose();
  }

  // ================================================================ small effects

  buildReticle() {
    this.reticle = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f1e7d3', transparent: true, opacity: 0.55, depthWrite: false }));
    this.reticle.visible = false;
    this.root.add(this.reticle);
  }
  puff(x, z, color, n, spread) {
    this.vfx.emit({ at: new THREE.Vector3(x, 0.6, z), n, color, power: 1.5, speed: 2.4, up: 1.8, gravity: -0.4, drag: 2.4, life: 0.7, size: 0.06, spread });
  }

  // ================================================================ HTML over the scene

  project(p) {
    const v = p.project(this.camera);
    if (v.z > 1 || v.z < -1) return { x: -4096, y: -4096 };
    return { x: ((v.x + 1) / 2) * this.size.width, y: ((1 - v.y) / 2) * this.size.height };
  }
  float(u, text, tone, small = null, color = '') {
    if (!u || !this.camera || !this.inSight(u) || this.layer.childElementCount > 70) return;
    const number = ['damage', 'strong', 'low'].includes(tone);
    // The name of a combo stands at the feet of the enemy: clear of its number and of the signs above it.
    const under = ['combo', 'turn', 'shrug'].includes(tone);
    let p = this.project(u.actor.at(under ? 0 : number ? 0.75 : 1.05));
    // The plate can move below the hero HUD. Measure it once per frame with hits.
    const featured = this.featuredBoss() === u;
    if (featured) this.plateBottom ??= document.querySelector('.boss-plate')?.getBoundingClientRect().bottom ?? 0;
    if (number) {
      p = placeBlow(p, this.size, [...this.blows], featured, featured ? this.plateBottom : 0);
      this.blows.add(p);
    } else if (under) p.y += tone === 'shrug' ? 44 : 14;
    else if (tone === 'ambush' && u.bar) p.y -= u.bar.shown ? 68 : 24;
    // Clear of the damage that may be the reason for it.
    else if (tone === 'seen' || tone === 'ailment') p.y -= 36;
    else if (tone === 'interrupted') p.y -= 64;
    else if (featured) p.y = Math.max(p.y, this.plateBottom + 62);
    const el = document.createElement('div');
    el.className = `fight-float is-${tone}`;
    el.textContent = text;
    el.style.color = color;
    if (small) {
      const s = document.createElement('small');
      s.textContent = small;
      el.append(s);
    }
    el.style.left = `${p.x.toFixed(0)}px`;
    el.style.top = `${p.y.toFixed(0)}px`;
    el.addEventListener('animationend', () => {
      if (number) this.blows.delete(p);
      el.remove();
    });
    this.layer.append(el);
    return el;
  }
  moveBars() {
    for (const u of this.units.values()) {
      if (!u.bar || u.gone) continue;
      if (this.onSpan) {
        u.bar.el.hidden = !this.inSight(u);
        if (u.bar.el.hidden) continue;
      }
      const lift = jumpHeight((u.actor.jumpTime ?? 0) / JUMP_TIME);
      const p = this.project(u.actor.at(1).setY(u.actor.object.position.y + u.actor.height + 0.25 + lift));
      u.bar.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
    }
  }

  /**
   * What lasts on someone: [{ id, until, span, v, song }], `span` being how long it was to last. What a song gives
   * lasts as long as the song. A shield is not a status, but it runs out like one.
   */
  lasting(u, now) {
    const songs = [...this.auras.songs.values()].filter((o) => now < o.until).sort((a, b) => b.until - a.until);
    const list = STATUS_ORDER.filter((id) => id !== 'spiritOrbs' && u.has(id)).map((id) => {
      const { until, span, v, raised } = u.st.get(id);
      if (raised) return { id, until, span, v, raised };
      if (until !== null) return { id, until, span, v, by: u.st.get(id).by };
      const o = songs.find((x) => [skillAt(x.s, x.l)].some(({ aid, to }) => [...aid.flatMap((a) => a.grant ?? []), ...to].some((s) => s.id === id)));
      return { id, until: o?.until ?? null, span: o ? o.until - o.born : 0, v, song: true };
    });
    if (u.shield > 0 && u.ward > now) list.push({ id: 'shield', until: u.ward, span: u.wardSpan, v: u.shield });
    return list;
  }
  /** Where the player's own hero stands on the screen. */
  myPlace() {
    return this.me && this.camera ? this.project(this.me.u.actor.at(0)) : null;
  }

  refreshHud(all = false) {
    const { me: m } = this;
    if (!m) return;
    const u = m.u;
    m.mana = u.res;
    const now = net.now();
    const boss = this.featuredBoss();
    const warning = boss && [...this.marks.values()].filter(m => m.foe === boss && m.move && now >= m.t0 && now < m.hit).sort((a, b) => a.hit - b.hit)[0];
    const attack = warning && {
      id: warning.move, school: warning.school, parry: warning.gold, shot: !!warning.volley,
      summon: !warning.s && !warning.volley, at: warning.t0, hit: warning.hit,
    };
    const songs = [...this.auras.songs.values()].filter((o) => now < o.until).map((o) => {
      const by = this.units.get(o.by);
      return { s: o.s, by: by?.name, mine: o.own, near: !!by && Math.hypot(by.x - u.x, by.z - u.z) <= o.r, until: o.until };
    });
    if (m.strokeUntil < now) m.strokes = 0;
    const next = {
      bar: m.bar, strokes: m.strokes, allyId: m.allyId,
      exposure: !this.arenaMode && (this.stage === 'wave' || this.stage === 'boss') ? Math.round((exposure(now - this.walked) - 1) * 100) : 0,
      encounters: this.encounters, puzzle: this.path?.puzzle ?? null,
      remaining: this.stage === 'wave' ? this.foes().length : 0,
      travelling: this.travelling, stage: this.stage, route: this.path && (this.stage === 'way' || this.path.atlas) ? [Math.round(m.x * 2), Math.round(m.z * 2), this.path.auto, this.path.gate, this.path.votes, this.path.finds, Math.floor(now)] : null,
      freeCasts: m.freeCasts,
      me: {
        lockedSkill: m.stats.cards?.usher ? null : m.grantedSkill,
        id: m.id, name: u.name, classId: m.classId, level: u.view.level, skills: m.skills, levels: m.levels, hp: u.hp, maxHp: u.maxHp, mana: u.res, maxMana: m.stats.mana, shield: u.shield,
        charges: m.charges, maxCharges: m.maxCharges, potions: { ...m.potions }, focus: u.has('focus'), down: u.down,
        ...(m.classId === 'monk' && { spheres: u.value('spiritOrbs'), fury: u.has('fury'), gate: u.has('openGate'), drained: u.has('drained') }),
        recovery: u.bits & UNIT_FLAG.recovering ? hpRegenRate(this.stage) : 0,
        attrs: m.attrs, statuses: this.lasting(u, now),
      },
      songs,
      allies: this.heroes().filter((h) => h !== u).map((h) => ({ id: h.id, name: h.name, distance: m.helps ? Math.ceil(Math.hypot(h.x - m.x, h.z - m.z)) : null, marker: this.largeParty ? h.id : null, classId: h.view.classId, level: h.view.level, hp: h.hp, maxHp: h.maxHp, shield: h.shield, down: h.down, offline: !!(h.bits & UNIT_FLAG.offline), linked: h.has('oath') && h.st.get('oath').by === m.id, statuses: ALLY_SIGNS.filter((id) => h.has(id)) })),
      boss: boss && {
        arriving: !!boss.arrival, miniboss: !!boss.view.miniboss, miniRageAt: boss.miniRageAt,
        rageAt: boss.rageAt, countdown: boss.rageAt ? Math.max(0, Math.ceil(boss.rageAt - now)) : 0,
        pressure: boss.view.pressure ? Math.round(100 * pressureBonus(boss.view.pressure, now - boss.view.wake)) : 0,
        incoming: warning?.ailment, attack, enemyId: boss.view.enemyId, level: boss.view.level, name: boss.name, title: ENEMIES[boss.view.enemyId].title, hp: boss.hp, maxHp: boss.maxHp, brk: boss.res, broken: !!(boss.bits & UNIT_FLAG.broken), wounded: !!(boss.bits & UNIT_FLAG.wounded), searches: this.unseen.searches(boss), statuses: this.carried(boss, now) },
    };
    // Only what changed is handed on, so the HUD is not drawn again for nothing.
    this.shown ??= {};
    const changed = {};
    for (const [k, v] of Object.entries(next)) {
      const key = JSON.stringify(v);
      if (all || this.shown[k] !== key) changed[k] = v;
      this.shown[k] = key;
    }
    if (Object.keys(changed).length) useFight.setState(changed);
  }
}
/** Flashes that share a moment make one sound. */
let now0 = -1;
