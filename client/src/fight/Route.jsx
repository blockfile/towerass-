import { OBJECTIVES, objectiveAt, stairSeal } from '@ascension/shared';
import { net } from '../net/socket.js';
import { mapFrame } from './mapFrame.js';
import { signText } from './way.js';

const color = { purse: '#ffce68', heart: '#ff96ac', sword: '#9bd8ff', crown: '#deb1ff' };

function DungeonMap({ game, pair, leg }) {
  const { x, z, id, yaw } = game.me;
  const { goals, map: cells, lab, jars, auto } = game.path;
  const markers = game.encounters.flatMap(e => e.markers);
  const nook = markers.find(m => m.id === 'nook' || m.id === 'glint');
  const sites = markers.filter(m => m.site != null);
  const hidden = nook?.id === 'glint';
  const jar = lab.jars[0];
  const map = hidden ? cells.filter(c => c.bx !== jar.x || c.bz !== jar.z) : cells;
  const frame = [...goals, ...[...sites, nook].filter(Boolean).map(p => ({ ax: p.x, bx: p.x, az: p.z, bz: p.z }))];
  const { cx, cz, span, scale } = mapFrame(x, z, frame);
  return (
    <svg viewBox={[cx - span / 2, cz - span / 2, span, span].join(' ')} className="dungeon-map" aria-label="Passages, treasure and party">
      {['edge','bed'].map(layer => <g key={layer} strokeLinecap="round" stroke={layer === 'edge' ? '#889bb0' : '#405675'}>
        {map.map((c, k) => <line key={k} x1={c.ax} y1={c.az} x2={c.bx} y2={c.bz} strokeWidth={2 * c.r + (layer === 'edge' ? .72 * scale : 0)} />)}
      </g>)}
      {map.map((c, k) => <line key={k} x1={c.ax} y1={c.az} x2={c.bx} y2={c.bz} stroke="#a4c2dc" strokeWidth={.65 * scale} strokeDasharray={1.2 * scale} />)}
      {goals.map((c, k) => (
        <g key={k} transform={`translate(${(c.ax + c.bx) / 2} ${(c.az + c.bz) / 2}) scale(${scale})`} fill={color[pair?.[k]] ?? '#f7d681'}>
          <circle r="6" opacity={k === auto ? .5 : .16} />
          <path d="M0-4 4 0 0 4-4 0Z" stroke="#101626" strokeWidth=".7" />
          <path d="M0-2 2 0 0 2-2 0Z" fill="#181a2f" />
        </g>
      ))}
      {lab.jars.map((j, k) => !hidden && j.leg <= leg && !jars.includes(k) && <circle key={k} cx={j.x} cy={j.z} r={1.25 * scale} fill="#7ff0e0" />)}
      {nook && <path transform={`translate(${nook.x} ${nook.z}) scale(${scale})`} d="M0-3 1-1 3 0 1 1 0 3-1 1-3 0-1-1Z" fill="#ffdc86" stroke="#382243" strokeWidth=".5" />}
      {sites.map(m => <g key={m.id} transform={`translate(${m.x} ${m.z}) scale(${scale})`}>
        <circle r="2.4" fill={m.id === auto ? '#dbfff8' : '#0f2531'} stroke="#60efcd" strokeWidth=".6" />
        <path d="M0-1.55 1.45 0 0 1.55-1.45 0Z" fill={m.id === auto ? '#103840' : '#7fffec'} />
      </g>)}
      {game.heroes().map(h => h.id !== id && <circle key={h.id} cx={h.x} cy={h.z} r={1.8 * scale} stroke="#171328" strokeWidth=".6" fill="#85c4ff" />)}
      <g transform={`translate(${x} ${z}) scale(${scale}) rotate(${180 - yaw * 180 / Math.PI})`}>
        <circle r="4" fill="#123240" stroke="#7af2e1" strokeWidth=".5" />
        <path d="M0-3.8 2.6 2.6 0 1.5-2.6 2.6Z" fill="#f2fffe" />
      </g>
    </svg>
  );
}

