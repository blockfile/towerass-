import { useState } from 'react';
import { PASSIVE_ART, PassiveIcon } from './PassiveIcon.jsx';
import { ELEMENTS, ITEM_TEMPLATES, SKILLS, SUPERIOR } from '@ascension/shared';
import { itemArt, skillArt, thingArt } from '../art/index.js';
import { cx } from '../lib/format.js';

/**
 * Faceted icons on a 24 grid. Each is a list of [path, tone, place]: tone 'b' base, 'l' lit facet, 'd' shaded facet, 'f' faint;
 * place: degrees to turn it by, or an SVG transform. A path inside a path is a hole.
 * Everything is drawn in currentColor, so one drawing works in any rarity or element colour.
 */
const LIT = { fill: '#fff', opacity: 0.42 };
const SHADE = { fill: '#120a22', opacity: 0.38 };
const FAINT = { fill: 'currentColor', opacity: 0.45 };

function Icon({ shapes, className = 'size-6', style, title }) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title} focusable="false">
      {shapes.map(([d, tone = 'b', place, cx = 12, cy = 12], i) => (
        <path key={i} d={d} fillRule="evenodd" transform={typeof place === 'number' ? `rotate(${place} ${cx} ${cy})` : place} {...(tone === 'l' ? LIT : tone === 'd' ? SHADE : tone === 'f' ? FAINT : { fill: 'currentColor' })} />
      ))}
    </svg>
  );
}

/** Addresses of pictures that have been on the screen: the browser has them at hand. */
const shown = new Set();
/**
 * Items, things and skills have a symbol, which reads well at the size of text, and most have a painted picture, which
 * needs about 30 px. The caller knows how much room there is, so it says `art` for the picture. `className` gives the
 * size, so nothing moves when the picture arrives; it loads once it is near the screen, or at once with `eager`.
 * `hold` is for tiles: until the picture is there, the symbol stands in the middle of the tile, faintly.
 */
function Art({ src, eager, hold, shapes, className = 'size-12', style }) {
  const [lost, setLost] = useState(null);
  const [there, setThere] = useState(() => shown.has(src) && src);
  if (!src || src === lost) return <Icon shapes={shapes} className={className} style={style} />;
  const arrive = () => {
    shown.add(src);
    setThere(src);
  };
  // The mouse and the finger are meant for what the picture stands on. A phone would offer to save it.
  const picture = <img key={src} loading={eager ? 'eager' : 'lazy'} decoding="async" src={src} alt="" width="256" height="256" draggable={false} className={cx('pointer-events-none', className)} style={style} onLoad={arrive} onError={() => setLost(src)} />;
  return hold ? <>{there !== src && <Icon shapes={shapes} className="art-hold" style={style} />}{picture}</> : picture;
}

const around = (n, d, tone, from = 0, cx, cy) => Array.from({ length: n }, (_, i) => [d, tone, from + (i * 360) / n, cx, cy]);
/** The same shapes in another place. */
const at = (place, shapes) => shapes.map(([d, tone]) => [d, tone, place]);
/** A shape and its mirror image, left side first. */
const both = (d, tone, tone2 = tone) => [[d, tone], [d, tone2, 'matrix(-1 0 0 1 24 0)']];
/** Skills that are always active sit in a ring, as if set in a jewel. */
const RING = 'M12 .6l8.1 3.3L23.4 12l-3.3 8.1L12 23.4l-8.1-3.3L.6 12l3.3-8.1zM12 2.7L5.4 5.4 2.7 12l2.7 6.6L12 21.3l6.6-2.7L21.3 12l-2.7-6.6z';
const ringed = (...shapes) => [[RING, 'f'], ...shapes];

const SHIELD = 'M12 2l8 2.5V11l-8 11-8-11V4.5z';
const SHIELD_LIT = 'M12 2L4 4.5V11l8 11z';
const FLAME = 'M12 1.5l4.5 6L18 6l2 8-3.5 6.5L12 22.5l-4.5-2L4 14l2-5 2.5 2z';
const DROP = 'M12 2l6 9v5l-3.5 5h-5L6 16v-5z';
const SWORD = [['M21.5 2.5L20.5 7 10.5 17 7 13.5 17 3.5z'], ['M21.5 2.5L8.7 15.2 7 13.5 17 3.5z', 'l'], ['M4.5 12.5l7 7-1.7 1.7-7-7z'], ['M4.5 12.5l7 7-.8.8-7-7z', 'd'], ['M6.5 16.5l1.5 1.5-4 4L2.5 20.5z']];

/** One line per path: related colours, neighbours easy to tell apart. A skill that mainly gives one status shares its colour. */
export const SKILL_COLOR = {
  monk: '#ffab54', palmStrike: '#ffb450',
  necromancer: '#83ffed', soulBolt: '#7ce6ff',
  raiseDead: '#7affe2', boneLance: '#e5e4b8', soulKeeper: '#8ed7fc', boneMantle: '#b2fff2',
  soulSiphon: '#95d5ff', deadLetters: '#c6bcfe', phantomHost: '#44f5c8',
  evilEye: '#ca96ff', graspingHands: '#f2c2ee', graveChill: '#a0daff', wakeBell: '#e5b3ff',
  graveMist: '#8fe9ad', lastRites: '#f9d397', deathKnell: '#ef8ed5',
  quickArrow: '#a1ffdf', twinShot: '#ffe792', broadhead: '#f77758', eagleEye: '#fff395',
  splitVolley: '#ffd088', longDraw: '#ffe2aa', steadyGrip: '#ffa33f', skyfallVolley: '#ffe9c2',
  pinningShot: '#90ffe3', thornSnare: '#aff075', woodcraft: '#93dd87', windstep: '#73e9ff',
  viperShot: '#c4ff57', trailSense: '#6effcc', briarMaze: '#63f68a',
  strike: '#d5d9e6',
  shieldBash: '#9fb4d8', ironResolve: '#7fa9f2', thickSkin: '#a9c3cc', oathguard: '#93a0ff', earthshaker: '#78bfe0', riposte: '#b9c0f0', unbroken: '#5f9bff',
  whirlwind: '#f0cbb0', rend: '#ff5f74', weaponMaster: '#e8b48c', executioner: '#ff7650', battleTrance: '#ffa941', noQuarter: '#f0958a', skysplitter: '#ff9c66',
  twinFangs: '#d5d9e6',
  venomBlade: '#9bdc5f', numbingDart: '#6fd9a6', toxicology: '#c3dd6a', venomCloud: '#7fcf6a', rupture: '#d9ea5a', opening: '#a6e08a', thousandStings: '#58d083',
  fanOfKnives: '#c7c9f5', shadowstep: '#9a86e0', keenEdge: '#dcb8f2', smokeVeil: '#9b9ac8', deathmark: '#ff6b81', afterimage: '#b99cf5', moonless: '#7f86ff',
  arcaneBolt: '#b79bff',
  fireball: '#ff9447', arcLightning: '#ffe25e', kindling: '#ffb27a', cinderfield: '#ff7043', starfall: '#ffd36b', surge: '#ff9fc0', cataclysm: '#ff5a4a',
  frostNova: '#8fdcff', manaWard: '#6fdcc4', deepWell: '#5fb0f5', icelance: '#bdeeff', spellweave: '#9fb0ff', coldSnap: '#7fdfe8', blizzard: '#cfe4fb',
  smite: '#ffe2a0',
  mend: '#7fe0a0', renewal: '#aee67a', gentleHands: '#c4efb4', purify: '#7feadf', sanctuary: '#8fe3d0', overflowing: '#5fd3a0', callBack: '#dcf7d8',
  radiance: '#ffd36b', blessing: '#ffbf6e', devotion: '#f3d9a8', aegis: '#ffe680', judgement: '#fff0c4', lastingLight: '#f2b550', daybreak: '#ffa269',
  chord: '#e6c39a',
  hymnOfValor: '#ffab5c', quickstep: '#8be3c0', carryingVoice: '#f2cf8e', hearthsong: '#ff94a0', crescendo: '#ffd070', onTheBeat: '#f0b48a', anthem: '#ff8a5c',
  dissonance: '#e884d8', lullaby: '#93a5f5', perfectPitch: '#d3b6f5', dirgeOfDoubt: '#a98ae0', shatterpoint: '#ff8fc8', heckler: '#e79ac0', requiem: '#b06ff0',
  // What every hero can do
  parry: '#ffd166', dodge: '#8ff0dc',
};

