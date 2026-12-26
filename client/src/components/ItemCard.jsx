import { ITEM_TEMPLATES, MAX_ENHANCE, SLOTS, STATS, STAT_IDS, itemName, itemStats, rarityOf } from '@ascension/shared';
import { cx, signed, statValue } from '../lib/format.js';
import { ItemIcon } from './icons.jsx';

export const rarityColor = (rarity) => `var(--color-rarity-${rarity})`;
export const fullName = (item) => `${itemName(item)}${item.enhance ? ` +${item.enhance}` : ''}`;

/**
 * Square tile with the picture of an item on a ground of its rarity. With onClick it is a button.
 *   selected  chosen for the detail view (aria-pressed)   marked  ticked for selling or salvaging
 *   equipped  a sign that the hero wears it               eager   load the picture at once
 * An empty `label` hides it from screen readers, for places where the name stands next to it.
 */
export function ItemTile({ item, onClick, selected, marked, equipped, eager, className = 'size-16', label }) {
  const rank = rarityOf(item.rarity);
  const Tag = onClick ? 'button' : 'div';
  const text = label ?? `${fullName(item)}, ${rank.name} ${SLOTS[item.slot].name.toLowerCase()}, level ${item.level}${equipped ? ', equipped' : ''}`;
  return (
    <Tag
      {...(onClick ? { type: 'button', onClick, 'aria-label': text, 'aria-pressed': !!(selected || marked) } : text ? { role: 'img', 'aria-label': text } : { 'aria-hidden': true })}
      title={onClick ? undefined : text || fullName(item)}
      style={{ '--rarity': rarityColor(item.rarity) }}
      className={cx('slab item-tile', `is-${item.rarity}`, selected && 'is-selected', marked && 'is-marked', className)}
    >
      <ItemIcon item={item} art eager={eager} hold className="item-art size-[92%]" />
      {equipped && <span className="item-sign is-worn" title="Equipped" />}
      {marked && <span className="item-sign is-tick"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 2.5l2.5 2.4L6.4 14.3.5 8.8l2.3-2.5L6.3 9.5z" fill="currentColor" /></svg></span>}
      {item.enhance > 0 && <span className="item-sign is-plus">+{item.enhance}</span>}
    </Tag>
  );
}

/** The picture of an item, large, on the ground of its rarity. `className` gives the size. The name stands next to it. */
export const ItemPicture = ({ item, className }) => (
  <div style={{ '--rarity': rarityColor(item.rarity) }} className={cx('slab item-tile is-wide grid-rows-[minmax(0,1fr)]', `is-${item.rarity}`, className)}>
    <ItemIcon item={item} art eager className="aspect-square h-[94%] w-auto" />
  </div>
);

/** The stats to list for an item: its fixed ones first, and last what only `against` has. */
function statsOf(item, against) {
  const now = itemStats(item);
  const old = against ? itemStats(against) : null;
  const main = Object.keys(item.stats);
  return { now, old, main, ids: [...main, ...STAT_IDS.filter((s) => s in now && !main.includes(s)), ...(old ? STAT_IDS.filter((s) => s in old && !(s in now)) : [])] };
}

/** Stats of an item, with the change against the piece in `against` and its picture when there is one. */
export function ItemStats({ item, against }) {
  const { now, old, main, ids } = statsOf(item, against);
  return (
    <>
      <dl className={cx('grid gap-x-4 gap-y-1 low:gap-y-0 low:leading-6', old ? 'grid-cols-[1fr_auto_auto]' : 'grid-cols-[1fr_auto]')}>
        {ids.map((id) => {
          const v = now[id] ?? 0;
          const diff = old ? Math.round((v - (old[id] ?? 0)) * 10) / 10 : 0;
          return (
            <div key={id} className="contents">
              <dt className={main.includes(id) ? 'font-bold' : 'text-bone-dim'}>{STATS[id].name}</dt>
              <dd className={cx('text-right', main.includes(id) && 'font-bold')}>{statValue(id, v)}</dd>
              {old && <dd className={cx('min-w-12 text-right font-bold', diff > 0 ? 'text-verdigris' : 'text-blood')}>{diff !== 0 && signed(id, diff)}</dd>}
            </div>
          );
        })}
      </dl>
      {old && (
        <div className="mt-3 flex items-center gap-3 low:mt-2">
          <ItemTile item={{ ...against, enhance: 0 }} eager className="size-12 low:size-10" label="" />
          <p className="text-sm text-dusk-300 low:leading-5">Compared with your {fullName(against)}</p>
        </div>
      )}
    </>
  );
}

/** Full description. `against` is the item currently in that slot, for comparison. */
export function ItemDetail({ item, against, children }) {
  const r = rarityOf(item.rarity);
  const { boss } = ITEM_TEMPLATES[item.templateId];
  return (
    <article className={cx(statsOf(item, against).ids.length + (boss ? 1 : 0) > 5 && 'is-long')}>
      {/* The picture is as tall as the stats and buttons below leave it. On a low screen it stands beside the name. */}
      <header className="mb-4 low:mb-3 low:flex low:items-center low:gap-4">
        <ItemPicture item={item} className="mb-4 h-[min(100dvh-44.75rem,15rem)] w-full low:mb-0 low:size-[clamp(6rem,100dvh-39rem,8.5rem)] low:shrink-0" />
        <div className="min-w-0">
          <h3 className="text-3xl low:text-2xl low:leading-7" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h3>
          <p className="mt-1 text-bone-dim low:leading-5">
            {r.name} {SLOTS[item.slot].name.toLowerCase()}, level {item.level}
          </p>
          {boss && <p className="text-sm text-ember">Dropped only by a boss</p>}
          {item.enhance >= MAX_ENHANCE && <p className="text-sm text-ember">Fully enhanced</p>}
        </div>
      </header>
      <ItemStats item={item} against={against} />
      {children}
    </article>
  );
}
