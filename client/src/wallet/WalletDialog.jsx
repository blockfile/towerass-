import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { shortAddress } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import { Button, Dialog, toast } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx } from '../lib/format.js';
import { refreshMe, setMe } from '../lib/me.js';
import RobinhoodSteps, { NotRobinhood } from './RobinhoodSteps.jsx';
import { findWallets, prepare, prove, useWallets } from './flow.js';
import { isPhone, openInLinks } from './phone.js';

export const KINDS = {
  solana: { name: 'Solana', get: [['Phantom', 'https://phantom.com/download'], ['Solflare', 'https://www.solflare.com/download/']] },
  evm: { name: 'Ethereum', get: [['MetaMask', 'https://metamask.io/download'], ['Phantom', 'https://phantom.com/download']] },
};
/** The text to sign lasts 5 minutes, so it is fetched again while the player is still choosing. */
const RENEW_MS = 3 * 60_000;
const SILENT_MS = 8000;
/** Nobody reads a new list and chooses from it this fast, so such a click was meant for what was there before. */
const SPARE_MS = 300;
/** Time for the server to finish what it was sent just before the player left. */
const SETTLE_MS = 1000;

/** The picture a wallet brings along, or its first letter. */
export function WalletIcon({ wallet, className }) {
  const [broken, setBroken] = useState(false);
  if (wallet.icon && !broken) return <img src={wallet.icon} alt="" className={cx('shrink-0 object-contain', className)} onError={() => setBroken(true)} />;
  return <span className={cx('grid shrink-0 place-items-center bg-dusk-700 font-display text-2xl leading-none [clip-path:polygon(25%_0,75%_0,100%_25%,100%_75%,75%_100%,25%_100%,0_75%,0_25%)]', className)} aria-hidden="true">{[...wallet.name][0]}</span>;
}

const Row = ({ children, ...rest }) => (
  <li>
    <button type="button" className="slab slab-btn flex min-h-14 w-full items-center gap-4 px-4 py-2.5 text-left [--cut:10px]" {...rest}>{children}</button>
  </li>
);

const External = ({ href, className = 'inline-block py-2.5', children }) => (
  <a href={href} target="_blank" rel="noreferrer" className={cx('font-bold text-ember underline underline-offset-4', className)}>
    {children}<span className="sr-only"> (opens in a new tab)</span>
  </a>
);

/** What to do when the browser has no wallet of the kinds asked for. */
function Without({ kinds, purpose }) {
  const has = (list) => list.some((k) => kinds.includes(k));
  if (isPhone()) {
    return (
      <>
        <p className="text-bone-dim">A phone’s own browser cannot reach your wallet. Open the game inside the wallet app instead{purpose === 'link' ? ' and sign in there. The wallet then belongs to your account here as well.' : '. It brings you to this page.'}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {openInLinks(purpose === 'link' ? '/vault' : '/enter').filter((l) => has(l.kinds)).map((l) => (
            <a key={l.name} href={l.href} className="slab slab-btn grid min-h-12 place-items-center px-5 font-bold text-bone no-underline [--cut:10px]">Open in {l.name}</a>
          ))}
        </div>
      </>
    );
  }
  const sites = new Map(kinds.flatMap((k) => KINDS[k].get));
  return (
    <>
      <p className="text-bone-dim">No {kinds.length === 1 ? `${KINDS[kinds[0]].name} ` : ''}wallet was found in this browser. Add one as a browser extension from its own site, then reload this page.</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-1">
        {[...sites].map(([name, href]) => <External key={name} href={href}>{name}</External>)}
        <Button size="sm" className="ml-auto min-h-11" onClick={() => window.location.reload()}>Reload this page</Button>
      </div>
    </>
  );
}

