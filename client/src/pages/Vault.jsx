import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { TOWNSFOLK, WALLET_KINDS, explorerUrl, shortAddress } from '@ascension/shared';
import { Field } from '../components/Field.jsx';
import { Glyph } from '../components/icons.jsx';
import { Button, Dialog, toast } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx, listOf } from '../lib/format.js';
import { useReducedMotion, useTitle } from '../lib/hooks.js';
import { setMe, useChange, useMe } from '../lib/me.js';
import { NotRobinhood } from '../wallet/RobinhoodSteps.jsx';
import VaultDoor, { Emblem } from '../wallet/VaultDoor.jsx';
import WalletDialog, { KINDS } from '../wallet/WalletDialog.jsx';
import { copy } from '../wallet/copy.js';
import { useWalletOptions } from '../wallet/options.js';

const MAREN = TOWNSFOLK.find((t) => t.id === 'keeper');
const nameOf = (wallet) => wallet.name ?? `${KINDS[wallet.kind].name} wallet`;
const SIDE = {
  solana: { title: 'Solana', others: 'Phantom, Solflare, Backpack and others.', connect: 'Connect Solana wallet', explorers: [['Solana Explorer', (address) => explorerUrl('solana', address)]], place: 'lg:col-start-1 lg:items-end lg:text-right' },
  // The address is the same on every network of this type, and nobody has to tell which of them they use.
  evm: { title: 'Ethereum and Robinhood', others: 'MetaMask, Phantom, Robinhood Wallet and others.', connect: 'Connect Ethereum wallet', explorers: [['Etherscan', (address) => `https://etherscan.io/address/${address}`], ['Robinhood Chain explorer', (address) => explorerUrl('evm', address)]], place: 'lg:col-start-3' },
};

