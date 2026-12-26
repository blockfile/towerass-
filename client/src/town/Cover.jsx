import { Link } from 'react-router';
import { PLACES, TOWN_NAME } from '@ascension/shared';
import { cx } from '../lib/format.js';
import { DOORS } from './doors.js';
import './town.css';

/** Roofs from the edge of town towards the gate: [distance from the middle, width, wall, roof, windows from the left]. */
const HOUSES = [
  [226, 50, 26, 25, [12, 31]], [184, 36, 40, 33, [14]], [140, 48, 28, 26, [20]], [104, 34, 36, 30, [13]],
  [-104, 40, 30, 27, [9, 24]], [-150, 46, 40, 30, [19]], [-190, 36, 26, 24, [14]], [-230, 48, 34, 32, [11, 29]],
];
const LEDGES = [38, 76, 114, 152, 190, 228];
/** Half the Tower's width at a height above the ground. */
const reach = (y) => 74 - y * 0.075;

/** Shown until the town is ready: its roofs at the foot of the Tower, while someone goes round and lights the lamps. */
export function Cover({ done }) {
  return (
    <div className={cx('town-cover', done && 'is-done')} role="status">
      <svg viewBox="-260 -330 520 344" className="town-sketch" aria-hidden="true">
        <defs>
          <linearGradient id="town-haze" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.55" stopColor="#fff" />
          </linearGradient>
          <mask id="town-rise"><path d="M-260-330h520v344h-520z" fill="url(#town-haze)" /></mask>
        </defs>
        <g mask="url(#town-rise)">
          <path d={`M${-reach(0)} 0L${-reach(330)}-330H${reach(330)}L${reach(0)} 0z`} fill="#413463" />
          <path d={`M${-reach(0)} 0L${-reach(330)}-330H-16L-24 0z`} fill="#54457a" />
          <path d={`M30 0L20-330H${reach(330)}L${reach(0)} 0z`} fill="#33274f" />
          {LEDGES.map((y) => <path key={y} d={`M${-reach(y) - 4} ${-y}h${2 * reach(y) + 8}l-3 6H${-reach(y) - 1}z`} fill="#2b2046" />)}
          {LEDGES.slice(0, 4).map((y, i) => <path key={y} className="town-lamp" style={{ '--i': 9 + i }} d={`M${i % 2 ? 40 : -46} ${-y - 24}h6v11h-6z`} />)}
        </g>
        <path d="M-26 0v-30l12-17 14-7 14 7 12 17V0z" fill="#241b3d" />
        <path className="town-gate" d="M-18 0v-27l8-12 10-5 10 5 8 12V0z" fill="#ff9447" />
        {HOUSES.map(([x, w, wall, roof, panes], i) => (
          <g key={x} transform={`translate(${x - w / 2} 0)`}>
            <path d={`M0 0v${-wall}h${w}V0z`} fill="#30254d" />
            <path d={`M${w * 0.62} 0v${-wall}H${w}V0z`} fill="#281e41" />
            <path d={`M-4 ${-wall}L${w / 2} ${-wall - roof} ${w + 4} ${-wall}z`} fill="#1f1736" />
            {panes.map((at, n) => <path key={at} className="town-lamp" style={{ '--i': (i % 4) * 2 + n }} d={`M${at} ${9 - wall}h7v10h-7z`} />)}
          </g>
        ))}
        <path d="M-900 0H900v14H-900z" fill="#1b1430" />
      </svg>
      <div className="relative px-6 text-center">
        <p className="font-display text-6xl leading-none sm:text-7xl">{TOWN_NAME}</p>
        {!done && <p className="mt-3 text-lg">Walking into town</p>}
      </div>
    </div>
  );
}

/** The town without a picture, for browsers that cannot draw it. */
export function PlacesAsLinks() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10">
      <h1 className="text-5xl sm:text-6xl">{TOWN_NAME}</h1>
      <p className="mt-3 max-w-xl text-lg text-bone-dim">This browser cannot draw the town, because WebGL 2 is switched off or missing. Everything in it is open to you all the same.</p>
      <ul className="mt-8 grid gap-3">
        {PLACES.filter((p) => DOORS[p.id]).map((p) => (
          <li key={p.id}>
            <Link to={DOORS[p.id]} className="slab slab-btn block px-5 py-3.5 text-bone no-underline">
              <span className="block font-display text-2xl leading-none">{p.name}</span>
              <span className="mt-1 block text-bone-dim">{p.does}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