const shaft = [['M2 22l2-6 3-1 8-8-2-2 9-3-3 9-2-2-8 8-1 3z'], ['M4 20L21 3l-2 8-2-2-8 8-1 3z','d']];
const draw = [['M2 4Q21 3 20 22L17 20Q17 7 4 7zM3 4L20 21 19 22 2 5Z'], ...shaft];
const leaf = [['M3 21C2 7 10 7 21 3 19 17 12 21 6 19L2 23Z'], ['M5 19L19 6 10 18Z','d']];
const wraith = [
  ['M12 1 19 5 21 14 23 18 18 17 18 22 12 18 6 22 6 17 1 18 3 14 5 5Z M12 5 7 8 8 13 12 16 16 13 17 8Z'],
  ['M12 1V5L7 8 8 13 3 14 5 5Z','l'], ...both('M8 8 11 10V12L9 11Z'),
];
const bell = [['M2 17L5 13 6 7 10 4 11 1H13L14 4 18 7 19 13 22 17V19H2ZM9 20H15L13 23H11Z'],['M4 17L7 12 8 8 11 6 10 15Z','l']];
const SKILL = {
  soulBolt: [['M23 1 20 11 15 16 14 13 11 10 8 9 15 5 13 8Z'],['M6 10 11 12 14 17 11 22 5 23 1 19 2 13Z'],['M2 13 6 10 11 12 6 14 1 19Z','l']],
  raiseDead: wraith,
  boneLance: [['M23 1 20 11 18 9 8 19 8 22 5 23 4 20 1 19 2 16 5 16 15 6 13 4Z'],['M5 16 15 6 13 4 23 1Z','l']],
  soulKeeper: ringed(...at('translate(4 4) scale(.67)', wraith)),
  boneMantle: [['M12 1 22 5 21 14 12 23 3 14 2 5 12 1ZM12 5 6 8 7 13 12 18 17 13 18 8Z'],['M12 6 15 9 12 16 9 9Z','l']],
  soulSiphon: [...around(3,'M12 4 15 1 16 4Q24 8 20 16Q21 8 15 7L15 10Z'),['M12 8 15 13 12 16 9 13Z','l']],
  deadLetters: [...both('M1 4 10 6 11 21 1 18Z'),...both('M3 8 8 9V11L3 10ZM3 12 8 13V15L3 14Z','d')],
  phantomHost: [...at('translate(-1 1) scale(.56)',wraith),...at('translate(12 1) scale(.56)',wraith),...at('translate(5 10) scale(.58)',wraith)],
  evilEye: [['M1 12 7 6 12 4 17 6 23 12 17 18 12 20 7 18ZM5 12 12 17 19 12 12 7Z'],['M12 7 15 12 12 17 9 12Z','l']],
  graspingHands: [...both('M1 2 5 5 4 11 8 14 6 9 9 10 11 16 10 22 4 19 6 17 1 12Z')],
  graveChill: around(6, 'M12 1 13 4 16 3 13 7 13 12H11V7L8 3 11 4Z'),
  wakeBell: bell,
  graveMist: [['M2 14H17L14 9Q22 9 22 15L20 17H4ZM1 19H21L18 22H4Z'],['M3 12 6 4 10 2 15 9 12 12Z','l']],
  lastRites: [['M10 1H14V6H21V10H14V22H10V10H3V6H10Z'],['M10 1H12V22H10V10H3V6H10Z','l']],
  deathKnell: [...at('translate(3 3) scale(.76)', bell),...both('M1 12 2 6 7 2 4 9 4 15Z','l')],
  quickArrow: shaft, twinShot: draw, broadhead: shaft, eagleEye: [['M1 12Q12 -2 23 12Q12 26 1 12ZM7 12L12 17 17 12 12 7Z']],
  splitVolley: draw, longDraw: draw, steadyGrip: draw, skyfallVolley: at(90, shaft),
  pinningShot: at(90, shaft), thornSnare: leaf, woodcraft: leaf, windstep: at(40, leaf), viperShot: shaft, trailSense: leaf, briarMaze: leaf,
  parry: [...SWORD.map(([d, tone]) => [d, tone, 'matrix(-1 0 0 1 24 0)']), ...SWORD],
  dodge: [['M10.5 2H17v9.5l6 4V20H9.5v-6z'], ['M10.5 2h3v11.5l-4 6.5v-6z', 'l'], ['M9.5 18H23v2H9.5z', 'd'], ['M1 6h7v2H3zM.5 11h7v2h-5zM1.5 16h5.5v2h-4z', 'f']],
  // Warrior: Bulwark, then Warpath
  strike: SWORD,
  shieldBash: [['M9 2.5l7 2.2v6.6L9 21.5 2 11.3V4.7z'], ['M9 2.5L2 4.7v6.6L9 21.5z', 'l'], ['M9 7.5l3 3.8-3 4.2-3-4.2z', 'd'], ['M17.5 7.6l5.8-4.4-2.6 6.5z'], ['M17.8 11.2l5.9 1.2-5.6 1.7z'], ['M16.2 15.4l5.2 5.8-6.8-3.3z']],
  ironResolve: [[SHIELD], [SHIELD_LIT, 'l'], ['M7 13l5-5 5 5v3.5l-5-5-5 5z', 'd'], ['M9 7.5L12 4.5l3 3V10l-3-3-3 3z', 'd']],
  thickSkin: ringed(['M12 7.8l3-2.4 4 1.4 1 4-2.3 4.6L12 20.2l-5.7-4.8L4 10.8l1-4 4-1.4z'], ['M12 7.8v12.4l-5.7-4.8L4 10.8l1-4 4-1.4z', 'l'], ['M4.4 11.4L12 14l7.6-2.6-.9 2.3L12 16.2l-6.7-2.5z', 'd']),
  oathguard: [['M7.7 1.5l2.6 1.1 1.1 2.6-1.1 2.6-2.6 1.1-2.6-1.1L4 5.2l1.1-2.6z', 'f'], ['M5.5 10h4.4l4 2.2v10.3H1.2v-8.2z', 'f'], ['M15.5 6.5l7 2.2v5.8l-7 8.5-7-8.5V8.7z'], ['M15.5 6.5V23l-7-8.5V8.7z', 'l'], ['M15.5 10.5l2.5 3-2.5 3.5-2.5-3.5z', 'd']],
  earthshaker: [['M8.4.6h7.2l-.8 3.6L12 9.4 9.2 4.2z'], ['M8.4.6H12v8.8L9.2 4.2z', 'l'], ['M.8 13L8 9l1.8 1.8-1 2 2.4 2.4-.4 4.6zM23.2 13L16 9l-1.8 1.8 1 2-2.4 2.4.4 4.6z'], ['M.8 13L8 9l1.8 1.8-1 2 2.4 2.4-.4 4.6zM23.2 13L16 9l-1.8 1.8 1 2-2.4 2.4.4 4.6z', 'l'], ['M.8 14l10 6.8v2.8L.8 17.8zM23.2 14l-10 6.8v2.8l10-5.8z'], ['M23.2 14l-10 6.8v2.8l10-5.8z', 'd'], ['M4.8 2.6l1.8 1.6-1.4 2.2-1.8-1.6zM19.2 2.6l-1.8 1.6 1.4 2.2 1.8-1.6z']],
  riposte: ringed(['M6 4.6L17.2 15.8l-1.9 1.9L6.4 8.8zM17.6 13.8l1.5 1.5-4.4 4.4-1.5-1.5z', 'f'], ['M18.4 4.2L17.8 8.6 9.6 16.8 7.2 14.4l8.2-8.2z'], ['M18.4 4.2L8.4 15.6l-1.2-1.2 8.2-8.2z', 'l'], ['M5.6 13.2l5.2 5.2-1.4 1.4-5.2-5.2z'], ['M12 3.2l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z']),
  unbroken: [...at('translate(-2.4 7) scale(.6)', [[SHIELD], [SHIELD, 'd'], [SHIELD_LIT, 'l']]), ...at('translate(12 7) scale(.6)', [[SHIELD], [SHIELD, 'd'], [SHIELD_LIT, 'l']]), ...at('translate(1.8 -.2) scale(.85)', [[SHIELD], [SHIELD_LIT, 'l'], ['M12 6l3.5 4.5L12 16l-3.5-5.5z', 'd']])],

  whirlwind: [...around(3, 'M5.2 10.2l.7-3.3L8.3 4 12 2.2l4.5.1 4.4 2.2-5.8.8L12 6.8l-2.1.8-2.2.8z'), ...around(3, 'M5.2 10.2l.7-3.3L8.3 4 12 2.2l4.5.1 4.4 2.2-5.1-.7-3.8.7-2.9 1.3-2.3 1.8z', 'l'), ['M12 9.2l2.8 2.8-2.8 2.8L9.2 12z']],
  rend: [['M22.5 1L10.5 6.5 5 12.5 1.5 21l7.5-5 6-6z'], ['M22.5 1L10.5 6.5 5 12.5 1.5 21 9 12z', 'l'], ['M14.5 13l3 4.5-1 3.5-2 1.5-2-1.5-1-3.5z'], ['M14.5 13v9.5l-2-1.5-1-3.5z', 'l'], ['M20 9.5l1.8 2.8L20 15l-1.8-2.7z'], ['M7.5 18.5l1.4 2.2-1.4 2-1.4-2z']],
  weaponMaster: ringed(...at('translate(3 2.6) scale(.68)', SWORD), ['M16.2 11.6l3.2 3v2.3l-3.2-3-3.2 3v-2.3zM16.2 15.6l3.2 3-1.6 1.6-1.6-1.8-1.6 1.8-1.6-1.6z']),
  executioner: at('translate(-2.2 1) rotate(35 12 12)', [['M8.7-1h2.6v24.4H8.7z'], ['M11.9 4L15 2.6 18-1l3 4.3 1 4.7-1 4.7-3 4.3-3-3.6-3.1-1.4z'], ['M11.9 4L15 2.6 18-1l3 4.3 1 4.7H11.9z', 'l'], ['M18 17l-3-3.6-3.1-1.4V8h5z', 'd'], ['M8.1 5.2v5.6L4 8z']]),
  battleTrance: [['M12 4.5l5.5 2.5.8 7-2.8 5.5L12 22.5 8.5 19.5 5.7 14l.8-7zM7.8 11.5l.4 2.3 2.8 1.1-.3-1.7zM16.2 11.5l-.4 2.3-2.8 1.1.3-1.7z'], ['M12 4.5v18L8.5 19.5 5.7 14l.8-7zM7.8 11.5l.4 2.3 2.8 1.1-.3-1.7z', 'l'], ...both('M6 9L1.5 6.5 1 1l3 3 4 1.2z'), ['M11.2 16h1.6v5h-1.6z', 'd']],
  noQuarter: ringed(['M11.2 3.4h1.6v2.4h-1.6zM8.6 5.8h6.8v1.7H8.6zM10.9 8.2h2.2v7.6L12 19.5l-1.1-3.7z'], ['M8.9 9l1 2.6-1.2 2 1.3 2.2.4 4.7-5.9-6 .1-4.3z'], ['M8.9 9l1 2.6-1.2 2-4.2.9.1-4.3z', 'l'], ['M15.1 9l-1 2.6 1.2 2-1.3 2.2-.4 4.7 5.9-6-.1-4.3z'], ['M15.1 9l-1 2.6 1.2 2-1.3 2.2-.4 4.7 5.9-6-.1-4.3z', 'd']),
  skysplitter: at(45, [['M0 14l2.5-7.5L7 2 12 .5 17 2l4.5 4.5L24 14l-4-4.5-4-3-4-1-4 1-4 3z'], ['M0 14l2.5-7.5L7 2 12 .5v5l-4 1-4 3z', 'l'], ['M4.5 17L7 12l5-2.5 5 2.5 2.5 5-3.5-2.8-4-1.2-4 1.2z', 'f'], ['M12 16l1.6 3.5L12 28l-1.6-8.5z'], ['M7.8 18.5l1 2-1 4.5-1-4.5zM16.2 18.5l1 2-1 4.5-1-4.5z', 'f']]),

  // Assassin: Venom, then Shadow
  twinFangs: [['M3 2.5l11 11-2 2.5-8-9z'], ['M3 2.5l11 11-1 1.2z', 'l'], ['M21 2.5l-11 11 2 2.5 8-9z'], ['M21 2.5l-11 11 1 1.2z', 'd'], ['M12.5 16.5l4-4 1.2 1.2-1.5 1.5L20 19l-1.5 1.5-3.8-3.8-1 1z'], ['M11.5 16.5l-4-4-1.2 1.2 1.5 1.5L4 19l1.5 1.5 3.8-3.8 1 1z']],
  venomBlade: [['M21.5 2L20 7.5l-7.5 7.5-3-3L17 4z'], ['M21.5 2L11 13.5 9.5 12 17 4z', 'l'], ['M8 11.5l4.5 4.5-1.5 1.5L6.5 13z'], ['M6 15.5l3.5 4L6 23l-3.5-3.5z'], ['M6 15.5V23l-3.5-3.5z', 'l'], ['M14.5 18.5l1.7 2-1.7 1.8-1.7-1.8z']],
  numbingDart: [...at(45, [['M12-4l1 8.8h-2z'], ['M10.2 4.4h3.6v7.6h-3.6z'], ['M10.2 4.4H12V12h-1.8z', 'l'], ['M11.3 12h1.4v13h-1.4z'], ['M10.6 13.6L7 17.2v6.6l3.6-3.2z'], ['M10.6 13.6L7 17.2v6.6l3.6-3.2z', 'l'], ['M13.4 13.6l3.6 3.6v6.6l-3.6-3.2z']]), ['M18.4 19.4L14.2 16v-2.6l4.2 3.4 4.2-3.4V16zM18.4 23.6l-4.2-3.4v-2.6l4.2 3.4 4.2-3.4v2.6z']],
  toxicology: ringed(['M12 4.2l5.5 2.3 3 6-1.3 1.8H4.8L3.5 12.5l3-6zM8.5 8L7 9.8l1.5 1.8L10 9.8zM15 7l-1.7 2 1.7 2 1.7-2z'], ['M12 4.2v10.1H4.8L3.5 12.5l3-6zM8.5 8L7 9.8l1.5 1.8L10 9.8z', 'l'], ['M10 15.3h4l1.2 5H8.8z'], ['M12 15.3h2l1.2 5H12z', 'd']),
  venomCloud: [['M7.5 5.5L10.5 2h5l2.7 3.5 3.8 1.5 1.5 4-2.7 4.5H4L.6 12l.9-4.5zM7 8.3l.6 3 3.2.9.2-2zM17 8.3l-.6 3-3.2.9-.2-2z'], ['M7.5 5.5L10.5 2h5L12.2 6 11 10.2 7 8.3l.6 3L4 15.5.6 12l.9-4.5z', 'l'], ['M6 17.2l1.6 2.4L6 22l-1.6-2.4z'], ['M12 18l1.8 2.7-1.8 2.8-1.8-2.8z'], ['M18 17.2l1.6 2.4L18 22l-1.6-2.4z']],
  rupture: [['M12 .5l2.3 5.6L18.1 5l-.4 4 5.1 1.4-4.3 3 1.6 3.6-3.9.4-.5 5L12 18.9l-3.5 3-.7-4.5-3.9-.4 1.6-3.6-4.3-3L6.3 9l-.6-4.2 4 1.3zM12 6l-3.2 4.8v2.9l1.8 2.6h2.8l1.8-2.6v-2.9z'], ['M12 .5V6l-3.2 4.8v2.9l1.8 2.6-2.1 5.6-.7-4.5-3.9-.4 1.6-3.6-4.3-3L6.3 9l-.6-4.2 4 1.3z', 'l'], ['M12 8.2l1.9 3.1v2l-1 1.5h-1.8l-1-1.5v-2z']],
  opening: ringed(['M3.6 12L8 7.8l4-1.3 4 1.3 4.4 4.2-4.4 4.2-4 1.3-4-1.3zM12 7.7l-3 2L7.8 12 9 14.3l3 2 3-2 1.2-2.3L15 9.7z'], ['M3.6 12L8 7.8l4-1.3v1.2l-3 2L7.8 12z', 'l'], ['M12 8.3l1.6 3.7-1.6 3.7-1.6-3.7z']),
  thousandStings: [...around(10, 'M12 .3l1.2 4.9-.6 4.3h-1.2l-.6-4.3z', 'b'), ...around(10, 'M12 .3v9.2h-.6l-.6-4.3z', 'l'), ['M12 10l1.4 2-1.4 2-1.4-2z']],

  fanOfKnives: [2, 23.5, 45, 66.5, 88].flatMap((r) => [['M3.2.6l1.9 3.6-.5 5.8H1.8l-.5-5.8zM2.3 11h1.8l.3 4H2z', 'b', r, 3.2, 21], ['M3.2.6V10H1.8l-.5-5.8z', 'l', r, 3.2, 21]]),
  shadowstep: [['M9.4.8l4.8 4 1.8 6-1.2 3 4.6 3.6 1.4 5.8H1l1.2-6.4 3.4-3-1-3 .6-6z', 'f'], ['M6.8 8l2.4 1.2-.3 1.6-2-.8zM13 8l-2.4 1.2.3 1.6 2-.8z'], ...at('translate(6.6 5.8) scale(.76)', SWORD)],
  keenEdge: ringed(['M19.8 4.2l-1.2 4.6-6.9 6.9-3.4-3.4 6.9-6.9z'], ['M19.8 4.2L10 14l-1.7-1.7 6.9-6.9z', 'l'], ['M7.2 11.4l5.4 5.4-1.4 1.4-5.4-5.4zM6.9 15.2l1.9 1.9-2.4 2.4-1.9-1.9z'], ['M7.8 4l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z'], ['M17.2 13.6l.7 1.7 1.7.7-1.7.7-.7 1.7-.7-1.7-1.7-.7 1.7-.7z']),
  smokeVeil: [['M12 .8l5.3 4.4 1.9 6.3-1.7 4.5H6.5l-1.7-4.5 1.9-6.3zM12 5L8.4 8.5v4.2l3.6 2.6 3.6-2.6V8.5z'], ['M12 .8V5L8.4 8.5v4.2l3.6 2.6v.7H6.5l-1.7-4.5 1.9-6.3z', 'l'], ['M9.3 9.8l2.2 1.1-.4 1.2-1.6-.6zM14.7 9.8l-2.2 1.1.4 1.2 1.6-.6z'], ['M12 16.5l2.8 1.2 1.2 2.7-1.2 2.6H9.2L8 20.4l1.2-2.7z'], ['M12 16.5l2.8 1.2 1.2 2.7-1.2 2.6H9.2L8 20.4l1.2-2.7z', 'd'], ['M5 13.5l3.2 1.4 1.3 3.1-1.3 3.2L5 22.5l-3.2-1.3L.5 18l1.3-3.1z'], ['M5 13.5v4.5l-3.2 3.2L.5 18l1.3-3.1z', 'l'], ['M19 13.5l3.2 1.4 1.3 3.1-1.3 3.2-3.2 1.3-3.2-1.3-1.3-3.2 1.3-3.1z'], ['M19 13.5v4.5l-4.5 0 1.3-3.1z', 'l']],
  deathmark: [['M12 2l7.5 4v7l-3 3v4.5l-2.5 1.5h-4l-2.5-1.5V16l-3-3V6zM6.8 9.2l.8 4 2.8 1 1-3.4zM17.2 9.2l-.8 4-2.8 1-1-3.4zM12 14.4l-1.2 2.6h2.4zM9.7 19v3h.9v-3zM13.4 19v3h.9v-3z'], ['M12 2v12.4L10.8 17H12v5h-1.4v-3h-.9v3l-2.2-1.5V16l-3-3V6zM6.8 9.2l.8 4 2.8 1 1-3.4z', 'l']],
  afterimage: ringed(...at('translate(4.3 3.8) scale(.68)', [['M14.5 2l7.5 10-7.5 10-3-2.5L16 12l-4.5-7.5z'], ['M14.5 2l7.5 10h-6l-4.5-7.5z', 'l'], ['M8 5l5 7-5 7-2-1.5L9 12 6 6.5z', 'f'], ['M3 7.5L6 12l-3 4.5-1.8-1.3L3.3 12 1.2 8.8z', 'f']])),
  moonless: [...around(5, 'M6.5 6.7l1.4-2.3 2.2-2 3.1-1.2 3.6-.1L12.9 4l-2 2.3-1.7.5z'), ...around(5, 'M6.5 6.7l1.4-2.3 2.2-2 3.1-1.2 3.6-.1-3.7 1.5-2.6 1.7-2 1.3z', 'l'), ['M12 7.4l3.3 1.3 1.3 3.3-1.3 3.3-3.3 1.3-3.3-1.3L7.4 12l1.3-3.3z', 'd'], ['M12.8 7.4l-4.1 1.3L7.4 12l1.3 3.3 4.1 1.3-2-2.1-.6-2.5.6-2.5z']],

  // Mage: Ruin, then Rime
  arcaneBolt: [['M15 2l7 7-7 7-7-7z'], ['M15 2v14L8 9z', 'l'], ['M15 6l3 3-3 3-3-3z', 'd'], ['M8.5 12l3.5 3.5L2 22z'], ['M5.5 9.5l1.7 1.7L2 14.5z'], ['M12.8 17l1.7 1.7L9.5 22z']],
  fireball: [[FLAME], ['M12 1.5v21l-4.5-2L4 14l2-5 2.5 2z', 'l'], ['M12 11l3 4.5-1.5 4.5h-3L9 15.5z', 'd']],
  arcLightning: [['M12.5 1L4 12.5h5.5L6 23 17.5 10h-5.8L16.5 1z'], ['M12.5 1L4 12.5h5.5l2.2-2.5L16.5 1z', 'l'], ['M14.6 14.2l5 .7-.9 2.4 4 5.2-6.6-4.3.8-2.2z'], ['M7.3 5.5L2.2 6.8l.9 2L.8 12.5l4.7-3.6-.7-1.7z']],
  kindling: ringed(['M12 3.6l2.6 3.7 1-1 1.7 4.2-1.7 3.8-3.6 1.4-3.6-1.4L6.7 11l1.6-3.6L9.8 9z'], ['M12 3.6v12.1l-3.6-1.4L6.7 11l1.6-3.6L9.8 9z', 'l'], ['M12 9.5l1.5 2.5-1.5 2.5-1.5-2.5z', 'd'], ['M5.6 15l13 3.2-.6 2.2L5 17.2z'], ['M18.4 15l-13 3.2.6 2.2 13-3.2z'], ['M18.4 15l-13 3.2.6 2.2 13-3.2z', 'd']),
  cinderfield: [['M12 .8l3.6 5.2 1.1-1.2 1.6 4.4-2 6.3H7.8l-2-6.3 1.4-3.4L9.4 8z'], ['M12 .8v14.7H7.8l-2-6.3 1.4-3.4L9.4 8z', 'l'], ['M12 8.5l1.7 3.5-1.2 3.5h-1L10.3 12z', 'd'], ['M4.2 8.5L6 12l.4 3.5H2.6L1.7 12z'], ['M19.9 8l2.4 4-.8 3.5h-3.9l.4-3.7z'], ['M5 16.7h14l4.5 2.8-4.5 3.7H5L.5 19.5z', 'f'], ['M7.5 18.2h3.2l-1.4 1.5.9 2-3.4-1.6zM14.2 18.6h3.6l-2.2 1.2.3 1.6-2.6-1.4z']],
  starfall: [['M15.5 8l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z'], ['M15.5 8v13l-2-4.5-4.5-2 4.5-2z', 'l'], ['M2 2l9.5 7.5L9 11z'], ['M10 1.5l4.5 5-2.5 1z'], ['M1.5 9.5L7 13l-1.5 1.7z']],
  surge: ringed(['M12 3.4l2.9 4-.8 9.4h-4.2l-.8-9.4z'], ['M12 3.4v13.4H9.9l-.8-9.4z', 'l'], ['M5.2 8.4l2.9 2.6 1 5.8H6.9L4.6 12z'], ['M5.2 8.4l2.9 2.6-1.2 5.8L4.6 12z', 'l'], ['M18.8 8.4l-2.9 2.6-1 5.8h2.2l2.3-4.8z'], ['M18.8 8.4l.6 3.6-2.3 4.8h-2.2z', 'd'], ['M7.2 17.8h9.6L14.6 20H9.4z', 'f']),
  cataclysm: [...at(30, [['M5.5 14L6.5 2l2.7 4.5L12-4l2.8 10.5L17.5 2l1 12z', 'f'], ['M8.5 12l1-5.5 1.5 2.5 1-5 1 5 1.5-2.5 1 5.5z'], ['M12 9l4.7 2 2 4.7-2 4.8-4.7 2-4.7-2-2-4.8 2-4.7z'], ['M12 9l-1.2 6.2-5.5.5 2-4.7z', 'l'], ['M18.7 15.7l-2 4.8-4.7 2-1.2-7.3z', 'd']]), ['M14.5 21l3.5-3.2.2 3.2 5-1.5-3.2 4h-6z']],

  frostNova: [...around(6, 'M12 1l2.2 4.5L12 11 9.8 5.5z', 'b'), ...around(6, 'M12 1v10L9.8 5.5z', 'l'), ...around(6, 'M12 7.5l1.2 2.5L12 12l-1.2-2z', 'd', 30)],
  manaWard: [['M12 1.5l9 5.2v10.6l-9 5.2-9-5.2V6.7z'], ['M12 1.5v21l-9-5.2V6.7z', 'l'], ['M12 5.5l5.5 3.2v6.6L12 18.5l-5.5-3.2V8.7z', 'd'], ['M12 8l3 4-3 4-3-4z']],
  deepWell: ringed(['M12 3.2l3.2 4.7v2.8l-1.8 2.6h-2.8l-1.8-2.6V7.9z'], ['M12 3.2v10.1h-1.4l-1.8-2.6V7.9z', 'l'], ['M4 15.8l3-2.4h1.6L10 15H7.3l-1 .9 1.5 1.4h8.4l1.5-1.4-1-.9H14l1.4-1.6H17l3 2.4-3.2 3H7.2z'], ['M9.5 15.6h5l-.8.9h-3.4z']),
  icelance: at(45, [['M12-4.2L14.6 5.5 12 26 9.4 5.5z'], ['M12-4.2V26L9.4 5.5z', 'l'], ['M9 11.5L5.3 8.2l.4 4.6 4.1 5.4z'], ['M9 11.5L5.3 8.2l1.2 3.6 3.3 6.4z', 'l'], ['M15 11.5l3.7-3.3-.4 4.6-4.1 5.4z'], ['M15 11.5l3.7-3.3-.4 4.6-4.1 5.4z', 'd'], ['M9.8 19.5l-2.6-2 .4 3 2.8 2.7zM14.2 19.5l2.6-2-.4 3-2.8 2.7z']]),
  spellweave: [...at(45, [['M2.5 7h11.1v2.8H4.3v4.4h2.1V17H2.5l-1-1V8z'], ['M21.5 17H10.4v-2.8h9.3V9.8h-2.1V7h3.9l1 1v8z'], ['M7 6.4V2.5l1-1h8l1 1v11.1h-2.8V4.3H9.8v2.1z'], ['M17 17.6v3.9l-1 1H8l-1-1V10.4h2.8v9.3h4.4v-2.1z'], ['M7 6.4V2.5l1-1h8l1 1v11.1h-2.8V4.3H9.8v2.1z', 'l'], ['M17 17.6v3.9l-1 1H8l-1-1V10.4h2.8v9.3h4.4v-2.1z', 'l']]), ['M12 9.7l2.3 2.3-2.3 2.3L9.7 12z']],
  coldSnap: ringed(['M4.8 5.6L12 4l7.2 1.6-1.4 6.6-1.9-3.7-1.4 2.7-1-1.2L10 12.4 8.6 9.8 7 13.8z'], ['M4.8 5.6L12 4v7.2l-2 1.2-1.4-2.6L7 13.8z', 'l'], ['M10.3 14l3.5-2.4.9 1.4-2.5 7.6z'], ['M10.3 14l2-1.4-.1 8z', 'l'], ['M7 15.6l.8 1.4-1 1.7-.8-1.7zM16.8 14.5l.8 1.6-1 1.9-.8-1.8z', 'f']),
  blizzard: [['M1 7h13.6l1.9-1.6-.7-1.8-2-.1-.8 1.7-2.4-.5.9-2.9L14.5.8l3.4 1.2 1.3 3.6-1.6 2.9-2.4 1.2H1z'], ['M1 7h13.6l1.9-1.6 2.7.2-1.6 2.9H1z', 'l'], ['M1 11.6h8.8v2.6H1zM3.5 16.2h5.3v2.4H3.5z'], ['M1 11.6h8.8v1.3H1zM3.5 16.2h5.3v1.2H3.5z', 'l'], ...around(6, 'M16.6 11.2l1.7 2.6-1.7 3.6-1.7-3.6z', 'b', 0, 16.6, 17.4), ...around(6, 'M16.6 11.2v6.2l-1.7-3.6z', 'l', 0, 16.6, 17.4)],

  // Cleric: Mercy, then Dawn
  smite: [['M11.5 10l2.5 2.5-9 9L2.5 19z'], ['M13 3l5-1.5L22.5 6 21 11l-4.5 2L11 7.5z'], ['M13 3l5-1.5.5 5L11 7.5z', 'l'], ['M22.5 6L21 11l-4.5 2 2-6.5z', 'd'], ['M5.5 2l1.1 3.4L10 6.5 6.6 7.6 5.5 11 4.4 7.6 1 6.5l3.4-1.1z'], ['M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z']],
  mend: [['M8.5 2h7v6.5H22v7h-6.5V22h-7v-6.5H2v-7h6.5z'], ['M8.5 2h7l-3.5 10L2 15.5v-7h6.5z', 'l'], ['M15.5 22h-7l3.5-10L22 8.5v7h-6.5z', 'd']],
  renewal: [...around(2, 'M5 4.6L12 1l6.6 2.2L22.5 9l-.2 6.5-3.6-5.3L14.5 7z'), ...around(2, 'M5 4.6L12 1l6.6 2.2L22.5 9l-.2 6.5-3-8.1L12.6 4.1z', 'l'), ['M10.6 8.3h2.8v2.3h2.3v2.8h-2.3v2.3h-2.8v-2.3H8.3v-2.8h2.3z']],
  gentleHands: ringed(['M10.7 5h2.6v2.3h2.3v2.6h-2.3v2.3h-2.6V9.9H8.4V7.3h2.3z'], ...both('M4.2 10l2 .5L7.6 14l3.6 2v4.3l-4.4-1.8L4 14.5z', 'b'), ['M4.2 10l2 .5L7.6 14l3.6 2-4.4 2.5L4 14.5z', 'l']),
  purify: [['M11 3l6 8.5V16l-3.5 5h-5L5 16v-4.5zM11 8.5l-1.3 3.7L6 13.5l3.7 1.3 1.3 3.7 1.3-3.7 3.7-1.3-3.7-1.3z'], ['M11 3v5.5l-1.3 3.7L6 13.5l3.7 1.3L11 18.5V21H8.5L5 16v-4.5z', 'l'], ['M19.5 1.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z'], ['M20.5 15.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z'], ['M3.5 3.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8L1 6l1.8-.7z']],
  sanctuary: [['M12 1.5l9.5 7V22H17v-7.5l-5-3.5-5 3.5V22H2.5V8.5z'], ['M12 1.5V11l-5 3.5V22H2.5V8.5z', 'l'], ['M12 13.5l3 2.5v6H9v-6z', 'd'], ['M12 5l1.7 2L12 9l-1.7-2z', 'd']],
  overflowing: ringed(['M7 9.2h10l-.6 3.6-2.6 2.8h-.6v1.8l2.8 1.4v1.5H8v-1.5l2.8-1.4v-1.8h-.6l-2.6-2.8z'], ['M7 9.2h5v11.1H8v-1.5l2.8-1.4v-1.8h-.6l-2.6-2.8z', 'l'], ['M5.2 8L8 5.6l2.4.8L13 3.8l3 2 2.8 2.2z'], ['M5.2 8L8 5.6l2.4.8L13 3.8 12 8z', 'l'], ...both('M4.3 9.2l1.7.2.3 4-1 2.8-1.4-3z')),
  callBack: [...both('M10.3 13L9 9 1 4l.8 7 3 1.6-1.6.8 3.5 3.4 3.6.7z'), ['M10.3 13L9 9 1 4l5.5 7z', 'l'], ['M12 10.5l2 2.5 1.7 9.8H8.3L10 13z'], ['M12 10.5v12.3H8.3L10 13z', 'l'], ['M12 5.5l2 1.3v2.4L12 10.4 10 9.2V6.8z'], ['M8 2.4l2-1.2h4l2 1.2-2 1.4h-4z', 'f']],

  radiance: [...around(8, 'M12 .8l1.7 4.2h-3.4z', 'b'), ['M12 6l4.3 1.7L18 12l-1.7 4.3L12 18l-4.3-1.7L6 12l1.7-4.3z'], ['M12 6v12l-4.3-1.7L6 12l1.7-4.3z', 'l'], ['M12 9l3 3-3 3-3-3z', 'd']],
  blessing: [['M12 1l2.3 4v12H9.7V5z'], ['M12 1v16H9.7V5z', 'l'], ['M6 17h12v2.3H6zM10.8 19.3h2.4v4h-2.4z'], ...[-84, -56, -30, 30, 56, 84].map((r) => ['M12 1l1.4 4.3L12 7l-1.4-1.7z', 'b', r, 12, 12.5])],
  devotion: ringed(['M12 7.4l3-2.3 4.2 1.4.9 4.3-2.3 4.8-5.8 5-5.8-5-2.3-4.8.9-4.3L9 5.1zM12.6 8.6l-1.7 2.8-.9-.8-.8 2.6.9 2.2 1.9 1 1.9-1 .9-2.4z'], ['M12 7.4v2.2l-1.1 1.8-.9-.8-.8 2.6.9 2.2 1.9 1v4.2l-5.8-5-2.3-4.8.9-4.3L9 5.1z', 'l']),
  aegis: [['M12 5.5l8 2v6l-3 5.5-5 3.5-5-3.5-3-5.5v-6zM12 8.7l-1.4 3.7-3.7 1.4 3.7 1.4L12 18.9l1.4-3.7 3.7-1.4-3.7-1.4z'], ['M12 5.5v3.2l-1.4 3.7-3.7 1.4 3.7 1.4L12 18.9v3.6L7 19l-3-5.5v-6z', 'l'], ...[-42, -21, 0, 21, 42].map((r) => ['M12 .5l1 3.5h-2z', 'b', r, 12, 14])],
  judgement: [['M9.6 8.8h4.8v8.7L12 23.3l-2.4-5.8z'], ['M9.6 8.8H12v14.5l-2.4-5.8z', 'l'], ['M5 5.4h14v3H5z'], ['M10.7.8h2.6v4.4h-2.6z'], ['M5 7.2h14v1.2H5z', 'd'], ...both('M2 9.8L7.4 19l-3.2-1.6z'), ...both('M6 18.8l2.4 4.4-3.6-1.4z', 'f')],
  lastingLight: ringed(['M8.6 7.4h6.8l1.4 1.8v6.2l-1.4 1.8H8.6l-1.4-1.8V9.2zM12 8.6l-2.4 3.6 1 3.8h2.8l1-3.8z'], ['M8.6 7.4H12v1.2l-2.4 3.6 1 3.8H12v1.2H8.6l-1.4-1.8V9.2z', 'l'], ['M12 9.9l1.4 2.4-.7 2.6h-1.4l-.7-2.6z'], ['M12 3.4l4.2 3H7.8zM7.6 18.1h8.8v1.8H7.6z'], ...both('M3.6 12.2l2.4-1v2z')),
  daybreak: [['M5 15.5L6.7 10.5 12 8l5.3 2.5L19 15.5z'], ['M5 15.5L6.7 10.5 12 8v7.5z', 'l'], ...[-72, -36, 0, 36, 72].map((r) => ['M12 1l1.8 4.8h-3.6z', 'b', r, 12, 16]), ['M1 17h22v2.3H1z'], ['M5 20.7h14v1.8H5z', 'f']],

  // Bard: Hymns, then Dirges
  chord: [['M3.5 17l3.8-2.7 4.4.6 1 2.8-3.4 3.8-4.6.3-2-2z'], ['M3.5 17l3.8-2.7 4.4.6-9 4.9z', 'l'], ['M10.2 2h2.6v15.5h-2.6z'], ['M12.8 2l6.4 4.5L21 11.5 19.8 16l-2.3-4.7-4.7-2.5z'], ['M12.8 2l6.4 4.5-1.7 4.8-4.7-2.5z', 'l']],
  hymnOfValor: [['M12 .5l2 3V15h-4V3.5z'], ['M12 .5V15h-2V3.5z', 'l'], ['M7 15h10v2H7z'], ['M10.7 17h2.6v2.5l-3.5 3.7-4 .3-1.8-1.8 1-2.2 2.8-1.7z'], ['M15 4l5 3.3 1.8 4.2-1 3.5-2-3.8L15 9z'], ['M15 4l5 3.3-1.2 3.9L15 9z', 'l']],
  quickstep: at('translate(5 0) skewX(-14)', [['M8 3l12-1.5v4L10.4 6.8V18H8z'], ['M17.6 4h2.4v12.3h-2.4z'], ['M8 3l12-1.5v4L8 7z', 'l'], ['M3.3 18.3l2.7-2 3.5.3 1 2L8 21.3l-3.4.2-1.6-1.4z'], ['M12.8 16.6l2.7-2 3.5.3 1 2-2.5 2.7-3.4.2-1.6-1.4z'], ['M5 5.5V7H.5zM4.5 10v1.5H-1.5zM4 14v1.2h-4z', 'f']]),
  carryingVoice: ringed(['M10.6 6h1.7l2.9 2.2.8 2.7-2.5-1.5-1.2-.3v6.3l-1.9 2.2-2.6-.1-.8-1.4 1.4-1.6h2.2z'], ...both('M7 7.4L5.4 12 7 16.6l-1.4.7L3.6 12l2-5.3z')),
  hearthsong: [['M8.5 12l2.8-2.2 3.2 1.4.8 3.6-2 3.5L8.5 22.5 3.7 18.3l-2-3.5.8-3.6 3.2-1.4z'], ['M8.5 12v10.5l-4.8-4.2-2-3.5.8-3.6 3.2-1.4z', 'l'], ['M12.8 1.5h2.5V13l-2.5-2z'], ['M15.3 1.5l5.7 4 1.6 4.5-1 4-2-4.2-4.3-2.3z'], ['M15.3 1.5l5.7 4-1.4 4.3-4.3-2.3z', 'l']],
  crescendo: [['M1 10.5h2v3H1zM4.5 8.5h2.2v7H4.5zM8.2 6h2.3v12H8.2z'], ['M17.5 2.5l6 2V12l-6 9.5-6-9.5V4.5z'], ['M17.5 2.5v19l-6-9.5V4.5z', 'l'], ['M17.5 7l2.2 4-2.2 4.5-2.2-4.5z', 'd']],
  onTheBeat: ringed(['M8.8 3.9h6.4l3 12.7H5.8zM9 15.4h1.7l2.6-5.1 1.8-1.1-.7-3.6-3.1 1.6.3 2.3z'], ['M8.8 3.9H12v3L11.3 7.2l.3 2.3L9 15.4h1.7L12 12.9v3.7H5.8z', 'l'], ['M6 17.6h12v1.8H6z']),
  anthem: [['M2.5 2.5h19v2.3h-19z'], ['M4.5 5h15v17.5L12 18.5l-7.5 4zM11 7.5v6.3l-1.6-.2-1.7 1.2.2 1.7 1.6.6 2.4-.6 1-1.4v-4.4l2 .8 1 1.8.3-2.5-1.2-1.7z'], ['M4.5 5H11v2.5L4.5 22.5z', 'l'], ['M1 1.5h2.5v4.3H1zM20.5 1.5H23v4.3h-2.5z']],

  dissonance: [['M6.9 7.6L9.4 12l-2.5 4.4h-3L6.4 12 3.9 7.6z'], ['M14.1 3.6L11.5 8l2.6 4-2.6 4 2.6 4.4h-3L8.5 16l2.6-4-2.6-4 2.6-4.4z'], ['M18 .6l3 3.8-2.8 3.8 3.2 3.8-3.2 3.8 2.8 3.8-3 3.8h-3.2l3-3.8-2.8-3.8 3.2-3.8L15 8.2l2.8-3.8-3-3.8z'], ['M6.9 7.6L9.4 12h-3L3.9 7.6zM14.1 3.6L11.5 8l2.6 4h-3L8.5 8l2.6-4.4zM18 .6l3 3.8-2.8 3.8 3.2 3.8h-3.2L15 8.2l2.8-3.8-3-3.8z', 'l'], ['M2.4 9.6L4 12l-1.6 2.4L.8 12z']],
  lullaby: [['M13 2L6 4.5 2 11l1 7 5.5 4.5 7 .3 5.5-4-7-.8L9.5 13l.2-6z'], ['M13 2L6 4.5 2 11l1 7 6.5-5 .2-6z', 'l'], ['M17.2 2.5h1.7l3 2.3.7 2.6-2.4-1.5-1.3-.3v6.3l-2 2.1h-2.3l-1-1.3 1.6-1.7h2z']],
  perfectPitch: ringed(['M7.8 4.5h2.6v6.7l1.6 1.4 1.6-1.4V4.5h2.6v7.7l-2.9 2.8v5.3h-2.6V15l-2.9-2.8z'], ['M7.8 4.5h2.6v6.7l1.6 1.4v7.7h-1.3V15l-2.9-2.8z', 'l'], ...both('M5.8 5.5v5L4 8z', 'f')),
  dirgeOfDoubt: [['M8 9.3l5.6 2.5v4.4l-2 2v2.9L9.7 22.6H6.3l-1.9-1.5v-2.9l-2-2v-4.4zM4.4 14l.4 2.5 2 .7.6-2zM11.6 14l-.4 2.5-2 .7-.6-2z'], ['M8 9.3v13.3H6.3l-1.9-1.5v-2.9l-2-2v-4.4zM4.4 14l.4 2.5 2 .7.6-2z', 'l'], ['M12.8 1.5h2.5v14l-2.5 1.2z'], ['M15.3 1.5l5.7 4 1.6 4.5-1 4-2-4.2-4.3-2.3z'], ['M15.3 1.5l5.7 4-1.4 4.3-4.3-2.3z', 'l']],
  shatterpoint: [['M8.3 1.6h3.9L11 7.6H3.8z'], ['M8.3 1.6h3.9L11 7.6H3.8z', 'l'], ['M13.4 1.6h3.9l4.5 6h-9.5z'], ['M4.2 14.4h6.6l1.2 8z'], ['M4.2 14.4h6.6l1.2 8z', 'l'], ['M12.1 14.4h9.3L13.2 22.6z'], ['M12.1 14.4h9.3L13.2 22.6z', 'd'], ['M5.6 9.9h12.2l6 1.1-6 1.1H5.6z'], ['M.4 11.4l2.2-2.6 3.2-.1.9 2.1-2 2.6-3.2.2z']],
  heckler: ringed(['M5 6.5l7-2 7 2-.6 7.3-2.6 4L12 20.3l-3.8-2.5-2.6-4zM7 10.5l1.3-1.7h1.4l1.3 1.7-2-.7zM17 10.5l-1.3-1.7h-1.4L13 10.5l2-.7zM7.3 12.5L9.2 16l2.8 1.5L14.8 16l1.9-3.5L12 13.8z'], ['M12 4.5v5L11 10.5 9.7 8.8H8.3L7 10.5l2-.7 3-.3v4.3l-4.7-1.3L9.2 16l2.8 1.5v2.8l-3.8-2.5-2.6-4L5 6.5z', 'l']),
  requiem: [['M12 1l1.8 1.5v2l3 2.2 1.2 7 2.5 3.8h-17L6 13.7l1.2-7 3-2.2v-2z'], ['M12 1v16.5H3.5L6 13.7l1.2-7 3-2.2v-2z', 'l'], ['M9.8 18.8h4.4L12 22.5z'], ['M5.4 12.5h13.2l.3 1.7H5.1z', 'd'], ...both('M4.2 3.5L1.2 8.5l.6 5.5 1.7-.4L3.2 9l2.4-4.4z')],
};
const CLAW = [['M4 2l5 8 .5 11L6 14z'], ['M10 1.5l5 8.5v12l-3.5-8z'], ['M16 3l4.5 7.5-.5 10-3-7.5z'], ['M4 2l5 8 .5 4z', 'l'], ['M10 1.5l5 8.5v4z', 'l'], ['M16 3l4.5 7.5-.3 4z', 'l']];

