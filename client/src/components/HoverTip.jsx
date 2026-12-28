import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './hover-tip.css';

// Keyboard focus can stay on one slot while the pointer moves to another.
let closeActive;

/** The card lives outside layout and cannot intercept a press, drag or pointer exit. */
function Card({ anchor, id, close, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    closeActive?.();
    closeActive = close;
    const box = ref.current;
    const place = () => {
      const a = anchor.getBoundingClientRect();
      const { width, height } = box.getBoundingClientRect();
      const x = Math.min(window.innerWidth - width - 10, Math.max(10, a.left + (a.width - width) / 2));
      const y = a.top >= height + 18 ? a.top - height - 8 : Math.min(a.bottom + 8, window.innerHeight - height - 10);
      box.style.left = Math.round(x) + 'px';
      box.style.top = Math.max(10, Math.round(y)) + 'px';
    };
    const escape = (e) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      close();
    };
    const watch = new ResizeObserver(place);
    watch.observe(box);
    watch.observe(anchor);
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', close, true);
    window.addEventListener('blur', close);
    window.addEventListener('keydown', escape, true);
    return () => {
      if (closeActive === close) closeActive = undefined;
      watch.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('blur', close);
      window.removeEventListener('keydown', escape, true);
    };
  }, [anchor, close]);
  return createPortal(
    <div ref={ref} id={id} role="tooltip" className="inspect-tip">{children}</div>,
    anchor.closest('dialog[open]') ?? document.fullscreenElement ?? document.body,
  );
}

/** Uses the original DOM element, including its ref and any drag or touch handlers. */
export default function HoverTip({ as: Tag = 'span', tip, children, onPointerDown, showOnPress = false, ...props }) {
  const id = useId();
  const [anchor, setAnchor] = useState(null);
  const close = useCallback(() => setAnchor(null), []);
  return (
    <>
      <Tag {...props} aria-describedby={anchor && tip ? id : undefined}
        onPointerEnter={(e) => { if (tip && !e.buttons && e.pointerType !== 'touch') setAnchor(e.currentTarget); }}
        onPointerLeave={close}
        onPointerDown={(e) => {
          // Touch emits pointerleave on release. Only non-action targets opt in.
          if (showOnPress && tip) setAnchor(e.currentTarget);
          else close();
          onPointerDown?.(e);
        }}
        onFocus={(e) => { if (tip && e.currentTarget.matches(':focus-visible')) setAnchor(e.currentTarget); }}
        onBlur={close}
      >{children}</Tag>
      {anchor && tip && <Card anchor={anchor} id={id} close={close}>{tip}</Card>}
    </>
  );
}