/** The same in one line, for a browser that has wallets of the other kind only. */
function WithoutSolana({ purpose }) {
  const phone = isPhone();
  const [one, two] = phone
    ? openInLinks(purpose === 'link' ? '/vault' : '/enter').filter((l) => l.kinds.includes('solana')).map((l) => <a key={l.name} href={l.href} className="font-bold text-ember underline underline-offset-4">{l.name}</a>)
    : KINDS.solana.get.map(([name, href]) => <External key={name} href={href} className="">{name}</External>);
  return <p className="text-bone-dim">None found in this browser. {phone ? 'Open the game in' : 'Get'} {one} or {two}{phone ? ' to use one there.' : ', then reload this page.'}</p>;
}

function Choose({ wallets, kinds, purpose, onPick, onRobinhood }) {
  const solana = wallets.some((w) => w.kind === 'solana');
  useEffect(() => {
    if (!solana) return undefined;
    prepare(purpose);
    const again = setInterval(() => prepare(purpose), RENEW_MS);
    return () => clearInterval(again);
  }, [purpose, solana]);
  const rows = (kind) => (
    <ul className="grid gap-2">
      {wallets.filter((w) => w.kind === kind).map((w) => (
        <Row key={w.id} onClick={() => onPick(w)}>
          <WalletIcon wallet={w} className="size-9" />
          <span className="min-w-0 leading-tight font-bold break-words">{w.name}</span>
        </Row>
      ))}
      {kind === 'evm' && !wallets.some((w) => w.robinhood) && (
        <Row onClick={onRobinhood}>
          <WalletIcon wallet={{ name: 'Robinhood' }} className="size-9" />
          <span className="min-w-0 leading-tight">
            <span className="block font-bold">Robinhood Wallet</span>
            <span className="block text-sm text-bone-dim">On an iPhone. See how it works</span>
          </span>
        </Row>
      )}
    </ul>
  );
  return (
    <div className="grid gap-6">
      {wallets.length === 0 && <div><Without kinds={kinds} purpose={purpose} /></div>}
      {kinds.filter((k) => k === 'evm' || wallets.length > 0).map((kind) => (
        <section key={kind} aria-label={`${KINDS[kind].name} wallets`}>
          {kinds.length > 1 && <h3 className="mb-2.5 text-2xl">{KINDS[kind].name}</h3>}
          {kind === 'solana' && !solana ? <WithoutSolana purpose={purpose} /> : rows(kind)}
          {kind === 'evm' && <NotRobinhood className="mt-2 text-sm text-dusk-300" />}
        </section>
      ))}
    </div>
  );
}

function Waiting({ wallet, step }) {
  const [silent, setSilent] = useState(false);
  const asked = step?.waitingFor === 'wallet';
  useEffect(() => {
    setSilent(false);
    if (!asked) return undefined;
    const timer = setTimeout(() => setSilent(true), SILENT_MS);
    return () => clearTimeout(timer);
  }, [step, asked]);
  return (
    <div className="flex min-h-14 items-center gap-5">
      <WalletIcon wallet={wallet} className="size-14" />
      <div className="min-w-0 flex-1" role="status">
        <p className="text-lg break-words">{step?.text ?? `Asking ${wallet.name}.`}</p>
        {silent && <p className="mt-2 text-bone-dim">Nothing to see? {isPhone() ? 'The wallet’s window may be behind this one.' : 'Open the wallet from your browser’s toolbar. It may be waiting there.'}</p>}
      </div>
    </div>
  );
}

const TITLE = {
  robinhood: () => 'Connect Robinhood Wallet',
  waiting: (_, step) => (step?.waitingFor === 'wallet' ? 'Answer in your wallet' : 'One moment'),
  failed: (purpose) => (purpose === 'link' ? 'Not connected' : 'Not signed in'),
  unknown: () => 'This wallet is new here',
};
/** Trying the same wallet again cannot help with the first, and no wallet with the others. */
const NOT_THIS_ONE = ['wallet_taken', 'contract_wallet', 'cannot_sign'];
const NONE = ['wallets_off', 'bad_origin'];

