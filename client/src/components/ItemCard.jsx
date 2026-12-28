import { CARD_DEFS, cardCapacity, cardText, CLASSES, ENEMIES, ITEM_TEMPLATES, MAX_ENHANCE, SLOTS, STATS, STAT_IDS, floorOf, itemProfile, itemName, itemStats, modsOfItem, powerFits, powerWords, rarityOf, weaponClass } from '@ascension/shared';
import { aClass, cx, listOf, signed, statValue } from '../lib/format.js';
import { useMe } from '../lib/me.js';
import { counts } from '../lib/album.js';
import CardArt from './CardArt.jsx';
import { ItemArt } from './ItemArt.jsx';

export const gearKind = (item) => {
  const t = ITEM_TEMPLATES[item.templateId];
  const job = weaponClass(t.weapon);
  if (job) return job.name + ' weapon';
  const { affinity } = itemProfile(t, item.rarity);
  const slot = SLOTS[t.slot].name.toLowerCase();
  return affinity ? CLASSES[affinity].name + ' ' + slot + ' · Any job' : slot;
};

export const rarityColor = (rarity) => `var(--color-rarity-${rarity})`;
/** What failed tries at the forge mean for a piece, in one sentence. */
export const FLAW_WORDS = { cracked: 'Cracked. A failed enhancement can break it.', broken: 'Broken. It can never be enhanced again.' };
/** ", cracked" for the end of a line about a piece, or nothing. */
export const flawWords = ({ flaw }) => (flaw ? `, ${flaw}` : '');
export const fullName = (item) => `${itemName(item)}${item.enhance ? ` +${item.enhance}` : ''}`;

/**
 * Square tile with the picture of an item on a ground of its rarity. With onClick it is a button.
 *   selected  chosen for the detail view (aria-pressed)   marked  ticked for selling or salvaging
 *   equipped  a sign that the hero wears it               eager   load the picture at once
 *   listed    a sign that it is for sale on the market
 * A cracked or broken piece shows it by itself.
 * An empty `label` hides it from screen readers, for places where the name stands next to it.
 */