/** Job skills carry the emblem of a related skill. The tint distinguishes the new cast on the keys. */
const emblem = {
  zen: 'gatherSpirit', unboundSoul: 'fury', ironBreath: 'deepBreath', mountainHeart: 'diamondBody',
  spiritSpring: 'quietMind', crashingTide: 'risingPalm', bronzeSkin: 'rootedFeet', resoundingBell: 'bellPalm',
  soulPyre: 'fireball', blackProcession: 'phantomHost', plagueBearer: 'graveMist', lastJudgment: 'deathKnell',
  spiritWalk: 'soulBolt', deathless: 'boneMantle', nightTerrors: 'evilEye', undertaker: 'lastRites',
  falconBolt: 'broadhead', horizonShot: 'longDraw', adderNest: 'viperShot', wildHunt: 'skyfallVolley',
  heartSeeker: 'eagleEye', silentFlight: 'quickArrow', tripWire: 'thornSnare', pathfinder: 'trailSense',
  stormwall: 'aegis', notOneStep: 'unbroken', bedrock: 'ironResolve', standard: 'anthem',
  reap: 'rupture', lastWord: 'executioner', bloodPrice: 'deathmark', stayingAxe: 'skysplitter',
  lampOil: 'cinderfield', commonFever: 'thousandStings', steepedBlades: 'toxicology', jars: 'venomCloud',
  secondShadow: 'afterimage', eclipse: 'moonless', giveBack: 'riposte', longNight: 'smokeVeil',
  cloudburst: 'blizzard', skyAnswers: 'arcLightning', whiteHeat: 'kindling', hangingStar: 'starfall',
  mirrorCut: 'shadowstep', midwinter: 'frostNova', blackIce: 'coldSnap', glassCurtain: 'icelance',
  coldSpring: 'sanctuary', highWater: 'callBack', inGoodTime: 'aegis', threadOfLight: 'renewal',
  noonfall: 'judgement', firstMorning: 'daybreak', openHand: 'blessing', homewardHammer: 'smite',
  swordDance: 'whirlwind', everyVoice: 'hymnOfValor', medley: 'carryingVoice', dare: 'crescendo',
  emptyChair: 'dirgeOfDoubt', lastVerse: 'requiem', rest: 'lullaby', longNote: 'dissonance',
};
for (const j of Object.values(SUPERIOR)) {
  const { of, steps } = SKILLS[j.chain];
  for (const id of [j.chain, ...steps]) emblem[id] = of;
}
for (const [id, s] of Object.entries(SKILLS)) {
  if (s.lent || s.emblem) emblem[id] = s.lent ?? s.emblem;
  if (emblem[id]) SKILL_COLOR[id] = ELEMENTS[s.element]?.color ?? SKILL_COLOR[emblem[id]];
}

