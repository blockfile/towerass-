import { Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { TOWN_NAME } from '@ascension/shared';
import { Button } from '../components/ui.jsx';
import { useReducedMotion, useTitle } from '../lib/hooks.js';
import { panelOptions } from '../lib/panels.js';
import { useMe } from '../lib/me.js';
import canDraw from '../town/canDraw.js';
import { Cover, PlacesAsLinks } from '../town/Cover.jsx';
import { cameFrom, entrance, forgetDoor } from '../town/doors.js';
import { useTown } from '../town/store.js';
import TownHud from '../town/TownHud.jsx';
import '../fight/fight.css';

// Asked for as soon as this page is, not only once it is drawn.
const view = () => import('../town/TownView.jsx');
view().catch(() => {});
const TownView = lazy(view);

export default function Town({ covered }) {
  useTitle(TOWN_NAME);
  const { data: me } = useMe();
  const { id } = me.character;
  // Only the hero who went through a door comes back out of it.
  const [door] = useState(() => ({ id, from: cameFrom() }));
  useEffect(() => forgetDoor, []);
  if (!canDraw()) return <PlacesAsLinks />;
  return <Visit key={id} covered={covered} from={door.id === id ? door.from : undefined} />;
}

function Visit({ from, covered }) {
  const go = useNavigate();
  const here = useLocation();
  const calm = useReducedMotion();
  const [town, setTown] = useState(null);
  const phase = useTown((s) => s.phase);
  const problem = useTown((s) => s.problem);
  useEffect(() => {
    town?.onUse((place, { search = '', state } = {}) => {
      const path = entrance(place);
      if (path) go(path + search, panelOptions(here, path, { ...state, door: place }));
    });
  }, [town, go, here]);
  useLayoutEffect(() => {
    if (covered) town?.pauseWalk();
  }, [covered, town]);
  const ready = !!town && (phase === 'live' || phase === 'entering');
  const stage = !town ? 'loading' : ready ? 'ready' : phase === 'joining' ? 'joining' : 'drawing';

  return (
    <div className="town">
      <Suspense fallback={null}>
        <TownView calm={calm} from={from} onTown={setTown} />
      </Suspense>
      {ready && !problem && <TownHud town={town} />}
      <Cover stage={stage} done={ready || !!problem} />
      {problem && (
        <div className="absolute inset-0 grid place-content-center gap-6 bg-dusk-950/90 px-6 text-center" role="alert">
          <p className="max-w-md text-2xl">{problem}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Button variant="primary" onClick={() => window.location.reload()}>Reload</Button>
            <Button to="/tower">Go to the Tower</Button>
          </div>
        </div>
      )}
    </div>
  );
}
