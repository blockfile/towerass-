import { ITEM_TEMPLATES, MAX_ENHANCE, SLOTS, STATS, STAT_IDS, itemName, itemStats, rarityOf } from '@ascension/shared';
import { cx, signed, statValue } from '../lib/format.js';
import { ItemIcon } from './icons.jsx';

export const rarityColor = (rarity) => `var(--color-rarity-${rarity})`;
export const fullName = (item) => `${itemName(item)}${item.enhance ? ` +${item.enhance}` : ''}`;

/**
 * Square tile. With onClick it is a button.
 *   selected  chosen for the detail view (aria-pressed)   marked  ticked for selling or salvaging
 */
export function ItemTile({ item, onClick, selected, marked, equipped, className = 'size-16', label }) {
  const rank = rarityOf(item.rarity);
  const Tag = onClick ? 'button' : 'div';
  const text = label ?? `${fullName(item)}, ${rank.name} ${SLOTS[item.slot].name.toLowerCase()}, level ${item.level}${equipped ? ', equipped' : ''}`;
  return (
    <Tag
      {...(onClick ? { type: 'button', onClick, 'aria-label': text, 'aria-pressed': !!(selected || marked) } : { role: 'img', 'aria-label': text })}
      title={onClick ? undefined : fullName(item)}
      style={{ '--edge': rarityColor(item.rarity), '--face': `color-mix(in oklab, ${rarityColor(item.rarity)} ${marked ? 38 : 16}%, var(--color-dusk-900))`, '--line': selected || marked ? '3px' : '1.5px' }}
      className={cx('slab slab-btn grid shrink-0 place-items-center [--cut:9px]', className)}
    >
      <ItemIcon item={item} className="size-[62%]" />
      {item.enhance > 0 && <span className="absolute right-1.5 bottom-0.5 text-sm font-bold text-bone [text-shadow:0_1px_3px_#000,0_0_4px_#000]">+{item.enhance}</span>}
      {equipped && <span className="absolute top-1.5 left-1.5 size-2.5 rotate-45 bg-ember" title="Equipped" />}
    </Tag>
  );
}

/** Stats of an item, fixed ones first, with the change against `against` when given. */
function StatRows({ item, against }) {
  const now = itemStats(item);
  const old = against ? itemStats(against) : null;
  const main = Object.keys(item.stats);
  const ids = [...main, ...STAT_IDS.filter((s) => s in now && !main.includes(s)), ...(old ? STAT_IDS.filter((s) => s in old && !(s in now)) : [])];
  return (
    <dl className="grid grid-cols-[1fr_auto_auto] gap-x-4 gap-y-1">
      {ids.map((id) => {
        const v = now[id] ?? 0;
        const diff = old ? Math.round((v - (old[id] ?? 0)) * 10) / 10 : 0;
        return (
          <div key={id} className="contents">
            <dt className={main.includes(id) ? 'font-bold' : 'text-bone-dim'}>{STATS[id].name}</dt>
            <dd className={cx('text-right', main.includes(id) && 'font-bold')}>{statValue(id, v)}</dd>
            <dd className={cx('min-w-12 text-right font-bold', diff > 0 ? 'text-verdigris' : diff < 0 ? 'text-blood' : 'text-dusk-300')}>{old && diff !== 0 ? signed(id, diff) : ''}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Full description. `against` is the item currently in that slot, for comparison. */
export function ItemDetail({ item, against, children, className }) {
  const r = rarityOf(item.rarity);
  return (
    <article className={className}>
      <header className="mb-4 flex items-center gap-4">
        <ItemTile item={item} className="size-18" />
        <div className="min-w-0">
          <h3 className="text-2xl" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h3>
          <p className="text-bone-dim">
            {r.name} {SLOTS[item.slot].name.toLowerCase()}, level {item.level}
          </p>
          {ITEM_TEMPLATES[item.templateId].boss && <p className="text-sm text-ember">Dropped only by a boss</p>}
          {item.enhance >= MAX_ENHANCE && <p className="text-sm text-ember">Fully enhanced</p>}
        </div>
      </header>
      <StatRows item={item} against={against} />
      {against && <p className="mt-3 text-sm text-dusk-300">Compared with your {fullName(against)}</p>}
      {children}
    </article>
  );
}
