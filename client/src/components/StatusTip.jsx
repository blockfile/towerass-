import { useEffect, useRef } from 'react';
import { STATUSES } from '@ascension/shared';
import { statusText } from '../lib/inspect.js';
import { StatusIcon, statusColor } from './icons.jsx';

export default function StatusTip({ game, id, v, until, song, foe, source, duration }) {
  const clock = useRef(null);
  useEffect(() => {
    if (until == null || !game) return;
    const tick = (now) => {
      const time = (Math.max(0, until - now)).toFixed(1) + 's left';
      if (clock.current && clock.current.textContent !== time) clock.current.textContent = time;
    };
    game.watchers.add(tick);
    return () => game.watchers.delete(tick);
  }, [game, until]);
  const status = STATUSES[id];
  const kind = status?.bad ? 'Ailment' : 'Buff';
  return (
    <section style={{ '--accent': statusColor(id) }}>
      <header>
        <StatusIcon id={id} className="tip-art" />
        <div>
          <small>{source ?? (foe ? 'On boss' : 'On you')} · {kind}</small>
          <strong>{status?.name ?? 'Shield'}</strong>
        </div>
        {until != null && <kbd ref={clock} />}
        {duration && <kbd>{duration}s</kbd>}
      </header>
      <p>{statusText(id, v, foe)}</p>
      {song && <p className="tip-extra">Maintained by a song</p>}
    </section>
  );
}
