import { net } from '../net/socket.js';
import { signText } from './way.js';

const color = { purse: '#ffce68', heart: '#ff96ac', sword: '#9bd8ff', crown: '#deb1ff' };

export default function Route({ game, touch }) {
  const w = game.path;
  if (!w || game.over) return null;
  const { lab, picks, goals, auto, gate, signs } = w;
  if (gate?.climb != null) return <div role="status" className="stair-caption">Ascending to the boss</div>;
  const i = picks.length;
  const m = game.me;
  const pair = signs[i];
  const walking = game.stage === 'way';
  const title = i === lab.need ? 'The stair' : 'Room ' + (i + 1) + ' of ' + lab.need;
  const cell = (c, key, stroke) => <line key={key} x1={c.ax} y1={c.az} x2={c.bx} y2={c.bz} stroke={stroke} strokeWidth={2 * c.r} strokeLinecap="round" />;
  return (
    <>
      <div className="hud-route">
        <strong className="text-gold">{title}</strong>
        {walking && <svg viewBox={[m.x - 27, m.z - 34, 54, 54].join(' ')} className="mt-1 w-full" aria-label="Passages, treasure and party">
          {w.map.map((c, k) => cell(c, k, '#70657a'))}
          {goals.map((c, k) => cell(c, 'g' + k, color[pair?.[k]] ?? '#f7d681'))}
          {lab.jars.map((j, k) => j.leg <= i && !w.jars.includes(k) && <circle key={k} cx={j.x} cy={j.z} r="1.3" fill="#7ff0e0" />)}
          {game.heroes().map((h) => <circle key={h.id} cx={h.x} cy={h.z} r="1.7" stroke="#171328" strokeWidth=".6" fill={m.id === h.id ? 'white' : '#85c4ff'} />)}
        </svg>}
        {gate?.by && <div>Gather in {Math.max(0, Math.ceil(gate.by - net.now()))}s</div>}
        {w.finds.length > 0 && <div className="capitalize text-xs text-bone-dim">{w.finds.join(' · ')}</div>}
      </div>
      {walking && <div className="hud-directions pointer-events-auto absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto w-fit max-w-[96vw] text-center">
        <div className="mb-1 text-sm font-bold [text-shadow:0_2px_4px_black]">{gate?.at ? 'Gate closing' : auto != null ? 'Following the path · move to steer' : touch ? 'Move freely or select a route' : 'Space to jump · Hold Tab to sprint'}</div>
        <div className="flex justify-center gap-2">
          {goals.map((g, k) => {
            const sign = pair?.[k];
            return <button key={k} type="button" aria-pressed={auto === k} onClick={() => { w.auto = auto === k ? null : k; }} className="slab slab-btn min-h-12 px-4 py-2 aria-pressed:ring-2 aria-pressed:ring-gold">
              <strong className="capitalize" style={{ color: color[sign] ?? '#f6d485' }}>{sign ? (k ? 'Right · ' : 'Left · ') + sign : i === lab.need ? 'Walk to the boss' : 'Walk to room ' + (i + 1)}</strong>
              {sign && <span className="block text-xs">{signText(sign, w.share)}</span>}
            </button>;
          })}
        </div>
      </div>}
    </>
  );
}