// A matching crest on the skill, equipped key and timed status.
const falconCrest = ['#ffcf62','M1 4L10 7L16 13L21 7L31 4L27 12L21 14L24 17L20 18L16 28L12 18L7 17L11 14L5 12Z','M13 6L17 4L21 8L18 8L16 11ZM3 6L9 8L14 14ZM29 6L22 8L18 14Z'];
const windCrest = ['#71eaff', 'M2 10H18C22 10 23 4 19 4Q16 4 16 7H13C13 -1 26 0 25 7Q24 13 18 13H5ZM2 15H25Q28 15 28 12H31Q31 18 25 18H6ZM6 20H19C28 20 25 33 17 30Q13 29 14 25H17C17 30 24 24 19 23H10Z', 'M1 10H14L6 11ZM2 15H23L7 16ZM6 20H18L10 21Z'];
const BUFF_ART = {
  lanceBolt: windCrest, windWalker: windCrest,
  falconBolt: falconCrest, falconPact: falconCrest,
  marrowWard: ['#88efde', 'M16 2 28 7 26 20 16 30 6 20 4 7ZM16 6 8 10 10 19 16 25 22 19 24 10Z', 'M16 8 20 12 16 22 12 12ZM5 8 15 3 14 6 8 9Z'],
  ghostChoir: ['#e5b3ff', 'M6 25 10 20 11 10 16 5 21 10 22 20 26 25 18 23 16 29 14 23ZM12 12 13 17 15 18 15 14ZM20 12 17 14 17 18 19 17Z', 'M3 9 9 5 6 14 7 20 3 17ZM29 9 23 5 26 14 25 20 29 17Z'],
  hawkFocus: ['#67eac5', 'M2 9L12 11L16 16L20 11L30 9L25 16L20 17L16 24L12 17L7 16ZM16 3L20 7L16 12L12 7Z', 'M5 11L13 13L16 18ZM27 11L19 13L16 18Z'],
  trailWind: ['#5de5b5', 'M3 10H19Q24 10 21 6Q26 4 27 9Q27 14 20 14H7ZM5 16H27L23 20H9ZM10 22H20L15 26Z', 'M4 10H18L7 12ZM8 16H26L19 18Z'],
  quiverRhythm: ['#ffce61', 'M7 26L12 6L17 12L13 12L10 27ZM15 26L21 4L25 11L22 10L18 27Z', 'M3 14H28L26 16H5ZM5 18H26L24 20H7Z'],
  ironRoots: ['#9ac7ff', 'M16 3L27 8L25 20L16 29L7 20L5 8ZM14 10V17L10 21L16 19L22 21L18 17V10Z', 'M7 9L15 5L11 10L10 19Z'],
  warCry: ['#ff9666', 'M3 16L19 6L24 21L7 20L6 25H3ZM10 20L16 20L20 26H12Z', 'M22 8L24 3L26 5ZM24 12L29 8V11ZM26 15L30 16L29 18Z'],
  knifeDance: ['#ae95ff', 'M4 4L12 9L24 26L19 23L7 12ZM28 4L25 12L10 26L20 10Z', 'M6 21L13 15L14 17L8 24ZM18 17L20 15L26 21L24 23Z'],
  blackClover: ['#89ed91', 'M16 14Q3 3 16 3Q28 3 16 14ZM18 16Q29 3 29 16Q29 29 18 16ZM16 18Q29 29 16 29Q3 29 16 18ZM14 16Q3 29 3 16Q3 3 14 16Z', 'M16 11L21 16L16 21L11 16Z'],
  clearMind: ['#99acff', 'M2 16Q16 1 30 16Q16 31 2 16ZM6 16Q16 25 26 16Q16 7 6 16ZM16 6L21 16L16 26L11 16Z', 'M16 10L18 16L16 20L14 16Z'],
  astralLink: ['#cd90ff', 'M16 2L20 12L30 16L20 20L16 30L12 20L2 16L12 12ZM16 10L10 16L16 22L22 16Z', 'M6 4L10 8L6 12L2 8ZM25 20L29 24L25 28L21 24Z'],
  innerLight: ['#fff09b', 'M16 3L20 12L29 16L20 20L16 29L12 20L3 16L12 12Z', 'M5 5L12 9L9 12ZM27 5L23 12L20 9ZM5 27L9 20L12 23ZM27 27L20 23L23 20Z'],
  sanctuaryBell: ['#ffd177', 'M3 23Q9 19 8 13Q8 6 16 6Q24 6 24 13Q23 19 29 23ZM12 25H20Q16 33 12 25Z', 'M14 3H18V7H14ZM15 8Q9 11 10 18L13 15Z'],
  heartBeat: ['#ff87ad', 'M16 28Q0 16 5 8Q10 2 16 9Q22 2 27 8Q32 16 16 28Z', 'M3 16H11L14 10L18 19L21 14H29V16H22L18 24L14 15L12 18H3Z'],
  tuningCall: ['#74dbff', 'M8 3H12V16Q16 20 20 16V3H24V17Q24 21 18 22V29H14V22Q8 21 8 17Z', 'M3 7H6V15H3ZM26 7H29V15H26ZM14 6L16 3L18 6L16 12Z'],
};
BUFF_ART.longDraw = BUFF_ART.hawkFocus;
for (const [id, [tint]] of Object.entries(BUFF_ART)) SKILL_COLOR[id] = tint;

