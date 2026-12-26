import { FLOORS } from '@ascension/shared';
import { REGION_LIST, floorsIn } from '../lib/tower.js';

/** Every floor in one list, with a drawing of the whole Tower beside it: { progress, value, onPick(floorId), className }. */
export { default } from './floors/FloorList.jsx';

/** The same choice as a plain dropdown, for tight places. `lockAbove` disables floors past it. */
export function floorOptions(lockAbove = FLOORS.length) {
  return REGION_LIST.map((r) => (
    <optgroup key={r.id} label={r.name}>
      {floorsIn(r).map((f) => <option key={f.id} value={f.id} disabled={f.id > lockAbove}>{f.id}. {f.name}</option>)}
    </optgroup>
  ));
}
