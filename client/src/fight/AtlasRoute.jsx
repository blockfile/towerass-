import { memo, useEffect, useRef, useState } from 'react';
import { ATLAS, stairSeal } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import { net } from '../net/socket.js';
import { atlasDestination, followAtlas } from './atlasNavigation.js';
import RareBadge from './RareBadge.jsx';
import './atlasRoute.css';

const ink = {
  atlasPack: '#ff8e79', rare: '#ffe178',
  atlasCamp: '#ffbf63', atlasMini: '#df9dff', atlasTrap: '#ff5465',
  atlasExit: '#6bffdd', atlasCache: '#a7ef82',
};
const symbols = {
  atlasPack: 'M0-5a5 5 0 1 0 0 10a5 5 0 1 0 0-10Z',
  rare: 'M0-8 2-2.8 7.6-2.5 3.2 1 4.7 6.5 0 3.3-4.7 6.5-3.2 1-7.6-2.5-2-2.8Z',
  atlasCamp: 'M0-6 6 0 0 6-6 0Z',
  atlasMini: 'M-6 4-7-4-3 0 0-6 3 0 7-4 6 4Z',
  atlasExit: 'M-6 5V1H-2V-2H2V-5H6V5Z',
  atlasTrap: 'M0-5 5 4-5 4Z',
  atlasCache: 'M0-7 2-2 7 0 2 2 0 7-2 2-7 0-2-2Z',
};
const icon = m => m.rare ? 'rare' : m.kind;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

const Roads = memo(function Roads({ cells }) {
  return ['#7894ad', '#304b67'].map((color, i) =>
    <g key={color} stroke={color} strokeLinecap="round">
      {cells.map((c, j) => <line key={j} x1={c.ax} y1={c.az} x2={c.bx} y2={c.bz} strokeWidth={c.r * 2 + (i ? 0 : 1.3)} />)}
    </g>);
});

function Chart({ game, markers, target, choose }) {
  const { navigation, map: cells, lab } = game.path;
  const me = game.me;
  const scale = navigation.span / (choose ? 265 : 162);
  const place = (p, k = 1) => 'translate(' + p.x + ' ' + p.z + ') scale(' + scale * k + ')';
  // Offset a warning beside a pack pin without moving the walk target.
  function pin(m) {
    if (m.kind !== 'atlasTrap') return place(m, icon(m) === 'atlasPack' ? .62 : 1);
    const overlap = markers.some(p => p.kind !== 'atlasTrap' && !p.done && distance(m,p) < 9 * scale);
    return place(m, .78) + (overlap ? ' translate(0 -13)' : '');
  }
  const layer = m => m.kind === 'atlasTrap' ? 0 : m.kind === 'atlasPack' ? 1 : 2;
  const pins = markers.filter(m => m.kind !== 'atlasTrap' || m.fill || m.hot || distance(me, m) < 24)
    .sort((a, b) => layer(a) - layer(b));
  return (
    <svg className="atlas-chart" viewBox={navigation.viewBox} aria-hidden="true">
      <Roads cells={cells} />
      {target && <polyline fill="none" stroke="#fff3af" strokeWidth={scale * 1.65} strokeDasharray={4 * scale + ' ' + 3 * scale}
        points={navigation.trail(target, me).map(p => p.x + ',' + p.z).join(' ')} />}
      {!markers.some(m => m.kind === 'atlasExit') && <path d={symbols.atlasExit} fill="#b5bdcf" stroke="#111830"
        transform={place({ x: lab.stair.ax, z: lab.stair.az })} />}
      {pins.map(m => symbols[m.kind] && (
        <g key={m.id} transform={pin(m)} opacity={m.cool && !m.hot ? .48 : 1}>
          {(m.active || m.hot || m.fill > 0 || target === m) && <circle r="9" fill="#090f24a3" stroke={m.hot ? '#fff' : ink[icon(m)]} strokeWidth="1.6" />}
          {m.done ? <path d="M-5 0-2 3 5-4" fill="none" stroke="#88f8dc" strokeWidth="2.6" />
            : <path d={symbols[icon(m)]} fill={ink[icon(m)]} stroke="#1a162b" strokeWidth="1.2" />}
          {choose && atlasDestination(m) && <circle className="atlas-pin" r="13" fill="transparent" onClick={() => choose(m)} />}
        </g>
      ))}
      {game.heroes().map(h => h.id !== me.id &&
        <circle key={h.id} cx={h.x} cy={h.z} r={scale * 3} fill={h.down ? '#ff8ea2' : '#8bc7ff'} stroke="#071222" strokeWidth={scale} pointerEvents="none" />)}
      <g transform={place(me) + ' rotate(' + (180 - me.yaw * 180 / Math.PI) + ')'} pointerEvents="none">
        <circle r="7" fill="#0b3741" stroke="#7cf1d4" />
        <path d="M0-6 4 4 0 2-4 4Z" fill="#fff" />
      </g>
    </svg>
  );
}