/** Any hero skill. Unknown ids (enemy moves) fall back to a claw mark. */
export function SkillIcon({ id, art, eager, hold, className, style, plain = false }) {
  if (BUFF_ART[id]) return <PassiveIcon motif={BUFF_ART[id]} className={className} style={style} />;
  if (art && PASSIVE_ART[id]) return <PassiveIcon motif={PASSIVE_ART[id]} className={className} style={style} />;
  const source = emblem[id] ?? id;
  const skill = SKILLS[id];
  const painted = art && skillArt(id);
  const tint = !painted && source !== id && !skill?.lent && (skill?.advanced ? 'hue-rotate(-75deg) saturate(1.32)' : skill?.master ? 'hue-rotate(45deg) saturate(1.6)' : skill?.way ? 'hue-rotate(-45deg)' : 'hue-rotate(25deg) saturate(1.3)');
  const extra = tint ? { filter: tint } : {};
  return <Art src={painted || (art && skillArt(source))} eager={eager} hold={hold} shapes={SKILL[source] ?? CLAW} className={className} style={{ ...extra, ...(!plain && { color: SKILL_COLOR[id] }), ...style }} />;
}

const STATUS = {
  wraith: [SKILL_COLOR.raiseDead, wraith],
  heat: ['#ff9c66', SKILL.kindling],
  overheat: ['#ff5f74', SKILL.cataclysm],
  echo: ['#bc95ff', SKILL.afterimage],
  sway: ['#ffca78', SKILL.ironResolve],
  verve: ['#f4a6d3', SKILL.chord],
  burn: ['#ff9447', [[FLAME], ['M12 1.5v21l-4.5-2L4 14l2-5 2.5 2z', 'l'], ['M12 11l3 4.5-1.5 4.5h-3L9 15.5z', 'd']]],
  poison: ['#9bdc5f', [[DROP], ['M12 2v19H9.5L6 16v-5z', 'l'], ['M12 12l2 2.5-2 2.5-2-2.5z', 'd']]],
  bleed: ['#ff5f6d', [['M8.5 1.5l5.5 8v5L11 19H6l-3-4.5v-5z'], ['M8.5 1.5V19H6l-3-4.5v-5z', 'l'], ['M18 10.5l3.7 5.5v3.5L19.5 22.5h-3l-2.2-3V16z'], ['M18 10.5v12h-1.5l-2.2-3V16z', 'l']]],
  stun: ['#ffe07a', [['M12 1.5l2.5 7 7.5.5-6 4.5 2.2 7.5L12 16.5 5.8 21 8 13.5 2 9l7.5-.5z'], ['M12 1.5v15L5.8 21 8 13.5 2 9l7.5-.5z', 'l']]],
  slow: ['#8fdcff', [['M4.5 2h15v3l-5 7 5 7v3h-15v-3l5-7-5-7z'], ['M4.5 2H12v20H4.5v-3l5-7-5-7z', 'l'], ['M12 13l4 6H8z', 'd']]],
  weaken: ['#d89ad0', [['M21 2.5L20 7l-5 5-3.5-3.5 5-5z'], ['M9.5 11l3.5 3.5-2.5 2.5L7 13.5z'], ['M5 12.5l6.5 6.5-1.6 1.6-6.5-6.5z'], ['M16 15l5 6-6.5-4.5z', 'l'], ['M3 4l5 5-6-2.5z', 'l']]],
  sunder: ['#ff9a8a', [['M11 2.3l-1.5 6 3 3-3 4 1.5 5.7L4 11V4.5z'], ['M13.5 2.4L20 4.5V11l-6.5 9-1.3-4.7 3.3-4-3.2-3z'], ['M11 2.3l-1.5 6L4 11V4.5z', 'l']]],
  mark: ['#ff8fd0', [['M12 4l5.7 2.3L20 12l-2.3 5.7L12 20l-5.7-2.3L4 12l2.3-5.7zM12 7L8.5 8.5 7 12l1.5 3.5L12 17l3.5-1.5L17 12l-1.5-3.5z'], ['M12 4v3L8.5 8.5 7 12l1.5 3.5L12 17v3l-5.7-2.3L4 12l2.3-5.7z', 'l'], ...around(4, 'M12 .5l1.8 6h-3.6z'), ['M12 9.5l2.5 2.5-2.5 2.5L9.5 12z']]],
  frozen: ['#bfe9ff', [...around(6, 'M10.6 12V5.1L7.6 3l1.5-2.1L12 3 14.9.9 16.4 3l-3 2.1V12z'), ...around(6, 'M12 12h-1.4V5.1L7.6 3l1.5-2.1L12 3z', 'l')]],
  wet: ['#4fa9ff', [2, 8.4, 14.8].flatMap((y) => at(`translate(0 ${y})`, [['M1 4.6L6.2 0 12 3.6 17.8 0 23 4.6v3.8L17.8 4 12 7.6 6.2 4 1 8.4z'], ['M1 4.6L6.2 0v4L1 8.4zM12 3.6L17.8 0v4L12 7.6z', 'l']]))],
  shocked: ['#ffe45c', [['M15.5.5L3 13.6h7L6.5 23.5 21 9.4h-7.6l5-8.9z'], ['M15.5.5L3 13.6h7l3.4-4.2 5-8.9z', 'l']]],
  rooted: ['#c9a06a', [['M8.6 1h6.8v5.6l1.8 2.6 4.6 2.4L23 22.5l-4.2-7-3-1.4.9 9.4L13 17.6l-1-3.4-1 3.4-3.7 5.9.9-9.4-3 1.4-4.2 7L2.2 11.6l4.6-2.4 1.8-2.6z'], ['M8.6 1H12v13.2l-1 3.4-3.7 5.9.9-9.4-3 1.4-4.2 7L2.2 11.6l4.6-2.4 1.8-2.6z', 'l']]],
  blinded: ['#b9c4e6', [...[0, 180].map((r) => ['M0 12L6 5.6 12 3.8l2.9.9-4.1 4.1-2.6.6-.6 2.6-3.9 3.9z', 'b', r]), ['M0 12L6 5.6 12 3.8l2.9.9-4.1 4.1-2.6.6-.6 2.6-3.9 3.9z', 'l'], ['M20.2 1.2l2.6 2.6-19 19-2.6-2.6z']]],
  silenced: ['#7fe0cc', [['M4.5 1.5h15l3 3V15l-3 3H13l-6.2 5.5V18H4.5l-3-3V4.5zM7.2 6.9l2.9 2.9-2.9 2.9L9.1 14.6l2.9-2.9 2.9 2.9 1.9-1.9-2.9-2.9 2.9-2.9L14.9 5 12 7.9 9.1 5z'], ['M4.5 1.5H12v6.4L9.1 5 7.2 6.9l2.9 2.9-2.9 2.9L9.1 14.6l2.9-2.9V18h1l-6.2 5.5V18H4.5l-3-3V4.5z', 'l']]],
  cursed: ['#b98cff', [['M12 1l7 2.6 3 6.4-1.4 5-3.4 2.2V23h-3.4v-3h-1v3h-1.6v-3h-1v3H6.8v-5.8L3.4 15 2 10l3-6.4zM5.8 9.2l.7 3.6 2.6 1.4 2-2.2-.6-2.8zM18.2 9.2l-.7 3.6-2.6 1.4-2-2.2.6-2.8zM12 14.2l-1.4 2.8h2.8z'], ['M12 1v13.2L10.6 17H12v3h-.8v0h-1v3H6.8v-5.8L3.4 15 2 10l3-6.4zM5.8 9.2l.7 3.6 2.6 1.4 2-2.2-.6-2.8z', 'l']]],
  frightened: ['#f4d8ff', [['M15.5.8l2.8 1.5.5 2.8-2.1 2-2.8-.5-1.3-2.4z'], ['M10.4 5.6l5 2.2-2.2 6.6-4.8-1.8z'], ['M14.6 8l2.7 3.4 4.4-1.4 1 2.2-6.2 2.3-4.2-4.3z'], ['M11 5.5L5.2 6.4 2.6 11.6l2.2 1.1 2.2-4 4-.4z', 'b'], ['M8.4 12l5.4 2.6 2 3.6-2 5.4-2.6-.8 1.5-4.4-5.4-2.6z'], ['M8 12.4l3 2.4-3.6 5H1V17.2h4.9z'], ['M11 5.5l4.4 2.3-1 3.2-6-.4.4-2.3-1.8.4-2.2 4-2.2-1.1 2.6-5.2z', 'l']]],
  guard: ['#8fb0e6', [[SHIELD], [SHIELD_LIT, 'l'], ['M12 7l4 1.3v3L12 17l-4-5.7v-3z', 'd']]],
  aegis: ['#ffe680', [['M12 1.5l9 2.3v7.7L17.5 18 12 22.5 6.5 18 3 11.5V3.8zM12 5.5l-1.8 4.7L5.5 12l4.7 1.8L12 18.5l1.8-4.7 4.7-1.8-4.7-1.8z'], ['M12 1.5v4l-1.8 4.7L5.5 12l4.7 1.8L12 18.5v4L6.5 18 3 11.5V3.8z', 'l']]],
  oath: ['#93a0ff', [['M8 4.5l7 7-2.6 2.6-1.9-1.9.7-.7L8 8.3l-3.2 3.2L8 14.7l.6-.6 1.9 1.9L8 18.5l-7-7z'], ['M8 4.5v3.8l-3.2 3.2H1z', 'l'], ['M16 19.5l-7-7 2.6-2.6 1.9 1.9-.7.7 3.2 3.2 3.2-3.2L16 9.3l-.6.6L13.5 8 16 5.5l7 7z'], ['M16 19.5v-3.8l3.2-3.2H23z', 'd']]],
  regen: ['#7fe0a0', [['M20.5 2.5c1 8-1 15-8 16.5-4 .8-7-2-7-5.5C5.5 7 12 4 20.5 2.5z'], ['M20.5 2.5L7 19C5.9 17.3 5.5 15.5 5.5 13.5 5.5 7 12 4 20.5 2.5z', 'l'], ['M3 22l3.5-4.5 1.5 1.2-3.5 3.8z']]],
  focus: ['#ffd76a', [['M1.5 12L7 6l5-1.8L17 6l5.5 6-5.5 6-5 1.8L7 18zM12 7l-4 5 4 5 4-5z'], ['M1.5 12L7 6l5-1.8V7l-4 5z', 'l'], ['M12 9.5l2 2.5-2 2.5-2-2.5z']]],
  consecrated: ['#ffdf84', [['M12 0l2 8 8 2-8 2-2 12-2-12-8-2 8-2z']]],
  might: ['#ffb060', [['M12 1.5l7 8h-4V15H9V9.5H5z'], ['M12 1.5V15H9V9.5H5z', 'l'], ['M9 16.5h6V19H9zM9 20.5h6v2H9z']]],
  keen: ['#dcb8f2', [['M22.5 1.5L21 7.5l-8.5 8.5L8 11.5 16.5 3z'], ['M22.5 1.5L10.2 13.8 8 11.5 16.5 3z', 'l'], ['M6.5 10.3l7.2 7.2-1.8 1.8-7.2-7.2zM6.2 15.2l2.6 2.6L5 21.6 2.4 19z'], ['M6 1.5l1.2 3.3 3.3 1.2-3.3 1.2L6 10.5 4.8 7.2 1.5 6l3.3-1.2z'], ['M19 14.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1z']]],
  swift: ['#8be3c0', [['M9 3h6v9l6.5 4v3.5H8.5V13z'], ['M9 3h3v10l-3.5 6.5V13z', 'l'], ['M8 5L1.5 3.5 3 6.5 7.5 8zM7.5 9.2L2.5 8.5 4 11l3.3 1zM7.3 13l-3.6-.3 1.2 2 2.2.6z']]],
  tempo: ['#9fb0ff', [['M12 2l7 3 3 7-3 7-7 3-7-3-3-7 3-7zM12 5.2L7.2 7.2 5.2 12l2 4.8 4.8 2 4.8-2 2-4.8-2-4.8z'], ['M12 2v3.2L7.2 7.2 5.2 12l2 4.8L5 19l-3-7 3-7z', 'l'], ['M11 7h2v4.4l3 2-1.1 1.6-3.9-2.6z']]],
  flow: ['#6cc3ff', [['M12 1.5l4.5 6.5v3.5L14 15h-4l-2.5-3.5V8z'], ['M12 1.5V15h-2l-2.5-3.5V8z', 'l'], ['M1 16l4-2 4 3 6-0 4-3 4 2v3l-4-2-4 3H9l-4-3-4 2z']]],
  taunt: ['#ff8a8a', [['M5 1.5h2.5v21H5z'], ['M8.5 3L21 5l-4 4.5 4 4.5-12.5 1.5z'], ['M8.5 3L21 5l-4 4.5H8.5z', 'l']]],
  // Not a status but shown like one: the dome of facets that stands around a shielded hero.
  shield: ['#8fe6d4', [['M12 2l7.5 3.5L23 13l-2 8H3l-2-8 3.5-7.5z'], ['M12 2v19H3l-2-8 3.5-7.5z', 'l'], ['M12 6.5l4 2 2 4.5-1.2 5H7.2L6 13l2-4.5z', 'd'], ['M12 10.5l2.2 3-2.2 4.5L9.8 13.5z']]],
  veil: ['#a8a6d6', [['M12 1l6.5 5.5L21 14l-2.5 8.5h-13L3 14l2.5-7.5zM12 6.5l-4.5 4v5l4.5 3.5 4.5-3.5v-5z'], ['M12 1v5.5l-4.5 4v5L12 19v3.5H5.5L3 14l2.5-7.5z', 'l'], ['M8.7 11.8l2.8 1.4-.5 1.6-2-.8zM15.3 11.8l-2.8 1.4.5 1.6 2-.8z']]],
};
export const statusColor = (id) => BUFF_ART[id]?.[0] ?? STATUS[id]?.[0];
export const StatusIcon = ({ id, className, style, title }) => {
  if (BUFF_ART[id]) return <SkillIcon id={id} className={className} style={style} />;
  const [color, shapes] = STATUS[id] ?? STATUS.might;
  return <Icon shapes={shapes} title={title} className={className} style={{ color, ...style }} />;
};

