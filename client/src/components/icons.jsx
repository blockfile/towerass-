import { ITEM_TEMPLATES } from '@ascension/shared';

/**
 * Faceted icons on a 24 grid. Each is a list of [path, tone, rotation]: tone 'b' base, 'l' lit facet, 'd' shaded facet, 'f' faint.
 * Everything is drawn in currentColor, so one drawing works in any rarity or element colour.
 */
const LIT = { fill: '#fff', opacity: 0.42 };
const SHADE = { fill: '#120a22', opacity: 0.38 };
const FAINT = { fill: 'currentColor', opacity: 0.45 };

function Icon({ shapes, className = 'size-6', style, title }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title} focusable="false">
      {shapes.map(([d, tone = 'b', spin, cx = 12, cy = 12], i) => (
        <path key={i} d={d} transform={spin ? `rotate(${spin} ${cx} ${cy})` : undefined} {...(tone === 'l' ? LIT : tone === 'd' ? SHADE : tone === 'f' ? FAINT : { fill: 'currentColor' })} />
      ))}
    </svg>
  );
}
const around = (n, d, tone, from = 0, cx, cy) => Array.from({ length: n }, (_, i) => [d, tone, from + (i * 360) / n, cx, cy]);

const SHIELD = 'M12 2l8 2.5V11l-8 11-8-11V4.5z';
const SHIELD_LIT = 'M12 2L4 4.5V11l8 11z';
const FLAME = 'M12 1.5l4.5 6L18 6l2 8-3.5 6.5L12 22.5l-4.5-2L4 14l2-5 2.5 2z';
const DROP = 'M12 2l6 9v5l-3.5 5h-5L6 16v-5z';

export const SKILL_COLOR = {
  strike: '#d5d9e6', shieldBash: '#9fb4d8', whirlwind: '#c7d2ea', ironResolve: '#8fb0e6', executioner: '#ff7a63',
  twinFangs: '#d5d9e6', venomBlade: '#9bdc5f', shadowstep: '#9a86e0', fanOfKnives: '#c7d2ea', deathmark: '#ff6b81',
  arcaneBolt: '#b79bff', fireball: '#ff9447', frostNova: '#8fdcff', manaWard: '#6fdcc4', starfall: '#ffd36b',
  smite: '#ffe2a0', mend: '#7fe0a0', radiance: '#ffd36b', sanctuary: '#8fe3d0', judgement: '#fff0c4',
};

