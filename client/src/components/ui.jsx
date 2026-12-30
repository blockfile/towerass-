import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { cx, number } from '../lib/format.js';
import { dismiss, useToasts } from '../lib/toast.js';
import PanelLink from './PanelLink.jsx';
import { GoldIcon } from './icons.jsx';

export { toast } from '../lib/toast.js';

const VARIANT = { primary: 'btn-primary', party: 'btn-party', quiet: '', danger: 'btn-danger' };
const SIZE = { sm: 'min-h-10 px-4 text-sm', md: 'min-h-12 px-6', lg: 'min-h-14 px-8 text-lg' };

/** A single treatment for links and buttons. Keep the label mounted during pending actions. */
export function Button({ variant = 'quiet', size = 'md', busy = false, disabled, to, className, children, type = 'button', ...rest }) {
  const cls = cx('slab slab-btn slab-action inline-flex items-center justify-center text-center leading-tight no-underline select-none', VARIANT[variant], SIZE[size], 'action-' + size, className);
  const inner = <>
    <i aria-hidden="true" className="action-trim" />
    <span className="action-label inline-flex min-w-0 items-center justify-center gap-2">{children}</span>
  </>;
  if (to && !disabled && !busy) return <PanelLink to={to} className={cls} {...rest}>{inner}</PanelLink>;
  return (
    <button type={type} className={cls} disabled={disabled || busy} aria-busy={busy || undefined} {...rest}>
      {inner}
    </button>
  );
}

/** Chamfered panel. `glass` is see-through, for use over 3D scenes. */
export function Slab({ as: Tag = 'div', glass = false, className, children, ...rest }) {
  return <Tag className={cx('slab', glass ? 'slab-glass' : 'slab-panel', className)} {...rest}>{children}</Tag>;
}

const TONE = { hp: ['#c93f57', '#f0788b'], mana: ['#1f63d8', '#62acff'], rise: ['#2f9c89', '#6fdcc4'], exp: ['#c98a2c', '#f0c05a'], life: ['#2b8f7e', '#7fe0c8'], harm: ['#d02f4c', '#ff8d9b'] };

/** tone: life (a hero's health) | harm (an enemy's) | hp | mana | exp | rise (getting back up). `label` names it for screen readers; `showValue` prints the numbers on the bar. */
export function Bar({ value, max, shield = 0, tone = 'hp', label, showValue = false, className = 'h-3' }) {
  const share = Math.max(0, Math.min(1, value / (max || 1)));
  const guarded = Math.max(0, Math.min(1, shield / (max || 1)));
  const [deep, light] = TONE[tone];
  return (
    <div className={cx('bar', className)} style={{ '--filled': share * 100 + '%' }} role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.round(value)} aria-valuetext={`${number(value)} of ${number(max)}${shield ? `, shield ${number(shield)}` : ''}`}>
      <i style={{ transform: `scaleX(${share})`, background: `linear-gradient(${light}, ${deep} 65%)` }} />
      {shield > 0 && <i style={{ transform: `scaleX(${guarded})`, background: '#cbe3f6', height: '38%' }} />}
      {showValue && (
        <span className="absolute inset-0 flex items-center justify-center text-[0.8125rem] leading-none font-bold text-white [text-shadow:0_1px_2px_#000,0_0_3px_#000]" aria-hidden="true">
          {number(value)} / {number(max)}
        </span>
      )}
    </div>
  );
}

const compactGold = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export function Money({ amount, short = false, compact = false, className }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap', short ? 'text-blood' : 'text-gold', className)}>
      <GoldIcon className="size-[1.1em] shrink-0" />
      {compact && <span aria-hidden="true" title={number(amount)} className="font-bold lg:hidden">{compactGold.format(amount)}</span>}
      <span className={cx('self-baseline font-bold', compact && 'max-lg:sr-only')}>{number(amount)}</span>
      <span className="sr-only">Gold{short ? ', not enough' : ''}</span>
    </span>
  );
}