/** Elements stand on a plate, dark on their colour; effects stand free. So fire that strikes is not taken for a fire that burns. */
const PLATE = 'M7 .5h10L23.5 7v10L17 23.5H7L.5 17V7z';
const ELEMENT = {
  water: 'M12 1C9 6 4 11 4 15a8 8 0 1 0 16 0c0-4-5-9-8-14ZM7 14l2 3 4 2c-4 1-6-1-6-5Z',
  earth: 'M1 20 9 4l4 8 3-6 7 14ZM9 10l-3 6 3-2 3 2Z',
  neutral: 'M12 2L22 12 12 22 2 12zM12 7L7 12l5 5 5-5z',
  blade: SWORD.map(([d]) => d).join(''),
  blunt: 'M3 1.5h18l2 3v5l-2 3h-6.7V23H9.7V12.5H3l-2-3v-5z',
  fire: `${FLAME}M12 11l-3 4.5 1.5 4.5h3l1.5-4.5z`,
  ice: STATUS.frozen[1].filter(([, tone]) => !tone).map(([d, , turn]) => [d, turn]),
  lightning: STATUS.shocked[1][0][0],
  poison: DROP,
  light: [['M12 6.5l4 1.5 1.5 4-1.5 4-4 1.5L8 16l-1.5-4L8 8z', 0], ...around(8, 'M12-.5l1.9 5h-3.8z').map(([d, , turn]) => [d, turn])],
  shadow: 'M14.5 1L7 3.5 2.5 10l.5 7.5L9 23l8 .5 5.5-4.5-7.5 0-4.5-5 .5-7.5z',
  arcane: 'M12-.5l3 9.5 9.5 3-9.5 3-3 9.5L9 15l-9.5-3L9 9z',
  sound: 'M8.5 3L22 .5v15.5l-3.5 3.5h-3.5l-1.5-3 3-3H18V7L12.5 8v12l-3.5 3.5H5l-2-3 3-3.5h2.5z',
};
export function ElementIcon({ id, className = 'size-5', title }) {
  const glyph = ELEMENT[id];
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden={title ? undefined : true} role={title ? 'img' : undefined} aria-label={title} focusable="false">
      <path d={PLATE} fill={ELEMENTS[id].color} />
      <path d="M7 .5h10L.5 17V7z" fill="#fff" opacity="0.3" />
      <g transform="translate(4.7 4.7) scale(.608)" fill="#1b1430">
        {(typeof glyph === 'string' ? [[glyph, 0]] : glyph).map(([d, turn], i) => <path key={i} d={d} fillRule="evenodd" transform={turn ? `rotate(${turn} 12 12)` : undefined} />)}
      </g>
    </svg>
  );
}

