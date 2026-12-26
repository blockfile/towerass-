import { EMOTES, PLACES } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import { cx } from '../lib/format.js';
import { DOORS } from './doors.js';
import { Key, Panel } from './parts.jsx';

/** The picture on each door, and on the map. */
export const SIGN = { gate: 'tower', forge: 'forge', market: 'market', still: 'still', hall: 'party', vault: 'vault', inn: 'rest' };

export function Gestures({ touch, byKeys, onPick, onClose }) {
  return (
    <Panel title="Gestures" byKeys={byKeys} onClose={onClose} closeLabel="Close the gestures">
      <ul className="grid grid-cols-5 gap-1.5 px-3 pt-2 pb-3">
        {EMOTES.map((e, i) => (
          <li key={e.id}>
            <button type="button" className="slab slab-btn flex min-h-12 w-full flex-col items-center justify-center gap-1 py-1.5 text-sm leading-none" onClick={() => onPick(e.id)}>
              {!touch && <Key>{i + 1}</Key>}{e.name}
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** `low`: along the bottom, under an upright map. Otherwise beside it, and no wider than the map leaves room for. */
export const soldWords = (n) => (n === 1 ? 'One thing of yours was sold' : `${n} things of yours were sold`);

export function Places({ low, sales, byKeys, onPick, onClose }) {
  return (
    <Panel title="Where to?" className={cx('town-places', low && 'is-low')} byKeys={byKeys} onClose={onClose} closeLabel="Close the map">
      <ul className={cx('scroll-thin min-h-0 overflow-y-auto px-1.5 pt-1 pb-2', low && 'grid grid-cols-2')}>
        {PLACES.map((p) => (
          <li key={p.id}>
            <button type="button" className="town-row" onClick={() => onPick(p.id)}>
              <Glyph id={SIGN[p.id]} className="size-6 shrink-0 text-ember" />
              <span>
                <span className="block leading-tight font-bold">{p.name}</span>
                {p.id === 'market' && sales > 0 ? <span className="block text-sm leading-tight text-ember">{soldWords(sales)}</span> : !low && DOORS[p.id] && <span className="block text-sm leading-tight text-bone-dim">{p.does}</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

const KEYS = [
  [['W', 'A', 'S', 'D'], 'Walk, or click where to go'],
  [['Drag'], 'Look around'],
  [['Wheel'], 'Nearer or further away'],
  [['E'], 'Use what you stand at'],
  [['Enter'], 'Chat'],
  [['M'], 'Map'],
  [['1', '5'], 'Gestures'],
];
const THUMBS = [
  [['Stick or tap'], 'Walk'],
  [['Drag'], 'Look around'],
  [['Pinch'], 'Zoom in or out'],
  [['Tap a hero'], 'See who they are'],
];

export function Controls({ touch, byKeys, onClose }) {
  return (
    <Panel title="Getting around" byKeys={byKeys} onClose={onClose} closeLabel="Close the controls">
      <div className="town-controls scroll-thin min-h-0 overflow-y-auto px-4 pb-4 text-sm">
        <p className="py-2 leading-snug text-bone-dim">Enter the gate to climb. Use the map to visit town.</p>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2">
          {(touch ? THUMBS : KEYS).map(([keys, what]) => (
            <div key={what} className="contents">
              <dt className="flex gap-1">{keys.map((k, i) => <span key={k} className="contents">{k === '5' && i > 0 && <span>to</span>}<Key>{k}</Key></span>)}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Panel>
  );
}

const SEEN = 'ascension.townControls';
/** Has nobody explained the controls in this browser yet? */
export const firstTime = () => {
  try {
    return !localStorage.getItem(SEEN);
  } catch {
    return true;
  }
};
export const seen = () => {
  try {
    localStorage.setItem(SEEN, 'seen');
  } catch {
    // Storage is blocked: they are shown again next time.
  }
};
