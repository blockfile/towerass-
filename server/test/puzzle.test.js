import { expect, it } from 'vitest';
import { PUZZLE_CLUES, Rng, stairSeal } from '@ascension/shared';
import { drawBoard, tickBoard, touchBoard } from '../src/game/puzzleBoard.js';
import { Fight } from '../src/game/fight.js';
import { clientMessage, FIGHT_INPUT } from '../src/net/messages.js';
import { rollRewards } from '../src/game/loot.js';
import { hero, run } from './support/arena.js';
import { movesFor } from './support/solveBoard.js';

it('builds solvable stages and timed caches for every floor over fifty random draws', () => {
  const r = new Rng(567);
  const names = new Set(), seen = new Set();
  for (let floor = 1; floor <= 100; floor++) {
    const spec = stairSeal(floor);
    names.add(spec.name);
    for (const code of [...spec.stages,spec.extra]) {
      const layouts = new Set();
      for (let sample=0; sample<50; sample++) {
        const level = drawBoard(code, r, 0);
        seen.add(level.b.kind);
        layouts.add(JSON.stringify(level));
        let now = 0, result;
        if (level.b.listen != null) tickBoard(level, now = 10);
        for (let round=0; round<3 && result!=='done'; round++) {
          const moves = movesFor(level.b, level.secret);
          if (!moves?.length) throw Error('No playable path on floor '+floor+' '+code);
          for (const i of moves) {
            now += .27;
            result = touchBoard(level,i,r,now);
            if (result==='done') break;
            if (result!=='move') throw Error('Unexpected '+result+' on '+code+' tile '+i);
          }
        }
        if (result!=='done' || now>=35) throw Error('Could not finish '+code+' on floor '+floor);
      }
      expect(layouts.size,code).toBeGreaterThan(1);
    }
  }
  expect(names.size).toBe(100);
  expect(seen).toEqual(new Set(Object.keys(PUZZLE_CLUES)));
},30000);

function start(floorId, cleared = [false], stair = true) {
  const heroes = cleared.map((floorCleared,i) => ({ ...hero(i,'mage',{level:100}), floorCleared }));
  const f = new Fight({heroes, floorId, difficultyId:'normal', day:20816, seed:2344});
  run(f,1.7);
  if (stair) {
    f.picks = f.lab.stops.map(()=>0);
    f.goOn();
    for (const h of f.heroes) f.jump(h,f.lab.stair.ax,f.lab.stair.az);
    run(f,.1);
    expect(f.puzzle.mode).toBe('seal');
  }
  return f;
}
it('recovers a stranded hero only after the last room and waits for the shared first-clear seal', () => {
  const f = start(4, [false, false], false);
  const regroup = () => f.input('h0', clientMessage.parse({ t:'regroup' }));
  expect(FIGHT_INPUT.has('regroup')).toBe(true);
  run(f, 16);
  regroup();
  expect(f.heroes[0].regrouped).toBeFalsy();
  f.picks = f.lab.stops.map(() => 1);
  f.picks[0] = 0;
  f.goOn();
  regroup();
  expect(f.heroes[0].regrouped).toBeFalsy();
  run(f, 15.1);
  regroup();
  run(f,.2);
  expect(f.heroes[0].regrouped).toBe(true);
  expect(f.wait.room).toBe(0);
  expect(f.puzzle).toBeFalsy();
  run(f,8);
  expect(f.puzzle.mode).toBe('seal');
  expect(f.puzzleView().canSkip).toBe(false);
});

function play(f, id, action, tile, version = f.puzzle.version) {
  f.input('h'+id, {t:'puzzle',version,action,tile});
}

function solve(f) {
  const p=f.puzzle;
  for(let i=0;i<12 && p.level;i++){
    if(p.level.b.listen!=null)run(f,9);
    const level=p.level;
    for(const tile of movesFor(level.b,level.secret)){
      play(f,0,'tap',tile);
      run(f,.2);
      if(level!==p.level)break;
    }
  }
}

it('shares the torch board, rejects stale and invalid actions, and resumes after a disconnect',()=>{
  const f=start(1,[true,false]);
  const first=f.puzzle.version;
  const tiles=f.puzzle.level.b.tiles;
  play(f,0,'skip');
  play(f,1,'skip');
  play(f,0,'tap',99);
  expect(f.puzzle.version).toBe(first);
  play(f,0,'tap',tiles.indexOf(1));
  play(f,1,'tap',tiles.indexOf(3),first);
  expect(f.puzzle.level.b.lit).toHaveLength(1);
  f.setOnline('h0',false);
  run(f,.2);
  play(f,0,'tap',tiles.indexOf(2));
  expect(f.puzzle.level.b.lit).toHaveLength(1);
  play(f,1,'tap',tiles.indexOf(2));
  f.setOnline('h0',true);
  run(f,.2);
  expect(f.view('h0').way.puzzle.board.lit).toHaveLength(2);
  expect(f.view('h0').way.puzzle.canSkip).toBe(false);
  play(f,1,'tap',tiles.indexOf(3));
  play(f,0,'tap',tiles.indexOf(4));
  expect(f.puzzle.mode).toBe('choice');
  expect(f.finds).toEqual(['puzzle']);
  run(f,10.2);
  expect(f.shut.climb).toBeGreaterThan(0);
  run(f,4.2);
  expect(f.stage).toBe('boss');
});