const ITEM = {
  knuckles: [
    ['M2 5l3-2 3 1 3-2 3 2 3-1 4 2 1 7-4 8-12 1-4-9z'],
    ['M4 6h3v5H4zm4-1h3v6H8zm5 0h3v6h-3zm4 1h3v5h-3z','d'],
    ['M6 17l6-5 6 5-6 2z','l'],
  ],
  grimoire: [
    ['M5 2h15l1 1v15H6c-1.5 0-1.5 2 0 2h15v2H5l-2-2V4z'],
    ['M6 2h2v16H6l-1 .5V3zM6 18h14v2H6l-1-1z','l'],
    ['M9 7l2.5-2h5L19 7v4l-2.2 1V15h-5.6v-3L9 11z','d'],
    ['M10.3 8l3 1-.9 1.2-2.1-.3zm7.4 0-3 1 .9 1.2 2.1-.3zM13.6 12h.8v3h-.8z','l'],
    ['M10 19h3v5l-1.5-1-1.5 1z','d'],
  ],
  bow: draw,
  sword: SKILL.strike,
  daggers: SKILL.twinFangs,
  staff: [['M15 8.5l1.7 1.7L4 23l-1.8-1.7z'], ['M17.5 1.5l5 5-5 5-5-5z'], ['M17.5 1.5v10l-5-5z', 'l'], ['M11 9l5 5-1.2 1.2-5-5z', 'd']],
  mace: [['M11.5 10l2.5 2.5-9 9L2.5 19z'], ['M13 3l5-1.5L22.5 6 21 11l-4.5 2L11 7.5z'], ['M13 3l5-1.5.5 5L11 7.5z', 'l'], ['M22.5 6L21 11l-4.5 2 2-6.5z', 'd']],
  lute: at(45, [['M12 7.8l4 3.9 2.8 5.6-2.1 5.3L12 25l-4.7-2.4-2.1-5.3L8 11.7zM12 12.9l-2.3 2.6 2.3 2.6 2.3-2.6z'], ['M12 7.8v5.1l-2.3 2.6 2.3 2.6V25l-4.7-2.4-2.1-5.3L8 11.7z', 'l'], ['M10.6 2.6h2.8V9h-2.8zM10-3h4l-.6 5h-2.8z'], ['M13.4 2.6V9H12V2.6zM8.6 20.4h6.8v1.4H8.6z', 'd'], ['M7.8-1.6h2l.1 1.3H7.8zM14.2-1.6h2v1.3h-2.1zM8 .8h2l.2 1.3H8zM14 .8h2v1.3h-2.2z']]),
  helmet: [['M12 2l6.5 3L21 12v8.5l-5 1.5v-8h-8v8l-5-1.5V12l2.5-7z'], ['M12 2v12H8v8l-5-1.5V12l2.5-7z', 'l'], ['M10.8 9.5h2.4V19h-2.4z', 'd'], ['M5 11h14v2H5z', 'd']],
  armor: [['M7.5 2L12 5l4.5-3L22 5.5l-2 6-2-.5v9.5L12 22.5 6 20.5V11l-2 .5-2-6z'], ['M7.5 2L12 5v17.5l-6-2V11l-2 .5-2-6z', 'l'], ['M9 11h6l-1 7-2 1.5L10 18z', 'd']],
  gloves: [['M6 11l2-8h2l.5 6L12 1.5h2.2L14 9l2-6 2 .8-1.2 8.2 2.7-1 1.5 1.5-5 6.5V22H7z'], ['M6 11l2-8h2l.5 6L12 1.5l-1 13L9 22H7z', 'l'], ['M7 18h9v2H7z', 'd']],
  boots: [['M6.5 2h7.5v11l7 4.5v4H5v-7z'], ['M6.5 2H10v12l-5 7.5v-7z', 'l'], ['M5 19.5h16v2H5z', 'd'], ['M6.2 5h7.8v1.8H6z', 'd']],
  ring: [['M12 7.5l6 2.5 2.5 6-2.5 5-6 2-6-2L3.5 16 6 10zm0 3.5l-3.5 1.5L7 16l1.5 3 3.5 1 3.5-1 1.5-3-1.5-3.5z'], ['M12 1l4 3.5L12 9 8 4.5z'], ['M12 1v8L8 4.5z', 'l']],
  necklace: [['M3 2h2.5l3 8.5L12 13l3.5-2.5 3-8.5H21l-3.5 10.5L12 16 6.5 12.5z'], ['M12 13l4 4.5L12 23l-4-5.5z'], ['M12 13v10l-4-5.5z', 'l'], ['M3 2h2.5l3 8.5L12 13v3l-5.5-3.5z', 'l']],
  artifact: [['M12 1l5.5 7.5L20 16l-8 7-8-7 2.5-7.5z'], ['M12 1v22l-8-7 2.5-7.5z', 'l'], ['M12 8l3 5-3 6-3-6z', 'd'], ['M12 10.5l1.3 2.5-1.3 3-1.3-3z']],
};
/** Pass an item (or anything with templateId), or `slot` for an empty place, which is always a symbol. */
export function ItemIcon({ item, slot, art, eager, hold, className, style }) {
  const t = item && ITEM_TEMPLATES[item.templateId];
  return <Art src={art && item && itemArt(item.templateId, item.rarity)} eager={eager} hold={hold} shapes={ITEM[t?.weapon ?? t?.slot ?? (slot === 'weapon' ? 'sword' : slot)]} className={className} style={{ ...(item?.rarity && { color: `var(--color-rarity-${item.rarity})` }), ...style }} />;
}

