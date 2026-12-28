import { useState } from 'react';
import { CARD_DEFS, SLOTS, cardCapacity, cardRemovalCost } from '@ascension/shared';
import { insertBlock, looseCards } from '../lib/album.js';
import { number } from '../lib/format.js';
import { useChange } from '../lib/me.js';
import CardArt, { CardInfo } from './CardArt.jsx';
import { SocketUpgrade } from './ForgeActions.jsx';
import { fullName } from './ItemCard.jsx';
import { Glyph } from './icons.jsx';
import { Button, Dialog, Select, toast } from './ui.jsx';

const costText = cost => number(cost.gold) + ' gold and ' + cost.core + ' Guardian core' + (cost.core === 1 ? '' : 's');

/** The album passes its highlighted card. At the forge the player picks one from their bag. */
export default function CardSockets({ c, item, card: highlighted, onInspect }) {
  const [selected, setSelected] = useState('');
  const [inspecting, setInspecting] = useState(null);
  const ids = item.cards ?? [];
  const capacity = cardCapacity(item);
  const picking = !highlighted && ids.length < capacity;
  const choices = picking ? looseCards(c, item) : [];
  const card = highlighted ?? choices.find(o => o.id === selected);
  const [removal, setRemoval] = useState(null);
  const insert = useChange('/cards/insert', {
    onDone: () => {
      setSelected('');
      toast('Card inserted', 'good');
    },
  });
  const remove = useChange('/cards/remove', {
    onDone: () => {
      setRemoval(null);
      toast('Card returned to your album', 'good');
    },
    onFail: () => setRemoval(null),
  });
  const block = card && insertBlock(card, item);
  const cost = cardRemovalCost(item);
  const enough = c.gold >= cost.gold && (c.materials.core ?? 0) >= cost.core;
  const busy = insert.isPending || remove.isPending;
  const copies = card ? ids.filter(id => id === card.id).length : 0;
  return (
    <>
      <div className="album-sockets" aria-label="Card sockets">
        {Array.from({ length: capacity }, (_, index) => {
          const id = ids[index];
          return id ? (
            <div key={index}>
              <button type="button" onClick={() => (onInspect ?? setInspecting)(id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <CardArt id={id} size={30} />
                <span>{CARD_DEFS[id].name}</span>
              </button>
              <button type="button" className="album-remove" disabled={busy} aria-label={'Remove ' + CARD_DEFS[id].name + ' from socket ' + (index + 1)}
                onClick={() => setRemoval({ itemId: item.id, index, cardId: id, from: ids.length })}>Remove</button>
            </div>
          ) : <div key={index} className="is-empty"><Glyph id="int" className="size-4" />Empty socket {index + 1}</div>;
        })}
      </div>
      {highlighted && <SocketUpgrade item={item} c={c} busy={busy} variant="quiet" />}
      {picking && (choices.length ? (
        <Select label="Choose a card" value={card?.id ?? ''} disabled={busy} onChange={e => setSelected(e.target.value)}>
          <option value="">Select for socket {ids.length + 1}</option>
          {choices.map(o => <option key={o.id} value={o.id}>{o.name} ×{o.loose}</option>)}
        </Select>
      ) : <p className="text-sm text-bone-dim">No loose {SLOTS[item.slot].name.toLowerCase()} cards. Find one in the Tower or buy one at the market.</p>)}
      {card && <div className="album-action">
        {picking && !block && <>
          {copies > 0 && <strong className="text-verdigris">Combined effect after insertion</strong>}
          <CardInfo id={card.id} copies={copies + 1} />
        </>}
        <p>{block || 'Free to insert. Removal costs ' + costText(cost) + '.'}</p>
        <Button variant="primary" size="sm" disabled={!!block || busy} busy={insert.isPending}
          onClick={() => insert.mutate({ itemId: item.id, cardId: card.id, from: ids.length })}>
          {copies === 1 && capacity > 1 ? 'Insert second copy' : 'Insert card'}
        </Button>
      </div>}
      {inspecting && <Dialog open title="Socketed card" onClose={() => setInspecting(null)}
        actions={<Button size="sm" onClick={() => setInspecting(null)}>Close</Button>}>
        <CardInfo id={inspecting} />
      </Dialog>}
      <Dialog open={!!removal} onClose={() => setRemoval(null)} title="Remove this card?" className="w-[94vw]"
        actions={<><Button size="sm" disabled={busy} onClick={() => setRemoval(null)}>Keep</Button>
          <Button size="sm" variant="primary" busy={remove.isPending} disabled={!enough || busy} onClick={() => remove.mutate(removal)}>Confirm removal</Button></>}>
        {removal && <CardInfo id={removal.cardId} />}
        <p className="mt-4">One copy will leave <strong>{fullName(item)}</strong> and return to your album.</p>
        <p className="mt-3 font-bold text-gold">Cost · {costText(cost)}</p>
        <p className="text-bone-dim">You have {costText({ gold: c.gold, core: c.materials.core ?? 0 })}.</p>
        {!enough && <p className="mt-2 text-[#ffb99b]">You need more {c.gold < cost.gold ? 'gold' : 'Guardian cores'} to remove this card.</p>}
      </Dialog>
    </>
  );
}
