import { useRef } from 'react';
import { CARD_DEFS, SLOTS, cardText } from '@ascension/shared';
import { cx } from '../lib/format.js';
import { useNear } from '../lib/hooks.js';
import useFace from '../lib/useFace.js';
import { Glyph } from './icons.jsx';
import './cards.css';

/** Share the same cached portraits as the tower. Offscreen market rows can wait. */
export default function CardArt({ id, size = 64, className }) {
  const ref = useRef(null);
  const near = useNear(ref, '100px');
  const face = useFace(near ? id : null);
  const boss = CARD_DEFS[id]?.rank === 'Boss';
  return (
    <span ref={ref} className={cx('monster-art', boss && 'is-boss', className)} style={{ width: size }} aria-hidden="true">
      {face ? <img alt="" src={face} /> : <Glyph id={boss ? 'crown' : 'int'} className="size-2/5" />}
    </span>
  );
}

export function CardInfo({ id, copies = 1, className }) {
  const card = CARD_DEFS[id];
  return (
    <div className={cx('flex min-w-0 items-center gap-3 text-left leading-tight', className)}>
      <CardArt id={id} size={56} />
      <div className="min-w-0">
        <strong className="text-gold">{card.name}{copies > 1 && ' ×' + copies}</strong>
        <small className="block text-bone-dim">{card.rank} · {SLOTS[card.slot].name} · Floor {card.floor}</small>
        <p className="mt-1 text-sm">{cardText(id, copies)}</p>
      </div>
    </div>
  );
}