const MATERIAL = {
  ember: ['#ff9447', [['M13 1.5l5.5 8-3 13-7-2.5-3-9z'], ['M13 1.5l-1 10-3.5 8.5-3-9z', 'l'], ['M18.5 9.5l-3 13-3.5-11z', 'd']]],
  resin: ['#6fdcc4', [['M12 1.5l3.5 7 4 5.5-2 6-5.5 2.5-5.5-2.5-2-6 4-5.5z'], ['M12 1.5v21l-5.5-2.5-2-6 4-5.5z', 'l'], ['M12 11l3 4-3 4-3-4z', 'd']]],
  core: ['#c3b0e2', [
    ['M8 2h8l6 6v8l-6 6H8l-6-6V8zM9.6 6.5L6.5 9.6v4.8l3.1 3.1h4.8l3.1-3.1V9.6l-3.1-3.1z'], ['M8 2h8l-1.6 4.5H9.6L6.5 9.6v4.8L2 16V8z', 'l'], ['M22 8v8l-6 6H8l1.6-4.5h4.8l3.1-3.1V9.6z', 'd'],
    ['M12 8.2l3.8 3.8-3.8 3.8L8.2 12z'], ['M12 8.2l3.8 3.8-3.8 3.8L8.2 12z', 'l'],
  ]],
};
export const MaterialIcon = ({ id, art, eager, className, style }) => {
  const [color, shapes] = MATERIAL[id] ?? MATERIAL.core;
  return <Art src={art && thingArt(id)} eager={eager} shapes={shapes} className={className} style={{ color, ...style }} />;
};

const FLASK = [['M9 1.5h6V4h-1v4.5l5.5 6.5-1 5.5L15.5 22.5h-7L5.5 20.5l-1-5.5L10 8.5V4H9z'], ['M9 1.5h3v21H8.5L5.5 20.5l-1-5.5L10 8.5V4H9z', 'l'], ['M9 1.5h6V4H9z', 'd']];
const POTION = { health: '#ee5f78', mana: '#55c4ec', fullMana: '#cda1ff' };
export const PotionIcon = ({ id, art, eager, className, style }) => <Art src={art && thingArt(id)} eager={eager} shapes={FLASK} className={className} style={{ color: POTION[id], ...style }} />;

/** The painting in small: a coin with a raised rim and a square on its corner, half before another one. */
const COIN = [
  ['M18.6 9.2a7.2 7.2 0 1 1-6.4 12.2 11 11 0 0 0 6.4-12.2z'], ['M18.6 9.2a7.2 7.2 0 1 1-6.4 12.2 11 11 0 0 0 6.4-12.2z', 'd'],
  ['M9.3 1a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z'], ['M9.3 1a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM9.3 3.2a6.3 6.3 0 1 0 0 12.6 6.3 6.3 0 0 0 0-12.6z', 'l'],
  ['M9.3 4.7l3.4 4.8-3.4 4.8-3.4-4.8z', 'd'], ['M9.3 4.7l3.4 4.8-3.4 4.8-3.4-4.8z', 'd'],
];
export const GoldIcon = ({ art, eager, className, style }) => <Art src={art && thingArt('gold')} eager={eager} shapes={COIN} className={className} style={{ color: 'var(--color-gold)', ...style }} />;

const NAV = {
  str: SWORD,
  agi: STATUS.swift[1],
  vit: STATUS.guard[1],
  int: [['M12 .5l3 8.5 8.5 3-8.5 3-3 8.5L9 15 .5 12 9 9z'], ['M12 1v22L9 15 1 12l8-3z', 'l']],
  dex: shaft,
  luk: [...around(4, 'M12 12L7 6l.5-3.5L10 1l2 1.5L14 1l2.5 1.5L17 6z'), ['M9 12l3-3 3 3-3 3z','l']],
  arena: [['M2 2l5 1 11 11-4 4L3 7zM22 2l-5 1-4 4 4 4 4-4zM7 13l4 4-4 3-3-3z'], ['M12 19l7-7 2 2-7 7zM3 14l2-2 7 7-2 2zM2 21l4-4 2 2-4 4zM16 19l2-2 4 4-2 2z','l']],
  tower: [['M12 1l3.5 5v4l3 3v4l3 3v3H2.5v-3l3-3v-4l3-3V6z'], ['M12 1v22H2.5v-3l3-3v-4l3-3V6z', 'l'], ['M10.5 18l1.5-2 1.5 2v5h-3zM11.2 8h1.6v3h-1.6z', 'd']],
  hero: [['M12 1.5l4.5 2.5v5L14 11.5l6 3V22H4v-7.5l6-3L7.5 9V4z'], ['M12 1.5V22H4v-7.5l6-3L7.5 9V4z', 'l']],
  party: [['M16 4l3 2v3.4L17.6 11.3 22.5 13.5V21.5H15v-9.3L13 10.5V6z', 'd'], ['M8.5 2l3.4 2.2v4.1l-1.7 2.4 5 2.5v8.3H1.8v-8.3l5-2.5-1.7-2.4V4.2z'], ['M8.5 2v19.5H1.8v-8.3l5-2.5-1.7-2.4V4.2z', 'l']],
  forge: [['M2 5h15l5 2-5 3.5L15.5 15l3 4v2.5H6V19l3-4-1.5-4L2 9z'], ['M2 5h15l-5 5-4.5 1L2 9z', 'l'], ['M6 19h12.5v2.5H6z', 'd']],
  market: [['M10.9 1.5h2.2v2.3L21 5.6v2.2l-2-.4 3.5 7c-.6 2-2.2 3-4.2 3s-3.6-1-4.2-3L17.4 7l-4.3-.9v13.4l3.9 1.2v1.8H7v-1.8l3.9-1.2V5.6L6.4 4.6l3.3 7c-.6 2-2.2 3-4.2 3s-3.6-1-4.2-3l3.6-7.4L3 3.8V1.6l7.9 1.8z'], ['M10.9 1.5H12v21H7v-1.8l3.9-1.2V5.6L6.4 4.6l3.3 7c-.6 2-2.2 3-4.2 3s-3.6-1-4.2-3l3.6-7.4L3 3.8V1.6l7.9 1.8z', 'l'], ['M1.3 11.6h8.4c-.6 2-2.2 3-4.2 3s-3.6-1-4.2-3zM14.1 14.4h8.4c-.6 2-2.2 3-4.2 3s-3.6-1-4.2-3z', 'd']],
  still: [['M3 9.5L6.5 6V3.5L8.5 1.5h6l3 2.5 1 8h-2.6l-.9-6.6L13.6 4h-3L9.5 5v1L13 9.5v6L11 18H5l-2-2.5z'], ['M3 9.5L6.5 6V3.5L8.5 1.5H12V4h-1.4L9.5 5v1H8v12H5l-2-2.5z', 'l'], ['M3.5 19.5h9L14 22.5H2z', 'd'], ['M15.4 13h3.6v2.2l2.5 4-1 3.3h-6.6l-1-3.3 2.5-4z']],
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

/** Spire and guiding star used on the gate, account screens and game bar. */
export function Spire({ className }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 40 44" fill="none">
      <path d="M20 1 22 7 28 9 22 11 20 17 18 11 12 9 18 7Z" fill="#ffdfa0" />
      <path d="M5 28V15L15 9M25 9l10 6v13M2 25l18 17 18-17" stroke="currentColor" strokeWidth="1.35" />
      <path d="m20 13 5 11v3l5 4-10 8-10-8 5-4v-3Z" fill="#bc8740" />
      <path d="M20 13v26l-10-8 5-4v-3Z" fill="#ffe4a2" />
      <path d="m17.5 35 2.5-10 2.5 10-2.5 2.2Z" fill="#101827" />
      <path d="m8 19 3 3v6l-3-2zm24 0-3 3v6l3-2z" fill="currentColor" />
    </svg>
  );
}
