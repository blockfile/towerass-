import { useEffect } from 'react';
import { MARKET } from '@ascension/shared';
import { useLocation } from 'react-router';
import { useFight } from '../../fight/store.js';
import { number } from '../../lib/format.js';
import { marketChanged } from '../../lib/market.js';
import { refreshMe, useMe } from '../../lib/me.js';
import { toast } from '../../lib/toast.js';
import { net } from '../../net/socket.js';
import canDraw from '../../town/canDraw.js';
import { useTown } from '../../town/store.js';
import { priceWords } from './parts.jsx';

/** Sales, and what came back unsold, that nobody has been told about yet. */
let waiting = [];
/** Long enough to read a sentence with a name and a price in it. */
const TIME = 9000;
/** Heroes who have heard what was sold while they were away. */
const greeted = new Set();

/** In the middle of a fight nothing may cover the view, and before the hero stands in town nobody would see it. */
function busy() {
  const { pathname } = window.location;
  if (pathname.startsWith('/fight/')) return useFight.getState().phase !== 'over';
  const { phase, arriving } = useTown.getState();
  return pathname === '/' || (pathname === '/town' && canDraw() && (phase !== 'live' || arriving));
}

const away = (n) => (n === 1 ? 'One thing was sold while you were away. Your stall on the market has the news.' : `${number(n)} things were sold while you were away. Your stall on the market has the list.`);
function unsold([one, ...more], mine) {
  if (more.length) return `${number(more.length + 1)} things came back from the market unsold.`;
  return `Nobody bought ${one.what} in ${MARKET.days} days. ${one.hero === mine ? 'You have' : `${one.hero} has`} it back.`;
}
function words([sale, ...more], mine) {
  if (more.length) return `${number(more.length + 1)} things were sold on the market. Your stall has the list.`;
  const { hero, what, buyer, got, currency } = sale;
  return hero === mine ? `Sold: ${what}, to ${buyer}. You got ${priceWords(got, currency)}.` : `${hero} sold ${what} to ${buyer} and got ${priceWords(got, currency)}.`;
}

function tell(mine) {
  if (!waiting.length || busy()) return;
  const [sold, back] = [waiting.filter((n) => n.t === 'sold'), waiting.filter((n) => n.t === 'returned')];
  // The stall itself shows what was sold.
  const { pathname, search } = window.location;
  const there = pathname === '/market' && new URLSearchParams(search).get('tab') === 'stall';
  if (sold.length && !there) toast(words(sold, mine), 'good', TIME);
  if (back.length) toast(unsold(back, mine), 'info', TIME);
  waiting = [];
  marketChanged('mine', 'list');
  refreshMe().catch(() => {});
}

/** Says it when something of the player's was sold or came back, wherever they are. */
export default function SaleNews() {
  const { pathname } = useLocation();
  const c = useMe().data?.character;
  const over = useFight((s) => s.phase === 'over');
  const here = useTown((s) => s.phase === 'live' && !s.arriving);
  const mine = c?.name;
  useEffect(() => {
    const hear = (news) => {
      waiting.push(news);
      tell(mine);
    };
    const off = ['sold', 'returned'].map((t) => net.on(t, hear));
    return () => off.forEach((stop) => stop());
  }, [mine]);
  useEffect(() => {
    if (!c || busy()) return;
    if (!greeted.has(c.id)) {
      greeted.add(c.id);
      if (c.unseenSales && !waiting.length) toast(away(c.unseenSales), 'good', TIME);
    }
    tell(mine);
  }, [c, mine, pathname, over, here]);
  return null;
}
