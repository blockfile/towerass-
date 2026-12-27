import { useRef, useState } from 'react';
import { CLASS_IDS, FLOORS, PARTY_LIMIT, PLACES, TOP_FLOOR, TOWN_NAME, bossOf, foeStats, leadOf, recommendedParty } from '@ascension/shared';
import { Warning } from '../components/HowToFight.jsx';
import { useFigure } from '../components/floors/Champion.jsx';
import { Glyph } from '../components/icons.jsx';
import { number } from '../lib/format.js';
import { useNear } from '../lib/hooks.js';
import { REGION_LIST, floorsIn } from '../lib/tower.js';
import canDraw from '../town/canDraw.js';
import { DOORS } from '../town/doors.js';

const paths = {
  tower: 'M4 21h16M6 21l2-12h8l2 12M8 9 6 5h3l3-4 3 4h3l-2 4M7 14h10M11 21v-3l1-1 1 1v3',
  classes: 'm3 3 4 1 11 11-3 3L4 7zM13 20l7-7m-3.5 3.5L21 21M14 8l4-4 3-1-1 4-4 4M9 15l-3 3m-2-5 7 7m-4-3-4 4',
  party: 'M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM6 20v-2a6 5 0 0 1 12 0v2zM6 6a3.1 3.1 0 0 0 0 6m-3 6H1v-2q0-3 4-3m13-7a3.1 3.1 0 0 1 0 6m3 6h2v-2q0-3-4-3',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2z',
  eye: 'M1 12Q12-4 23 12Q12 28 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  next: 'M3 12h17M14 5l7 7-7 7',
  pin: 'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
};

export const Sigil = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
    <path d={paths[name]} />
  </svg>
);

export function Figures() {
  return (
    <ul className="journey-facts">
      <li><Sigil name="tower" /><span><b>{TOP_FLOOR}</b> Floors</span></li>
      <li><Sigil name="classes" /><span><b>{CLASS_IDS.length}</b> Classes</span></li>
      <li><Sigil name="party" /><span><b>1–{PARTY_LIMIT}</b> Players</span></li>
    </ul>
  );
}

const places = PLACES.filter(p => DOORS[p.id]);
const symbols = { gate: 'tower', inn: 'rest', hall: 'party' };

