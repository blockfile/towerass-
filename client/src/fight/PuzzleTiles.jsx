import { bossOf } from '@ascension/shared';
import useFace from '../lib/useFace.js';

// Small vector carvings keep their edges when the combat HUD scales.
const colors = ['#f7bf63','#7debd7','#c9a1ff','#ffa598','#9ac6ff','#cff390'];
const names = ['Sun', 'Leaf', 'Moon', 'Flame', 'Crystal', 'Eye'];
const paths = [
  'M32 5 38 24 59 32 38 40 32 59 26 40 5 32 26 24Z M12 12 21 16 16 21Z M52 12 43 16 48 21Z M12 52 21 48 16 43Z M52 52 43 48 48 43Z',
  'M12 47Q3 15 53 8Q58 52 19 52L41 21Z M9 56 34 30 18 53Z',
  'M44 6A26 26 0 1 0 57 43A23 23 0 0 1 44 6 M45 14 49 22 57 26 49 30 45 38 41 30 33 26 41 22Z',
  'M28 5C49 15 35 26 48 20Q67 48 36 57Q46 48 31 35Q33 43 24 47Q23 52 28 58Q2 48 17 23Q17 34 24 31Q34 23 28 5Z',
  'M32 4 45 22 32 56 19 22Z M15 20 25 52 5 26Z M49 20 39 52 59 26Z',
  'M3 32Q31 0 61 32Q31 64 3 32Z M21 32A11 11 0 1 0 43 32A11 11 0 1 0 21 32 M27 32 32 24 37 32 32 40Z',
];
const directions = ['up', 'right', 'down', 'left'];

export function Rune({ id = 0 }) {
  return <svg viewBox="0 0 64 64" aria-hidden="true"><path d={paths[id]} fill={colors[id]} fillRule="evenodd" /></svg>;
}

function Torch({ n, lit }) {
  return <svg viewBox="0 0 82 108" aria-hidden="true">
    <g fill="none" stroke="#967956" strokeWidth="1.2"><path d="M41 3 67 36 41 66 15 36Z"/><circle cx="41" cy="36" r="23"/></g>
    <g className={lit ? 'burning' : ''} fill={lit ? '#ff993c' : '#50637c'}>
      <path d="M38 6C57 18 42 32 54 27L57 21Q70 50 41 54Q16 53 26 22Q32 41 38 24Q41 20 38 6Z"/>
      <path d="M42 28Q57 54 40 53Q26 52 36 35Q38 47 42 28" fill={lit ? '#fff3ad' : '#9eb0c1'}/>
    </g>
    <path fill="#c68946" stroke="#f8cd8c" d="M21 49H61L54 59H28ZM33 61H49L44 79H38Z"/>
    <path stroke="#ffe9ad" d="M24 53H58M34 65H48M37 75H45"/>
    {Array.from({length:n}, (_,i) => <path key={i} d="M0 -4 3 0 0 4 -3 0Z" transform={'translate(' + (41 + (i - (n - 1) / 2)*9) + ' 93)'} fill="#ffda88"/>)}
  </svg>;
}

function Shield({ code }) {
  const shape = code & 3, c = colors[(code >> 2) & 3];
  return <svg viewBox="0 0 80 88" aria-hidden="true">
    <path d="M8 15 40 4 72 15 66 56Q60 70 40 82Q20 70 14 56Z" fill="#091226" stroke={c} strokeWidth="3"/>
    <path d="M13 19 40 10 67 19 61 54Q53 68 40 75Q27 68 19 54Z" stroke={c} fill={c} fillOpacity=".18"/>
    <path d={paths[shape]} transform="translate(17 13) scale(.72)" fill={c} fillRule="evenodd"/>
    {Array.from({length:1 + (code >> 4)},(_,i) => <path key={i} d="M0 -4 3 0 0 4 -3 0Z" fill="white" transform={'translate('+(40+(i-(code>>4)/2)*9)+' 61)'}/>)}
  </svg>;
}

