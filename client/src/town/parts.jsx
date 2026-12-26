import { useEffect, useRef } from 'react';
import { Slab } from '../components/ui.jsx';
import { cx } from '../lib/format.js';

/** A key to press, drawn as its cap. */
export const Key = ({ children }) => <kbd className="town-key">{children}</kbd>;

export const Close = ({ label, onClick }) => (
  <button type="button" aria-label={label} onClick={onClick} className="town-close">
    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
  </button>
);

/** A small panel at the edge of the town. `byKeys.current` says whether it was opened from the keyboard: then the focus moves in. */
export function Panel({ title, byKeys, onClose, closeLabel, className, children }) {
  const head = useRef(null);
  useEffect(() => {
    if (byKeys.current && !head.current.closest('section').contains(document.activeElement)) head.current.focus({ preventScroll: true });
  }, [byKeys]);
  return (
    <Slab as="section" glass aria-label={title} className={cx('town-panel', className)}>
      <header className="flex items-start justify-between gap-2 pl-4">
        <h2 ref={head} tabIndex={-1} className="min-w-0 pt-2.5 text-2xl leading-none outline-none">{title}</h2>
        <Close onClick={onClose} label={closeLabel} />
      </header>
      {children}
    </Slab>
  );
}