/**
 * Choose a wallet and prove that it is yours. `purpose` is 'link' or 'login', `kinds` which wallets to offer, `start`
 * 'robinhood' to open at its explanation. The account is updated before `onDone(me, wallet)` is called.
 * For a login, `onAccount(address)` is called when the wallet is new and the player already has an account.
 */
export default function WalletDialog({ open, onClose, purpose, kinds = ['solana', 'evm'], start = 'choose', onDone, onAccount }) {
  const [view, setView] = useState(null);
  const leaving = useRef(null);
  const body = useRef(null);
  const shown = useRef(0);
  const now = view ?? { name: start };
  const wallets = useWallets().filter((w) => kinds.includes(w.kind));
  // The account is there from then on, also when the dialog was closed in the meantime.
  const join = useMutation({ mutationFn: () => api.post('/wallet/join'), onSuccess: ({ me }) => setMe(me) });

  useEffect(() => () => leaving.current?.abort(), []);
  // Leaving is the same however it was closed: by the player here, or by the page after Back.
  useEffect(() => {
    if (open) {
      findWallets(); // some come late
      return;
    }
    leaving.current?.abort();
    setView(null);
    join.reset();
  }, [open]);
  // The button that had the focus is gone when the content changes.
  useEffect(() => {
    shown.current = performance.now();
    if (view) body.current?.focus();
  }, [open, view?.name]);
  // And so is a link when the first wallet takes its place.
  const ids = wallets.map((w) => w.id).join();
  useEffect(() => {
    if (!open || document.activeElement !== document.body) return;
    body.current.tabIndex = -1;
    body.current.focus();
  }, [ids]);

  /** The second half of a double click or tap lands on whatever has just come up under it. Keys count as 0 clicks. */
  const dropSpare = (e) => {
    if (e.detail < 2 && !(e.detail === 1 && e.timeStamp - shown.current < SPARE_MS)) return;
    e.preventDefault();
    e.stopPropagation();
  };

  const done = (me, wallet) => {
    onClose();
    setMe(me);
    onDone?.(me, wallet);
  };

  const connect = async (wallet) => {
    const stop = new AbortController();
    leaving.current = stop;
    setView({ name: 'waiting', wallet });
    const { kind } = wallet;
    try {
      const answer = await prove({ kind, wallet, purpose, signal: stop.signal, onStep: (step) => setView({ name: 'waiting', wallet, step }) });
      if (answer.unknown) setView({ name: 'unknown', wallet, address: answer.address });
      else done(answer.me, wallet);
    } catch (err) {
      if (err.code === 'abandoned') {
        // A sign-in is called off with its request. What the server has connected by now stays connected.
        if (purpose !== 'link' || !err.unsure) return;
        await new Promise((r) => setTimeout(r, SETTLE_MS));
        const me = await refreshMe().catch(() => null);
        if (leaving.current === stop && me?.wallets.some((w) => w.kind === kind)) toast(`${wallet.name} was connected before you stopped. You can disconnect it in the Vault.`);
        return;
      }
      if (err.status === 401) {
        // Leads to the sign-in page. Closing the dialog first would draw this page once more, without an account.
        setMe(null);
        toast(err.message, 'bad');
        return;
      }
      if (err.code === 'has_wallet') {
        // Connected in another tab, for example.
        onClose();
        toast(err.message, 'bad');
        refreshMe().catch(() => {});
        return;
      }
      // The server may have done it although its answer got lost.
      const me = err.unsure ? await refreshMe().catch(() => null) : null;
      if (stop.signal.aborted) return;
      if (kind === 'solana') prepare(purpose); // for the next try
      if (err.unsure && (purpose === 'login' ? me : me?.wallets.some((w) => w.kind === kind))) done(me, wallet);
      else setView({ name: 'failed', wallet, err });
    }
  };
  const back = () => {
    leaving.current?.abort();
    setView({ name: 'choose' });
  };

  const title = TITLE[now.name]?.(purpose, now.step) ?? (kinds.length === 1 ? `Choose ${kinds[0] === 'evm' ? 'an' : 'a'} ${KINDS[kinds[0]].name} wallet` : 'Choose a wallet');
  const { wallet, err } = now;
  const retry = err && ![...NOT_THIS_ONE, ...NONE].includes(err.code);
  return (
    // The panel fits the screen and only its middle scrolls, unless the screen is so low that this would leave nothing.
    <Dialog open={open} onClose={onClose} title={title} className="flex w-[34rem] flex-col [@media(min-height:22rem)]:max-h-[90dvh]">
      <div className="contents" onClickCapture={dropSpare}>
        <div ref={body} tabIndex={view ? -1 : undefined} className="scroll-thin -mx-2 min-h-0 overflow-y-auto px-2 outline-none">
          {now.name === 'choose' && <Choose wallets={wallets} kinds={kinds} purpose={purpose} onPick={connect} onRobinhood={() => setView({ name: 'robinhood' })} />}
          {now.name === 'robinhood' && <RobinhoodSteps purpose={purpose} />}
          {now.name === 'waiting' && <Waiting wallet={wallet} step={now.step} />}
          {now.name === 'failed' && <p role="alert" className={cx('text-lg break-words', err.code !== 'refused' && 'text-[#ff9aa9]')}>{err.message}</p>}
          {now.name === 'unknown' && (
            <>
              <p className="text-lg">No account uses {shortAddress(now.address)} yet.</p>
              <p className="mt-2 text-bone-dim">If you have played before, your heroes are in your other account. Sign in there, then connect this wallet to it.</p>
              {join.isError && <p role="alert" className="mt-4 text-[#ff9aa9]">{join.error.message}</p>}
            </>
          )}
          {/* The space below the content, and over it a sign that there is more. */}
          <div className="pointer-events-none sticky bottom-0 h-6 bg-linear-to-t from-dusk-900 to-transparent" />
        </div>

        {(now.name === 'choose' || now.name === 'waiting') && (
          <p className="mb-6 flex gap-3 text-bone-dim">
            <Glyph id="lock" className="mt-0.5 size-5 shrink-0 text-verdigris" />
            <span>This is free and moves nothing. The Ascension will never ask for your recovery phrase.</span>
          </p>
        )}
        <div className={cx('flex flex-wrap items-center justify-end gap-3', wallet && now.name !== 'waiting' && 'max-sm:flex-col-reverse max-sm:items-stretch')}>
          {now.name === 'choose' && <Button onClick={onClose}>Close</Button>}
          {now.name === 'waiting' && <Button onClick={back}>Cancel</Button>}
          {now.name === 'robinhood' && (
            <>
              <NotRobinhood className="mr-auto text-sm text-dusk-300" />
              {start === 'robinhood' && !view ? <Button onClick={onClose}>Close</Button> : <Button onClick={back}>Back</Button>}
            </>
          )}
          {NONE.includes(err?.code) && <Button onClick={onClose}>Close</Button>}
          {now.name === 'failed' && !NONE.includes(err.code) && (
            <>
              <Button variant={retry ? 'quiet' : 'primary'} onClick={back}>Choose another wallet</Button>
              {retry && <Button variant="primary" onClick={() => connect(wallet)}>Try again</Button>}
            </>
          )}
          {now.name === 'unknown' && (
            <>
              <Button disabled={join.isPending} onClick={() => { onClose(); onAccount?.(now.address); }}>I already have an account</Button>
              {join.error?.status === 410 || join.error?.status === 409 ? (
                <Button variant="primary" onClick={() => { join.reset(); back(); }}>Choose a wallet again</Button>
              ) : (
                <Button variant="primary" busy={join.isPending} onClick={() => join.mutate(undefined, { onSuccess: ({ me }) => done(me, wallet) })}>Start a new account</Button>
              )}
            </>
          )}
        </div>
      </div>
    </Dialog>
  );
}