const ends = ['30 0','60 30','30 60','0 30'];
function Channel({ b, i, mask }) {
  const mirror = b.kind === 'ray', water = b.kind === 'canal';
  const on = b.beam.filter(x => x[0] === i);
  const openings = ends.filter((_, j) => mask & (1 << j));
  const wire = (a,b) => 'M'+a+' L30 30 '+b;
  return <svg viewBox="0 0 60 60" aria-hidden="true">
    {mirror ? mask ? <g transform={mask === 1 ? '' : 'rotate(90 30 30)'}>
      <path d="M10 50 50 10" stroke="#4b6b98" strokeWidth="10" strokeLinecap="round"/>
      <path d="M9 48 48 9" stroke="#bcf5ff" strokeWidth="4" strokeLinecap="round"/>
    </g> : null : <>
      <path d={wire(...openings)} stroke="#948269" strokeWidth="17" strokeLinejoin="round" fill="none"/>
      <path d={wire(...openings)} stroke="#091325" strokeWidth="13" strokeLinejoin="round" fill="none"/>
    </>}
    {on.map(([,a,z], j) => <path key={j} d={wire(ends[a],ends[z])} fill="none" stroke={water ? '#67e8ff' : '#ffdf80'} strokeWidth={mirror ? 3 : 7} strokeLinejoin="round" className="seal-beam"/>)}
    {i === b.source*b.n && <path d="M0 19 14 30 0 41Z" fill="#ffde85"/>}
    {i === (b.exit+1)*b.n-1 && <path d="M60 17 46 30 60 43Z" fill="#7dffe4"/>}
  </svg>;
}

function StarMap({ order, target = false }) {
  return <svg viewBox="0 0 90 90" className={target ? 'seal-sample' : 'star-trail'} aria-hidden="true">
    <polyline points={order.map(i => (15+i%3*30)+','+(15+Math.floor(i/3)*30)).join(' ')} stroke="#76edda" strokeWidth="2" fill="none"/>
    {target && Array.from({length:9}, (_, i) => <circle key={i} cx={15+i%3*30} cy={15+Math.floor(i/3)*30} r={order[0] === i ? 7 : 4}
      fill={order[0] === i ? '#ffbf50' : order.includes(i) ? '#d9fff9' : '#445779'}/>)}
  </svg>;
}

// Split the same engraving into independently swappable pieces. The asymmetric
// outer constellations distinguish similar fragments, even without colour.
function Crest({ n, variant, index }) {
  const w = n * 40, center = w / 2;
  const view = index == null ? '0 0 '+w+' 80' : (index%n)*40+' '+(index>=n?40:0)+' 40 40';
  return <svg viewBox={view} aria-hidden="true">
    <rect width={w} height="80" fill="#101d32"/>
    <path d={'M0 40 L'+center+' 4 '+w+' 40 '+center+' 76 Z'} stroke="#ebbd7a" strokeWidth="2" fill="#18345a"/>
    <ellipse cx={center} cy="40" rx={center*.76} ry="29" fill="none" stroke="#6fcdbf"/>
    <path transform={'translate('+(center-32)+' 8)'} d={paths[variant]} fill={colors[variant]} fillRule="evenodd"/>
    {Array.from({length:n*2}, (_,i) => <g key={i} transform={'translate('+(i%n*40+7)+' '+(i<n?6:71)+')'}>
      {Array.from({length:i%n+1},(_,j) => <circle key={j} cx={j*5} cy={i<n ? j%2*3 : -j%2*3} r="1.5" fill={i<n?'#b3dffe':'#ffd088'}/>)}
    </g>)}
  </svg>;
}

