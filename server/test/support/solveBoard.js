// Test-only player. Uses visible symbols and paths. For the two memory games
// the caller supplies what was previously shown when the stones turned over.
function neighbors(i, n) {
  return [i >= n ? i-n : -1, i%n < n-1 ? i+1 : -1, i < n*n-n ? i+n : -1, i%n ? i-1 : -1];
}

function path(b) {
  const { n, kind, tiles } = b;
  const queue = [[b.pos, b.keys ?? [], []]];
  const seen = new Set();
  for (const [pos, keys, moves] of queue) {
    if (pos === b.exit && !keys.length) return moves;
    const k = [pos, ...keys, ...(kind === 'ruin' ? moves : [])].join(',');
    if (seen.has(k)) continue;
    seen.add(k);
    for (const [dir, i] of neighbors(pos,n).entries()) {
      if (i < 0 || tiles[i] || (kind === 'ruin' && (moves.includes(i) || i === b.pos))) continue;
      let next = i;
      if (kind === 'ice') {
        for (;;) {
          const j = neighbors(next,n)[dir];
          if (j < 0 || tiles[j]) break;
          next = j;
        }
      } else if (b.portals?.includes(i)) next = b.portals.find(p => p !== i);
      queue.push([next, keys.filter(p => p !== next), [...moves, i]]);
    }
  }
}

function trace(b, i, from, past = new Set()) {
  if (i < 0 || past.has(i)) return;
  const mirror = b.kind === 'ray';
  let v = b.tiles[i];
  const next = neighbors(i,b.n);
  const steps = [];
  const tried = new Set(past).add(i);
  const orientations = mirror ? (v ? 2 : 1) : 4;
  for (let j = 0; j < orientations; j++) {
    let out = -1;
    if (mirror) out = v === 0 ? from^2 : v===1 ? [3,2,1,0][from] : [1,0,3,2][from];
    else if (v & (1<<from)) out = [0,1,2,3].find(d => d!==from && v & (1<<d));
    if (out >= 0) {
      if (out === 1 && i+1 === (b.exit+1)*b.n) return steps;
      const rest = trace(b, next[out], (out+2)%4, tried);
      if (rest) return [...steps,...rest];
    }
    v = mirror ? 3-v : (v * 2) % 16 + (v >= 8 ? 1 : 0);
    steps.push(i);
  }
}

export function movesFor(b, memory = {}) {
  const { n, kind } = b, tiles = b.tiles.slice(), order = tiles.map((_,i) => i);
  const moves = [];
  switch (kind) {
    case 'dusk': case 'torches': return order.sort((a,z)=>(tiles[a]-tiles[z]) * (kind==='dusk'?-1:1));
    case 'pairs': return order.sort((a,z)=>memory.faces[a]-memory.faces[z]);
    case 'echo': return [...memory.notes];
    case 'reverse': return [...memory.notes].reverse();
    case 'double': case 'impostor': return [tiles.indexOf(b.target)];
    case 'witness': return order.filter(i=>tiles.every((t,j)=>((i===t.who)===t.guilty)===(j!==i)));
    case 'stars': return [...b.stars];
    case 'roots': case 'portal': case 'ruin': case 'ice': return path(b);
    case 'maze': case 'canal': case 'ray': return trace(b, b.source*n,3);
    case 'water':
      for (let j=0;j<n*n*5;j++) {
        const i = order.find(k=>tiles[k]>b.target[k] && tiles[(k+1)%n]<5);
        if (i == null) break;
        tiles[i]--;
        tiles[(i+1)%n]++;
        moves.push(i);
      }
      return moves;
    case 'cross': case 'line':
      for (let bits=1;bits<2**tiles.length;bits++) {
        const ones = order.filter(i=>bits & (1<<i));
        if (order.every(i=>(tiles[i]+ones.filter(k=>kind==='line'?Math.floor(k/n)===Math.floor(i/n):i===k||neighbors(i,n).includes(k)).length)%2)) return ones;
      }
      break;
    case 'relay': return order.sort((a,z) => b.steps[a]-b.steps[z]);
    case 'rings': case 'gears':
      for (const i of order) {
        const count = (b.target[i]-tiles[i]+4)%4;
        for (let j=0;j<count;j++) moves.push(i);
        if (kind==='gears' && i+1<n) tiles[i+1]=(tiles[i+1]+count)%4;
      }
      return moves;
    case 'shards':
      for (const i of order) {
        const j = tiles.indexOf(i);
        if (i!==j) {
          moves.push(i,j);
          [tiles[i],tiles[j]]=[tiles[j],tiles[i]];
        }
      }
      return moves;
  }
}
