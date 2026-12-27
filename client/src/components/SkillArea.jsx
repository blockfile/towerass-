import { isActive, skillAt } from '@ascension/shared';
import { SKILL_COLOR } from './icons.jsx';

const SIZE = 120;
const EDGE = 5;

/**
 * The ground a skill covers, seen from above, in metres. The hero stands at 0, 0 and looks up the picture.
 *   [{ c: [x, y], r } | { arc, r } | { w, len }]: a circle, a slice in front of the hero, a strip in front of the hero
 */
function ground(s) {
  // A target's cast range is not an area of effect.
  const ally = Math.max(0, ...s.aid.map((a) => a.who === 'allies' ? a.r ?? 0 : 0));
  switch (s.kind) {
    case 'cone':
      return [{ arc: s.arc, r: s.r }];
    case 'line':
    case 'dash':
      return [{ w: s.w, len: s.range }];
    case 'leap':
      return [{ c: [0, -s.range], r: s.r }];
    case 'blink':
      return [{ c: [0, 0], r: s.range }];
    case 'shot':
      if (s.n > 3) return [{ arc: s.spread, r: s.range }];
      return [{ w: s.size * 2, len: s.range }, ...(s.blast ? [{ c: [0, -s.range], r: s.blast }] : [])];
    default:
      // Where it is laid is up to the player, so only its size counts.
      return s.r || ally ? [{ c: [0, 0], r: s.r || ally }] : [];
  }
}
const placed = new Set(['zone', 'field']);

function Shape({ g, ...rest }) {
  if (g.c) return <circle cx={g.c[0]} cy={g.c[1]} r={g.r} {...rest} />;
  if (g.w) return <rect x={-g.w / 2} y={-g.len} width={g.w} height={g.len} {...rest} />;
  if (g.arc > 6) return <circle r={g.r} {...rest} />;
  const [x, y] = [Math.sin(g.arc / 2) * g.r, -Math.cos(g.arc / 2) * g.r];
  return <path d={`M0 0L${-x} ${y}A${g.r} ${g.r} 0 ${g.arc > Math.PI ? 1 : 0} 1 ${x} ${y}z`} {...rest} />;
}
const box = (g) => {
  if (g.c) return [g.c[0] - g.r, g.c[1] - g.r, g.c[0] + g.r, g.c[1] + g.r];
  if (g.w) return [-g.w / 2, -g.len, g.w / 2, 0];
  const half = g.arc / 2;
  const x = half > Math.PI / 2 ? g.r : Math.sin(half) * g.r;
  return [-x, -g.r, x, Math.max(0, -Math.cos(half) * g.r)];
};

/** Whether there is anything to draw. */
export const hasArea = (id) => isActive(id) && ground(skillAt(id, 1)).length > 0;

/**
 * The area of a skill at `level`, what level `next` adds to it, and how far it goes at its highest. With `grow` the new
 * part grows once out of the old one.
 */
export default function SkillArea({ id, level, next, grow, className }) {
  const s = skillAt(id, level);
  const top = ground(skillAt(id, s.max));
  const [now, then] = [ground(s), next ? ground(skillAt(id, next)) : []];
  const all = [[-0.6, -0.6, 0.6, 0.6], ...top.map(box)];
  const [x0, y0, x1, y1] = [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...all.map((b) => b[i])));
  const scale = (SIZE - 2 * EDGE) / Math.max(x1 - x0, y1 - y0);
  const line = (n) => n / scale;
  const tint = SKILL_COLOR[id];
  const size = (g) => g.len ?? g.r;
  return (
    <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={className} aria-hidden="true">
      <g transform={`translate(${SIZE / 2 - ((x0 + x1) / 2) * scale} ${SIZE / 2 - ((y0 + y1) / 2) * scale}) scale(${scale})`}>
        {(next ?? level) < s.max && top.map((g, i) => <Shape key={i} g={g} fill="none" stroke="var(--color-dusk-300)" strokeWidth={line(1.3)} strokeDasharray={`${line(3)} ${line(4)}`} />)}
        <g key={next} className={grow ? 'area-grown' : undefined} style={grow ? { '--was': size(now[0]) / size(then[0]) } : undefined}>
          {then.map((g, i) => <Shape key={i} g={g} fill="var(--color-verdigris)" stroke="var(--color-verdigris)" strokeWidth={line(2.4)} />)}
        </g>
        {now.map((g, i) => <Shape key={i} g={g} fill={`color-mix(in oklab, ${tint} 48%, #241b3d)`} stroke={tint} strokeWidth={line(1.2)} />)}
        {placed.has(s.kind) ? (
          <path d="M-.7 0H.7M0-.7V.7" stroke="var(--color-bone)" strokeWidth={line(2)} />
        ) : (
          <circle r={Math.max(0.42, line(3.4))} fill="var(--color-bone)" stroke="var(--color-dusk-950)" strokeWidth={line(1.5)} />
        )}
      </g>
    </svg>
  );
}
