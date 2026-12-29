import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { GUARDS, GUARD_RADIUS, PVP } from '@ascension/shared';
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
export function GuardRings({ game }) {
  return GUARDS.map(g => <Ward key={g.id} guard={g} game={game} />);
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
  const team = arena.mode === 'golem';
  const target = GUARDS.find(g => g.team !== me.team);
  const inside = team && Math.hypot(game.me.x - target.x, game.me.z) <= GUARD_RADIUS;
  const warning = inside && arena.guards.some(g => g.id === target.id && g.slam > now);
  const feed = arena.feed.find(k => k.at > now - 4);
  const leader = [...arena.players].sort(score)[0];
  const tip = me.respawn ? 'Respawn in ' + left(me.respawn) + 's'
    : arena.forfeitAt ? 'Waiting for opponents · ' + left(arena.forfeitAt) + 's'
    : arena.players.length === 1 ? 'Waiting for another player'
    : warning ? 'Golem slam • Dodge!'
    : me.protection > now ? 'Protected · ' + left(me.protection) + 's'
    : team ? inside ? 'Strike the ' + target.name + ' golem' : 'Enter the ' + target.name + ' ring to attack ' + (target.x > 0 ? '→' : '←')
    : feed ? feed.by + ' defeated ' + feed.name : null;

  return (
    <div className={'pvp-hud' + (arena.result ? ' is-final' : '')}>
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
