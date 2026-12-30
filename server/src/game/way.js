/**
 * The labyrinth in front of a boss. Methods of Fight; none of them runs in a fight without `lab`.
 * State: `picks`, the room taken at every stop already won. Everything open follows from it (openCells), here and on the client.
 *
 * Every change of the ground that takes something away, and every jump, is told ahead of time on the room clock and happens on both sides then.
 *   gate  { room, at | by, climb? }   the gates of rooms[room] at this stop (or of the stair, room 0) fall at `at`; `by`: the others are waited for until then; room null: no more
 *   go    { at, list: [[id, x, z]] }   heroes who stand somewhere else from `at` on
 *   open  { picks }           won: the gate on is open, the one not taken is shut
 *   boon  { sign, share }     what the sign promised is theirs     find { jar }   a jar is broken
 */
import { ARENA, HELPS, PAYS, SIGNS, ground, openCells, withBoon } from '@ascension/shared';
import { formationX, r2, r3 } from './measure.js';

const SOON = 0.5;
/** Time for the party to cross the final hall and climb together, before the normal boss preparation window. */
const CLIMB = 2.25;
/** How long the rest of a party is waited for once half of them stand in a room. */
const WAIT = 8;
/** Without a new room for this long the next one comes to the party. */
const IDLE = 120;
/** How far inside a hero has to stand before a gate may fall behind them. */
const INSIDE = 1.2;
const REACH = 1.6;
/** Share of their mana everyone gets back for a won room, so that nobody drinks draughts for more rooms than there used to be waves. */
const RELIEF = 0.5;

