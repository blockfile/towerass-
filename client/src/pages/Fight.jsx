import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { detailFor, PARTICLES } from '../lib/frameRate.js';
import { Navigate, useNavigate, useParams } from 'react-router';
import { floorOf, PVP, PVP_MODES } from '@ascension/shared';
import { Button } from '../components/ui.jsx';
import { useReducedMotion, useTitle } from '../lib/hooks.js';
import { refreshMe } from '../lib/me.js';
import { net, useParty } from '../net/socket.js';
import Arena from '../three/Arena.jsx';
import Stage from '../three/Stage.jsx';
import { Game } from '../fight/game.js';
import Hud, { KeysRehearsal } from '../fight/Hud.jsx';
import { Input } from '../fight/input.js';
import { keyOrder, keySkills, loadKeys } from '../fight/keys.js';
import { ArenaHud, GuardRings, MatchQueue } from '../fight/ArenaHud.jsx';
import Results from '../fight/Results.jsx';
import { unlockSound } from '../fight/sound.js';
import { resetFight, useFight } from '../fight/store.js';
import '../fight/fight.css';
import '../fight/vault.css';

/** Runs before the scene's own passes, so everything drawn in a frame belongs to the same moment. */
function Loop({ game }) {
  useFrame(({ camera, size, clock }, dt) => {
    const view = camera.userData;
    // Reserve room for overlapping spells as soon as a large party meets
    // the boss, before the first sustained frame-time sample arrives.
    view.detail = detailFor(view.detail, game.largeParty && game.stage === 'boss', view.adaptive);
    game.vfx.particleScale = PARTICLES[view.detail];
    game.update(dt, clock.elapsedTime, camera, size);
  }, -1);
  // After the picture is finished (the Stage draws at priority 1).
  useFrame(({ gl }) => game.rendered(gl), 2);
  return <primitive object={game.root} />;
}

/** Longest wait for the pictures on the keys, in milliseconds. The party waits with this hero. */
const PATIENCE = 1500;
/** True once they are there. The Tower and the party page have asked for them already; if they are still missing, this fight shows symbols. */
const keyPictures = (c) => Promise.race([loadKeys(c).then(() => true), new Promise((done) => setTimeout(done, PATIENCE, false))]);

export default function Fight({ chatSlot }) {
  const { id, mode } = useParams();
  if (mode && !PVP_MODES.includes(mode)) return <Navigate to="/arena" replace />;
  // A new fight is a new screen: nothing may leak from the last one.
  return <Round key={mode ?? id} id={id} mode={mode} chatSlot={chatSlot} />;
}

function Round({ id, mode, chatSlot }) {
  const navigate = useNavigate();
  const arena = PVP[mode];
  const layer = useRef();
  const scene = useRef();
  const calm = useReducedMotion();
  const [game, setGame] = useState(null);
  const [names, setNames] = useState([]);
  /** null until known, 0 when this hero is not in this fight: then the server says what became of it. */
  const [floor, setFloor] = useState(null);
  const [skills, setSkills] = useState([]);
  const phase = useFight((s) => s.phase);
  const floorId = useFight((s) => s.floorId);
  const problem = useFight((s) => s.problem);
  const elsewhere = useParty().error?.code === 'replaced';
  const result = useFight((s) => s.result);
  useTitle(arena?.name ?? (phase === 'loading' ? 'Entering' : floorOf(floorId).name));

  useEffect(() => {
    resetFight();
    const g = new Game({ fightId: id, arenaMode: mode, layer: layer.current, calm });
    const input = new Input(scene.current, (what, stamp) => {
      unlockSound();
      g.press(what, stamp);
    }, () => g.travelling, g.view);
    g.input = input;
    setGame(g);
    if (navigator.userActivation?.hasBeenActive) unlockSound();
    refreshMe().then((me) => ((arena && me?.character) || me?.fight?.id === id ? me : null), () => null).then((me) => {
      if (g.closed) return;
      if (me) {
        setSkills(keySkills(me.character));
        input.order = keyOrder(me.character.slots);
        g.rehearse(arena?.floor ?? me.fight.floorId, keyPictures(me.character));
      } else g.enter();
      setFloor(arena?.floor ?? me?.fight?.floorId ?? 0);
    });
    if (import.meta.env.DEV) window.game = g;
    const wake = () => unlockSound();
    addEventListener('pointerdown', wake);
    addEventListener('keydown', wake);
    return () => {
      removeEventListener('pointerdown', wake);
      removeEventListener('keydown', wake);
      input.close();
      g.close();
      setGame(null);
    };
  }, [id, calm, mode, arena]);

  useEffect(() => {
    if (phase !== 'over') return;
    setNames(game ? [...game.units.values()].filter((u) => u.kind === 'hero').map((u) => ({ characterId: u.view.characterId, name: u.name })) : []);
    refreshMe().catch(() => {});
  }, [phase, game]);

  const shown = floor || (game?.me ? floorId : 0);
  const leave = useCallback(() => mode ? navigate('/arena', { replace: true }) : net.send({ t: 'fight.leave', fightId: id }), [id, mode, navigate]);

  return (
    <main className="fight">
      <h1 className="sr-only">{arena?.name ?? (phase === 'loading' ? 'Entering the floor' : `Floor ${floorId}: ${floorOf(floorId).name}`)}</h1>
      <div ref={scene} className={`fight-scene absolute inset-0 ${phase === 'live' ? 'is-aiming' : ''}`}>
        {game && shown > 0 && (
          <Stage renderView={game.view} monitor="fight" camera={{ position: [0, 15.5, 8.6], fov: 40, near: 1, far: 260 }} bloom={!arena && shown === 1 ? .32 : .5}>
            <Arena floorId={shown} game={game} />
            {arena?.teamSize && <GuardRings game={game} />}
            <Loop game={game} />
          </Stage>
        )}
      </div>
      <div ref={layer} className="fight-layer" aria-hidden="true" />
      {game && phase === 'live' && <Hud game={game} leave={leave} chatSlot={chatSlot} />}
      {arena && game && phase === 'live' && <ArenaHud game={game} leave={leave} />}
      {phase === 'loading' && !problem && arena?.teamSize && <MatchQueue mode={mode} leave={leave} />}
      {phase === 'loading' && !problem && !arena?.teamSize && (
        <div className="absolute inset-0 grid place-content-center gap-2 bg-dusk-950 px-6 text-center" role="status">
          <p className="font-display text-4xl sm:text-5xl">{arena?.name ?? (floor ? floorOf(floor).name : 'Entering the Tower')}</p>
          {!arena && floor > 0 && <p className="text-lg text-bone-dim">Floor {floor}</p>}
          {skills.length > 0 && <KeysRehearsal skills={skills} />}
        </div>
      )}
      {problem && phase !== 'over' && (
        <div className="absolute inset-0 grid place-content-center gap-6 bg-dusk-950/80 px-6 text-center" role="alert">
          <p className="max-w-md text-2xl">{problem.message}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {elsewhere && <Button variant="primary" onClick={net.takeOver}>Play here</Button>}
            {!elsewhere && problem.reload && <Button variant="primary" onClick={() => window.location.reload()}>Reload game</Button>}
            <Button variant={elsewhere || problem.reload ? 'quiet' : 'primary'} to={arena ? '/arena' : '/town'}>{arena ? 'Back to arenas' : 'Back to town'}</Button>
          </div>
        </div>
      )}
      {phase === 'over' && result && <Results fightId={id} result={result} allies={names} />}
    </main>
  );
}
