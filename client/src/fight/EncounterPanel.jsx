import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import { packPoint } from '@ascension/shared';
import { followLandmark } from './way.js';
import RareBadge from './RareBadge.jsx';
import './encounterPanel.css';

const bad = new Set(['crack', 'danger', 'shell', 'frost', 'poison', 'ambush', 'judgment', 'nova', 'rift', 'trap', 'bridge', 'gravity', 'atlasTrap']);
// Use the live scene camera even while React and the network are idle.
function Label({ game, marker }) {
  const ref = useRef();
  useEffect(() => {
    const v = new Vector3();
    const follow = now => {
      const el = ref.current;
      if (!el || !game.camera) return;
      const m = marker;
      const target = m.target != null ? game.units.get(m.target) : null;
      const pack = m.kind === 'atlasPack';
      if ((pack && !game.path?.lab?.atlas) || (m.traits && (m.active || m.target != null) && (!target || target.gone || target.down))) {
        el.hidden = true;
        return;
      }
      const point = target || (pack ? packPoint(game.path.lab.atlas, m.lane, 0, now) : m);
      if (game.view.close && game.me && Math.hypot(point.x-game.me.x,point.z-game.me.z) > 26) {
        el.hidden = true;
        return;
      }
      const p = game.view.close
        ? game.project(v.set(point.x, (target?.actor?.height ?? (pack ? 1.78 : .96)) + .54, point.z))
        : game.project(v.set(point.x, .08, point.z + (pack ? 1.4 : Math.min(1.7, m.r * .65))));
      el.hidden = v.z > 1 || v.z < -1 || p.y < 0 || p.y > game.size.height;
      el.style.transform = 'translate3d(' + Math.round(p.x) + 'px,' + Math.round(p.y) + 'px,0) translateX(-50%)';
      if (m.traits) {
        el.dataset.raging = String(!!target?.view?.berserk);
        return;
      }
      const left = m.until - now;
      el.lastChild.textContent = left > 0 && left <= 9 ? ' ' + Math.ceil(left) + 's' : '';
    };
    game.watchers.add(follow);
    return () => game.watchers.delete(follow);
  }, [game, marker]);
  return <span className="encounter-label" aria-hidden={!marker.traits} data-rare={marker.traits ? true : undefined} hidden ref={ref} data-danger={bad.has(marker.kind) || (marker.kind === 'water' && !marker.outer) || undefined}>
    {marker.traits ? <RareBadge marker={marker} /> : <>{marker.rare ? '★ Rare' : marker.label}<b /></>}
  </span>;
}

export default function EncounterPanel({ game, encounters }) {
  const markers = encounters.flatMap(e => e.markers);
  const tasks = encounters.filter(e => !e.atlas);
  // Art already carries the shapes of repeated tiles. Place one caption on a breaking span.
  const captions = markers.filter((m, i) => {
    if (!m.label || m.done) return false;
    if (m.kind === 'atlasPack') return m.rare && Math.hypot(game.me.x - m.x, game.me.z - m.z) < 30;
    if (m.kind === 'atlasTrap') return !m.cool && Math.hypot(game.me.x - m.x, game.me.z - m.z) < m.r + 8;
    if (m.kind === 'atlasMini' || m.kind === 'atlasCamp') return !m.active;
    if (m.kind === 'portal' && markers.some(p => p.kind === 'platform' && Math.hypot(p.x - m.x, p.z - m.z) < p.r)) return false;
    return !['water', 'bridge', 'nova', 'mirror', 'crack'].includes(m.kind) ||
      markers.findIndex(other => other.kind === m.kind) === i;
  });
  return (
    <>
      {encounters.some(e => e.darkness) && <div className="night-veil" />}
      <div className="encounter-markers">
        {captions.map(m => <Label key={m.id} game={game} marker={m} />)}
      </div>
      {tasks.length > 0 && <aside className={'encounter-panel at-' + game.stage} aria-label="Current objectives">
        {tasks.map((e, i) => (
          <div key={e.title} className="encounter-task" data-secondary={i > 0 || undefined} data-expedition={e.optional || undefined}>
            {e.optional && <small>Optional · Explore</small>}
            <strong>{e.title}</strong>
            {e.progress && <b>{e.progress}</b>}
            <span>{e.hint}</span>
            {e.optional && <div className="expedition-actions">
              {e.chooseSite ? e.markers.map(m =>
                <button key={m.id} type="button" aria-pressed={game.path?.auto === m.id} onClick={() => followLandmark(game, [m])}>{m.label}</button>)
                : <button type="button" onClick={() => followLandmark(game, e.markers)}>Go to nearest</button>}
            </div>}
          </div>
        ))}
      </aside>}
    </>
  );
}