export default function Route({ game, touch, remaining }) {
  const w = game.path;
  if (!w || game.over || w.puzzle) return null;
  const { lab, picks, goals, auto, gate, signs } = w;
  if (gate?.climb != null) return <div role="status" className="stair-caption">Ascending to the boss</div>;
  const i = picks.length;
  const pair = signs[i];
  const votes = pair && w.votes?.total > 1 ? w.votes : null;
  const leading = gate?.room != null && pair?.[gate.room];
  const tied = votes && votes.counts[0] === votes.counts[1];
  const walking = game.stage === 'way';
  const atStair = i === lab.need && Math.hypot(game.me.x - lab.stair.ax, game.me.z - lab.stair.az) <= lab.stair.r - 1.2;
  const canRegroup = !atStair && w.regroupAt && net.now() >= w.regroupAt && !gate?.at && !w.regrouped;
  const title = i === lab.need ? 'The stair' : 'Room ' + (i + 1) + ' of ' + lab.need;
  return (
    <>
      <div className={walking ? 'hud-route' : 'hud-route in-room'}>
        <strong className="route-title">{title}</strong>
        <div className="route-steps" aria-hidden="true">
          {Array.from({ length: lab.need + 1 }, (_, n) => <i key={n} className={n === i ? 'is-here' : n < i ? 'is-past' : ''} />)}
        </div>
        {walking && <DungeonMap game={game} pair={pair} leg={i} />}
        {game.stage === 'wave' && remaining > 0 && <div className="route-enemies">{remaining} {remaining === 1 ? 'enemy' : 'enemies'} left</div>}
        {gate?.by && <div className="route-count">{leading && <strong>{tied ? 'Tie · ' : ''}{leading}</strong>}Gather in {Math.max(0, Math.ceil(gate.by - net.now()))}s</div>}
        {walking && w.finds.length > 0 && <div className="capitalize text-xs text-bone-dim">{w.finds.join(' · ')}</div>}
      </div>
      {walking && <div className="hud-directions pointer-events-auto absolute inset-x-0 bottom-[max(1rem,env(safe-area-inset-bottom))] z-20 mx-auto w-fit max-w-[96vw] text-center">
        <div className="mb-1 text-sm font-bold [text-shadow:0_2px_4px_black]">{gate?.at ? 'Gate closing' : atStair ? 'Waiting for your party' : votes ? 'Stand in a room to vote · One shared bonus' : auto != null ? 'Following path · move to stop' : touch ? 'Move freely or select a route' : <><kbd>Space</kbd> Jump <kbd>Tab</kbd> Hold to sprint</>}</div>
        <div className="flex justify-center gap-2">
          {goals.map((g, k) => {
            const sign = pair?.[k];
            const objective = i < lab.need && OBJECTIVES[objectiveAt(lab.floorId, i, k, !!pair)];
            return <button key={k} type="button" title={objective?.hint} style={{ '--route-color': color[sign] ?? '#f6d485' }} aria-pressed={auto === k} onClick={() => { game.input?.releaseMovement(); w.auto = k; }} className="slab slab-btn min-h-12 px-4 py-2 aria-pressed:ring-2 aria-pressed:ring-gold">
              {votes && <span className="room-votes" data-leading={k === gate?.room || undefined}>
                {votes.counts[k]}/{votes.total} here {gate?.room === k && (tied ? '· Tie lead' : '· Leading')}
              </span>}
              {i === lab.need && <span className="gate-objective">Puzzle · {stairSeal(lab.floorId).name}</span>}
              {objective && <span className="gate-objective">{objective.name}</span>}
              <strong className="capitalize">{sign ? (k ? 'Right · ' : 'Left · ') + sign : i === lab.need ? (atStair ? 'At the stairs' : auto === k ? 'Walking to the boss…' : 'Walk to the boss') : 'Walk to room ' + (i + 1)}</strong>
              {sign && <span className="block text-xs">{signText(sign, w.share)}</span>}
            </button>;
          })}
        </div>
        {!!canRegroup && <button type="button" className="mt-1 text-sm text-gold underline" onClick={() => {
          game.input?.releaseMovement();
          net.send({ t: 'regroup' });
        }}>Stuck? Regroup at the stairs</button>}
      </div>}
    </>
  );
}
