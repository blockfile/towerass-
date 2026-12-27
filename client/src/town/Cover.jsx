import PanelLink from '../components/PanelLink.jsx';
import { PLACES, TOWN_NAME } from '@ascension/shared';
import panorama from '../assets/lastlight.webp';
import { cx } from '../lib/format.js';
import { DOORS } from './doors.js';
import './town.css';
import './arrival.css';

const STAGES = {
  loading: 'Approaching the gates',
  drawing: 'Lighting the streets',
  joining: 'Joining the town',
  ready: 'Welcome to town',
};

function Panorama() {
  return (
    <div className="arrival-vista" aria-hidden="true">
      <img className="arrival-art" src={panorama} alt="" fetchPriority="high" width="1860" height="845" />
      <i className="arrival-star" />
      <i className="arrival-lantern" />
    </div>
  );
}

/** The beacon over the tower, echoed in the lettering. */
function Beacon() {
  return (
    <svg aria-hidden="true" className="arrival-beacon" viewBox="0 0 212 88" fill="none" stroke="currentColor">
      <circle cx="106" cy="44" r="31" opacity=".55" />
      <circle cx="106" cy="44" r="36" strokeDasharray="1 5.28" />
      <path d="M84 22 128 66M84 66 128 22M48 44H164" opacity=".7" />
      <path d="M106 3 112 37 136 44 112 51 106 85 100 51 76 44 100 37Z" fill="#162039" />
      <path d="M106 13 109 41 126 44 109 47 106 75 103 47 86 44 103 41Z" fill="#fff1c4" stroke="none" />
      <path d="M42 44 47 40 52 44 47 48Z M160 44 165 40 170 44 165 48Z" fill="currentColor" />
      <path d="M1 44H38 M174 44H211" opacity=".55" />
      <path d="M59 36 74 39 M59 52 74 49 M153 36 138 39 M153 52 138 49" />
    </svg>
  );
}

function TownTip() {
  return (
    <div className="arrival-tip">
      <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
        <path d="m3 8 8-4 10 4 8-4v20l-8 4-10-4-8 4ZM11 4v6m0 10v4M21 8v5m0 7v8" />
        <path d="M6 19c6-13 10 6 17-6" strokeDasharray="2 2" />
        <path d="m21 10 4 4m0-4-4 4" />
      </svg>
      <p>Choose a destination on the map to walk there automatically.</p>
    </div>
  );
}

/** Shared by the route fallback and the town. Each step marks a real loading milestone. */
export function Cover({ stage = 'loading', done = false }) {
  return (
    <div className={cx('town-cover', done && 'is-done')} data-stage={stage} aria-hidden={done}>
      <Panorama />
      <div className="arrival-motes" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => (
          <i key={i} style={{ left: (i * 37 + 3) % 100 + '%', bottom: (i * 19 + 6) % 65 + '%', animationDelay: -i * 0.63 + 's' }} />
        ))}
      </div>
      <div className="arrival-title">
        <Beacon />
        <p className="arrival-eyebrow">Entering</p>
        <h1>{TOWN_NAME}</h1>
        <div className="arrival-track" aria-hidden="true"><i /></div>
        <p role="status" className="arrival-status">{STAGES[stage]}</p>
      </div>
      <TownTip />
    </div>
  );
}

/** Keep the same view of Lastlight if the 3D town is unavailable. */
export function PlacesAsLinks() {
  return (
    <div className="town town-directory">
      <Panorama />
      <section aria-labelledby="town-name">
        <h1 id="town-name">{TOWN_NAME}</h1>
        <p>WebGL 2 is unavailable. Choose a destination to visit it directly.</p>
        <ul>
          {PLACES.filter((p) => DOORS[p.id]).map((p) => (
            <li key={p.id}>
              <PanelLink to={DOORS[p.id]} className="slab slab-btn">
                <strong>{p.name}</strong>
                <span>{p.does}</span>
              </PanelLink>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