const SKILL = {
  strike: [['M21.5 2.5L20.5 7 10.5 17 7 13.5 17 3.5z'], ['M21.5 2.5L8.7 15.2 7 13.5 17 3.5z', 'l'], ['M4.5 12.5l7 7-1.7 1.7-7-7z'], ['M4.5 12.5l7 7-.8.8-7-7z', 'd'], ['M6.5 16.5l1.5 1.5-4 4L2.5 20.5z']],
  shieldBash: [['M9.5 3l7.5 2.3v6L9.5 21 2 11.3v-6z'], ['M9.5 3L2 5.3v6L9.5 21z', 'l'], ['M9.5 8l3 3.5-3 4-3-4z', 'd'], ['M18.5 8l4-2-2.5 4z'], ['M18.5 12.5l4.5.5-4.5 1z'], ['M17 16l4 3-5-1.2z']],
  whirlwind: [...around(3, 'M12 1.5c5.5 0 10 4 10.5 9.5L18.5 12c0-3.5-3-6.5-6.5-6.5z', 'b'), ...around(3, 'M12 1.5c3.6 0 6.8 1.7 8.7 4.5L12 5.5z', 'l'), ['M12 9.5l2.5 2.5-2.5 2.5L9.5 12z']],
  ironResolve: [[SHIELD], [SHIELD_LIT, 'l'], ['M7 13l5-5 5 5v3.5l-5-5-5 5z', 'd'], ['M9 7.5L12 4.5l3 3V10l-3-3-3 3z', 'd']],
  executioner: [['M13.5 6.5l2 1L6.5 22.5 4 21.3z'], ['M12.5 2l7 1.5 3 7-2.5 7-4-5-5.5-3z'], ['M12.5 2l7 1.5-3.5 9-5.5-3z', 'l'], ['M22.5 10.5l-2.5 7-4-5z', 'd']],
  twinFangs: [['M3 2.5l11 11-2 2.5-8-9z'], ['M3 2.5l11 11-1 1.2z', 'l'], ['M21 2.5l-11 11 2 2.5 8-9z'], ['M21 2.5l-11 11 1 1.2z', 'd'], ['M12.5 16.5l4-4 1.2 1.2-1.5 1.5L20 19l-1.5 1.5-3.8-3.8-1 1z'], ['M11.5 16.5l-4-4-1.2 1.2 1.5 1.5L4 19l1.5 1.5 3.8-3.8 1 1z']],
  venomBlade: [['M21.5 2L20 7.5l-7.5 7.5-3-3L17 4z'], ['M21.5 2L11 13.5 9.5 12 17 4z', 'l'], ['M8 11.5l4.5 4.5-1.5 1.5L6.5 13z'], ['M6 15.5l3.5 4L6 23l-3.5-3.5z'], ['M6 15.5V23l-3.5-3.5z', 'l'], ['M14.5 18.5l1.7 2-1.7 1.8-1.7-1.8z']],
  shadowstep: [['M14.5 2l7.5 10-7.5 10-3-2.5L16 12l-4.5-7.5z'], ['M14.5 2l7.5 10h-6l-4.5-7.5z', 'l'], ['M8 5l5 7-5 7-2-1.5L9 12 6 6.5z', 'f'], ['M3.5 7.5L6.5 12l-3 4.5-1.5-1L4 12 2 8.5z', 'f']],
  fanOfKnives: [-56, -28, 0, 28, 56].flatMap((r) => [['M12 1.5l1.9 9L12 14l-1.9-3.5z', 'b', r, 12, 21], ['M12 1.5V14l-1.9-3.5z', 'l', r, 12, 21]]).concat([['M9 20l3-3 3 3-3 3z']]),
  deathmark: [['M12 2l7.5 4v7l-3 3v4.5l-2.5 1.5h-4l-2.5-1.5V16l-3-3V6z'], ['M12 2v20h-2l-2.5-1.5V16l-3-3V6z', 'l'], ['M7 9.5l4 1.5-1 3.5-2.5-1z', 'd'], ['M17 9.5L13 11l1 3.5 2.5-1z', 'd'], ['M12 14.5l1.2 2.5h-2.4z', 'd'], ['M9.8 19h1v3h-1zM13.2 19h1v3h-1z', 'd']],
  arcaneBolt: [['M15 2l7 7-7 7-7-7z'], ['M15 2v14L8 9z', 'l'], ['M15 6l3 3-3 3-3-3z', 'd'], ['M8.5 12l3.5 3.5L2 22z'], ['M5.5 9.5l1.7 1.7L2 14.5z'], ['M12.8 17l1.7 1.7L9.5 22z']],
  fireball: [[FLAME], ['M12 1.5v21l-4.5-2L4 14l2-5 2.5 2z', 'l'], ['M12 11l3 4.5-1.5 4.5h-3L9 15.5z', 'd']],
  frostNova: [...around(6, 'M12 1l2.2 4.5L12 11 9.8 5.5z', 'b'), ...around(6, 'M12 1v10L9.8 5.5z', 'l'), ...around(6, 'M12 7.5l1.2 2.5L12 12l-1.2-2z', 'd', 30)],
  manaWard: [['M12 1.5l9 5.2v10.6l-9 5.2-9-5.2V6.7z'], ['M12 1.5v21l-9-5.2V6.7z', 'l'], ['M12 5.5l5.5 3.2v6.6L12 18.5l-5.5-3.2V8.7z', 'd'], ['M12 8l3 4-3 4-3-4z']],
  starfall: [['M15.5 8l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z'], ['M15.5 8v13l-2-4.5-4.5-2 4.5-2z', 'l'], ['M2 2l9.5 7.5L9 11z'], ['M10 1.5l4.5 5-2.5 1z'], ['M1.5 9.5L7 13l-1.5 1.7z']],
  smite: [['M11.5 10l2.5 2.5-9 9L2.5 19z'], ['M13 3l5-1.5L22.5 6 21 11l-4.5 2L11 7.5z'], ['M13 3l5-1.5.5 5L11 7.5z', 'l'], ['M22.5 6L21 11l-4.5 2 2-6.5z', 'd'], ['M5 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1z', 'l']],
  mend: [['M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5z'], ['M8.5 2h7l-3.5 10L2 15.5v-7h6.5z', 'l'], ['M15.5 22h-7l3.5-10L22 8.5v7h-6.5z', 'd']],
  radiance: [...around(8, 'M12 .8l1.7 4.2h-3.4z', 'b'), ['M12 6l4.3 1.7L18 12l-1.7 4.3L12 18l-4.3-1.7L6 12l1.7-4.3z'], ['M12 6v12l-4.3-1.7L6 12l1.7-4.3z', 'l'], ['M12 9l3 3-3 3-3-3z', 'd']],
  sanctuary: [['M12 1.5l9.5 7V22H17v-7.5l-5-3.5-5 3.5V22H2.5V8.5z'], ['M12 1.5V11l-5 3.5V22H2.5V8.5z', 'l'], ['M12 13.5l3 2.5v6H9v-6z', 'd'], ['M12 5l1.7 2L12 9l-1.7-2z', 'd']],
  judgement: [['M10 8.5h4V18l-2 5-2-5z'], ['M10 8.5h2V23l-2-5z', 'l'], ['M5.5 5.5h13V8.5h-13z'], ['M10.8 1h2.4v4.5h-2.4z'], ['M3 11l4 7-1.5.8z'], ['M21 11l-4 7 1.5.8z'], ['M5.5 7.2h13v1.3h-13z', 'd']],
};
const CLAW = [['M4 2l5 8 .5 11L6 14z'], ['M10 1.5l5 8.5v12l-3.5-8z'], ['M16 3l4.5 7.5-.5 10-3-7.5z'], ['M4 2l5 8 .5 4z', 'l'], ['M10 1.5l5 8.5v4z', 'l'], ['M16 3l4.5 7.5-.3 4z', 'l']];