export const way = {
  startWay() {
    this.picks = [];
    this.foundJars = [];
    this.finds = [];
    this.kinds = [...this.floor.minions];
    for (let i = this.kinds.length - 1; i > 0; i--) {
      const j = this.rng.int(0, i);
      [this.kinds[i], this.kinds[j]] = [this.kinds[j], this.kinds[i]];
    }
    // One gate that pays and one that helps, the sides drawn anew; nothing is offered twice on a floor.
    const [pays, helps] = [[...PAYS], [...HELPS]];
    const take = (list) => list.splice(this.rng.int(0, list.length - 1), 1)[0];
    this.signs = this.lab.stops.map((rooms) => (rooms.length < 2 ? null : this.rng.chance(0.5) ? [take(pays), take(helps)] : [take(helps), take(pays)]));
    if (this.floorId === 1) this.signs = this.signs.map((pair) => pair && ['purse', 'heart']);
    this.share = 1 / Math.max(1, this.signs.filter(Boolean).length);
    const { ax, az } = this.lab.start;
    this.heroes.forEach((h) => Object.assign(h, { x: h.x + ax, z: az, yaw: Math.PI }));
    this.ground = ground(openCells(this.lab, this.picks));
    this.startDiscoveries();
  },
  goOn() {
    this.ground = ground(openCells(this.lab, this.picks));
    this.regroupAt = this.picks.length === this.lab.need && (!this.atlas || this.atlas.unlocked) ? r3(this.now + 15) : null;
    this.setStage('way');
    this.wait = null;
    this.votes = null;
    this.idleAt = this.now + IDLE;
  },
  /** The rooms that can be entered next: one, two at a fork, or the stair. */
  ahead() {
    return this.lab.stops[this.picks.length]?.map((r) => r.cell) ?? [this.lab.stair];
  },

  // Recovery for a stranded player. Use the normal gate vote, seal and climb.
  regroup(h) {
    if (this.stage !== 'way' || !this.lab || this.shut || this.puzzle || this.picks.length !== this.lab.need ||
        !this.regroupAt || this.now < this.regroupAt || h.down || !h.online || h.regrouped) return;
    h.regrouped = true;
    const { ax, az } = this.lab.stair;
    this.jump(h, ax, az);
    this.emit('pull', { id: h.id, x: ax, z: az, regrouped: true });
  },

  runWay(dt) {
    this.walked += dt;
    if (this.puzzle) return this.tickPuzzle();
    if (this.shut) return void (this.now >= this.shut.at && this.enter(this.shut));
    if (this.atlas && !this.atlas.unlocked) return;
    const here = this.standing().filter((h) => h.online);
    if (!here.length) return;
    this.lab.jars.forEach((j, i) => {
      if (j.leg > this.picks.length || this.foundJars.includes(i) || !here.some((h) => Math.hypot(h.x - j.x, h.z - j.z) < REACH)) return;
      this.foundJars.push(i);
      this.finds.push('jar');
      this.emit('find', { jar: i });
    });
    let best = null;
    const counts = [];
    this.ahead().forEach((cell, room) => {
      const g = ground([cell]);
      const n = here.filter((h) => { const [x, z] = g.place(h.x, h.z, INSIDE); return x === h.x && z === h.z; }).length;
      counts.push(n);
      // At a tie the room that is being counted for stays the one.
      if (n > (best?.n ?? 0) || (n && n === best?.n && this.wait?.room === room)) best = { room, n };
    });
    if (counts.length > 1 && (this.votes?.total !== here.length || counts.some((n,i) => this.votes.counts[i] !== n))) {
      this.votes = { counts, total: here.length };
      this.emit('votes', { votes: this.votes });
    }
    if (best?.n === here.length) return void this.close(best.room);
    // Whoever is late is brought along; if everybody leaves the room again, the count ends. Long idling counts as being late.
    const idle = !this.atlas && this.now >= this.idleAt - WAIT;
    if ((best && (this.atlas ? best.n > here.length / 2 : best.n >= here.length / 2)) || idle) {
      const room = best?.room ?? 0;
      if (this.wait?.room !== room) {
        this.wait = { room, by: r3(this.now + WAIT) };
        this.emit('gate', this.wait);
      } else if (this.now >= this.wait.by) this.close(room);
    } else if (this.wait) {
      this.wait = null;
      this.emit('gate', { room: null });
    }
  },

  close(room) {
    if (this.atlas && (!this.atlas.unlocked || this.stage !== 'way')) return;
    this.wait = null;
    const stop = this.lab.stops[this.picks.length]?.[room];
    if (!stop && !this.sealOpen) {
      if (!this.puzzle) this.startPuzzle();
      return;
    }
    const at = r3(this.now + (stop ? SOON : CLIMB));
    const gate = { room, at, ...(!stop && { climb: r3(this.now) }) };
    this.emit('gate', gate);
    const n = this.heroes.length;
    const list = [];
    this.heroes.forEach((h, i) => {
      if (h.gone) return;
      const across = (i - (n - 1) / 2) * 1.5;
      if (!stop) return void list.push([h.id, r2(formationX(i, n)), 5]);
      const g = ground([stop.cell]);
      const [x, z] = g.place(h.x, h.z, INSIDE - 0.2);
      if (x === h.x && z === h.z) return;
      const [gate] = stop.gates;
      const [ux, uz] = [Math.sin(gate.yaw), Math.cos(gate.yaw)];
      list.push([h.id, ...g.place(gate.x + ux * 2.4 - uz * across, gate.z + uz * 2.4 + ux * across, INSIDE).map(r2)]);
    });
    if (list.length) this.emit('go', { at, list });
    this.shut = { ...gate, list };
  },
  /** The gates are down: the ground is one room, and the fight is the fight it always was. */
  enter({ room, list }) {
    const stop = this.lab.stops[this.picks.length]?.[room];
    this.shut = null;
    this.ground = stop ? ground([stop.cell]) : ARENA;
    for (const [id, x, z] of list) this.jump(this.heroes.find((h) => h.id === id), x, z);
    for (const h of this.heroes) {
      if (h.gone) continue;
      const [x, z] = this.ground.place(h.x, h.z);
      if (h.x !== x || h.z !== z) {
        this.jump(h, x, z);
        this.emit('pull', { id: h.id, x, z });
      }
    }
    if (!stop) {
      this.clearWayEffects();
      return void this.takeBreath(true);
    }
    this.room = room;
    this.setStage('wave');
    const n = this.picks.length;
    const last = n === this.lab.need - 1;
    const heads = Math.max(this.partyFor, this.heroes.length);
    const sign = this.signs[n]?.[room];
    const full = this.rng.int(2, this.floorId < 3 ? 2 : 3) + heads - 1;
    const size = sign === 'crown' ? heads : Math.max(2, Math.min(7, full) - (last ? 0 : 1));
    this.killed = 0;
    const kinds = last ? this.kinds : this.kinds.slice(0, n + 1);
    this.startTrial(stop, kinds, size, sign === 'crown');
    this.spawnDiscovery();
    this.waveSize += this.foes.filter(f => f.discovery && !f.dead).length;
  },
  clearWayEffects() {
    this.shots = [];
    this.effects = [];
    for (const f of this.fields) this.emit('fieldEnd', { id: f.id });
    this.fields = [];
    for (const j of this.jars) this.emit('fieldEnd', { id: j.id });
    this.jars = [];
    this.boundEffects = [];
    for (const h of this.heroes) if (!h.gone) {
      const cancelled = this.cancelCast(h);
      if (cancelled) this.tellCancel(h, cancelled);
    }
  },
  roomWon() {
    this.trial = this.trialView = this.terrainView = this.terrain = null;
    const sign = this.signs[this.picks.length]?.[this.room];
    // A dead pack isn't a room transition. Other scouts may be mid-cast.
    if (this.atlas) this.shots = this.shots.filter(s => s.side === 'hero');
    else {
      this.picks.push(this.room);
      this.clearWayEffects();
    }
    this.rings = [];
    this.blows = [];
    this.emit('open', { picks: [...this.picks] });
    for (const h of this.heroes) if (!h.gone) {
      if (h.down) this.raise(h);
      if (!this.atlas || this.atlas.roomRelief) this.fillMana(h, RELIEF);
    }
    if (sign) {
      this.finds.push(sign);
      this.emit('boon', { sign, share: this.share });
      for (const h of this.heroes) if (!h.gone) {
        this.refreshStats(h, withBoon(h.unbuffed ?? h.stats, sign, this.share));
      }
    }
    this.goOn();
  },
  jump(h, x, z) {
    Object.assign(h, { x, z, trail: [{ at: this.now, x, z }], extra: 0, slack: 0.5, movedAt: this.now, jumpedAt: this.now });
  },
  /** For somebody who joins now. The labyrinth itself is not sent: it follows from floor and day. */
  wayView(me) {
    return this.lab && { ...(this.atlas && { atlas: true }), regroupAt: me?.regrouped ? null : this.regroupAt, puzzle: this.puzzleView(), votes: this.votes, day: this.lab.day, picks: [...this.picks], finds: [...this.finds], signs: this.signs, jars: this.foundJars, room: this.stage === 'wave' ? this.room : null, gate: this.shut ?? this.wait };
  },
};
