import { Suspense, lazy, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { TOWN_NAME } from '@ascension/shared';
import { Button } from '../components/ui.jsx';
import { useReducedMotion, useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import canDraw from '../town/canDraw.js';
import { Cover, PlacesAsLinks } from '../town/Cover.jsx';
import { DOORS, cameFrom, forgetDoor } from '../town/doors.js';
import { useTown } from '../town/store.js';
import TownHud from '../town/TownHud.jsx';
import '../fight/fight.css';

// Asked for as soon as this page is, not only once it is drawn.
const view = () => import('../town/TownView.jsx');
view().catch(() => {});
const TownView = lazy(view);

export default function Town() {
  useTitle(TOWN_NAME);
  const { data: me } = useMe();
  const { id } = me.character;
  // Only the hero who went through a door comes back out of it.
  const [door] = useState(() => ({ id, from: cameFrom() }));
  useEffect(() => forgetDoor, []);
  if (!canDraw()) return <PlacesAsLinks />;
  return <Visit key={id} from={door.id === id ? door.from : undefined} />;
}

function Visit({ from }) {
  const go = useNavigate();
  const calm = useReducedMotion();
  const [town, setTown] = useState(null);
  const news = useMe().data.character.unseenSales > 0;
  const phase = useTown((s) => s.phase);
  const problem = useTown((s) => s.problem);
  useEffect(() => {
    // Whoever comes to the Market because something was sold wants to see what.
    const path = (place) => (place === 'market' && news ? `${DOORS.market}?tab=stall` : DOORS[place]);
    town?.onUse((place, { search = '', state } = {}) => DOORS[place] && go(search ? DOORS[place] + search : path(place), { state: { ...state, door: place } }));
  }, [town, go, news]);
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
