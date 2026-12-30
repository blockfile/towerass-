import { ENEMIES, RARE_HEAL_CAP, RARE_LEADER_CARD_RATE, RARE_TRAITS, VARIANT_CARD_RATE } from '@ascension/shared';
import HoverTip from '../components/HoverTip.jsx';
import { PropertyTip } from '../components/MonsterProfile.jsx';
import './rareBadge.css';

const glyph = {
  flameborn: 'M9 1Q16 7 16 12A6 6 0 0 1 4 12Q4 9 6 7L8 11Q11 7 9 1ZM10 17Q13 16 10 12Q7 16 10 17Z',
  frostbound: 'M9 1H11V8L17 4L18 6L12 10L18 14L17 16L11 12V19H9V12L3 16L2 14L8 10L2 6L3 4L9 8Z',
  armored: 'M2 4L10 1L18 4V9Q18 14 10 19Q2 14 2 9ZM10 4V16Q15 13 15 9V6Z',
  arcaneShield: 'M10 0L18 10L10 20L2 10ZM10 4L5 10L10 16L15 10ZM10 7L12 10L10 13L8 10Z',
  vampiric: 'M10 1Q17 10 17 12A7 7 0 0 1 3 12Q3 10 10 1ZM6 11Q5 16 11 16Q8 14 8 11Z',
  swift: 'M1 3L10 10L1 17V13L5 10L1 7ZM9 3L18 10L9 17V13L13 10L9 7Z',
  berserker: 'M1 2L10 8L19 2L16 11L10 18L4 11ZM5 8L7 12L10 14L13 12L15 8L10 11Z',
  regenerating: 'M7 2H13V7H18V13H13V18H7V13H2V7H7Z',
};

function Sigil({ id }) {
  return <svg viewBox="0 0 20 20" aria-hidden="true" fill={RARE_TRAITS[id].color}>
    <path d={glyph[id]} fillRule="evenodd" />
  </svg>;
}

export default function RareBadge({ marker, compact = false }) {
  const { traits, enemyId } = marker;
  const foe = ENEMIES[enemyId];
  const name = marker.kind === 'atlasPack' ? foe.name : marker.label;
  const rate = marker.kind === 'atlasPack' ? RARE_LEADER_CARD_RATE : VARIANT_CARD_RATE;
  const tip = <section className="rare-tip">
    <strong className="text-gold">★ {name}</strong>
    <PropertyTip foe={{ ...foe, traits }} />
    {traits.map(id => <div key={id} className="rare-trait">
      <Sigil id={id} />
      <span><strong style={{ color: RARE_TRAITS[id].color }}>{RARE_TRAITS[id].name}</strong> {RARE_TRAITS[id].desc}</span>
    </div>)}
    {(traits.includes('regenerating') || traits.includes('vampiric')) &&
      <span>Self-healing limit · {RARE_HEAL_CAP * 100}% of max HP per fight</span>}
    <strong className="text-gold">Card chance on victory · {rate * 100}% per hero</strong>
  </section>;
  return <HoverTip className="rare-badge" data-inspect={compact ? undefined : ''} role="img" tabIndex={compact ? undefined : 0}
    aria-label={['Rare ' + name, ...traits.map(id => RARE_TRAITS[id].name)].join(', ')}
    showOnPress tip={tip} onClick={compact ? e => e.stopPropagation() : undefined}>
    {!compact && <>★ {name}</>}
    {traits.map(id => <Sigil key={id} id={id} />)}
  </HoverTip>;
}