export function Town() {
  const [selected, pick] = useState('gate');
  return (
    <section id="town" data-climb="0" className="journey-stop town-stop">
      <div className="chapter">
        <p className="journey-kicker">Town guide</p>
        <h2>{TOWN_NAME}</h2>
        <p className="chapter-intro">Meet the merchants, stock up on draughts and find a party in the square below the Tower.</p>
        <div className="journey-map">
          <div className="journey-chart">
            <svg viewBox="-37 14 74 110" fill="none" aria-hidden="true">
              <g stroke="currentColor">
                <path d="M0 26v81m-17 0h34M-21 84h42M0 57h22v27l-5 10v13M0 94h17" strokeWidth="2.2" opacity=".42" />
                <path d="M-25 82V42L0 20l25 22v40l-5 32h-40z" strokeDasharray="1 2" />
                <circle cx="0" cy="84" r="10" fill="#182337" />
                <circle cx="0" cy="84" r="8" />
                <path d="M0 73l2 9 8 2-8 2-2 9-2-9-8-2 8-2z" fill="currentColor" />
                <path d="M-4 112h8m-7 2h6m-5 2h4M-14 45l3 8-3 5-3-5zM-19 57l2 5-2 3-2-3zM-10 60l2 5-2 3-2-3z" />
              </g>
            </svg>
            {places.map(({ id, name, door: [x, z] }) => (
              <button type="button" key={id} style={{ left: (x + 37) / 74 * 100 + '%', top: (z - 14) / 110 * 100 + '%' }}
                aria-label={name} aria-pressed={selected === id} onClick={() => pick(id)} onFocus={() => pick(id)} onMouseEnter={() => pick(id)}>
                <Glyph id={symbols[id] ?? id} />
              </button>
            ))}
          </div>
          <div className="journey-key">
            {places.map(({ id, name, does }) => (
              <button key={id} type="button" aria-pressed={selected === id} onClick={() => pick(id)} onMouseEnter={() => pick(id)} onFocus={() => pick(id)}>
                <Glyph id={symbols[id] ?? id} />
                <span><strong>{name}</strong>{does}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const hues = { entrance: '#ffbf7b', forest: '#77dfa7', wastes: '#ff8c70', abyss: '#78dce5', frost: '#a8d7ff', celestial: '#cfb3ff', kings: '#ffcd75', unknown: '#e89fe5' };

function BossFigure({ kind }) {
  const src = useFigure(kind);
  return src ? <img src={src} alt="" draggable="false" /> : <Glyph id="crown" />;
}

export function Region({ region, at, index }) {
  const [first, last] = region.floors;
  const [floor, choose] = useState(first);
  const boss = bossOf(floor);
  const size = recommendedParty(floor);
  const panel = useRef(null);
  const near = useNear(panel);
  const move = step => choose(f => f + step < first ? last : f + step > last ? first : f + step);
  return (
    <section id={index === 0 ? 'tower' : 'region-' + region.id} data-climb={at} className="journey-stop region-stop" style={{ '--accent': hues[region.id] }}>
      <div className="chapter">
        <p className="journey-kicker">Region {index + 1} / {REGION_LIST.length} <i /> Floors {first}–{last}</p>
        <h2>{region.name}</h2>
        <p className="chapter-intro">{region.summary}</p>
        <div className="journey-boss" ref={panel} role="group" aria-label={region.name + ' bosses'}>
          <div className="journey-portrait" aria-hidden="true">
            {near && canDraw() ? <BossFigure kind={boss.id} /> : <Glyph id="crown" />}
          </div>
          <div>
            <div className="encounter-picker">
              <button type="button" onClick={() => move(-1)} aria-label="Previous boss"><Sigil name="next" /></button>
              <select aria-label="Preview a floor" value={floor} onChange={e => choose(Number(e.target.value))}>
                {floorsIn(region).map(({ id }) => <option key={id} value={id}>Floor {id}</option>)}
              </select>
              <button type="button" onClick={() => move(1)} aria-label="Next boss"><Sigil name="next" /></button>
            </div>
            <div aria-live="polite" aria-atomic="true">
              <h3>{boss.name}</h3>
              <p>{boss.title}</p>
              <span><Sigil name="party" /> Built for {size === 1 ? 'one hero' : size + ' heroes'}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Reading({ at }) {
  const [floor, setFloor] = useState(1);
  const delay = leadOf(floor);
  return (
    <section id="combat" data-climb={at} className="journey-stop">
      <div className="chapter">
        <p className="journey-kicker">Combat</p>
        <h2>Watch for the flash</h2>
        <p className="chapter-intro">The ground lights up where a blow will land. When the warning flashes, make your move.</p>
        <ul className="combat-signs">
          <li><Warning /><div><strong>Dodge</strong>Leave the red zone or roll through the hit.</div></li>
          <li><Warning gold /><div><strong>Parry</strong>On gold, you can also parry to wear down the boss’s stance.</div></li>
        </ul>
        <label className="flash-scale">
          <span>Floor {floor} <b>{Math.round(delay * 1000)} ms to react</b></span>
          <input type="range" min="1" max={TOP_FLOOR} value={floor} aria-label="Floor for reaction time" onChange={e => setFloor(+e.target.value)} />
          <span>Floor 1 <span>Floor {TOP_FLOOR}</span></span>
        </label>
      </div>
    </section>
  );
}

export function Together({ at }) {
  const [size, setSize] = useState(4);
  const floor = FLOORS[0];
  const stats = foeStats(floor.boss, floor.id, 'normal', size);
  const solo = foeStats(floor.boss, floor.id, 'normal', 1);
  return (
    <section id="party" data-climb={at} className="journey-stop party-stop">
      <div className="chapter">
        <p className="journey-kicker">Party play</p>
        <h2>Climb together</h2>
        <p className="chapter-intro">Share a party code or meet other climbers in {TOWN_NAME}. Go solo or bring up to {PARTY_LIMIT - 1} friends.</p>
        <div className="party-sample">
          <h3>Select a party size</h3>
          <div className="party-symbols" role="group" aria-label="Party size">
            {Array.from({ length: PARTY_LIMIT }, (_, n) => (
              <button type="button" key={n} className={n < size ? 'filled' : ''} aria-pressed={size === n + 1}
                aria-label={n === 0 ? 'Solo' : (n + 1) + ' heroes'} onClick={() => setSize(n + 1)}>
                <Glyph id="hero" /><span>{n + 1}</span>
              </button>
            ))}
          </div>
          <div className="party-example" aria-live="polite">
            <span>{bossOf(floor.id).name}<small>Floor {floor.id} · Normal</small></span>
            <strong>{number(stats.hp)} HP<small>{size === 1 ? 'Solo' : (stats.hp / solo.hp).toFixed(2) + '× solo health'}</small></strong>
          </div>
        </div>
        <p className="chapter-note">Larger parties face stronger enemies. Later floors start at the recommended party size, even if you enter alone.</p>
      </div>
    </section>
  );
}