export function ItemTile({ item, onClick, selected, marked, equipped, listed, eager, className = 'size-16', label }) {
  const rank = rarityOf(item.rarity);
  const Tag = onClick ? 'button' : 'div';
  const capacity = cardCapacity(item);
  const title = label ?? `${fullName(item)}, ${rank.name} ${gearKind(item)}, level ${item.level}${flawWords(item)}${equipped ? ', equipped' : ''}${listed ? ', on the market' : ''}`;
  const text = title && capacity ? title + ', ' + (item.cards?.length ?? 0) + ' of ' + capacity + ' card sockets filled' : title;
  return (
    <Tag
      {...(onClick ? { type: 'button', onClick, 'aria-label': text, 'aria-pressed': !!(selected || marked) } : text ? { role: 'img', 'aria-label': text } : { 'aria-hidden': true })}
      title={onClick ? undefined : text || fullName(item)}
      style={{ '--rarity': rarityColor(item.rarity) }}
      className={cx('slab item-tile', `is-${item.rarity}`, selected && 'is-selected', marked && 'is-marked', className)}
    >
      <ItemArt item={item} eager={eager} hold className="item-art size-[92%]" />
      {capacity > 0 && <span className="gear-pips" aria-hidden="true">{Array.from({ length: capacity }, (_, n) => <i className={item.cards?.[n] && 'is-full'} key={n} />)}</span>}
      {equipped && <span className="item-sign is-worn" title="Equipped" />}
      {listed && <span className="item-sign is-listed" title="On the market" />}
      {marked && <span className="item-sign is-tick"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 2.5l2.5 2.4L6.4 14.3.5 8.8l2.3-2.5L6.3 9.5z" fill="currentColor" /></svg></span>}
      {item.flaw === 'broken' && <span className="item-sign is-word">Broken</span>}
      {item.enhance > 0 && <span className="item-sign is-plus">+{item.enhance}</span>}
    </Tag>
  );
}

/** The picture of an item, large, on the ground of its rarity. `className` gives the size. The name stands next to it. */
export const ItemPicture = ({ item, className }) => (
  <div style={{ '--rarity': rarityColor(item.rarity) }} className={cx('slab item-tile is-wide grid-rows-[minmax(0,1fr)]', `is-${item.rarity}`, className)}>
    <ItemArt item={item} eager className="aspect-square h-[94%] w-auto" />
  </div>
);

/** The stats to list for an item: its fixed ones first, and last what only `against` has. */
function statsOf(item, against) {
  const now = itemStats(item);
  const old = against ? itemStats(against) : null;
  const main = Object.keys(item.stats);
  return { now, old, main, ids: [...main, ...STAT_IDS.filter((s) => s in now && !main.includes(s)), ...(old ? STAT_IDS.filter((s) => s in old && !(s in now)) : [])] };
}

function SocketInfo({ item, comparison = false }) {
  const capacity = cardCapacity(item);
  if (!capacity || (comparison && !item.cards?.length)) return null;
  return (
    <div className="gear-cards">
      <strong>{comparison ? 'Cards on your current gear' : 'Card sockets'} · {item.cards?.length ?? 0}/{capacity}</strong>
      {Object.entries(counts(item.cards)).map(([id, n]) => (
        <div key={id}>
          <CardArt id={id} size={36} />
          <p><b>{CARD_DEFS[id].name}{n > 1 && ' ×' + n}</b> {cardText(id, n)}</p>
        </div>
      ))}
    </div>
  );
}

/** Stats of an item, with the change against the piece in `against` and its picture when there is one. */
export function ItemStats({ item, against }) {
  const { now, old, main, ids } = statsOf(item, against);
  return (
    <>
      <dl className={cx('grid gap-x-4 gap-y-1 low:gap-y-0 low:leading-5.5', old ? 'grid-cols-[1fr_auto_auto]' : 'grid-cols-[1fr_auto]')}>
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
      <SocketInfo item={item} />
      {old && <SocketInfo item={against} comparison />}
      {old && (
        <div className="mt-3 flex items-center gap-3 low:mt-2">
          <ItemTile item={{ ...against, enhance: 0 }} eager className="size-12 low:size-8" label="" />
          <p className="text-sm text-dusk-300 low:leading-5">Compared with your {fullName(against).replace(/^The /, '')}</p>
        </div>
      )}
    </>
  );
}

/** What a relic or a rare find does besides its stats, and for whom, when it is no use to the hero who looks at it. */
import { boundOf, boundWords } from '@ascension/shared';

export function ItemPower({ item, className }) {
  const binding = boundOf(item);
  const words = binding && boundWords(binding, matchMedia('(pointer: coarse)').matches);
  const { classId } = useMe().data.character;
  const mods = modsOfItem(item);
  if (!words && !Object.keys(mods).length) return null;
  const fits = powerFits(mods);
  return (
    <p className={className}>
      {words && <span className="mb-2 block"><strong className="block text-gold">{words.title}</strong>{words.text}
        <span className="block text-sm text-bone-dim">{binding.level === 1 && words.gain + ' '}{words.less}</span></span>}
      {Object.keys(mods).length > 0 && <span className="font-bold text-ember">{powerWords(mods)}</span>}
      {fits && !fits.includes(classId) && <span className="text-sm text-bone-dim"> Of use to {listOf(fits.map(aClass))}.</span>}
    </p>
  );
}

/** Where a piece comes from. Each is found on one floor only. */
function origin({ templateId, tradeStatus }) {
  const { boss, floor } = ITEM_TEMPLATES[templateId];
  if (tradeStatus === 'bound') return 'You came to the Tower with it';
  return boss ? `Left behind by ${ENEMIES[boss].name} on floor ${floor}` : `Found on floor ${floor}, ${floorOf(floor).name}`;
}

/** Full description. `against` is the item currently in that slot, for comparison. */
export function ItemDetail({ item, against, children }) {
  const r = rarityOf(item.rarity);
  const power = Object.keys(modsOfItem(item)).length;
  return (
    <article className={cx(statsOf(item, against).ids.length + (power ? 2 : 1) + (item.flaw ? 1 : 0) > 5 && 'is-long')}>
      {/* The picture is as tall as the stats and buttons below leave it. On a low screen it stands beside the name. */}
      <header className="mb-4 low:mb-3 low:flex low:items-center low:gap-4">
        <ItemPicture item={item} className="mb-4 h-[min(100dvh-44.75rem,15rem)] w-full low:mb-0 low:size-[clamp(6rem,100dvh-39rem,8.5rem)] low:shrink-0" />
        <div className="min-w-0">
          <h3 className="text-3xl low:text-2xl low:leading-7" style={{ color: rarityColor(item.rarity) }}>{fullName(item)}</h3>
          <p className="mt-1 text-bone-dim low:leading-5">
            {r.name} {gearKind(item)}, level {item.level}{flawWords(item)}
          </p>
          <p className="text-sm text-dusk-300 low:leading-5">{origin(item)}</p>
          {item.flaw && <p className={cx('text-sm low:leading-5', item.flaw === 'broken' ? 'text-[#ff9aa9]' : 'text-gold')}>{FLAW_WORDS[item.flaw]}</p>}
          {item.enhance >= MAX_ENHANCE && <p className="text-sm text-ember">Fully enhanced</p>}
        </div>
      </header>
      <ItemPower item={item} className="mb-4 leading-snug low:mb-2 low:leading-5" />
      <ItemStats item={item} against={against} />
      {children}
    </article>
  );
}
