import { memo } from 'react';
import { DIFFICULTIES, TOP_FLOOR } from '@ascension/shared';

/**
 * The Tower in outline, drawn in pixels for the height it gets. Every floor is a storey with five windows, one for each
 * difficulty, lit when that difficulty is cleared. Regions follow the 3D tower: same stone, same light, same silhouette.
 *   wide: [lower, upper] half width as a share of the widest. blocks: [from, to, shift] for each piece of wall.
 *   light: its windows. tint: its name in the list.
 */
const LOOK = {
  entrance: { wide: [1, 0.95], stone: '#83748f', trim: '#a99bb4', light: '#ffc67a', tint: '#dcbd9e', blocks: [[1, 5, 0]] },
  forest: { wide: [0.86, 0.83], stone: '#66795f', trim: '#8aa676', light: '#a8e67a', tint: '#a3cf7e', blocks: [[6, 10, 0]] },
  wastes: { wide: [0.8, 0.72], stone: '#9c5e58', trim: '#c47e6a', light: '#ff8a78', tint: '#ee8577', blocks: [[11, 20, 0]] },
  abyss: { wide: [0.7, 0.66], stone: '#46697a', trim: '#5f98a4', light: '#4be3cb', tint: '#4fcfbb', blocks: [[21, 30, 0]] },
  frost: { wide: [0.62, 0.56], stone: '#8099bd', trim: '#c0d4ea', light: '#8cdcff', tint: '#8bcaf4', blocks: [[31, 40, 0]] },
  celestial: { wide: [0.45, 0.43], stone: '#9890bc', trim: '#d2c9e6', light: '#dccfff', tint: '#cbbdf7', blocks: [[41, 45, 0], [46, 50, 0]] },
  kings: { wide: [0.58, 0.48], stone: '#7d6284', trim: '#cba67c', light: '#ffcf78', tint: '#e6c069', blocks: [[51, 60, 0], [61, 70, 0], [71, 75, 0]] },
  unknown: { wide: [0.42, 0.33], stone: '#6450a6', trim: '#8e78dc', light: '#b094ff', tint: '#b193ff', blocks: [[76, 80, 1.5], [81, 85, -1.5], [86, 90, 2], [91, 95, -1.5], [96, 99, 0]] },
};
export const coloursOf = (regionId) => ({ light: LOOK[regionId].light, tint: LOOK[regionId].tint });

const BLOCKS = Object.entries(LOOK).flatMap(([region, { blocks }]) => blocks.map(([from, to, shift]) => ({ region, from, to, shift })));
const blockAt = (floor) => BLOCKS.find((b) => floor <= b.to) ?? BLOCKS.at(-1);

/** Sizes of a tower `w` wide and `h` high. Heights are floors above the ground: floor 1 reaches from 0 to 1. */
export function towerSize(w, h) {
  const k = w / 88;
  const plinth = Math.max(13, h * 0.026);
  const crown = Math.max(30, h * 0.062);
  const step = (h - plinth - crown) / TOP_FLOOR;
  const ground = h - plinth;
  const y = (height) => ground - height * step;
  const half = (floor) => {
    const { region } = blockAt(floor);
    const { wide: [a, b], blocks } = LOOK[region];
    const [from, to] = [blocks[0][0], blocks.at(-1)[1]];
    return (w / 2 - 9 * k) * (a + ((b - a) * (Math.min(floor, to) - from)) / (to - from));
  };
  const middle = (floor) => w / 2 + blockAt(floor).shift * k;
  const floorAt = (py) => Math.max(1, Math.min(TOP_FLOOR, Math.ceil((ground - py) / step)));
  return { w, h, k, step, ground, crown, y, half, middle, floorAt, heightAt: (py) => Math.max(0, Math.min(TOP_FLOOR, (ground - py) / step)) };
}

const poly = (points) => `M${points.map((p) => p.map((n) => n.toFixed(2)).join(' ')).join('L')}Z`;