const people = ['Ada','Beck','Cyra','Dane','Esme','Finn'];
const badge = t => names[t & 3] + ', ' + ['gold','teal','violet','red'][(t>>2)&3] + ', ' + ((t>>4)+1) + ' marks';
const maps = ['ice','ruin','portal','roots'];
const channels = ['ray','canal','maze'];
function tile(b, i) {
  const { n, kind, tiles } = b, v = tiles[i];
  const pos = 'Row '+(Math.floor(i/n)+1)+', column '+(i%n+1);
  if (kind === 'torches' || kind === 'dusk') {
    const lit = b.lit.includes(i);
    return [v+(v===1?' spark':' sparks'), <Torch n={v} lit={lit}/>, lit];
  }
  if (kind === 'pairs') return v == null ? ['Hidden carving '+(i+1), <span className="face-down">✧</span>] : [names[v], <Rune id={v}/>, true];
  if (kind === 'echo' || kind === 'reverse') return [names[v], <Rune id={v}/>, b.flash === i];
  if (kind === 'double' || kind === 'impostor') return [badge(v), <Shield code={v}/>];
  if (kind === 'stars') return ['Star '+(i+1), <span className="star-gem">✦</span>, b.lit.includes(i)];
  if (kind === 'shards') return ['Fragment '+(i+1), <Crest n={n} variant={b.crest} index={v}/>, b.selected === i];
  if (kind === 'witness') return [people[i], <><Rune id={i}/><strong>{people[i]}</strong><span>{people[v.who]} {v.guilty ? 'lies.' : 'is honest.'}</span></>];
  if (kind === 'rings' || kind === 'gears') return ['Wheel '+(i+1)+', pointing '+directions[v]+', target '+directions[b.target[i]], <svg viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="22" fill="#0b1428" stroke="#879db2" strokeWidth="2"/>
    <path transform={'rotate('+90*b.target[i]+' 32 32)'} d="M23 3 32 13 41 3Z" fill="#ffce66"/>
    <g className="seal-hand" transform={'rotate('+90*v+' 32 32)'}><path d="M32 12 25 34 32 45 39 34Z" fill="#83ede2"/><circle cx="32" cy="32" r="3" fill="#0b1428"/></g>
  </svg>, v === b.target[i]];
  if (kind === 'water') return ['Vessel '+(i+1)+', '+v+' of '+b.target[i], <><svg viewBox="0 0 50 90">
    <rect x="7" y="6" width="36" height="76" rx="8" fill="#101932" stroke="#92afc0" strokeWidth="2"/>
    <rect x="10" y={80-v*14} width="30" height={v*14} fill="#39badf"/>
    {Array.from({length:5},(_,j)=><path key={j} stroke="#d2efff" d={'M8 '+(80-(j+1)*14)+'h8'}/>)}
    <path d={'M1 '+(80-b.target[i]*14)+'h48'} stroke="#ffd364" strokeWidth="3"/>
  </svg><span>{v} / {b.target[i]} {i===n-1?'↶':'→'}</span></>, v===b.target[i]];
  if (channels.includes(kind)) return [pos + (kind === 'ray' ? v===1?' /':v===2?' backslash':' space' : ', openings '+['north','east','south','west'].filter((_,j)=>v&(1<<j)).join(' ')), <Channel b={b} i={i} mask={v}/>];
  if (maps.includes(kind)) {
    if (b.pos === i) return [pos+' player', <Rune id={kind==='ice'?4:0}/>, true];
    if (i === b.exit) return [pos+' goal', <svg viewBox="0 0 64 64"><path d="M13 55V27Q32 -7 51 27V55ZM25 54V31Q32 18 39 31V54" stroke="#fbca7d" strokeWidth="4" fill="#755129"/></svg>];
    if (b.keys?.includes(i)) return [pos+' key',<svg viewBox="0 0 64 64" stroke="#ffe08e" strokeWidth="6" fill="none"><circle cx="42" cy="20" r="10"/><path d="M35 27 11 51m2-3 7 7m1-15 7 7"/></svg>];
    if (b.portals?.includes(i)) return [pos+' portal',<span className="portal-gem">◎</span>];
    return [pos+(v?' blocked':''), v ? <span className="thorn-gem">{kind==='ice'?'❄':'╳'}</span> : <span className="floor-gem">·</span>];
  }
  return [pos + (v ? ' lit':' dim'), <Rune id={kind==='relay' ? b.steps[i]%6 : v?0:2}/>, !!v];
}

export default function PuzzleTiles({ b, play, floorId }) {
  const { kind, n, tiles } = b;
  const guardian = useFace(kind === 'impostor' ? bossOf(floorId).id : null);
  const carving = kind === 'pairs', shield = kind === 'double' || kind === 'impostor';
  const columns = carving ? n === 3 ? 3 : n === 5 ? 5 : 4 : shield ? n === 4 ? 4 : 3 :
    ['witness','echo','reverse','relay','stars'].includes(kind) ? 3 :
    ['torches','dusk'].includes(kind) && n>5 ? 4 : n;
  return <div className={'seal-art kind-'+kind} style={{'--cols': columns}}>
    {shield && <div className="seal-reference" role="img" aria-label={'Find '+badge(b.target)}><Shield code={b.target}/></div>}
    {kind === 'stars' && <StarMap order={b.stars} target/>}
    {kind === 'shards' && <div className="seal-frieze"><Crest n={n} variant={b.crest}/></div>}
    <div className="seal-tiles">
      {tiles.map((_, i) => {
        const [title, body, lit] = tile(b, i);
        return <button key={i} type="button" aria-label={title} className="seal-tile" data-lit={lit ? 'yes' : lit===false ? 'no' : undefined}
          disabled={b.listen != null || b.until != null || (kind==='ray' && !tiles[i])}
          onClick={() => play('tap',i)}>
          {guardian && <img className="seal-guardian" src={guardian} alt=""/>}
          {body}
        </button>;
      })}
      {kind==='stars' && <StarMap order={b.lit}/>}
    </div>
  </div>;
}