/** One leaf of the door in words: the wallet set into it, or how to set one. `fresh`: it was connected just now. */
function Side({ kind, wallet, fresh, on, main, onConnect, onRobinhood, onDisconnect }) {
  const { title, others, connect, explorers, place } = SIDE[kind];
  return (
    <section aria-labelledby={`side-${kind}`} className={cx('vault-choice flex min-w-0 flex-col items-start lg:row-start-1', place)}>
      <h2 id={`side-${kind}`} tabIndex={-1} className="flex items-center gap-3 text-3xl outline-none">
        <Emblem kind={kind} className={cx('size-9 lg:hidden', wallet ? 'text-gold' : 'text-dusk-500')} />
        {title}
      </h2>
      {/* Always there, so that a change in it is read out. */}
      <div role="status" className="max-w-full">
        {wallet && <p className="mt-3 text-lg font-bold break-words text-verdigris">{nameOf(wallet)} is connected</p>}
        {fresh && <p>You can now sign in with it.</p>}
      </div>
      {wallet ? (
        <>
          <p className="mt-1 max-w-80 leading-snug text-balance break-all text-bone-dim select-all">{wallet.address}</p>
          <div className="mt-4 flex flex-wrap gap-3 lg:justify-[inherit]">
            <Button size="sm" className="min-h-11" onClick={() => copy(wallet.address, 'Address')}>Copy address</Button>
            {on && <Button size="sm" className="min-h-11" onClick={onDisconnect}>Disconnect</Button>}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-5 lg:justify-[inherit]">
            {explorers.map(([name, url]) => (
              <a key={name} href={url(wallet.address)} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-bone-dim underline underline-offset-4 hover:text-bone">
                View on {name}<span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </div>
        </>
      ) : (
        <>
          <p className="mt-3 max-w-72 text-bone-dim">{others}</p>
          {on && <Button variant={main ? 'primary' : 'quiet'} className="mt-5" onClick={onConnect}>{connect}</Button>}
          {on && kind === 'evm' && (
            <button type="button" className="mt-1 min-h-11 text-left text-bone-dim underline underline-offset-4 hover:text-bone" onClick={onRobinhood}>How to connect Robinhood Wallet</button>
          )}
        </>
      )}
      {kind === 'evm' && <NotRobinhood className="mt-1 text-sm text-dusk-300" />}
    </section>
  );
}

function Disconnect({ wallet, me, onClose, onAddEmail, onDone }) {
  const change = useChange('/wallet/unlink', { onDone });
  const stuck = wallet && !me.hasPassword && me.wallets.every((w) => w.kind === wallet.kind);
  const left = wallet && [me.hasPassword && 'your email and password', ...me.wallets.filter((w) => w.kind !== wallet.kind).map(nameOf)].filter(Boolean);
  if (stuck) {
    return (
      <Dialog open onClose={onClose} title="This wallet is your only way in" actions={<><Button className="max-sm:order-1 max-sm:w-full" onClick={onClose}>Close</Button><Button variant="primary" className="max-sm:w-full" onClick={onAddEmail}>Add an email and password</Button></>}>
        <p className="text-bone-dim">Without it nobody could sign in to your account, not even you. Add an email and password first. Then you can disconnect {nameOf(wallet)}.</p>
      </Dialog>
    );
  }
  return (
    <Dialog
      open={!!wallet}
      onClose={onClose}
      title={wallet && `Disconnect ${nameOf(wallet)}?`}
      actions={<><Button onClick={onClose}>Keep it</Button><Button variant="danger" busy={change.isPending} onClick={() => change.mutate({ kind: wallet.kind })}>Disconnect</Button></>}
    >
      {wallet && (
        <>
          <p>After this you can no longer sign in with {shortAddress(wallet.address)}. You will still have {listOf(left)}.</p>
          <p className="mt-2 text-bone-dim">Your heroes and everything they own stay as they are. Browsers that are signed in now stay signed in.</p>
        </>
      )}
    </Dialog>
  );
}

function AddEmail({ onDone }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const add = useMutation({
    mutationFn: () => api.post('/auth/email', { email, password }),
    onSuccess: ({ me }) => {
      setMe(me);
      onDone();
    },
    onError: (e) => e.status === 401 && setMe(null),
  });
  const err = add.error;
  const field = err?.data?.field ?? (err?.code === 'email_taken' ? 'email' : null);
  return (
    <form
      className="mt-5 grid max-w-md gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <Field id="vault-email" label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={field === 'email' ? err.message : undefined} />
      <Field id="vault-password" label="Password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} hint="At least 8 characters." error={field === 'password' ? err.message : undefined} />
      {err && <p role="alert" className={field ? 'sr-only' : 'text-[#ff9aa9]'}>{err.message}</p>}
      <Button type="submit" variant="primary" className="justify-self-start" busy={add.isPending}>Add email and password</Button>
    </form>
  );
}

export default function Vault() {
  useTitle('The Vault');
  const { data: me } = useMe();
  const { on, origin } = useWalletOptions();
  const [asking, setAsking] = useState(null);
  const [parting, setParting] = useState(null);
  const [next, setNext] = useState(null);
  const door = useRef(null);
  const calm = useReducedMotion();
  const mine = Object.fromEntries(me.wallets.map((w) => [w.kind, w]));
  const kinds = Object.keys(mine).join();
  const [known] = useState(() => me.wallets.map((w) => w.address));
  const before = useRef(kinds);

  // A wallet can come or go after its dialog has closed, or from another tab, and take the focused button with it.
  useEffect(() => {
    const changed = WALLET_KINDS.find((kind) => before.current.includes(kind) !== kinds.includes(kind));
    before.current = kinds;
    if (changed && document.activeElement === document.body) document.getElementById(`side-${changed}`).focus({ preventScroll: true });
  }, [kinds]);

  // Where the focus goes once a dialog has closed: the button that opened it may be gone.
  useEffect(() => {
    if (!next) return;
    document.getElementById(next.focus).focus({ preventScroll: !!next.turned });
    if (next.turned) door.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [next, calm]);

  return (
    <div className="vault-room mx-auto w-full max-w-[1500px] px-4 pt-5 pb-14 sm:pt-8 lg:px-6">
      <h1 className="text-5xl">The Vault</h1>
      <p className="mt-3 text-lg text-bone-dim">
        “{MAREN.lines[0]}” <span className="text-base whitespace-nowrap text-dusk-300">{MAREN.name}, {MAREN.role}</span>
      </p>
      {!on && (
        <p className="mt-6 max-w-2xl border-l-3 border-gold pl-4">
          Wallets do not work at this address.{' '}
          {origin ? <>Open the game at <a href={`${origin}/vault`} className="font-bold wrap-anywhere text-ember underline underline-offset-4">{origin}</a> to connect one.</> : 'Signing in with email and password works as always.'}
        </p>
      )}

      <div className="vault-choices mt-4 grid items-center gap-x-10 gap-y-9 lg:grid-cols-[1fr_minmax(0,29rem)_1fr]">
        <div ref={door} className="mx-auto w-full max-w-[clamp(8rem,100dvh-32rem,21rem)] scroll-mt-20 scroll-mb-20 lg:col-start-2 lg:row-start-1 lg:max-w-none">
          <VaultDoor set={{ solana: !!mine.solana, evm: !!mine.evm }} onPick={on ? (kind) => setAsking({ kind }) : undefined} />
        </div>
        {WALLET_KINDS.map((kind) => (
          <Side
            key={kind}
            kind={kind}
            wallet={mine[kind]}
            fresh={!!mine[kind] && !known.includes(mine[kind].address)}
            on={on}
            main={me.wallets.length === 0}
            onConnect={() => setAsking({ kind })}
            onRobinhood={() => setAsking({ kind, start: 'robinhood' })}
            onDisconnect={() => setParting(mine[kind])}
          />
        ))}
      </div>

      <p className="mt-9 flex items-start justify-center gap-3 text-lg lg:mt-4">
        <Glyph id="lock" className="mt-0.5 size-6 shrink-0 text-verdigris" />
        The Ascension will never ask for your recovery phrase.
      </p>

      <div className="vault-info mt-14 grid gap-x-16 gap-y-12 lg:grid-cols-2">
        <section aria-labelledby="vault-mail">
          <h2 id="vault-mail" tabIndex={-1} className="text-2xl outline-none">Email and password</h2>
          {me.hasPassword ? (
            <p className="mt-3 text-bone-dim">You can also sign in with <span className="wrap-anywhere text-bone">{me.email}</span> and your password.</p>
          ) : (
            <>
              <p className="mt-3 max-w-lg text-bone-dim">Your account has none yet. With both you can sign in on a device without your wallet, and get in if you lose it.</p>
              <AddEmail
                onDone={() => {
                  setNext({ focus: 'vault-mail' });
                  toast('Email and password added. You can now sign in with them.', 'good');
                }}
              />
            </>
          )}
        </section>
        <section aria-labelledby="vault-does">
          <h2 id="vault-does" className="text-2xl">What a wallet does here</h2>
          <ul className="mt-3 grid gap-2.5 text-bone-dim">
            <li>It signs you in without an email and password.</li>
            <li>It never pays, holds or moves anything. No item in the game is an NFT.</li>
            <li>Once it is connected, the game asks it for nothing more, except when you sign in with it.</li>
            <li>Other players never see its address.</li>
          </ul>
        </section>
      </div>

      <WalletDialog
        open={!!asking}
        onClose={() => setAsking(null)}
        purpose="link"
        kinds={asking ? [asking.kind] : WALLET_KINDS}
        start={asking?.start}
        onDone={(_, wallet) => setNext({ focus: `side-${wallet.kind}`, turned: true })}
      />
      <Disconnect
        wallet={parting}
        me={me}
        onClose={() => setParting(null)}
        onAddEmail={() => {
          setParting(null);
          setNext({ focus: 'vault-email' });
        }}
        onDone={() => {
          setParting(null);
          setNext({ focus: `side-${parting.kind}`, turned: true });
          toast(`${nameOf(parting)} is disconnected`);
        }}
      />
    </div>
  );
}
