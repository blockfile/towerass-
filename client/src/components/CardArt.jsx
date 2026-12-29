import { useRef } from 'react';
import { CARD_DEFS, SLOTS, cardText, itemName } from '@ascension/shared';
import { cx } from '../lib/format.js';
import { useNear } from '../lib/hooks.js';
import useFace from '../lib/useFace.js';
import { Glyph } from './icons.jsx';
import { Button, Dialog } from './ui.jsx';
import './cards.css';

/** Share the same cached portraits as the tower. Offscreen market rows can wait. */
export default function CardArt({ id, size = 64, className }) {
  const ref = useRef(null);
  const near = useNear(ref, '100px');
  const card = CARD_DEFS[id];
  const face = useFace(near ? (card?.base ?? id) : null);
  const boss = card?.rank === 'Boss';
  return (
    <span ref={ref} className={cx('monster-art', boss && 'is-boss', card?.rank === 'Variant' && 'is-variant', className)} style={{ width: size }} aria-hidden="true">
      {face ? <img alt="" src={face} /> : <Glyph id={boss ? 'crown' : 'int'} className="size-2/5" />}
    </span>
  );
}

/** A card already fitted to this item. Count copies on this item only. */
export function SocketedCard({ id, item, onClose }) {
  const card = CARD_DEFS[id];
  const copies = item.cards.filter(other => other === id).length;
  return (
    <Dialog open title="Socketed card" onClose={onClose} className="w-[92vw] sm:max-w-sm!"
      actions={<Button size="sm" onClick={onClose}>Close</Button>}>
      <div className="mounted-detail">
        <CardArt id={id} size={128} />
        <div>
          <small>{card.rank} · Floor {card.floor}{card.floor >= 81 && ' · Endgame'}</small>
          <h3>{card.name}</h3>
          <p>{card.room}</p>
        </div>
        <div>
          <small>{itemName(item)} · {copies === 1 ? '1 copy' : copies + ' copies combined'}</small>
          <strong>{cardText(id, copies)}</strong>
        </div>
      </div>
    </Dialog>
  );
}

export function CardInfo({ id, copies = 1, className }) {
  const card = CARD_DEFS[id];
  return (
    <div className={cx('flex min-w-0 items-center gap-3 text-left leading-tight', className)}>
      <CardArt id={id} size={56} />
      <div className="min-w-0">
        <strong className="text-gold">{card.name}{copies > 1 && ' ×' + copies}</strong>
        <small className="block text-bone-dim">{card.rank} · {SLOTS[card.slot].name} · Floor {card.floor}{card.floor >= 81 && <strong className="text-gold"> · Endgame</strong>}</small>
        <p className="mt-1 text-sm">{cardText(id, copies)}</p>
      </div>
    </div>
  );
}
