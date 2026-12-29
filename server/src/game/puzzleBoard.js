// Each generator builds a reachable position. The public board is kept
// separate from face-down tiles, sequences and answers throughout play.
const range = n => Array.from({ length: n }, (_, i) => i);
const shuffle = (r, items) => {
  const list = [...items];
  for (let i = list.length - 1; i; i--) {
    const j = r.int(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
};
const same = (a, b) => a.every((x, i) => x === b[i]);
const adjacent = (i, n) => [i - n, i + 1, i + n, i - 1].map((j, dir) =>
  j < 0 || j >= n * n || (dir % 2 && Math.floor(i / n) !== Math.floor(j / n)) ? -1 : j);
const neighbors = (i, n) => adjacent(i, n).filter(j => j >= 0);
const bit = dir => 1 << dir;
const turn = p => (p << 1 & 15) | (p >> 3);
const grid = n => Array(n * n).fill(0);

function route(r, b) {
  const { n, kind } = b;
  const start = n * (n - 1), exit = n - 1;
  // A monotone winding spine, with side paths and traps. Put every key on
  // the spine, even when the portal jumps past part of it.
  const steps = shuffle(r, [...Array(n - 1).fill(-n), ...Array(n - 1).fill(1)]);
  const path = [start];
  for (const dx of steps) path.push(path.at(-1) + dx);
  const tiles = grid(n).map(() => r.chance(.58) ? 1 : 0);
  for (const i of path) tiles[i] = 0;
  if (kind === 'portal') {
    const index = r.int(1, path.length - 5);
    tiles[path.splice(index + 1, 1)[0]] = 1;
    b.portals = [path[index], path[index + 1]];
  }
  const candidates = path.slice(1, -1).filter(i => !b.portals?.includes(i));
  b.keys = shuffle(r, candidates).slice(0, kind === 'portal' ? 1 : 2);
  Object.assign(b, { tiles, pos: start, exit });
}

function slide(b, pos, dir) {
  for (;;) {
    const next = adjacent(pos, b.n)[dir];
    if (next < 0 || b.tiles[next]) return pos;
    pos = next;
  }
}

function glacier(r, b) {
  const { n } = b;
  // Pick a pressure plate at least three slides away. A reset is always
  // available if a player chooses a dead end.
  for (let attempt = 0; ; attempt++) {
    b.tiles = grid(n).map(() => Number(r.chance(.24)));
    if (attempt >= 32) {
      b.tiles.fill(0);
      b.tiles[2] = 1;
      b.pos = 0;
      // Down the left edge, across the bottom, then up the right edge.
      b.exit = n - 1;
      return;
    }
    b.pos = r.int(0, n * n - 1);
    b.tiles[b.pos] = 0;
    const queue = [b.pos], distances = new Map([[b.pos, 0]]);
    for (const i of queue) for (const dir of [0,1,2,3]) {
      const end = slide(b, i, dir);
      if (distances.has(end)) continue;
      distances.set(end, distances.get(i) + 1);
      queue.push(end);
    }
    const goals = queue.filter(i => distances.get(i) >= 3);
    if (goals.length) {
      b.exit = r.pick(goals);
      return;
    }
  }
}

// Directions N E S W are 0 1 2 3. A pipe has a bit for each opening.
// Mirrors use 1 for slash and 2 for backslash, with empty space between.
function illuminate(b) {
  const { n, tiles, kind } = b;
  let pos = b.source * n, dir = 1;
  b.beam = [];
  const seen = new Set();
  while (pos >= 0 && !seen.has(pos * 4 + dir)) {
    seen.add(pos * 4 + dir);
    const incoming = dir ^ 2, tile = tiles[pos];
    if (kind === 'ray') {
      if (tile) dir ^= tile === 1 ? 1 : 3;
    } else {
      if (!(tile & bit(incoming))) break;
      dir = Math.log2(tile ^ bit(incoming));
    }
    b.beam.push([pos, incoming, dir]);
    const next = adjacent(pos, n)[dir];
    if (next < 0) return dir === 1 && pos === (b.exit + 1) * n - 1;
    pos = next;
  }
  return false;
}

function conduit(r, b) {
  const { kind, n } = b;
  const mirrors = kind === 'ray';
  const tiles = grid(n).map(() => mirrors ? 0 : r.pick([3, 5, 6, 9, 10, 12]));
  let row = b.source = r.int(0, n - 1);
  const path = [row * n];
  for (let x = 0; x < n; x++) {
    if (!x || x === n - 1 || r.chance(.5)) {
      const next = r.pick(range(n).filter(y => y !== row));
      while (row !== next) {
        row += Math.sign(next - row);
        path.push(row * n + x);
      }
    }
    if (x < n - 1) path.push(row * n + x + 1);
  }
  path.forEach((p, i) => {
    const cells = adjacent(p, n);
    const a = i === 0 ? 3 : cells.indexOf(path[i - 1]);
    const z = i + 1 === path.length ? 1 : cells.indexOf(path[i + 1]);
    const mask = bit(a) | bit(z);
    tiles[p] = mirrors ? [9,6].includes(mask) ? 1 : [3,12].includes(mask) ? 2 : 0 : mask;
  });
  Object.assign(b, { tiles, exit: row });
  if (!illuminate(b)) throw Error('Disconnected puzzle path');
  for (const i of range(tiles.length)) {
    if (mirrors) {
      if (tiles[i] && r.chance(.6)) tiles[i] = 3 - tiles[i];
    } else for (let j = r.int(0, 3); j > 0; j--) tiles[i] = turn(tiles[i]);
  }
  if (illuminate(b)) {
    const first = path[0];
    tiles[first] = mirrors ? 3 - tiles[first] : turn(turn(tiles[first]));
    illuminate(b);
  }
}

function switches(b, i) {
  const { n, kind, tiles } = b;
  const row = Math.floor(i / n);
  const group = kind === 'line' ? range(n).map(x => row * n + x) : [i, ...neighbors(i,n)];
  for (const j of group) tiles[j] ^= 1;
}

// A witness claims another person is either innocent or lying. Check each
// possible liar against all the claims and keep only unique deductions.
function court(r, b) {
  const { n } = b;
  const liar = r.int(0, n - 1);
  for (let attempt = 0; ; attempt++) {
    b.tiles = range(n).map(i => {
      const who = attempt >= 20 ? (i + 1) % n : r.pick(range(n).filter(j => j !== i));
      return { who, guilty: (who === liar) !== (i === liar) };
    });
    const possibilities = range(n).filter(k => b.tiles.every(({ who, guilty }, i) =>
      ((k === who) === guilty) === (i !== k)));
    if (possibilities.length === 1) return liar;
  }
}

export function drawBoard(code, r, now) {
  const n = Number(code.at(-1)), kind = code.slice(0, -1);
  const b = { kind, n };
  const secret = {};
  switch (kind) {
    case 'torches': case 'dusk':
      b.tiles = shuffle(r, range(n).map(i => i + 1));
      b.lit = [];
      break;
    case 'pairs':
      secret.faces = shuffle(r, [...range(n), ...range(n)]);
      b.tiles = Array(2 * n).fill(null);
      b.open = [];
      break;
    case 'echo': case 'reverse':
      b.tiles = shuffle(r, range(6));
      secret.notes = Array.from({ length: n }, () => r.int(0, 5));
      b.count = 0;
      b.listen = now + 1.1;
      break;
    case 'stars': {
      b.tiles = grid(3);
      // Orthogonal paths cannot cross or double back over another star.
      const trace = path => {
        if (path.length === n+1) return path;
        for (const j of shuffle(r, neighbors(path.at(-1),3))) {
          if (path.includes(j)) continue;
          const next = trace([...path,j]);
          if (next) return next;
        }
      };
      b.stars = trace([r.int(0,8)]);
      b.lit = [];
      break;
    }
    case 'double': case 'impostor': {
      b.count = 0;
      b.goal = kind === 'double' ? 2 : 3;
      crests(b, r);
      break;
    }
    case 'roots': case 'portal': case 'ruin': route(r, b); break;
    case 'ice': glacier(r, b); break;
    case 'ray': case 'canal': case 'maze': conduit(r, b); break;
    case 'water':
      b.target = range(n).map(() => r.int(1, 4));
      b.tiles = b.target.slice();
      for (const i of shuffle(r,range(n)).slice(0, n - 1)) {
        const j = (i + 1) % n;
        b.tiles[i]++;
        b.tiles[j]--;
      }
      break;
    case 'cross': case 'line':
      b.tiles = grid(n).fill(1);
      for (const i of shuffle(r, range(n*n)).slice(0, n)) switches(b, i);
      if (b.tiles.every(Boolean)) switches(b, 0);
      break;
    case 'relay':
      b.tiles = range(n).map(() => 0);
      b.steps = shuffle(r, range(n).map(i => Math.min(Math.floor(i / 2), Math.floor(n / 2) - 1)));
      break;
    case 'rings': case 'gears':
      b.tiles = range(n).map(() => r.int(0, 3));
      b.target = b.tiles.map(x => (x + r.int(1, 3)) % 4);
      break;
    case 'witness': secret.liar = court(r, b); break;
    case 'shards':
      b.tiles = shuffle(r, range(2*n));
      if (same(b.tiles, range(n*2))) b.tiles.reverse();
      b.crest = r.int(0, 5);
      break;
    default: throw Error('Unknown floor puzzle ' + code);
  }
  return { b, secret };
}

function crests(b, r) {
  const shield = r.int(0, 63);
  const other = shuffle(r, [1,2,4,8,16,32]).slice(0, b.n - 1);
  b.target = shield;
  b.tiles = shuffle(r, [shield, ...other.map(mask => shield ^ mask)]);
}

// Return a small outcome instead of accepting progress or rewards from a player.
export function touchBoard({ b, secret }, i, r, now) {
  if (!Number.isInteger(i) || i < 0 || i >= b.tiles.length || b.until > now || b.listen != null) return;
  const { kind, n, tiles } = b;
  switch (kind) {
    case 'torches': case 'dusk':
      if (b.lit.includes(i)) return;
      if (tiles[i] !== (kind === 'dusk' ? n - b.lit.length : b.lit.length + 1)) {
        b.lit = [];
        return 'trap';
      }
      b.lit.push(i);
      return b.lit.length === n ? 'done' : 'move';
    case 'pairs':
      if (tiles[i] != null) return;
      tiles[i] = secret.faces[i];
      b.open.push(i);
      if (b.open.length === 2) {
        if (tiles[b.open[0]] !== tiles[i]) {
          b.until = now + 1;
          return 'freeze';
        }
        b.open = [];
      }
      return tiles.every(x => x != null) ? 'done' : 'move';
    case 'echo': case 'reverse': {
      const next = kind === 'echo' ? b.count : n - 1 - b.count;
      if (i !== secret.notes[next]) {
        b.count = 0;
        b.listen = now + 2;
        return 'trap';
      }
      return ++b.count === n ? 'done' : 'move';
    }
    case 'stars':
      if (b.lit.includes(i)) return;
      if (i !== b.stars[b.lit.length]) { b.lit = []; return 'trap'; }
      b.lit.push(i);
      return b.lit.length === b.stars.length ? 'done' : 'move';
    case 'double': case 'impostor':
      if (tiles[i] !== b.target) return 'trap';
      if (++b.count === b.goal) return 'done';
      crests(b, r);
      return 'move';
    case 'roots': case 'portal': case 'ruin': {
      if (!neighbors(b.pos, n).includes(i)) return;
      if (tiles[i]) return 'trap';
      if (kind === 'ruin') {
        tiles[b.pos] = 1;
        b.deadline ??= now + 25;
      }
      b.keys = b.keys.filter(k => k !== i);
      b.pos = b.portals?.includes(i) ? b.portals.find(p => p !== i) : i;
      if (b.pos === b.exit && !b.keys.length) return 'done';
      if (kind === 'ruin' && !neighbors(b.pos, n).some(p => !tiles[p])) return 'fall';
      return 'move';
    }
    case 'ice': {
      const d = i - b.pos;
      const dir = !d ? -1 : Math.floor(i / n) === Math.floor(b.pos / n) ? d > 0 ? 1 : 3 : d % n === 0 ? d > 0 ? 2 : 0 : -1;
      if (dir < 0) return;
      const end = slide(b, b.pos, dir);
      if (end === b.pos) return;
      b.pos = end;
      return end === b.exit ? 'done' : 'move';
    }
    case 'ray': case 'canal': case 'maze':
      if (!tiles[i]) return;
      tiles[i] = kind === 'ray' ? 3 - tiles[i] : turn(tiles[i]);
      return illuminate(b) ? 'done' : 'move';
    case 'water': {
      const j = (i + 1) % n;
      if (!tiles[i] || tiles[j] >= 5) return;
      tiles[i]--;
      tiles[j]++;
      return same(tiles, b.target) ? 'done' : 'move';
    }
    case 'cross': case 'line':
      switches(b, i);
      return tiles.every(Boolean) ? 'done' : 'move';
    case 'relay': {
      if (tiles[i]) return;
      if (b.pair != null && b.steps[i] !== b.pair) return 'trap';
      b.deadline ??= now + n * 1.65;
      tiles[i] = 1;
      b.pair = b.steps.some((symbol,j) => !tiles[j] && symbol === b.steps[i]) ? b.steps[i] : null;
      return tiles.every(Boolean) ? 'done' : 'move';
    }
    case 'rings': case 'gears':
      tiles[i] = (tiles[i] + 1) % 4;
      if (kind === 'gears' && i + 1 < n) tiles[i+1] = (tiles[i+1] + 1) % 4;
      return same(tiles, b.target) ? 'done' : 'move';
    case 'witness': return i === secret.liar ? 'done' : 'trap';
    case 'shards':
      if (b.selected == null) b.selected = i;
      else {
        [tiles[b.selected], tiles[i]] = [tiles[i], tiles[b.selected]];
        delete b.selected;
      }
      return same(tiles, range(2*n)) ? 'done' : 'move';
  }
}

export function tickBoard({ b, secret }, now) {
  if (now >= b.deadline) return 'fall';
  if (now < b.until) return;
  if (b.listen != null) {
    const age = (now - b.listen) / .85;
    const lit = age >= 0 && age % 1 < .64 ? secret.notes[Math.floor(age)] : null;
    if (age >= b.n) {
      delete b.listen;
      delete b.flash;
      return 'move';
    }
    if (b.flash !== lit) {
      b.flash = lit;
      return 'move';
    }
  }
  if (now >= b.until) {
    if (b.open) {
      for (const i of b.open) b.tiles[i] = null;
      b.open = [];
    }
    delete b.until;
    return 'move';
  }
}