/** Any hero skill. Unknown ids (enemy moves) fall back to a claw mark. */
export const SkillIcon = ({ id, className, style, plain = false }) => <Icon shapes={SKILL[id] ?? CLAW} className={className} style={plain ? style : { color: SKILL_COLOR[id], ...style }} />;

const INTENT = {
  attack: [['M20.5 3.5L19.5 8l-9 9L7 13.5l9-9z'], ['M20.5 3.5L8.8 15.2 7 13.5l9-9z', 'l'], ['M5 12.5l6.5 6.5-1.6 1.6-6.5-6.5z']],
  heavy: [...around(8, 'M12 .5l2.3 6h-4.6z', 'b', 22.5), ['M12 4l5.7 2.3L20 12l-2.3 5.7L12 20l-5.7-2.3L4 12l2.3-5.7z'], ['M12 4v16l-5.7-2.3L4 12l2.3-5.7z', 'l'], ['M10.7 7.5h2.6l-.5 6h-1.6zM10.7 15h2.6v2.4h-2.6z', 'd']],
  support: [[SHIELD], [SHIELD_LIT, 'l'], ['M10.5 7h3v3H17v3h-3.5v3.5h-3V13H7v-3h3.5z', 'd']],
  summon: [['M12 2l8.5 5v10L12 22l-8.5-5V7z'], ['M12 2v20l-8.5-5V7z', 'l'], ['M12 6l5 3v6l-5 3-5-3V9z', 'd'], ['M12 9l2.5 1.5v3L12 15l-2.5-1.5v-3z']],
};
/** kind: attack | support | summon. `heavy` marks a blow worth bracing for. */
export const IntentIcon = ({ kind, heavy, className, style }) => (
  <Icon shapes={INTENT[heavy ? 'heavy' : kind] ?? INTENT.attack} className={className} style={{ color: heavy ? '#ff7a63' : { attack: '#f1c9b0', support: '#8fe3d0', summon: '#c5a6ff' }[kind], ...style }} />
);