export default function AtlasRoute({ game, touch, remaining, miniboss }) {
  const { path: w, me, stage } = game;
  const [open, setOpen] = useState(false);
  const panel = useRef(null);
  const task = game.encounters.find(e => e.atlas);
  const walking = stage === 'way';
  const visible = task && !game.over && !w.puzzle && (walking || stage === 'wave') && !w.gate?.at;
  useEffect(() => {
    if (!visible) return setOpen(false);
    const key = e => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]') ||
          e.target.closest?.('input,textarea,select,[contenteditable],[data-party-chat]')) return;
      if (e.code !== 'KeyM' && !(open && e.key === 'Escape')) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setOpen(!open);
    };
    const outside = e => { if (!panel.current?.contains(e.target)) setOpen(false); };
    window.addEventListener('keydown', key, true);
    if (open) document.addEventListener('pointerdown', outside, true);
    return () => {
      window.removeEventListener('keydown', key, true);
      document.removeEventListener('pointerdown', outside, true);
    };
  }, [visible, open]);
  if (w.gate?.climb != null) return <div role="status" className="stair-caption">Ascending to the boss</div>;
  if (!visible) return null;
  const { markers, checkpoint, shortcut, progress } = task;
  const { lab, navigation, gate } = w;
  const journal = ATLAS[lab.floorId - 1];
  const goals = markers.filter(atlasDestination);
  const lengths = new Map(goals.map(m => [m, navigation.route(m)?.(me.x, me.z)?.left ?? Infinity]));
  const priority = m => (m.active ? 0 : m.optional || m.kind === 'atlasCache' ? 2 : 1);
  const nearest = goals.slice().sort((a, b) => priority(a) - priority(b) || lengths.get(a) - lengths.get(b))[0];
  const target = goals.find(m => m.id === w.auto) ?? nearest;
  const stops = markers.filter(m => symbols[m.kind] && m.kind !== 'atlasTrap' &&
    (m.kind !== 'atlasPack' || m.rare || m.active || m === target))
    .sort((a,b) => Number(b === target) - Number(a === target));
  const roadProgress = task.roadGoal > 0 && <div className="atlas-roads" data-complete={task.roadKills >= task.roadGoal}>
    <span>Road kills</span><b>{task.roadKills >= task.roadGoal ? '✓ ' + task.roadKills : task.roadKills + ' / ' + task.roadGoal}</b>
  </div>;
  const to = target && navigation.route(target)?.(me.x, me.z);
  const stair = markers.find(m => m.kind === 'atlasExit');
  const atStair = stair && Math.hypot(me.x - lab.stair.ax, me.z - lab.stair.az) <= lab.stair.r - 1.2;
  const regroup = stair && !atStair && w.regroupAt && net.now() >= w.regroupAt && !w.regrouped;
  const mini = markers.find(m => m.kind === 'atlasMini');
  const canReturn = shortcut && mini && walking && distance(mini, me) <= 5;
  // Fill represents the 1.6 s warning. Hot marks the impact, too late to dodge.
  const hazard = markers.find(m => m.kind === 'atlasTrap' && m.fill > 0 && distance(me, m) < m.r + 3);
  const join = !walking && !me.down && target?.active && (w.auto === target.id || lengths.get(target) > 15);
  const choose = m => {
    followAtlas(game, m);
    setOpen(false);
  };
  const travel = t => {
    game.input?.releaseMovement();
    w.auto = null;
    net.send({ t });
    setOpen(false);
  };
  const title = m => m.kind === 'atlasMini' ? journal.foe : m.label;
  const direction = m => {
    if (w.auto === m.id) return 'Stop';
    if (m.kind === 'atlasExit') return 'Walk to the boss';
    if (m.kind === 'atlasPack') return m.rare ? 'Hunt rare pack' : 'Hunt pack';
    return 'Go to ' + title(m);
  };
  const meters = m => Number.isFinite(lengths.get(m)) ? Math.ceil(lengths.get(m)) + '\u00a0m' : '';
  return (
    <>
      <aside ref={panel} className="hud-route atlas-ui" data-open={open} data-fighting={!walking} data-miniboss={miniboss} aria-label="Dungeon map">
        <button type="button" aria-expanded={open} aria-label={open ? 'Close dungeon map' : 'Open dungeon map'} onClick={() => setOpen(!open)} className="atlas-toggle">
          <span><Glyph id="map" className="size-4" />{open ? journal.site : 'Map'}{open ? <b>×</b> : !touch && <kbd>M</kbd>}</span>
          {!open && <Chart game={game} markers={markers} target={target} />}
        </button>
        {open ? <div className="atlas-sheet scroll-thin">
          <div>
            <Chart game={game} markers={markers} target={target} choose={choose} />
            <div className="atlas-key"><span>◆ Camp</span><span>♛ Miniboss</span><span>▲ Nearby trap</span><span>● Pack</span><span>★ Rare</span><span>● Ally</span></div>
            <p className="atlas-guide">Select a destination to follow it. Move to stop. Hold forward in close view to follow bends.
              <br />{touch ? 'Swipe the open right side to look around. Camera is under …' : 'Middle drag to look around · Scroll to zoom · B to switch view'}
              {game.travelling && !touch && <><br />Space to jump · Hold Tab to sprint · Shift to dodge</>}
            </p>
          </div>
          <div className="atlas-stops">
            <strong>{progress || task.title}</strong>
            {roadProgress}
            <p>{task.hint}</p>
            {stops.map(m =>
              <button type="button" key={m.id} onClick={() => choose(m)} style={{ '--target': ink[icon(m)] }}
                disabled={m.done || me.down} aria-pressed={m.id === w.auto}>
                <svg viewBox="-8 -8 16 16" aria-hidden="true"><path d={symbols[icon(m)]} fill="currentColor" /></svg>
                <span>{title(m)}{m.kind === 'atlasPack' && !m.active && ' ×' + m.count}
                  {m.traits && <RareBadge marker={m} compact />}
                  {m.rare && <small>+1 ember on victory</small>}{m.hp != null && ' · ' + m.hp + '%'}{m.kind === 'atlasMini' && <small>{m.optional ? 'Optional' : 'Required'} · +25% embers on victory</small>}</span>
                <b>{m.done ? 'Cleared' : m.id === w.auto ? 'Stop' : m.active ? 'Join' : meters(m)}</b>
              </button>)}
            {checkpoint && <small>Checkpoint ready</small>}
          </div>
        </div> : !miniboss && <>
          {join ? <button className="atlas-join" type="button" onClick={() => choose(target)}>{w.auto === target.id ? 'Stop' : 'Join fight'} · {meters(target)}</button>
            : <strong className="atlas-progress">{walking ? progress : mini?.hp != null ? mini.label + ' · ' + mini.hp + '%' : remaining + (remaining === 1 ? ' enemy' : ' enemies')}</strong>}
          {roadProgress}
          <p className="atlas-hint">{task.hint}</p>
        </>}
      {!open && walking && !me.down && <div className="atlas-actions">
        {gate?.by ? <div>Gather in {Math.max(0, Math.ceil(gate.by - net.now()))}s</div> :
          target?.kind === 'atlasExit' && <div>{stairSeal(lab.floorId).name}</div>}
        {atStair ? <span>Waiting for your party</span> : target && (
          <button type="button" aria-pressed={w.auto === target.id} onClick={() => choose(target)} style={{ '--target': ink[icon(target)] }}>
            {to && <svg aria-hidden="true" viewBox="-7 -7 14 14" style={{ transform: 'rotate(' + (Math.atan2(to.x - me.x, me.z - to.z) + game.view.yaw) + 'rad)' }}>
              <path d="M0-6 5 5 0 3-5 5Z" fill="currentColor" />
            </svg>}
            <b>{direction(target)} · {meters(target)}</b>
          </button>)}
        {canReturn && <button type="button" onClick={() => travel('atlas.return')}>Take shortcut</button>}
        {regroup && <button type="button" onClick={() => travel('regroup')}>Regroup at stairs</button>}
      </div>}
      </aside>
      {hazard && <div className="atlas-alert" role="status">{hazard.label || 'Trap'} · {game.travelling ? 'Jump or run clear' : 'Dodge or move clear'}</div>}
    </>
  );
}
