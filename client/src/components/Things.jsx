import { MATERIALS, POTIONS } from '@ascension/shared';
import { cx, number } from '../lib/format.js';
import { GoldIcon, MaterialIcon, PotionIcon } from './icons.jsx';

const THINGS = { gold: { name: 'Gold' }, ...POTIONS, ...MATERIALS };

/** Gold, a potion or a material by its id. Takes what the icons take. */
export function ThingIcon({ id, ...rest }) {
  if (id === 'gold') return <GoldIcon {...rest} />;
  const Icon = id in POTIONS ? PotionIcon : MaterialIcon;
  return <Icon id={id} {...rest} />;
}

/** "1 ember shard", "9 ember shards", "3 echo resin" */
export const materialWords = (id, n) => `${number(n)} ${MATERIALS[id].name.toLowerCase()}${n === 1 || id === 'resin' ? '' : 's'}`;

/** A shelf of them: the picture, how many, the name. things: { [id]: amount }. `className` lays them out. */
export function Things({ things, className }) {
  return (
    <ul className={className}>
      {Object.entries(things).map(([id, n]) => (
        <li key={id} title={THINGS[id].desc} className="grid content-start justify-items-center text-center">
          <ThingIcon id={id} art className={cx('size-14', !n && 'opacity-40 saturate-50')} />
          <span className="mt-1 text-lg leading-tight font-bold">{number(n)}</span>
          <span className="text-sm leading-tight text-bone-dim">{THINGS[id].name}</span>
        </li>
      ))}
    </ul>
  );
}
