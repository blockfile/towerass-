import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { BOULDER, GUARDS, GUARD_RADIUS, PVP, SPAN } from '@ascension/shared';
import { Button } from '../components/ui.jsx';
import { net } from '../net/socket.js';
import { useFight } from './store.js';
import './arenaHud.css';

const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
const score = (a, b) => b.kills - a.kills || a.deaths - b.deaths || b.siege - a.siege;

function Ward({ guard, game }) {
  const fill = useRef();
  const wave = useRef();
  useFrame(() => {
    const slam = useFight.getState().arena?.guards.find(g => g.id === guard.id)?.slam;
    const warning = slam && game.team !== guard.team && slam > net.now();
    wave.current.visible = !!warning;
    if (warning) wave.current.scale.setScalar(Math.max(0, 1 - (slam - net.now()) / 1.35));
    fill.current.color.set(warning ? '#ff342b' : guard.color);
    fill.current.opacity = warning ? .35 : .1;
  });
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[guard.x, .045, 0]}>
      <mesh><circleGeometry args={[GUARD_RADIUS, 72]} /><meshBasicMaterial ref={fill} transparent depthWrite={false} /></mesh>
      {[1.52, 1.66, GUARD_RADIUS].map(r => (
        <mesh key={r}>
          <ringGeometry args={[r - .065, r, 72]} />
          <meshBasicMaterial color={guard.color} toneMapped={false} transparent opacity={.86} depthWrite={false} />
        </mesh>
      ))}
      <mesh ref={wave}>
        <ringGeometry args={[GUARD_RADIUS - .17, GUARD_RADIUS, 72]} />
        <meshBasicMaterial color="#ffe199" toneMapped={false} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
function Boulder({ guard, game }) {
  const root = useRef(), stone = useRef(), wave = useRef();
  useFrame(() => {
    const b = useFight.getState().arena?.guards.find(g => g.id === guard.id)?.boulder;
    const now = net.now();
    root.current.visible = !!b && now < b.hit;
    if (!root.current.visible) return;
    const t = Math.max(0, 1 - (b.hit - now) / BOULDER.flight);
    root.current.position.set(b.x, 0, b.z);
    stone.current.position.set((guard.x - b.x) * (1 - t), (1 - t) * (2.6 + 16 * t), -b.z * (1 - t));
    stone.current.rotation.set(5 * t, 7 * t, 0);
    wave.current.scale.setScalar(t);
    wave.current.material.color.set(game.team === guard.team ? guard.color : '#ffe598');
  });
  const friendly = useFight(s => s.arena?.players.find(p => p.id === game.me?.id)?.team === guard.team);
  return <group ref={root} visible={false}>
    <mesh ref={stone}>
      <dodecahedronGeometry args={[.73]} />
      <meshStandardMaterial color="#714348" emissive="#802b11" flatShading />
      <mesh><dodecahedronGeometry args={[.75]} /><meshBasicMaterial color="#ffbf61" wireframe /></mesh>
    </mesh>
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0,.09,0]}>
      <mesh><circleGeometry args={[BOULDER.radius, 64]} /><meshBasicMaterial color={friendly ? guard.color : '#ff2718'} transparent opacity={friendly ? .09 : .45} depthWrite={false} /></mesh>
      <mesh><ringGeometry args={[BOULDER.radius - .09, BOULDER.radius, 64]} /><meshBasicMaterial color={friendly ? guard.color : '#ff5a42'} /></mesh>
      <mesh ref={wave}><ringGeometry args={[BOULDER.radius - .16, BOULDER.radius, 64]} /><meshBasicMaterial toneMapped={false} /></mesh>
    </group>
  </group>;
}
export function GuardRings({ game }) {
  return GUARDS.map(g => <group key={g.id}><Ward guard={g} game={game} /><Boulder guard={g} game={game} /></group>);
}

function SpanMap({ game }) {
  return <svg className="span-map" role="img" aria-label="The Shattered Span. Dawn west, Dusk east. Your hero is gold." viewBox="-82 -42 164 84">
    <g strokeLinecap="round">
      {['#ae9063', '#374661'].map((color, i) => <g key={color} stroke={color}>
        {SPAN.cells.map((c, j) => <line key={j} x1={c.ax} y1={c.az} x2={c.bx} y2={c.bz} strokeWidth={2 * c.r + (i ? 0 : 1.6)} />)}
      </g>)}
      <path d="M-56 0H56M-56 0L-34 -29H34L56 0 34 29H-34ZM-19 -29V29M19 -29V29" stroke="#aebcd3" strokeWidth=".65" strokeDasharray="2 3" fill="none" />
    </g>
    {GUARDS.map(g => <g key={g.id} transform={'translate(' + g.x + ' 0)'} fill={g.color}>
      <circle r="11" fill="#131d32" stroke={g.color} />
      <path d="M-5 6v-7l-1-1v-4h3v2h2v-2h2v2h2v-2h3v4l-1 1v7H2V2h-4v4Z" />
    </g>)}
    {game?.heroes().filter(u => !u.down && u.id !== game.me.id).map(u =>
      <circle key={u.id} cx={u.x} cy={u.z} r="2.25" stroke="#081731" strokeWidth=".8" fill="#b2fff0" />)}
    {game && <circle cx={game.me.x} cy={game.me.z} r="3.2" fill="#ffd15c" stroke="#fffeef" strokeWidth="1.2" />}
  </svg>;
}