/** What stands out from the walls: [side, [[floors above the ground, pixels out from the wall], ...]]. */
const both = (points) => [[-1, points], [1, points]];
const ORNAMENTS = [
  ...both([[0, 0], [0, 7], [1.8, 6.5], [2.2, 4.2], [4, 3.6], [5.2, 2], [6, 0]]),
  // Trees that grew through the wall.
  [-1, [[6, 0], [5.8, 4], [6.6, 8], [7.8, 7.4], [8.4, 9.5], [9.6, 7], [9.9, 2], [9.4, 0]]],
  [1, [[6.8, 0], [6.6, 5], [7.4, 9], [8.6, 8], [9.3, 5], [10.6, 6], [11, 2], [10.4, 0]]],
  // Ribs.
  ...[11, 14, 17].flatMap((f) => both([[f, 0], [f + 0.5, 5], [f + 2.6, 7.5], [f + 1.5, 3.4], [f + 1.4, 0]])),
  // Drowned balconies.
  ...[22, 26].flatMap((f) => both([[f, 0], [f + 1, 5], [f + 1.7, 5], [f + 1.7, 2.6], [f + 3, 2.6], [f + 4, 0]])),
  // Ice, growing up and hanging down.
  ...both([[31, 0], [34.6, 8], [33, 0]]),
  ...both([[33.5, 0], [36.4, 5.5], [35.2, 0]]),
  ...both([[40.2, 0], [40.2, 5], [37.4, 4], [39, 2.8], [37.8, 1.6], [39, 0]]),
  // Pieces of sky that stayed.
  ...[[43, 7, -1], [46.4, 9, 1], [48.6, 6, -1]].map(([f, out, side]) => [side, [[f - 1.3, out], [f, out + 2.6], [f + 1.3, out], [f, out - 2.6]]]),
  // Turrets.
  ...[51.2, 61.2].flatMap((f) => both([[f, 0], [f + 1.2, 4.6], [f + 5.2, 4.6], [f + 5.2, 5.4], [f + 8.4, 2.2], [f + 5.2, 0]])),
  ...both([[71, 0], [72, 3.6], [76.6, 5], [75.4, 1.6], [75, 0]]),
  // Shards that belong to nothing.
  ...[[79, 6, 1], [83.5, 7, -1], [88, 5.5, 1], [92.5, 6.5, -1], [96, 5, 1]].map(([f, out, side]) => [side, [[f - 1.6, out], [f + 0.4, out + 2], [f + 2.6, out + 0.4], [f + 0.2, out - 1.8]]]),
];
const SHARDS = [[-9.5, 2.6, 0.5, -2.5], [9.5, 2.6, 0.58, 2.5], [-5.6, 3, 0.78, -1.4], [5.8, 3, 0.7, 1.6]];

/** A stretch of wall in three facets: lit, plain, in shade. */
function Wall({ t, from, to, shift, className }) {
  const [a, b] = [t.half(from), t.half(to)];
  const x = t.w / 2 + shift * t.k;
  const [low, high] = [t.y(from - 1), t.y(to)];
  const facet = (l, r) => poly([[x + a * l, low], [x + b * l, high], [x + b * r, high], [x + a * r, low]]);
  return (
    <g className={className}>
      <path d={facet(-1, 1)} />
      <path className="fl-lit" d={facet(-1, -0.58)} />
      <path className="fl-shade" d={facet(0.36, 1)} />
    </g>
  );
}

/** All windows of a region as two paths: the dark ones and the lit ones. */
function windows(t, from, to, progress) {
  const snap = (n) => Math.round(n * devicePixelRatio) / devicePixelRatio;
  const tall = Math.max(2, snap(t.step * 0.56));
  const paths = ['', ''];
  for (let f = from; f <= to; f++) {
    const pitch = (t.half(f) * 1.62) / DIFFICULTIES.length;
    const wide = snap(Math.max(1.6, Math.min(3, pitch * 0.4)));
    const y = snap(t.y(f - 0.5) - tall / 2);
    DIFFICULTIES.forEach((_, i) => {
      const x = snap(t.middle(f) + (i - (DIFFICULTIES.length - 1) / 2) * pitch - wide / 2);
      paths[i < (progress[f] ?? 0) ? 1 : 0] += `M${x} ${y}h${wide}v${tall}h${-wide}z`;
    });
  }
  return paths;
}