/** Modal built on <dialog>: focus is trapped, Escape and the backdrop close it, focus returns afterwards. A long text scrolls, the actions stay in sight. The second half of a double click that opened it does not close it. */
export function Dialog({ open, onClose, title, Heading = 'h2', children, actions, className }) {
  const ref = useRef(null);
  const body = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) {
      d.showModal();
      // On a touch screen the keyboard would jump up over what is to be read first.
      if (document.activeElement.matches('input, textarea') && window.matchMedia('(pointer: coarse)').matches) body.current.focus();
      // The focus goes to the first button, which may be at the very end: a long text still starts at its beginning.
      body.current.scrollTop = 0;
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="sheet" aria-label={title} onClose={e => e.target === ref.current && open && onClose?.()} onClick={(e) => e.target === ref.current && e.detail < 2 && ref.current.close()}>
      {open && (
        <Slab className={cx('flex max-h-[90dvh] max-w-full flex-col sm:max-w-[34rem]', className)}>
          <div ref={body} tabIndex={-1} className="scroll-thin min-h-0 overflow-y-auto overscroll-contain p-4 outline-none min-[24rem]:p-6 sm:p-8">
            {title && <Heading className="mb-4 text-3xl">{title}</Heading>}
            {children}
          </div>
          {actions && <div className="sheet-actions mx-px flex shrink-0 flex-wrap justify-end gap-2 p-4 sm:gap-3 sm:px-8 sm:py-5">{actions}</div>}
        </Slab>
      )}
    </dialog>
  );
}

/** Native select in a stone frame. `label` is always read out; `hideLabel` only hides it from view. */
export function Select({ label, hideLabel = false, className, children, ...rest }) {
  return (
    <label className={cx('block', className)}>
      <span className={hideLabel ? 'sr-only' : 'mb-1.5 block font-bold'}>{label}</span>
      <span className="slab slab-field block [--cut:8px] [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-950)]">
        <select className="h-11 w-full bg-transparent px-3 text-bone outline-none disabled:opacity-60" {...rest}>{children}</select>
      </span>
    </label>
  );
}

const TOAST = { info: 'var(--color-dusk-300)', good: 'var(--color-verdigris)', bad: 'var(--color-blood)' };
/** Short notes under the header, the newest first. A click puts one away; in a fight every click belongs to the fight. */
export function Toasts() {
  const list = useToasts((s) => s.list);
  const page = useLocation().pathname.split('/')[1];
  const inFight = page === 'fight';
  const ref = useRef(null);
  useEffect(() => {
    // Showing it again lifts it above any dialog opened since.
    if (ref.current.matches(':popover-open')) ref.current.hidePopover();
    ref.current.showPopover();
  }, [list.length]);
  return (
    <div ref={ref} popover="manual" className={`toasts notes at-${page} pointer-events-none fixed inset-x-0 bottom-auto m-0 flex w-full flex-col-reverse items-center gap-2 overflow-visible border-0 bg-transparent px-4 py-0 text-bone`} role="status" aria-live="polite">
      {list.map((t) => (
        <button key={t.id} type="button" onClick={() => dismiss(t.id)} data-tone={t.tone} style={{ '--edge': TOAST[t.tone], '--face': 'var(--color-dusk-800)' }} className={cx('slab max-w-md animate-[note_0.22s] px-5 py-2.5 text-left [--cut:9px]', !inFight && 'pointer-events-auto')}>
          {t.message}
          <span className="sr-only"> Dismiss</span>
        </button>
      ))}
    </div>
  );
}

export function Loading({ label = 'Loading' }) {
  return (
    <div className="flex min-h-[50dvh] items-center justify-center" role="status">
      <p className="animate-[busy-pulse_1.4s_infinite] font-display text-3xl text-dusk-300">{label}</p>
    </div>
  );
}

export function Problem({ error, retry }) {
  return (
    <div className="mx-auto flex min-h-[50dvh] max-w-md flex-col items-center justify-center gap-5 px-6 text-center" role="alert">
      <h2 className="text-4xl">The way is blocked</h2>
      <p className="text-bone-dim">{error?.message ?? 'This page could not be loaded.'}</p>
      {retry && <Button variant="primary" onClick={retry}>Try again</Button>}
    </div>
  );
}