const STATUS = {
  burn: ['#ff9447', [[FLAME], ['M12 1.5v21l-4.5-2L4 14l2-5 2.5 2z', 'l'], ['M12 11l3 4.5-1.5 4.5h-3L9 15.5z', 'd']]],
  poison: ['#9bdc5f', [[DROP], ['M12 2v19H9.5L6 16v-5z', 'l'], ['M12 12l2 2.5-2 2.5-2-2.5z', 'd']]],
  stun: ['#ffe07a', [['M12 1.5l2.5 7 7.5.5-6 4.5 2.2 7.5L12 16.5 5.8 21 8 13.5 2 9l7.5-.5z'], ['M12 1.5v15L5.8 21 8 13.5 2 9l7.5-.5z', 'l']]],
  slow: ['#8fdcff', [['M4.5 2h15v3l-5 7 5 7v3h-15v-3l5-7-5-7z'], ['M4.5 2H12v20H4.5v-3l5-7-5-7z', 'l'], ['M12 13l4 6H8z', 'd']]],
  weaken: ['#d89ad0', [['M21 2.5L20 7l-5 5-3.5-3.5 5-5z'], ['M9.5 11l3.5 3.5-2.5 2.5L7 13.5z'], ['M5 12.5l6.5 6.5-1.6 1.6-6.5-6.5z'], ['M16 15l5 6-6.5-4.5z', 'l'], ['M3 4l5 5-6-2.5z', 'l']]],
  sunder: ['#ff9a8a', [['M11 2.3l-1.5 6 3 3-3 4 1.5 5.7L4 11V4.5z'], ['M13.5 2.4L20 4.5V11l-6.5 9-1.3-4.7 3.3-4-3.2-3z'], ['M11 2.3l-1.5 6L4 11V4.5z', 'l']]],
  guard: ['#8fb0e6', [[SHIELD], [SHIELD_LIT, 'l'], ['M12 7l4 1.3v3L12 17l-4-5.7v-3z', 'd']]],
  might: ['#ffb060', [['M12 1.5l7 8h-4V15H9V9.5H5z'], ['M12 1.5V15H9V9.5H5z', 'l'], ['M9 16.5h6V19H9zM9 20.5h6v2H9z']]],
  evasion: ['#b7a6ff', [['M2 7l13-4 6 4-6 3H8z'], ['M2 7l13-4-1 4z', 'l'], ['M4 13.5l12-1.5 5 3-7 3-5-1.5z'], ['M4 13.5l12-1.5-2 3z', 'l'], ['M8 20l7-.5 3 1.5-5 1.5z']]],
  regen: ['#7fe0a0', [['M20.5 2.5c1 8-1 15-8 16.5-4 .8-7-2-7-5.5C5.5 7 12 4 20.5 2.5z'], ['M20.5 2.5L7 19C5.9 17.3 5.5 15.5 5.5 13.5 5.5 7 12 4 20.5 2.5z', 'l'], ['M3 22l3.5-4.5 1.5 1.2-3.5 3.8z']]],
  taunt: ['#ff8a8a', [['M5 1.5h2.5v21H5z'], ['M8.5 3L21 5l-4 4.5 4 4.5-12.5 1.5z'], ['M8.5 3L21 5l-4 4.5H8.5z', 'l']]],
};
export const StatusIcon = ({ id, className, style }) => {
  const [color, shapes] = STATUS[id] ?? STATUS.might;
  return <Icon shapes={shapes} className={className} style={{ color, ...style }} />;
};
export const STATUS_COLOR = Object.fromEntries(Object.entries(STATUS).map(([k, [c]]) => [k, c]));

const ITEM = {
  sword: SKILL.strike,
  daggers: SKILL.twinFangs,
  staff: [['M15 8.5l1.7 1.7L4 23l-1.8-1.7z'], ['M17.5 1.5l5 5-5 5-5-5z'], ['M17.5 1.5v10l-5-5z', 'l'], ['M11 9l5 5-1.2 1.2-5-5z', 'd']],
  mace: [['M11.5 10l2.5 2.5-9 9L2.5 19z'], ['M13 3l5-1.5L22.5 6 21 11l-4.5 2L11 7.5z'], ['M13 3l5-1.5.5 5L11 7.5z', 'l'], ['M22.5 6L21 11l-4.5 2 2-6.5z', 'd']],
  helmet: [['M12 2l6.5 3L21 12v8.5l-5 1.5v-8h-8v8l-5-1.5V12l2.5-7z'], ['M12 2v12H8v8l-5-1.5V12l2.5-7z', 'l'], ['M10.8 9.5h2.4V19h-2.4z', 'd'], ['M5 11h14v2H5z', 'd']],
  armor: [['M7.5 2L12 5l4.5-3L22 5.5l-2 6-2-.5v9.5L12 22.5 6 20.5V11l-2 .5-2-6z'], ['M7.5 2L12 5v17.5l-6-2V11l-2 .5-2-6z', 'l'], ['M9 11h6l-1 7-2 1.5L10 18z', 'd']],
  gloves: [['M6 11l2-8h2l.5 6L12 1.5h2.2L14 9l2-6 2 .8-1.2 8.2 2.7-1 1.5 1.5-5 6.5V22H7z'], ['M6 11l2-8h2l.5 6L12 1.5l-1 13L9 22H7z', 'l'], ['M7 18h9v2H7z', 'd']],
  boots: [['M6.5 2h7.5v11l7 4.5v4H5v-7z'], ['M6.5 2H10v12l-5 7.5v-7z', 'l'], ['M5 19.5h16v2H5z', 'd'], ['M6.2 5h7.8v1.8H6z', 'd']],
  ring: [['M12 7.5l6 2.5 2.5 6-2.5 5-6 2-6-2L3.5 16 6 10zm0 3.5l-3.5 1.5L7 16l1.5 3 3.5 1 3.5-1 1.5-3-1.5-3.5z'], ['M12 1l4 3.5L12 9 8 4.5z'], ['M12 1v8L8 4.5z', 'l']],
  necklace: [['M3 2h2.5l3 8.5L12 13l3.5-2.5 3-8.5H21l-3.5 10.5L12 16 6.5 12.5z'], ['M12 13l4 4.5L12 23l-4-5.5z'], ['M12 13v10l-4-5.5z', 'l'], ['M3 2h2.5l3 8.5L12 13v3l-5.5-3.5z', 'l']],
  artifact: [['M12 1l5.5 7.5L20 16l-8 7-8-7 2.5-7.5z'], ['M12 1v22l-8-7 2.5-7.5z', 'l'], ['M12 8l3 5-3 6-3-6z', 'd'], ['M12 10.5l1.3 2.5-1.3 3-1.3-3z']],
};
/** Pass an item (or anything with templateId), or `slot` for an empty place. */
export function ItemIcon({ item, slot, className, style }) {
  const t = item && ITEM_TEMPLATES[item.templateId];
  return <Icon shapes={ITEM[t?.weapon ?? t?.slot ?? (slot === 'weapon' ? 'sword' : slot)]} className={className} style={{ ...(item && { color: `var(--color-rarity-${item.rarity})` }), ...style }} />;
}