it('keeps face-down carvings and memory sequences private, freezes a mismatch and permits a replay',()=>{
  const f=start(2);
  const faces=f.puzzle.level.secret.faces;
  const wire=f.view('h0').way.puzzle;
  expect(wire.board.tiles).toEqual(Array(6).fill(null));
  expect(JSON.stringify(wire)).not.toContain('faces');
  play(f,0,'tap',0);
  run(f,.2);
  play(f,0,'tap',faces.findIndex(v=>v!==faces[0]));
  expect(f.puzzle.mistake).toBe('freeze');
  run(f,1.1);
  expect(f.puzzle.level.b.tiles).toEqual(Array(6).fill(null));
  const echo=start(3);
  const events=run(echo,5);
  expect(JSON.stringify(events)).not.toContain('notes');
  expect(events.some(e=>e.puzzle?.board.flash!=null)).toBe(true);
  play(echo,0,'reset');
  expect(echo.puzzle.level.b.listen).toBeGreaterThan(echo.now);
});

it('allows a replay skip only by a majority of active heroes, with one vote per hero',()=>{
  const f=start(1,[true,true,true,true]);
  play(f,0,'skip');
  play(f,0,'skip');
  play(f,1,'skip');
  expect(f.shut).toBeFalsy();
  f.setOnline('h2',false);
  run(f,.2);
  expect(f.puzzle).toBeNull();
  expect(f.finds).toEqual([]);
  expect(f.shut.climb).toBeGreaterThan(0);
});

it('keeps the puzzle gate closed during long idles and handles a solved and a timed-out cache',()=>{
  const f=start(100);
  run(f,126);
  expect(f.shut).toBeFalsy();
  solve(f);
  expect(f.puzzle.mode).toBe('choice');
  play(f,0,'bonus');
  expect(f.puzzle.mode).toBe('bonus');
  run(f,.2);
  solve(f);
  expect(f.finds).toEqual(['puzzle','cacheGear']);
  run(f,2);
  expect(f.shut.climb).toBeGreaterThan(0);
  const late=start(1);
  solve(late);
  play(late,0,'bonus');
  run(late,35.1);
  expect(late.finds).toEqual(['puzzle']);
  expect(late.shut.climb).toBeGreaterThan(0);
});

it('pays one extra regular drop and the seal gold only on a win',()=>{
  const args={hero:{level:78,classId:'mage'},floorId:78,difficultyId:'normal',seed:1243,won:true,performance:{score:1},progress:1};
  const base=rollRewards(args), finds=['puzzle','cacheGear','cacheGear'];
  const reward=rollRewards({...args,finds});
  expect(reward.gold).toBe(base.gold+Math.round(base.gold*.15));
  expect(reward.items).toHaveLength(base.items.length+1);
  expect(rollRewards({...args,won:false,finds})).toEqual(rollRewards({...args,won:false}));
});

it('validates board actions at the socket boundary',()=>{
  const tap={t:'puzzle',action:'tap',tile:24,version:1};
  expect(FIGHT_INPUT.has(tap.t)).toBe(true);
  expect(clientMessage.parse(tap)).toEqual(tap);
  for(const change of [{tile:25},{tile:-1},{version:0},{action:'solve'}])
    expect(clientMessage.safeParse({...tap,...change}).success).toBe(false);
});

it('settles an exact simultaneous tie on the left, and cancels when both heroes step back',()=>{
  const f=start(5,[false,false],false);
  const [a,b]=f.heroes;
  const [left,right]=f.ahead();
  f.jump(a,left.ax,left.az);
  f.jump(b,right.ax,right.az);
  run(f,.1);
  expect(f.wait.room).toBe(0);
  expect(f.votes.counts).toEqual([1,1]);
  for(const h of [a,b]) f.jump(h,f.lab.start.ax,f.lab.start.az);
  run(f,.1);
  expect(f.wait).toBeNull();
  expect(f.votes.counts).toEqual([0,0]);
});

it('counts bodies at a fork and brings everyone into the one winning room',()=>{
  const f=start(5,Array(8).fill(true),false);
  const [left,right]=f.ahead();
  function move(h,c){ f.jump(h,c.ax,c.az); }
  f.heroes.slice(0,4).forEach(h=>move(h,right));
  run(f,.2);
  f.heroes.slice(4).forEach(h=>move(h,left));
  run(f,.2);
  expect(f.wait.room).toBe(1);
  expect(f.view('h0').way.votes).toEqual({counts:[4,4],total:8});
  move(f.heroes[0],left);
  run(f,.2);
  expect(f.wait.room).toBe(0);
  expect(f.votes.counts).toEqual([5,3]);
  run(f,8.7);
  expect(f.stage).toBe('wave');
  expect(f.room).toBe(0);
  for(const h of f.heroes)expect(f.ground.place(h.x,h.z)).toEqual([h.x,h.z]);
  for(const enemy of f.foes) f.kill(enemy);
  expect(f.finds).toContain(f.signs[0][0]);
  expect(f.finds).not.toContain(f.signs[0][1]);
});
