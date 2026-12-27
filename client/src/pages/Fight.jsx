import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useParams } from 'react-router';
import { floorOf } from '@ascension/shared';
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
import Results from '../fight/Results.jsx';
import { unlockSound } from '../fight/sound.js';
import { resetFight, useFight } from '../fight/store.js';
import '../fight/fight.css';

/** Runs before the scene's own passes, so everything drawn in a frame belongs to the same moment. */
function Loop({ game }) {
  useFrame(({ camera, size, clock }, dt) => game.update(dt, clock.elapsedTime, camera, size), -1);
  // After the picture is finished (the Stage draws at priority 1).
  useFrame(({ gl }) => game.rendered(gl), 2);
  return <primitive object={game.root} />;
}

/** Longest wait for the pictures on the keys, in milliseconds. The party waits with this hero. */
const PATIENCE = 1500;
/** True once they are there. The Tower and the party page have asked for them already; if they are still missing, this fight shows symbols. */
const keyPictures = (c) => Promise.race([loadKeys(c).then(() => true), new Promise((done) => setTimeout(done, PATIENCE, false))]);

export default function Fight() {
  const { id } = useParams();
  // A new fight is a new screen: nothing may leak from the last one.
  return <Round key={id} id={id} />;
}

function Round({ id }) {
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
  useTitle(phase === 'loading' ? 'Entering' : floorOf(floorId).name);

  useEffect(() => {
    resetFight();
    const g = new Game({ fightId: id, layer: layer.current, calm });
    const input = new Input(scene.current, (what, stamp) => {
      unlockSound();
      g.press(what, stamp);
    }, () => g.travelling);
    g.input = input;
    setGame(g);
    if (navigator.userActivation?.hasBeenActive) unlockSound();
    refreshMe().then((me) => (me?.fight?.id === id ? me : null), () => null).then((me) => {
      if (g.closed) return;
      if (me) {
        setSkills(keySkills(me.character));
        input.order = keyOrder(me.character.slots);
        g.rehearse(me.fight.floorId, keyPictures(me.character));
      } else g.enter();
      setFloor(me?.fight.floorId ?? 0);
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
  }, [id, calm]);

  useEffect(() => {
    if (phase !== 'over') return;
    setNames(game ? [...game.units.values()].filter((u) => u.kind === 'hero').map((u) => ({ characterId: u.view.characterId, name: u.name })) : []);
    refreshMe().catch(() => {});
  }, [phase, game]);

  const shown = floor || (game?.me ? floorId : 0);
  const leave = useCallback(() => net.send({ t: 'fight.leave', fightId: id }), [id]);

  return (
    <main className="fight">
      <h1 className="sr-only">{phase === 'loading' ? 'Entering the floor' : `Floor ${floorId}: ${floorOf(floorId).name}`}</h1>
      <div ref={scene} className={`fight-scene absolute inset-0 ${phase === 'live' ? 'is-aiming' : ''}`}>
        {game && shown > 0 && (
          <Stage camera={{ position: [0, 15.5, 8.6], fov: 40, near: 1, far: 260 }} bloom={0.5}>
            <Arena floorId={shown} game={game} />
            <Loop game={game} />
          </Stage>
        )}
      </div>
      <div ref={layer} className="fight-layer" aria-hidden="true" />
      {game && phase === 'live' && <Hud game={game} leave={leave} />}
      {phase === 'loading' && !problem && (
        <div className="absolute inset-0 grid place-content-center gap-2 bg-dusk-950 px-6 text-center" role="status">
          <p className="font-display text-4xl sm:text-5xl">{floor ? floorOf(floor).name : 'Entering the Tower'}</p>
          {floor > 0 && <p className="text-lg text-bone-dim">Floor {floor}</p>}
          {skills.length > 0 && <KeysRehearsal skills={skills} />}
        </div>
      )}
      {problem && phase !== 'over' && (
        <div className="absolute inset-0 grid place-content-center gap-6 bg-dusk-950/80 px-6 text-center" role="alert">
          <p className="max-w-md text-2xl">{problem}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {elsewhere && <Button variant="primary" onClick={net.takeOver}>Play here</Button>}
            <Button variant={elsewhere ? 'quiet' : 'primary'} to="/town">Back to town</Button>
          </div>
        </div>
      )}
      {phase === 'over' && result && <Results fightId={id} result={result} allies={names} />}
    </main>
  );
}