const MATERIAL = {
  ember: ['#ff9447', [['M13 1.5l5.5 8-3 13-7-2.5-3-9z'], ['M13 1.5l-1 10-3.5 8.5-3-9z', 'l'], ['M18.5 9.5l-3 13-3.5-11z', 'd']]],
  resin: ['#6fdcc4', [['M12 1.5l3.5 7 4 5.5-2 6-5.5 2.5-5.5-2.5-2-6 4-5.5z'], ['M12 1.5v21l-5.5-2.5-2-6 4-5.5z', 'l'], ['M12 11l3 4-3 4-3-4z', 'd']]],
  core: ['#ffcf5c', [['M12 1.5l7.5 3.5 3 7.5-4.5 7.5-6 2.5-6-2.5L1.5 12.5l3-7.5z'], ['M12 1.5V7L7 11 1.5 12.5l3-7.5z', 'l'], ['M12 7l5 4-2 6.5H9L7 11z', 'd'], ['M12 9.5l2.7 2.2-1 3.5h-3.4l-1-3.5z']]],
};
export const MaterialIcon = ({ id, className, style }) => {
  const [color, shapes] = MATERIAL[id] ?? MATERIAL.core;
  return <Icon shapes={shapes} className={className} style={{ color, ...style }} />;
};

const FLASK = [['M9 1.5h6V4h-1v4.5l5.5 6.5-1 5.5L15.5 22.5h-7L5.5 20.5l-1-5.5L10 8.5V4H9z'], ['M9 1.5h3v21H8.5L5.5 20.5l-1-5.5L10 8.5V4H9z', 'l'], ['M9 1.5h6V4H9z', 'd']];
const POTION = { health: '#ee5f78', mana: '#55c4ec' };
export const PotionIcon = ({ id, className, style }) => <Icon shapes={FLASK} className={className} style={{ color: POTION[id], ...style }} />;

export const GoldIcon = ({ className, style }) => (
  <Icon className={className} style={{ color: 'var(--color-gold)', ...style }} shapes={[['M12 1.5l7.5 3 3 7.5-3 7.5-7.5 3-7.5-3-3-7.5 3-7.5z'], ['M12 1.5v21l-7.5-3-3-7.5 3-7.5z', 'l'], ['M12 6l4.3 1.7L18 12l-1.7 4.3L12 18l-4.3-1.7L6 12l1.7-4.3z', 'd'], ['M12 8l2.5 4-2.5 4-2.5-4z']]} />
);

