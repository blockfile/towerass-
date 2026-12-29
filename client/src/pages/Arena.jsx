import { useEffect, useState } from 'react';
import { GUARD_TIME, GUARD_RADIUS, PVP, PVP_MODES, RESPAWN_TIME } from '@ascension/shared';
import { Button } from '../components/ui.jsx';
import { useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import { net, useParty } from '../net/socket.js';
import { useKeysAhead } from '../fight/keys.js';
import Stage from '../three/Stage.jsx';
import { ActorNode } from '../three/HeroView.jsx';
import { floorReady, loadFloor } from '../three/foes/index.js';
import './arena.css';

function Rivals({ team }) {
  const [ready, setReady] = useState(() => floorReady(4));
  useEffect(() => {
    if (team && !ready) loadFloor(4).then(() => setReady(true), () => {});
  }, [team, ready]);
  return (
    <div className="arena-art" aria-hidden="true">
      <div className="arena-seal" />
      <Stage transparent shadows={false} camera={{ position: [0, 1.35, 6.2], fov: 28 }}>
        <hemisphereLight args={['#f1e7ff', '#754255', 1.7]} />
        <directionalLight position={[1, 5, 4]} intensity={2.2} color="#ffe8c3" />
        <pointLight position={[-3, 2, 1]} color={team ? '#48ddff' : '#de8eff'} intensity={22} />
        <pointLight position={[3, 2, 1]} color="#ff8555" intensity={26} />
        <group position={[0, -1.28, 0]}>
        {team && ready ? <>
          <ActorNode kind="golem" scale={1.05} position={[-1.55, 0, 0]} yaw={.76} />
          <ActorNode kind="golem" scale={1.05} position={[1.55, 0, 0]} yaw={-.76} />
        </> : !team && <>
          <ActorNode kind="assassin" position={[-1.46, 0, 0]} scale={1.2} yaw={.92} />
          <ActorNode kind="warrior" position={[1.46, 0, 0]} scale={1.14} yaw={-.92} />
        </>}
        </group>
      </Stage>
    </div>
  );
}

export default function Arena() {
  useTitle('PvP Arena');
  const { data: me } = useMe();
  useKeysAhead(me.character);
  const { online, error } = useParty();
  const [rooms, setRooms] = useState([]);
  useEffect(() => {
    if (!online) return;
    const off = net.on('arena.list', m => setRooms(m.rooms));
    const refresh = () => net.send({ t: 'arena.list' });
    refresh();
    const poll = setInterval(refresh, 3000);
    return () => { clearInterval(poll); off(); };
  }, [online]);
  return (
    <section className="arena-hall">
      <header>
        <span>Lastlight</span>
        <h1>PvP Arena</h1>
        <p>Fight with your own gear, stats and equipped skills.</p>
      </header>
      <div className="arena-choices">
        {PVP_MODES.map(mode => {
          const team = mode === 'golem';
          const room = rooms.find(r => r.mode === mode);
          const { name, capacity } = PVP[mode];
          const full = !room?.joined && room?.count >= capacity;
          const disabled = !online || !room || full || room.ending || !!me.fight;
          return (
            <article key={mode} data-mode={mode}>
              <Rivals team={team} />
              <div className="arena-copy">
                <div className="arena-tags">
                  <span>{team ? '1v1 – 4v4' : 'Solo PvP'}</span>
                  <b>{online && room ? room.count + ' / ' + capacity + ' inside' : 'Connecting…'}</b>
                </div>
                <h2>{name}</h2>
                <p>{team ? 'Protect your golem. Step into the enemy’s ' + GUARD_RADIUS + ' m ring to damage theirs. Dodge the slam when the ring flashes.'
                  : 'Fight anyone in the ring. Respawn after each defeat and climb the scoreboard. Join or leave at any time.'}</p>
                <small>{team ? 'Destroy theirs first or lead on golem HP after ' + GUARD_TIME / 60 + ' minutes.' : 'No time limit. Your score lasts until you leave.'}</small>
                <Button variant="primary" to={'/arena/' + mode} disabled={disabled}>
                  {me.fight ? 'Finish your dungeon first' : full ? 'Room full' : room?.ending ? 'Next round soon' : (room?.joined ? 'Return to ' : 'Enter ') + name}
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      <footer>{error?.code === 'replaced' ? <Button onClick={net.takeOver}>Play here</Button> :
        <><strong>{RESPAWN_TIME}s respawn</strong> · Keep your draughts and arrows after the fight. No EXP or loot.</>}</footer>
    </section>
  );
}
