import { useState } from 'react';
import { forgeDrops, MATERIALS, ITEM_TEMPLATES, KEEPER_CHANCE, KEEPER_GEAR_RATE, RARE_LEADER_CARD_RATE, SECRET_KEEPERS, TOP_FLOOR, VARIANT_CHANCE, VARIANT_HUNTS } from '@ascension/shared';
import { BOUND, cardCapacity, cardChance, CLASSES, FINE_FLOOR, LEAST, SLOTS, STATS, difficultyOf, dropChances, floorOf, itemProfile, modsOfItem, lootOf, powerWords, rarityOf, rarityRank, relicOf, weaponClass } from '@ascension/shared';
import { DropTable, FarmingOdds, findWords } from './DropChances.jsx';
import { CardInfo } from './CardArt.jsx';
import { ItemIcon } from './icons.jsx';
import { ThingIcon } from './Things.jsx';
import { Button, Dialog } from './ui.jsx';

function ForgeLoot({ floorId, difficultyId }) {
  const drops = forgeDrops(floorId, difficultyId);
  const range = ([lo, hi]) => Math.round(lo) + '–' + Math.round(hi);
  const core = [
    drops.coreChance && (drops.coreChance === 1 ? drops.coreCount : `${drops.coreCount} at ${Number((100 * drops.coreChance).toFixed(2))}%`),
    drops.firstCores && `+${drops.firstCores} on first clear`,
  ].filter(Boolean).join(' · ');
  const amounts = { ember: range(drops.ember), resin: drops.resin && range(drops.resin), core };
  return (
    <section className="mb-3 rounded-lg border border-dusk-600 bg-dusk-950/50 px-3 py-2 text-sm" aria-label="Forge materials">
      <h3 className="mb-1 text-lg text-gold">Forge materials · {difficultyOf(difficultyId).name}</h3>
      {Object.entries(amounts).map(([id, amount]) => amount && (
        <div key={id} className="flex items-center gap-2 py-0.5">
          <ThingIcon id={id} art className="size-7 shrink-0" />
          <span className="shrink-0">{MATERIALS[id].name}</span>
          <strong className="ml-auto text-right text-verdigris">{amount}</strong>
        </div>
      ))}
      <p className="mt-1 text-bone-dim">Clear the floor to earn materials. Your share depends on participation.</p>
    </section>
  );
}

function lootLabel(piece, rarity) {
  if (piece.keeper) return `Hidden keeper · Rare+ necklace · ${powerWords(piece.power)}`;
  if (piece.boss) return `Relic (${rarityOf(LEAST.relic).name}+) · ` + SLOTS[piece.slot].name + ' · ' + powerWords(piece.power);
  const job = weaponClass(piece.weapon);
  const { affinity, weights, subs, power } = itemProfile(piece, rarity);
  const profile = job ? job.name + ' weapon' : affinity ? CLASSES[affinity].name + ' ' + SLOTS[piece.slot].name.toLowerCase() + ' · Any job' : SLOTS[piece.slot].name;
  const stats = [...Object.keys(weights), ...subs].map(id => STATS[id].name);
  if (power) stats.push(powerWords(modsOfItem({ templateId: piece.id, rarity, power })));
  const sockets = cardCapacity({ templateId: piece.id });
  return [profile, ...(sockets ? [sockets + (sockets === 1 ? ' socket' : ' sockets')] : []), ...stats].join(' · ');
}
function previewRarity(piece, preview) {
  const minimum = piece.keeper ? LEAST.first : piece.boss ? LEAST.relic : 'common';
  return rarityRank(preview) < rarityRank(minimum) ? minimum : preview;
}
function Picture({ piece, preview, className }) {
  const rarity = previewRarity(piece, preview);
  return <ItemIcon item={{ templateId: piece.id, rarity }} art className={className} />;
}

