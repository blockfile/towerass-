import { useEffect, useState } from 'react';
import { PUZZLE_CLUES, PUZZLE_GOLD, floorOf, stairSeal } from '@ascension/shared';
import { net } from '../net/socket.js';
import PuzzleTiles, { Rune } from './PuzzleTiles.jsx';
import './stairPuzzle.css';

const mistakes = {
  freeze: 'Mismatched carvings · Frozen for 1s',
  trap: 'A snare caught the seal · Wait a moment',
  fall: 'The path collapsed · Try again',
};
const accents = { entrance:'#f6c471', forest:'#9fe6a6', wastes:'#ffa575', abyss:'#68d6fc', frost:'#bcdcff', celestial:'#b0a7ff', kings:'#f8c573', unknown:'#cdabff' };
const symbols = { entrance:3, forest:1, wastes:0, abyss:5, frost:4, celestial:0, kings:3, unknown:2 };

function boardStatus(b) {
  if (b.listen != null) return 'Watch the glowing runes';
  if (b.count != null) return b.count+' / '+(b.goal ?? b.n)+(b.goal ? ' identified' : ' echoed');
  if (b.keys) return b.keys.length ? b.keys.length+' '+(b.keys.length===1?'key':'keys')+' left' : 'The arch is open';
  if (b.lit) return b.lit.length+' / '+(b.stars?.length ?? b.n)+' lit';
  if (b.open) return Math.floor(b.tiles.filter(t => t!=null).length/2)+' / '+b.n+' pairs';
  if (b.kind==='shards') return b.selected == null ? 'Pick a fragment' : 'Pick its new position';
  if (b.kind==='relay') return b.pair != null ? 'Find the matching symbol' : 'Tap any unlit switch';
  if (b.kind==='water') return 'Move one measure at a time';
  if (b.kind==='rings' || b.kind==='gears') return 'Each tap turns a wheel clockwise';
  if (b.kind==='ice') return 'Tap a square in the same row or column';
  if (b.beam) return 'Gold inlet  →  Teal outlet';
  if (b.kind==='witness') return 'Choose one witness';
  return 'Tap a stone to begin';
}

function SealDial() {
  return <svg className="seal-dial" viewBox="0 0 440 440" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="220" cy="220" r="215" strokeWidth="1.6"/>
    <circle cx="220" cy="220" r="209" strokeDasharray="1 5" strokeWidth="5"/>
    <circle cx="220" cy="220" r="198"/>
    <circle cx="220" cy="220" r="159"/>
    {Array.from({length:12},(_,i)=><g key={i} transform={'rotate('+30*i+' 220 220)'}>
      <path d="M220 7 225 19 220 32 215 19Z" fill="currentColor"/>
      <path d="M220 24 318 50 390 122 416 220 390 318 318 390 220 416 122 390 50 318 24 220 50 122 122 50Z" opacity=".07"/>
      <path d="M160 69 220 27 280 69 220 101Z" opacity=".5"/>
    </g>)}
  </svg>;
}

export default function StairPuzzle({ puzzle: p, floorId, me, leave }) {
  const [now,setNow] = useState(net.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(net.now()), 150);
    return () => clearInterval(timer);
  }, []);
  const spec = stairSeal(floorId);
  const { region } = floorOf(floorId);
  const b = p.board, choice = p.mode === 'choice', bonus = p.mode === 'bonus';
  const title = choice ? 'The seal is open' : bonus ? 'Hidden cache' : b ? spec.name : 'Cache secured';
  const left = Math.max(0, Math.ceil(Math.min(p.deadline ?? Infinity, b?.deadline ?? Infinity) - now));
  const vote = (action, label, primary = false, disabled = false) => {
    const count = Object.values(p.votes).filter(x => x === action).length;
    return <button type="button" data-vote={action} className={'seal-action'+(primary?' primary':'')}
      aria-pressed={p.votes[me] === action} disabled={disabled} onClick={() => play(action)}>
      {label}{p.active.length > 1 && <small>{count}/{Math.floor(p.active.length/2)+1}</small>}
    </button>;
  };
  function play(action, tile) {
    net.send({ t:'puzzle', version:p.version, action, tile });
  }
  const listening = ['echo','reverse'].includes(b?.kind);
  return <section data-support="" className="seal-veil" role="region" aria-label="Stair puzzle"
    style={{'--accent':accents[region]}}>
    <div className="seal-panel" data-mode={p.mode}>
      <div className="seal-field">
        <SealDial/>
        {b ? <PuzzleTiles b={b} play={play} floorId={floorId} /> : <div className="seal-victory"><Rune id={choice?symbols[region]:4}/></div>}
      </div>
      <div className="seal-info">
        <div className="seal-kicker"><Rune id={symbols[region]}/> Floor {floorId} <i/> {bonus ? 'Optional' : 'Stair seal'}</div>
        <h2>{title}</h2>
        <div className="seal-divider"><i/></div>
        {b ? <>
          <div className="seal-meter">
            <strong>{bonus ? 'One extra item on victory' : 'Seal '+(p.step+1)+' of '+spec.stages.length}</strong>
            {Number.isFinite(left) && <time>{left}s</time>}
          </div>
          <p>{PUZZLE_CLUES[b.kind]}</p>
          <div className="seal-note" data-error={p.mistake || undefined} role="status">
            {mistakes[p.mistake] || boardStatus(b)}
          </div>
          <div className="seal-players">{p.active.length > 1
            ? p.active.length+' playing · '+(p.last ? 'Last move by '+p.last : 'Anyone can move') : 'Solo'}
            {!bonus && <> · +{PUZZLE_GOLD}% gold on victory</>}
          </div>
          <div className="seal-actions">
            {vote('reset', listening ? 'Replay' : 'Reset', false, b.listen != null || b.until != null)}
            {p.canSkip && vote('skip', bonus ? 'End challenge' : 'Skip puzzle')}
          </div>
        </> : <>
          <div className="seal-meter"><strong>+{PUZZLE_GOLD}% gold on victory</strong>{choice && <time>{left}s</time>}</div>
          <p>{choice ? 'Try one harder puzzle in 35 seconds for an extra piece of gear. Your gold bonus is safe either way.' : 'Win the floor to collect your extra gear.'}</p>
          {choice && <><div className="seal-actions">{vote('bonus','Try cache')}{vote('skip','To boss',true)}</div>
            <div className="seal-players">The party ascends when the timer ends.</div></>}
        </>}
        {p.active.length>1 && <small className="seal-quorum">Majority vote · Tap again to withdraw.</small>}
      </div>
    </div>
    <button className="seal-leave" type="button" onClick={leave} aria-label="Leave fight">Leave fight</button>
  </section>;
}
