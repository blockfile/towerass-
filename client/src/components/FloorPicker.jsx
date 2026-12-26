import { entryBlock, levelFor } from '@ascension/shared';
import { REGION_LIST, floorsIn } from '../lib/tower.js';

/** Every floor in one list, with a drawing of the whole Tower beside it: { progress, level, value, onPick(floorId), className }. */
export { default } from './floors/FloorList.jsx';

/** The same choice as a plain dropdown, for tight places. With a `hero` only the floors they can enter can be chosen. */
export function floorOptions(hero) {
  const why = (f) => hero && entryBlock(hero, f.id, 'normal');
  return REGION_LIST.map((r) => (
    <optgroup key={r.id} label={r.name}>
      {floorsIn(r).map((f) => <option key={f.id} value={f.id} disabled={!!why(f)}>{f.id}. {f.name}{why(f) === 'level' && `, needs level ${levelFor(f.id, 'normal')}`}</option>)}
    </optgroup>
  ));
}
