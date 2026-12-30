import { Rng, stairSeal } from '@ascension/shared';
import { drawBoard, tickBoard, touchBoard } from './puzzleBoard.js';

const playing = f => f.standing().filter(h => h.online).map(h => h.id);

function stage(f) {
  const p = f.puzzle;
  const code = p.mode === 'bonus' ? p.spec.extra : p.spec.stages[p.step];
  p.level = drawBoard(code, p.rng, f.now);
  p.start = structuredClone(p.level.b);
  p.mistake = null;
  p.votes.clear();
  p.version++;
}

function reset(f) {
  const p = f.puzzle;
  p.level.b = structuredClone(p.start);
  if (p.level.b.listen != null) p.level.b.listen = f.now + .9;
  p.votes.clear();
  p.version++;
}

function view(f) {
  const p = f.puzzle;
  if (!p) return null;
  return {
    mode: p.mode, step: p.step, version: p.version, board: p.level?.b,
    deadline: p.deadline, canSkip: p.mode !== 'seal' || f.replaySeal,
    active: p.active, votes: Object.fromEntries(p.votes), last: p.last, mistake: p.mistake,
  };
}

function send(f) {
  // A later move in the same tick must not mutate a previously emitted board.
  f.emit('puzzle', { puzzle: structuredClone(view(f)) });
}

function ascend(f) {
  f.puzzle = null;
  f.sealOpen = true;
  send(f);
  f.close(0);
}

function finish(f) {
  const p = f.puzzle;
  if (p.mode === 'bonus') {
    f.findBonus('cacheGear', 'Extra equipment on victory');
    p.mode = 'reward';
    p.deadline = f.now + 1.6;
  } else if (p.step + 1 < p.spec.stages.length) {
    p.step++;
    stage(f);
    return;
  } else {
    f.findBonus('puzzle', 'Stair seal broken · +15% gold on victory');
    p.mode = 'choice';
    p.deadline = f.now + 10;
  }
  p.level = null;
  p.votes.clear();
  p.mistake = null;
  p.version++;
}

// Votes are independent of tile edits. Only people still connected count.
// Losing a connection can't grant a new group permission to skip a first clear.
function count(f) {
  const p = f.puzzle;
  const needed = Math.floor(p.active.length / 2) + 1;
  const majority = choice => [...p.votes.values()].filter(x => x === choice).length >= needed;
  if (majority('skip')) return ascend(f);
  if (majority('bonus')) {
    p.mode = 'bonus';
    p.deadline = f.now + 35;
    stage(f);
  } else if (majority('reset')) reset(f);
  send(f);
}

function step(f, result) {
  const p = f.puzzle;
  p.version++;
  p.mistake = null;
  if (result === 'done') finish(f);
  else if (result === 'fall' || result === 'trap' || result === 'freeze') {
    if (result === 'fall') reset(f);
    p.mistake = result;
    p.level.b.until = f.now + (result === 'trap' ? 1.4 : 1);
  }
  send(f);
}

export const stairPuzzle = {
  puzzleView() { return view(this); },

  startPuzzle() {
    this.clearWayEffects();
    this.wait = null;
    this.discoveryView = null;
    const p = this.puzzle = {
      mode: 'seal', step: 0, version: 0, spec: stairSeal(this.floorId),
      rng: new Rng(this.rng.state ^ 0xe589bfc3), active: playing(this), votes: new Map(),
    };
    stage(this);
    send(this);
  },

  tickPuzzle() {
    const p = this.puzzle;
    if (this.now >= p.deadline) return ascend(this);
    const active = playing(this);
    if (p.active.join() !== active.join()) {
      p.active = active;
      for (const id of p.votes.keys()) if (!active.includes(id)) p.votes.delete(id);
      count(this);
      if (!this.puzzle) return;
    }
    if (!p.level) return;
    const result = tickBoard(p.level, this.now);
    if (result) step(this, result);
  },

  puzzleInput(h, m) {
    const p = this.puzzle;
    if (!p || !h.online || h.down || !p.active.includes(h.id) || this.stage !== 'way' ||
        this.now >= p.deadline || m.version !== p.version || h.nextTile > this.now) return;
    if (m.action === 'tap') {
      if (!p.level || this.now >= p.level.b.deadline) return;
      const result = touchBoard(p.level, m.tile, p.rng, this.now);
      if (!result) return;
      h.nextTile = this.now + .09;
      p.last = h.name;
      step(this, result);
      return;
    }
    if (m.action === 'skip') {
      if (p.mode === 'reward' || (p.mode === 'seal' && !this.replaySeal)) return;
    } else if (m.action === 'bonus') {
      if (p.mode !== 'choice') return;
    } else if (m.action === 'reset') {
      if (!p.level || p.level.b.listen != null || p.level.b.until > this.now) return;
    } else return;
    if (p.votes.get(h.id) === m.action) p.votes.delete(h.id);
    else p.votes.set(h.id, m.action);
    h.nextTile = this.now + .09;
    count(this);
  },
};