/** What a hero of this class can find on a floor, the relic of its boss first. Opens to names, powers and all chances. */
export default function FloorLoot({ floorId, difficultyId, classId, compact = false }) {
  const [open, setOpen] = useState(false);
  const [cards, setCards] = useState(false);
  const [selected, setSelected] = useState('common');
  const choices = dropChances(floorId, difficultyId);
  const preview = choices.some(r => r.id === selected) ? selected : choices[0].id;
  const floor = floorOf(floorId);
  const keeper = SECRET_KEEPERS[floorId];
  const visitor = VARIANT_HUNTS[floorId];
  const monsters = [floor.boss, ...floor.minions];
  if (visitor) monsters.push(visitor.id);
  const relic = relicOf(floor.boss);
  const pieces = [relic, ...lootOf(floorId)];
  if (keeper) pieces.push(ITEM_TEMPLATES[keeper.gear]);
  const ownWeapon = pieces.find(p => p.weapon === CLASSES[classId].weapon);
  const highlights = [relic, ownWeapon, ...pieces.filter(p => !p.boss && !p.weapon)].filter(Boolean).slice(0, 4);
  return (
    <>
      {compact ? <button type="button" className="loot-link" aria-haspopup="dialog" onClick={() => setOpen(true)}>Loot odds</button> :
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="fd-loot group">
        <span className="fd-loot-icons flex shrink-0" aria-hidden="true">
          {highlights.map(p => {
            const rarity = previewRarity(p, p === ownWeapon ? 'rare' : preview);
            return <span key={p.id} style={{ '--shine': `var(--color-rarity-${rarity})` }} title={p.name + ' · ' + lootLabel(p, rarity)}>
              <Picture piece={p} preview={rarity} className="size-full" />
            </span>;
          })}
        </span>
        <span className="fd-loot-text min-w-0 flex-1">
          <span className="block font-bold text-gold underline-offset-4 group-hover:underline">{relic.name}</span>
          <span className="text-bone-dim">+{pieces.length - 1} gear · {monsters.length} cards</span>
        </span>
        <span className="fd-loot-short">Loot &amp; odds</span>
        <svg viewBox="0 0 12 18" className="w-2 text-gold" aria-hidden="true"><path d="m2 1 8 8-8 8" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      </button>}
      <Dialog open={open} onClose={() => setOpen(false)} title={`Found on floor ${floorId}`} className="w-[92vw] sm:max-w-3xl!" actions={<Button onClick={() => setOpen(false)}>Close</Button>}>
        <div role="group" aria-label="Loot type" className="mb-3 grid grid-cols-2 gap-1.5 text-sm font-bold">
          {['Gear & odds · ' + pieces.length, 'Monster cards · ' + monsters.length].map((name, i) =>
            <button key={i} type="button" onClick={() => setCards(!!i)} aria-pressed={cards === !!i}
              className="min-h-10 rounded border border-dusk-600 text-bone-dim hover:bg-white/5 aria-pressed:border-gold aria-pressed:bg-gold/10 aria-pressed:text-gold">{name}</button>)}
        </div>
        {cards ? (
          <section aria-label="Monster cards">
            {floorId < TOP_FLOOR && <p className="mb-2 text-sm text-bone-dim">
              <strong className="text-gold">★ Rare pack leader · {RARE_LEADER_CARD_RATE * 100}%</strong> on Explore.
              {' '}Escorts use the regular rates below.
            </p>}
            {visitor && <p className="mb-2 text-sm text-bone-dim">Rare tracks appear near the jar in {VARIANT_CHANCE * 100}% of runs. Only {visitor.name} drops the variant card.</p>}
            <p className="mb-2 flex justify-between text-sm text-bone-dim"><strong className="text-gold">{difficultyOf(difficultyId).name}</strong>Chance per kill</p>
            <ul className="grid gap-2">
              {monsters.map(id => (
                <li key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded border border-dusk-600 bg-dusk-950/50 p-2 text-sm sm:p-3 sm:text-base">
                  <CardInfo id={id} />
                  <strong className="text-verdigris">{(cardChance(id, difficultyId) * 100).toLocaleString('en-US', { maximumFractionDigits: 3 })}%</strong>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-bone-dim">Each hero rolls separately for every defeated monster when you clear the floor. Summoned enemies give no cards. Higher difficulties improve boss card odds. Race and resistance bonuses reach 8% on floors 81–90 and 10% on floors 91–100. Each bonus stacks up to 20%.</p>
          </section>
        ) : <>
        <div className="loot-summary">
          <Picture piece={relic} preview={preview} className="size-16" />
          <div><strong>{relic.name}</strong><p>{findWords(difficultyId)}</p></div>
        </div>
        <ForgeLoot floorId={floorId} difficultyId={difficultyId} />
        <FarmingOdds floorId={floorId} difficultyId={difficultyId} />
        {keeper && <p className="mb-3 text-sm text-bone-dim"><strong className="text-gold">{keeper.name}</strong> appears near the jar in {KEEPER_CHANCE * 100}% of runs. Defeat this keeper and clear the floor for a {KEEPER_GEAR_RATE * 100}% chance at {keeper.title}.</p>}
        {ownWeapon && <p className="mb-3 text-sm text-bone-dim">Any job can find and sell these weapons. Each job equips its own. Your first clear also gives <strong className="text-gold">{ownWeapon.name}</strong> at Rare or better.</p>}
        <p className="mb-2 text-sm text-bone-dim">Each item has fixed traits. Higher rarities unlock more of them. A job name on an accessory or armor suggests a build.</p>
        <div role="group" aria-label="Preview rarity" className="mb-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-sm text-bone-dim">Preview</span>
          {choices.map(({ id }) => (
            <button type="button" key={id} aria-pressed={preview === id} onClick={() => setSelected(id)}
              style={{ color: `var(--color-rarity-${id})` }}
              className="border border-dusk-600 px-2.5 py-1.5 text-sm font-bold hover:bg-white/5 aria-pressed:border-current aria-pressed:bg-white/10 aria-pressed:shadow-[inset_0_-2px_currentColor]">
              {rarityOf(id).name}
            </button>
          ))}
        </div>
        <ul className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
          {pieces.map((p) => (
            <li key={p.id} className={'flex items-center gap-2.5' + (p === relic ? ' col-span-full border-b border-dusk-700 pb-2' : '')}>
              <Picture piece={p} preview={preview} className="size-10 shrink-0 sm:size-12" />
              <div className="min-w-0 leading-snug">
                <p className={'font-bold leading-tight ' + (p === ownWeapon ? 'text-gold' : 'text-bone')}>{p.name}</p>
                <p className="text-sm text-bone-dim">{lootLabel(p, preview)}</p>
                {p.bound && <p className="text-sm text-gold">Mythical or Legendary · {BOUND[p.bound].name}</p>}
              </div>
            </li>
          ))}
        </ul>
        <h3 className="mt-3 mb-1 text-2xl">Chances on {difficultyOf(difficultyId).name}</h3>
        <p className="text-sm text-bone-dim">Rarity chances for each type of drop.</p>
        <DropTable floorId={floorId} difficultyId={difficultyId} />
        {floorId < FINE_FLOOR && <p className="mt-2 text-sm text-bone-dim">Mythical and Legendary pieces begin at floor {FINE_FLOOR}.</p>}
        </>}
      </Dialog>
    </>
  );
}
