import { useEffect, useRef, useState } from 'react';
import { MARKET } from '@ascension/shared';
import { api } from '../../lib/api.js';
import { number } from '../../lib/format.js';
import { ago, timeLeft, useCancel, useStall } from '../../lib/market.js';
import { setMe } from '../../lib/me.js';
import { Button, Slab, toast } from '../ui.jsx';
import { SellDialog } from './SellForm.jsx';
import { Empty, GoodsTile, Price, goodsColor, goodsLine, goodsTitle } from './parts.jsx';

const Name = ({ goods }) => (
  <div className="min-w-0 flex-1">
    <h3 className="font-display text-xl leading-6" style={{ color: goodsColor(goods) }}>{goodsTitle(goods)}</h3>
    <p className="text-sm text-bone-dim">{goodsLine(goods)}</p>
  </div>
);

function Up({ l, onReprice, cancel }) {
  return (
    <Slab as="li" className="flex flex-wrap items-center gap-x-4 gap-y-3 p-3.5 pr-4">
      <GoodsTile goods={l} className="size-18" />
      <Name goods={l} />
      <div className="text-right max-sm:order-last max-sm:mr-auto max-sm:text-left">
        <p className="text-lg leading-6"><Price currency={l.currency} amount={l.price} /></p>
        <p className="text-sm text-dusk-300">{timeLeft(l.until)} left</p>
      </div>
      <div className="flex gap-2 max-sm:order-last">
        <Button size="sm" className="min-h-11" onClick={() => onReprice(l)}>Change price<span className="sr-only"> of {goodsTitle(l)}</span></Button>
        <Button size="sm" className="min-h-11" busy={cancel.isPending && cancel.variables.listingId === l.id} onClick={() => cancel.mutate({ listingId: l.id })}>Take back<span className="sr-only"> {goodsTitle(l)}</span></Button>
      </div>
    </Slab>
  );
}

function Sold({ s, fresh }) {
  return (
    <li className="flex items-center gap-4 border-b border-dusk-700 py-3 last:border-0">
      <GoodsTile goods={s} className="size-14" />
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-xl leading-6" style={{ color: goodsColor(s) }}>{goodsTitle(s)}</h3>
        <p className="text-sm text-bone-dim">{fresh && <strong className="text-ember">New. </strong>}{s.buyer} bought it {ago(s.at)}</p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-lg leading-6"><Price currency={s.currency} amount={s.got} /></p>
        <p className="text-sm text-dusk-300">{number(s.price)} less {number(s.fee)}</p>
      </div>
    </li>
  );
}

/** What nobody bought within the time. It is back already; this only says so. */
function Returned({ list }) {
  if (!list?.length) return null;
  return (
    <section aria-labelledby="back-title" className="mb-8">
      <h2 id="back-title" className="flex min-h-11 items-center text-3xl">Came back unsold</h2>
      <ul>
        {list.map((r) => (
          <li key={r.id} className="flex items-center gap-4 border-b border-dusk-700 py-3 last:border-0">
            <GoodsTile goods={r} className="size-14" />
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-xl leading-6" style={{ color: goodsColor(r) }}>{goodsTitle(r)}</h3>
              <p className="text-sm text-bone-dim">Nobody bought it in {MARKET.days} days. It came back {ago(r.at)}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

const Waiting = ({ n }) => <ul aria-hidden="true" className="grid gap-2.5">{Array.from({ length: n }, (_, i) => <li key={i} className="slab ware is-empty h-25!" />)}</ul>;

/** What this hero has up, and what came of it. */
export default function Stall({ onSell }) {
  const { data, error, refetch } = useStall();
  const [reprice, setReprice] = useState(null);
  const cancel = useCancel((l) => toast(l.item ? 'Back in your bag' : 'Back with your supplies', 'good'));
  /** What was new when it was shown stays marked for this visit. */
  const fresh = useRef(new Set());
  for (const s of data?.sales ?? []) if (!s.seen) fresh.current.add(s.id);
  /** The newest sale on the page, while there is one that has not been seen. */
  const unseen = data?.sales.some((s) => !s.seen) ? data.sales[0].id : null;
  useEffect(() => {
    if (unseen) api.post('/market/seen', { newest: unseen }).then(({ me }) => setMe(me), () => {});
  }, [unseen]);

  if (error && !data) return <Empty title="The market cannot be reached" action={<Button variant="primary" onClick={() => refetch()}>Try again</Button>}>{error.message}</Empty>;
  const news = data?.sales.filter((s) => fresh.current.has(s.id)) ?? [];
  const sum = (list) => Object.entries(list.reduce((o, s) => ({ ...o, [s.currency]: (o[s.currency] ?? 0) + s.got }), {})).map(([currency, amount]) => <Price key={currency} currency={currency} amount={amount} />);
  return (
    <div className="grid items-start gap-x-10 gap-y-10 max-lg:grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)]">
      {news.length > 0 && (
        <Slab className="flex flex-wrap items-center gap-x-5 gap-y-3 p-5 lg:col-span-2 [--edge:var(--color-verdigris)]">
          <ul className="flex -space-x-3">{news.slice(0, 5).map((s) => <li key={s.id}><GoodsTile goods={s} eager className="size-14" /></li>)}</ul>
          <p className="min-w-56 flex-1 text-lg" role="status">{news.length === 1 ? `${goodsTitle(news[0])} was sold.` : `${news.length} things were sold.`} You got {sum(news)}</p>
        </Slab>
      )}
      <section aria-labelledby="up-title" className="min-w-0">
        <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
          <h2 id="up-title" className="text-3xl">For sale <span className="ml-1 font-body text-sm text-bone-dim">{data && `${data.listings.length} of ${MARKET.listings}`}</span></h2>
          {data?.listings.length > 0 && <Button size="sm" className="min-h-11" onClick={onSell}>Sell something</Button>}
        </div>
        {!data ? <Waiting n={3} /> : data.listings.length ? (
          <ul className="grid gap-2.5">{data.listings.map((l) => <Up key={l.id} l={l} cancel={cancel} onReprice={setReprice} />)}</ul>
        ) : (
          <Empty title="Your stall is empty" action={<Button variant="primary" onClick={onSell}>Sell something</Button>}>Put up what you do not need. It stays for {MARKET.days} days, and you are paid the moment somebody buys it, wherever you are.</Empty>
        )}
      </section>
      <div className="min-w-0">
        <Returned list={data?.returned} />
        <section aria-labelledby="sold-title">
          <div className="mb-1 flex min-h-11 items-center justify-between gap-4">
            <h2 id="sold-title" className="text-3xl">Sold</h2>
            {data?.sales.length > 1 && <p className="text-sm text-bone-dim">Together you got {sum(data.sales)}</p>}
          </div>
          {!data ? <Waiting n={3} /> : data.sales.length ? <ul>{data.sales.map((s) => <Sold key={s.id} s={s} fresh={fresh.current.has(s.id)} />)}</ul> : <p className="py-6 text-bone-dim">Nothing yet. Every sale is written down here with what you got for it.</p>}
        </section>
      </div>
      <SellDialog goods={reprice} listing={reprice} onClose={() => setReprice(null)} />
    </div>
  );
}