export function MatchQueue({ mode, leave }) {
  const q = useFight(s => s.queue);
  const offline = useFight(s => s.offline);
  const { name, capacity } = PVP[mode];
  const count = q?.mode === mode ? q.count : 0;
  return <div className="span-wait">
    <section>
      <small>The Shattered Span</small>
      <h2>{name}</h2>
      <SpanMap />
      <strong role="status">{offline ? 'Reconnecting…' : count ? count + ' / ' + capacity + ' players queued' : 'Preparing the battlefield…'}</strong>
      <div className="span-seats" aria-hidden="true">
        {Array.from({length:capacity}, (_, i) => <i key={i} className={i < count ? 'filled' : ''} />)}
      </div>
      <p>Both teams start together when the queue fills. Take the center bridge or flank along the outer paths.</p>
      <Button onClick={leave}>Cancel queue</Button>
    </section>
  </div>;
}

function GolemHealth({ guard, definition, own }) {
  const fraction = Math.ceil(100 * guard.hp / guard.maxHp);
  return (
    <div className="pvp-health" style={{ '--side': definition.color }}>
      <span>{own ? 'Defend' : 'Attack'} · {definition.name}</span><b>{fraction}%</b>
      <i><em style={{ width: fraction + '%' }} /></i>
    </div>
  );
}

function Scoreboard({ arena, me, leave, close }) {
  const result = arena.result;
  const title = !result ? PVP[arena.mode].name : !result.team ? 'Draw' : result.team === me.team ? 'Victory' : 'Defeat';
  return (
    <section className="pvp-scores" aria-label="Arena scoreboard">
      <h2>{title}</h2>
      {result && <p>{{ destroyed: 'A golem has fallen.', time: 'Time is up.', forfeit: 'One team left the field.' }[result.reason]}</p>}
      <table>
        <thead><tr><th>Hero</th><th>Kills</th><th>Deaths</th>{arena.guards.length > 0 && <th>Golem DMG</th>}</tr></thead>
        <tbody>{[...arena.players].sort(score).map(p => {
          const guard = GUARDS.find(g => g.team === p.team);
          return (
            <tr key={p.id} className={p.id === me.id ? 'is-me' : ''}>
              <td>{guard && <b style={{color:guard.color}}>{guard.name} · </b>}{p.name}{!p.online && ' (offline)'}</td>
              <td>{p.kills}</td><td>{p.deaths}</td>{guard && <td>{p.siege.toLocaleString()}</td>}
            </tr>
          );
        })}</tbody>
      </table>
      <Button size="sm" variant="primary" onClick={result ? leave : close}>{result ? 'Back to arenas' : 'Close scoreboard'}</Button>
    </section>
  );
}

export function ArenaHud({ game, leave }) {
  const arena = useFight(s => s.arena);
  const [open, setOpen] = useState(false);
  const me = arena?.players.find(p => p.id === game.me.id);
  if (!me) return null;
  const now = net.now();
  const left = end => Math.max(0, Math.ceil(end - now));
  const team = !!PVP[arena.mode].teamSize;
  const target = GUARDS.find(g => g.team !== me.team);
  const distance = Math.hypot(game.me.x - target.x, game.me.z);
  const inside = team && distance <= GUARD_RADIUS;
  const enemy = arena.guards.find(g => g.id === target.id);
  const rock = enemy?.boulder;
  const incoming = rock?.hit > now && Math.hypot(game.me.x - rock.x, game.me.z - rock.z) <= BOULDER.radius;
  const warning = incoming || (inside && enemy.slam > now);
  const feed = arena.feed.find(k => k.at > now - 4);
  const leader = [...arena.players].sort(score)[0];
  const tip = me.respawn ? 'Respawn in ' + left(me.respawn) + 's'
    : arena.forfeitAt ? 'Waiting for opponents · ' + left(arena.forfeitAt) + 's'
    : arena.players.length === 1 ? 'Waiting for another player'
    : incoming ? 'Boulder • Move!'
    : warning ? 'Golem slam • Dodge!'
    : me.protection > now ? 'Protected · ' + left(me.protection) + 's'
    : team ? inside ? 'Strike the ' + target.name + ' golem' : target.name + ' golem · ' + Math.ceil(distance) + ' m ' + (target.x > game.me.x ? '→' : '←')
    : feed ? feed.by + ' defeated ' + feed.name : null;

  return (
    <div className={'pvp-hud' + (arena.result ? ' is-final' : '')}>
      {team && !arena.result && <div className="span-radar"><SpanMap game={game} /></div>}
      {!arena.result && <div className="pvp-head">
        <button type="button" className="pvp-summary" onClick={() => setOpen(!open)} aria-label="Arena scoreboard" aria-expanded={open}>
          {team ? <>
            <GolemHealth guard={arena.guards[0]} definition={GUARDS[0]} own={me.team === 'dawn'} />
            <strong>{arena.active ? clock(left(arena.until)) : 'VS'}</strong>
            <GolemHealth guard={arena.guards[1]} definition={GUARDS[1]} own={me.team === 'dusk'} />
          </> : <div className="pvp-rank"><b>Free-for-all</b><span>{leader.kills ? leader.name + ' leads · ' + leader.kills : arena.players.length + ' / ' + PVP.free.capacity + ' heroes'}</span></div>}
          <span className="pvp-toggle">{me.kills} {me.kills === 1 ? 'kill' : 'kills'} · {me.deaths} {me.deaths === 1 ? 'death' : 'deaths'}　{open ? 'Hide scores ▴' : 'Scores ▾'}</span>
        </button>
        {tip && <strong role="status" className={warning ? 'is-danger' : ''}>{tip}</strong>}
      </div>}
      {(arena.result || open) && <Scoreboard arena={arena} me={me} leave={leave} close={() => setOpen(false)} />}
    </div>
  );
}
