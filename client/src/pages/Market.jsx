import { useLayoutEffect, useRef } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import Buy from '../components/market/Buy.jsx';
import Sell from '../components/market/Sell.jsx';
import Stall from '../components/market/Stall.jsx';
import '../components/market/market.css';
import { cx } from '../lib/format.js';
import { useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';

const TABS = [['buy', 'Buy'], ['sell', 'Sell'], ['stall', 'Your stall']];

export default function Market() {
  useTitle('Market');
  const c = useMe().data.character;
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([id]) => id === params.get('tab')) ? params.get('tab') : 'buy';
  const refs = useRef({});
  // One gets here from the foot of the bag, too.
  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);
  const open = (id) => setParams((old) => {
    const next = new URLSearchParams(old);
    id === 'buy' ? next.delete('tab') : next.set('tab', id);
    return next;
  }, { replace: true });
  const step = (e) => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    const [id] = TABS[(TABS.findIndex(([t]) => t === tab) + d + TABS.length) % TABS.length];
    open(id);
    refs.current[id].focus();
  };
  return (
    <div className="mx-auto w-full max-w-[1500px] px-4 pt-5 pb-28 max-sm:pt-2 lg:px-6">
      <h1 className="sr-only">Market</h1>
      <div role="tablist" aria-label="Market" className="mb-5 flex gap-6 border-b border-dusk-700 max-sm:mb-3 sm:gap-8" onKeyDown={step}>
        {TABS.map(([id, name]) => (
          <button key={id} ref={(el) => { refs.current[id] = el; }} type="button" role="tab" id={`tab-${id}`} aria-controls="tab-panel" aria-selected={id === tab} tabIndex={id === tab ? 0 : -1} onClick={() => open(id)} className={cx('-mb-px flex min-h-11 min-w-11 items-end gap-2.5 border-b-3 pb-3 max-sm:pb-2', id === tab ? 'border-ember' : 'border-transparent text-dusk-300 hover:text-bone')}>
            <span className="font-display text-3xl leading-none">{name}</span>
            {id === 'stall' && c.unseenSales > 0 && <span className="text-sm font-bold text-ember">{c.unseenSales} sold</span>}
          </button>
        ))}
      </div>
      <div key={c.id} role="tabpanel" id="tab-panel" aria-labelledby={`tab-${tab}`}>
        {tab === 'buy' ? <Buy onSell={() => open('sell')} /> : tab === 'sell' ? <Sell first={state?.itemId} onBuy={() => open('buy')} /> : <Stall onSell={() => open('sell')} />}
      </div>
    </div>
  );
}