const NAV = {
  tower: [['M12 1l3.5 5v4l3 3v4l3 3v3H2.5v-3l3-3v-4l3-3V6z'], ['M12 1v22H2.5v-3l3-3v-4l3-3V6z', 'l'], ['M10.5 18l1.5-2 1.5 2v5h-3zM11.2 8h1.6v3h-1.6z', 'd']],
  hero: [['M12 1.5l4.5 2.5v5L14 11.5l6 3V22H4v-7.5l6-3L7.5 9V4z'], ['M12 1.5V22H4v-7.5l6-3L7.5 9V4z', 'l']],
  party: [['M16 4l3 2v3.4L17.6 11.3 22.5 13.5V21.5H15v-9.3L13 10.5V6z', 'd'], ['M8.5 2l3.4 2.2v4.1l-1.7 2.4 5 2.5v8.3H1.8v-8.3l5-2.5-1.7-2.4V4.2z'], ['M8.5 2v19.5H1.8v-8.3l5-2.5-1.7-2.4V4.2z', 'l']],
  forge: [['M2 5h15l5 2-5 3.5L15.5 15l3 4v2.5H6V19l3-4-1.5-4L2 9z'], ['M2 5h15l-5 5-4.5 1L2 9z', 'l'], ['M6 19h12.5v2.5H6z', 'd']],
  shop: [['M9 1.5h6l-1.5 4 6 6.5 1.5 7-3 3.5H6L3 19l1.5-7 6-6.5z'], ['M9 1.5h3v21H6L3 19l1.5-7 6-6.5z', 'l'], ['M8.7 5h6.6v1.8H8.7z', 'd']],
  town: [['M15.5 3H18v5.6l-2.5-2.2z', 'd'], ['M12 2l10 9.5h-3V22H5V11.5H2z'], ['M12 2v20H5V11.5H2z', 'l'], ['M9.8 14.5L12 12.8l2.2 1.7V22H9.8z', 'd']],
  vault: [['M7.5 1.5h9l6 6v9l-6 6h-9l-6-6v-9z'], ['M7.5 1.5H12v21H7.5l-6-6v-9z', 'l'], ['M9.6 6.5h4.8l3.1 3.1v4.8l-3.1 3.1H9.6l-3.1-3.1V9.6z', 'd'], ['M11 8.2h2V11h2.8v2H13v2.8h-2V13H8.2v-2H11z']],
  map: [['M1.5 5.5l7-3 7 3 7-3v16l-7 3-7-3-7 3z'], ['M1.5 5.5l7-3v16l-7 3z', 'l'], ['M15.5 5.5l7-3v16l-7 3z', 'd']],
  chat: [['M4.5 3h15L22 5.5v8.5l-2.5 2.5H12L6.5 22v-5.5h-2L2 14V5.5z'], ['M4.5 3H12v13.5L6.5 22v-5.5h-2L2 14V5.5z', 'l'], ['M6 7h12v2H6zM6 11h8v2H6z', 'd']],
  wave: [['M5 12V6l2.2-.5V11h.8V2.7l2.3-.5V11h.8V2.2l2.3.5V11h.8V5.2l2.2.5v8.8l2.3-3.8 2.2 1.1-3.6 7.6L14 22H9l-4-4.5z'], ['M5 12V6l2.2-.5V11h.8V2.7l2.3-.5V11h.4v11H9l-4-4.5z', 'l'], ['M7.5 19.8h8.6L14 22H9z', 'd']],
  rest: [['M13.5 1.5L7.5 4 3.5 9.5v6L8 21l7 1.5 6-3.5-5.5-1.5L12 13.5V8z'], ['M13.5 1.5L7.5 4 3.5 9.5v6l8.5-2V8z', 'l'], ['M18.5 4l1.2 2.8 2.8 1.2-2.8 1.2-1.2 2.8-1.2-2.8L14.5 8l2.8-1.2z']],
  lock: [['M7 10V6.5L12 2l5 4.5V10h2.5v12h-15V10zm2.5 0h5V7.5L12 5.2 9.5 7.5z'], ['M4.5 10H12v12H4.5z', 'l'], ['M12 13.5l1.7 2-.9 3.5h-1.6l-.9-3.5z', 'd']],
  check: [['M20.5 4.5L22 7 9.5 20.5 2 13l2.5-2.5 5 4.5z'], ['M20.5 4.5L22 7 9.5 20.5V15z', 'l']],
  crown: [['M2 6l5.5 4L12 2l4.5 8L22 6l-2 14H4z'], ['M2 6l5.5 4L12 2v18H4z', 'l'], ['M4 17h16v3H4z', 'd']],
  power: SKILL.radiance,
};
export const Glyph = ({ id, className, style }) => <Icon shapes={NAV[id]} className={className} style={style} />;
