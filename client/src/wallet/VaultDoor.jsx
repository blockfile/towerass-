import { cx } from '../lib/format.js';
import './vault.css';

/**
 * The great door of the Vault, as on the building in town: two leaves, each with the seal of one kind of wallet. A leaf
 * is dark until a wallet is set into its seal. Then its half of the ring lights up and its bolts slide into the stone.
 */
const C = 200;
const at = (r, deg, dx = 0) => `${(C + dx + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(C - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;
const wedge = (r0, r1, a, b, dx) => `M${at(r0, a, dx)}L${at(r1, a, dx)} ${at(r1, b, dx)} ${at(r0, b, dx)}z`;
/** 0 in the shade, 1 towards the light, which falls from the upper left. */
const lit = (deg) => (1 + Math.cos(((deg + 38) * Math.PI) / 180)) / 2;
const steps = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
const eight = (x, y, r) => {
  const k = r * 0.414;
  return `M${x - k} ${y - r}h${2 * k}L${x + r} ${y - k}v${2 * k}L${x + k} ${y + r}h${-2 * k}L${x - r} ${y + k}v${-2 * k}z`;
};

const STONES = steps(20, (i) => ({ d: wedge(171, 197, i * 18 + 0.7, i * 18 + 17.3), light: lit(i * 18 + 9) }));

/** Emblems on a 24 grid: [path, facet]. Our own signs for the two kinds, not anybody's logo. */
const EMBLEM = {
  solana: [
    ...steps(8, (i) => ['M12 .6l2 4.6h-4z', '', i * 45]),
    ...steps(8, (i) => ['M12 .6v4.6h-2z', 'l', i * 45]),
    ['M9.7 6.5h4.6l3.2 3.2v4.6l-3.2 3.2H9.7l-3.2-3.2V9.7z', ''], ['M9.7 6.5H12v11H9.7l-3.2-3.2V9.7z', 'l'], ['M12 9l3 3-3 3-3-3z', 'd'],
  ],
  evm: [
    ['M12 .8l6.4 6.4v9.6L12 23.2l-6.4-6.4V7.2z', ''], ['M12 .8v22.4l-6.4-6.4V7.2z', 'l'],
    ['M12 6.2l3.2 3v5.6l-3.2 3-3.2-3V9.2z', 'd'], ['M12 6.2v11.6l-3.2-3V9.2z', 'l'],
  ],
};
export function Emblem({ kind, className }) {
  return (
    <svg viewBox="0 0 24 24" className={cx('vault-emblem', className)} aria-hidden="true">
      {EMBLEM[kind].map(([d, facet, turn], i) => <path key={i} d={d} className={facet} transform={turn ? `rotate(${turn} 12 12)` : undefined} />)}
    </svg>
  );
}

function Leaf({ kind, side, set, onPick }) {
  const x = C + side * 69;
  const from = side < 0 ? 180 : 0;
  const dx = side * 3;
  const half = (r) => `M${steps(7, (i) => at(r, from + i * 30, dx)).join('L')}z`;
  return (
    <g className={cx('vault-leaf', set && 'is-set', onPick && 'is-open')} onClick={onPick}>
      <path className="vault-track" d={`M${at(160, from + 2)}A160 160 0 0 1 ${at(160, from + 178)}`} />
      <path className="vault-ring" pathLength="1" d={`M${at(160, from + 2)}A160 160 0 0 1 ${at(160, from + 178)}`} />
      <path className="vault-edge" d={half(154)} />
      {steps(6, (i) => (
        <path key={i} className="vault-band" d={wedge(125, 151, from + i * 30 + 0.4, from + i * 30 + 29.6, dx)} style={{ '--light': lit(from + i * 30 + 15) }} />
      ))}
      <path className="vault-face" d={half(121)} />
      <path className="vault-shine" d={`M${at(121, from, dx)}L${steps(4, (i) => at(121, from + (side < 0 ? 180 - i * 30 : i * 30), dx)).join('L')}L${C + dx} ${C}z`} />
      {steps(6, (i) => <path key={i} className="vault-rivet" d={eight(...at(136.5, from + i * 30 + 15, dx).split(' ').map(Number), 4.2)} />)}
      {[-1, 1].map((up) => (
        <g key={up} className="vault-bolt" style={{ '--slide': `${up * 17}px` }}>
          <path className="vault-metal" d={`M${x - 9} ${C + up * 50}h18v${up * 60}l-4 ${up * 5}h-10l-4 ${-up * 5}z`} />
          <path className="l" d={`M${x - 9} ${C + up * 50}h7v${up * 65}h-3l-4 ${-up * 5}z`} />
        </g>
      ))}
      {[-1, 1].map((up) => <path key={up} className="vault-clasp" d={`M${x - 17} ${C + up * 80 - 7}h34v14h-34z`} />)}
      <path className="vault-rim" d={eight(x, C, 60)} />
      <path className="vault-socket" d={eight(x, C, 52)} />
      <g className="vault-seal" style={{ transformOrigin: `${x}px ${C}px` }}>
        <svg x={x - 36} y={C - 36} width="72" height="72" viewBox="0 0 24 24" className="vault-emblem">
          {EMBLEM[kind].map(([d, facet, turn], i) => <path key={i} d={d} className={facet} transform={turn ? `rotate(${turn} 12 12)` : undefined} />)}
        </svg>
      </g>
    </g>
  );
}

/** `set` says which kinds have a wallet. `onPick(kind)` is a shortcut for the mouse: every page has buttons for it too. */
export default function VaultDoor({ set, onPick }) {
  const leaf = (kind, side) => <Leaf kind={kind} side={side} set={set[kind]} onPick={onPick && !set[kind] ? () => onPick(kind) : undefined} />;
  return (
    <svg viewBox="0 0 400 400" className="vault-door" aria-hidden="true">
      {STONES.map(({ d, light }) => <path key={d} d={d} className="vault-stone" style={{ '--light': light }} />)}
      <circle cx={C} cy={C} r="171" className="vault-pit" />
      {leaf('solana', -1)}
      {leaf('evm', 1)}
      <path d={`M${C} 49v302`} className={cx('vault-seam', set.solana && set.evm && 'is-set')} />
    </svg>
  );
}