/** The walls show access. Only real wins light the windows and summit star. */
export const Tower = memo(function Tower({ t, progress, done }) {
  const visible = progress.allFloorsUnlocked ? TOP_FLOOR : done;
  const { w, h, k, y, half, ground, crown } = t;
  const x = w / 2;
  const top = y(TOP_FLOOR);
  const rim = half(99) + 7 * k;
  return (
    <>
      {ORNAMENTS.map(([side, points], i) => {
        const floor = Math.ceil(points[0][0] + 0.5);
        const { region } = blockAt(floor);
        return (
          <path
            key={i}
            style={{ '--trim': LOOK[region].trim }}
            className={floor <= visible ? 'fl-trim' : 'fl-trim fl-dark'}
            d={poly(points.map(([f, out]) => [t.middle(floor) + side * (half(floor) - 0.5 + out * k), y(f)]))}
          />
        );
      })}
      {BLOCKS.map(({ region, from, to, shift }) => {
        const lit = Math.min(to, visible);
        const last = to === LOOK[region].blocks.at(-1)[1];
        const edge = half(to) + (last ? 4 : 2.2) * k;
        const deep = last ? 3 : 2;
        const [dark, bright] = windows(t, from, to, progress);
        return (
          <g key={from} style={{ '--stone': LOOK[region].stone, '--trim': LOOK[region].trim, '--light': LOOK[region].light }}>
            {lit < to && <Wall t={t} from={Math.max(from, lit + 1)} to={to} shift={shift} className="fl-wall fl-dark" />}
            {lit >= from && <Wall t={t} from={from} to={lit} shift={shift} className="fl-wall" />}
            <path className={lit === to ? 'fl-trim' : 'fl-trim fl-dark'} d={poly([[x + shift * k - edge, y(to)], [x + shift * k + edge, y(to)], [x + shift * k + edge - 2, y(to) + deep], [x + shift * k - edge + 2, y(to) + deep]])} />
            <path className={lit < from ? 'fl-window is-shut' : 'fl-window'} d={dark} />
            {bright && <path className="fl-window fl-glow" d={bright} />}
          </g>
        );
      })}

      {/* The gate, always open. */}
      <path className="fl-plinth" d={poly([[0, h], [w, h], [w - 3 * k, h - (h - ground) * 0.45], [w - 5 * k, ground], [5 * k, ground], [3 * k, h - (h - ground) * 0.45]])} />
      <path className="fl-gate" d={poly([[x - 5 * k, h], [x - 5 * k, ground + 6.5], [x, ground + 1.5], [x + 5 * k, ground + 6.5], [x + 5 * k, h]])} />

      {/* The last floor is the platform on top, open to the sky. */}
      <g style={{ '--trim': LOOK.unknown.trim }} className={done >= TOP_FLOOR ? undefined : 'fl-dark'}>
        {SHARDS.map(([at, wide, tall, lean], i) => (
          <path key={i} className="fl-trim" d={poly([[x + (at - wide) * k, top], [x + (at + lean) * k, top - crown * tall], [x + (at + wide) * k, top]])} />
        ))}
        <path className="fl-trim" d={poly([[x - rim, top - 1], [x + rim, top - 1], [x + half(99) * 0.8, y(99)], [x - half(99) * 0.8, y(99)]])} />
      </g>
      <path className={done >= TOP_FLOOR ? 'fl-star is-lit' : 'fl-star'} d={poly([[x, top - crown + 1], [x + 4 * k, top - crown * 0.55], [x, top - crown * 0.1], [x - 4 * k, top - crown * 0.55]])} />
    </>
  );
});

/** The near half of a ring around a floor, like the ring in the 3D view. */
export function Ring({ t, floor, className }) {
  const r = t.half(Math.min(floor, 99)) + (floor === TOP_FLOOR ? 9 : 6) * t.k;
  const [x, y] = [t.middle(floor), t.y(floor - 0.5) - 1];
  return <path className={className} d={`M${x - r} ${y - 2}L${x - r * 0.7} ${y + 2.6}L${x} ${y + 4.4}L${x + r * 0.7} ${y + 2.6}L${x + r} ${y - 2}`} />;
}

/** Your colours, planted on the floor to clear next. */
export function Flag({ t, floor, top }) {
  const r = t.half(Math.min(floor, 99));
  const [x, y] = [t.middle(floor), t.y(floor - 1)];
  const pole = x - r - (floor === TOP_FLOOR ? 5 : 1.5) * t.k;
  const tip = t.y(floor) - 21;
  return (
    <g className="fl-flag">
      {!top && <path className="fl-storey" d={poly([[x - r - 2, t.y(floor)], [x + r + 2, t.y(floor)], [x + r + 2, y], [x - r - 2, y]])} />}
      <path className="fl-pole" d={`M${pole} ${y}V${tip}`} />
      <path className="fl-cloth" d={poly([[pole, tip], [pole - 14, tip + 5.5], [pole, tip + 11]])} />
      <path className="fl-fold" d={poly([[pole, tip + 11], [pole - 14, tip + 5.5], [pole, tip + 6.5]])} />
    </g>
  );
}

/** A light outside the wall for every floor that is being fought on. */
export function Climbers({ t, climbing }) {
  return Object.keys(climbing).map(Number).filter((f) => climbing[f] > 0).map((f) => {
    const [x, y] = [t.middle(f) + t.half(Math.min(f, 99)) + 5 * t.k, t.y(f - 0.5)];
    return <path key={f} className="fl-climber" d={poly([[x, y - 4.2], [x + 3.6, y], [x, y + 4.2], [x - 3.6, y]])} />;
  });
}
