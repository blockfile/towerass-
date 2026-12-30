import { Nameplate } from './Nameplate.jsx';
import MonsterProfile from './MonsterProfile.jsx';
import useFace from '../lib/useFace.js';
import { ATLAS, RAID_NAMES, REGION_RULES, stairSeal, fightsOn, ENEMIES, PARTY_LIMIT, PATTERNS, PRESSURE_PEAK, PRESSURE_START, STATUSES, bossOf, bossPressure, floorOf, recommendedParty } from '@ascension/shared';
import { cx } from '../lib/format.js';
import HoverTip from './HoverTip.jsx';
import StatusTip from './StatusTip.jsx';
import { Glyph, StatusIcon } from './icons.jsx';

function Face({ id, className, glyph }) {
  const face = useFace(id);
  return (
    <div className={cx('slab grid shrink-0 place-items-center overflow-hidden [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-800)]', className)}>
      {face ? <img src={face} alt="" className="size-full animate-[settle_0.3s] object-cover" /> : <Glyph id="crown" className={cx('text-dusk-500', glyph)} />}
    </div>
  );
}

/** Who waits on a floor, and how they fight. `--boss-face` sets the size of the picture. */
export default function BossCard({ floorId, className, label, framed = false, onPreview, previewing }) {
  const boss = bossOf(floorId);
  return (
    <div className={cx('flex items-start gap-4', className)}>
      {framed && <Nameplate className="boss-name">{boss.name}</Nameplate>}
      {onPreview ? (
        <button type="button" className="boss-preview-toggle" onClick={onPreview} aria-expanded={previewing}
          aria-label={previewing ? 'Hide boss preview' : 'Show boss preview'} title={previewing ? 'Hide boss preview' : 'Show boss preview'}>
          <Face id={boss.id} className="size-[var(--boss-face,6rem)]" glyph="size-9" />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" /><circle cx="12" cy="12" r="3" />
            {!previewing && <path d="M3 3L21 21"/>}
          </svg>
        </button>
      ) : <Face id={boss.id} className="size-[var(--boss-face,6rem)]" glyph="size-9" />}
      <div className="min-w-0">
        {label}
        {!framed && <h2 className="boss-name text-[1.75rem]">{boss.name}</h2>}
        <MonsterProfile key={boss.id} boss={boss} />
        {!framed && RAID_NAMES[floorId] && <p className="mt-1 text-sm font-bold text-gold">{RAID_NAMES[floorId]}</p>}
        <p className="boss-words mt-1.5 leading-snug">{boss.desc}</p>
        <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm font-bold leading-tight text-[#ffbfaf]" aria-label="Boss ailments">
          {Object.entries(boss.ailments).map(([move, { id, time, value }]) => (
            <HoverTip as="li" key={move} tabIndex={0} className="flex items-center gap-1" tip={<StatusTip id={id} source={PATTERNS[move].name} duration={time} v={value} />}>
              <StatusIcon id={id} className="size-4 shrink-0" />
              <span>{PATTERNS[move].name} · {STATUSES[id].name} {time}s</span>
            </HoverTip>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The lesser enemies of a floor: the wave before its boss. */
export function Company({ floorId, className, quick = false }) {
  const journey = !quick && floorId < 100 && ATLAS[floorId - 1];
  const { minions, region } = floorOf(floorId);
  const count = fightsOn(floorId);
  const [terrain, tip] = REGION_RULES[region];
  return (
    <section aria-labelledby="company" className={cx('company', className)}>
      <h2 id="company" className="mb-1.5 font-body text-sm font-normal text-bone-dim">{journey ? <>Patrols · {floorId <= 10 ? 'Optional miniboss' : 'Miniboss'} · <b className="text-gold">{journey.foe}</b></> : count ? <>{count} {count === 1 ? 'room' : 'rooms'} · <b className="text-gold">{terrain}</b></> : 'Summit approach · No guard rooms'}</h2>
      {count > 0 && <p className="mb-2 text-sm leading-tight">{journey ? 'Every path has a pack and a trap. Meet the road kill target and clear patrols. The miniboss disables traps.' : tip}</p>}
      <p className="mb-2 text-sm leading-tight text-bone-dim">Stair puzzle · <b className="text-gold">{stairSeal(floorId).name}</b></p>
      <ul className={cx('grid grid-cols-2 gap-x-3 gap-y-2', minions.length > 2 && 'sm:grid-cols-3')}>
        {minions.map((id) => (
          <li key={id} className="flex min-w-0 items-center gap-2.5">
            <Face id={id} className="size-[var(--company-face,2.75rem)]" glyph="size-5" />
            <span className="leading-tight font-bold">{ENEMIES[id].name}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Recommended party, drawn as places the width of the picture above, with what it means for a smaller one. */
export function PartySize({ floorId, className }) {
  const size = recommendedParty(floorId);
  const pressure = bossPressure(floorId, 1);
  const advice = size === 1 ? `Up to ${PARTY_LIMIT} can enter. Enemies scale with your party.`
    : pressure ? `Bring ${size}–${PARTY_LIMIT}. With fewer heroes, boss hits grow stronger from minute ${PRESSURE_START / 60} to ${PRESSURE_PEAK / 60}. A solo hero takes up to ${Math.round(pressure * 100)}% more damage per hit.`
    : `Bring up to ${PARTY_LIMIT}. Larger parties face stronger enemies. Smaller parties still face a boss built for ${size}.`;
  return (
    <div className={cx('flex items-start gap-4', className)}>
      <span className="flex w-[var(--boss-face,6rem)] shrink-0" aria-hidden="true">
        {Array.from({ length: PARTY_LIMIT }, (_, i) => <Glyph key={i} id="hero" className={cx('min-w-0 flex-1', i < size ? 'text-ember' : 'text-dusk-700')} />)}
      </span>
      <p className="text-sm text-bone-dim">
        <strong className="text-base leading-none text-bone">{size === 1 ? 'Built for one hero.' : `Built for ${size} heroes.`}</strong>{' '}
        <span className={size === 1 ? 'party-more' : undefined}>{advice}</span>
      </p>
    </div>
  );
}
