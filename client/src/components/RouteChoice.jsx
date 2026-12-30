import { ATLAS } from '@ascension/shared';
import './routeChoice.css';

export default function RouteChoice({ floor, quick, allowed, change, party = false }) {
  if (floor === 100) return null;
  const note = quick ? 'Guard rooms and boss' : ATLAS[floor - 1].site;
  return (
    <div className="route-choice">
      <div><strong>{party ? 'Party' : 'Solo'} route</strong><small title={note}>{note}</small></div>
      <div role="group" aria-label={party ? 'Party route' : 'Solo route'}>
        <button type="button" aria-pressed={!quick} disabled={!change} onClick={() => change(false)}>Explore</button>
        <button type="button" aria-pressed={quick} disabled={!change || !allowed}
          title={!allowed ? (party ? 'Everyone must clear this floor once.' : 'Clear this floor once to unlock.') : 'Short route for repeat runs'}
          onClick={() => change(true)}>{allowed ? 'Farm' : 'After clear'}</button>
      </div>
    </div>
  );
}
