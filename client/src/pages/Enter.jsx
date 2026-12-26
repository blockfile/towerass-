import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Link, Navigate, useLocation } from 'react-router';
import { shortAddress } from '@ascension/shared';
import { Field } from '../components/Field.jsx';
import { Glyph } from '../components/icons.jsx';
import { Button, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { setMe, useMe } from '../lib/me.js';
import TowerView from '../three/TowerView.jsx';
import { beginAt } from '../town/doors.js';
import WalletDialog from '../wallet/WalletDialog.jsx';
import { useWalletOptions } from '../wallet/options.js';

export { Field };

export default function Enter() {
  const { data: me } = useMe();
  const { state } = useLocation();
  const [joining, setJoining] = useState(state?.join ?? false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const wallets = useWalletOptions();
  const [asking, setAsking] = useState(false);
  /** A wallet to connect once the player is signed in to the account they already have. */
  const [waiting, setWaiting] = useState(null);
  useTitle(joining ? 'Create an account' : 'Sign in');
  useEffect(() => {
    if (waiting) document.getElementById('email').focus();
  }, [waiting]);
  const send = useMutation({ mutationFn: () => api.post(joining ? '/auth/register' : '/auth/login', { email, password }), onSuccess: setMe });
  if (me) return <Navigate to={me.character ? (waiting ? '/vault' : beginAt(state?.from ?? '/town')) : '/create'} replace />;

  const swap = () => {
    setJoining(!joining);
    send.reset();
  };
  const err = send.error;
  const field = err?.data?.field ?? { email_taken: 'email', bad_login: 'password' }[err?.code];
  return (
    <div className="relative flex min-h-dvh flex-col">
      <div className="fixed inset-0 -z-10" aria-hidden="true">
        <TowerView mode="gate" />
        <div className="absolute inset-0 bg-linear-to-b from-dusk-950/65 via-transparent to-dusk-950/50 lg:bg-linear-to-r lg:from-dusk-950/80 lg:to-transparent" />
      </div>
      <header className="p-4 lg:p-6">
        <Link to="/" className="inline-flex items-center gap-2.5 text-bone no-underline">
          <Glyph id="tower" className="size-8 text-gold" />
          <span className="font-display text-[1.75rem] leading-none">The Ascension</span>
        </Link>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-6 lg:justify-start lg:pb-20 lg:pl-[9vw]">
        <Slab className="w-full max-w-md p-5 [--edge:var(--color-brass)] sm:p-9">
          <h1 className="mb-4 border-b border-brass/50 pb-4 text-4xl sm:mb-6 sm:text-5xl">{joining ? 'Create an account' : 'Sign in'}</h1>
          {waiting && <p className="mb-5 border-l-3 border-verdigris pl-4">Sign in to the account you already have. That takes you to the Vault, where you can connect {shortAddress(waiting)}.</p>}
          <form
            className="grid gap-3 sm:gap-5"
            onSubmit={(e) => {
              e.preventDefault();
              send.mutate();
            }}
          >
            <Field id="email" label="Email" type="email" autoComplete="email" required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} error={field === 'email' ? err.message : undefined} />
            <Field id="password" label="Password" type="password" autoComplete={joining ? 'new-password' : 'current-password'} required minLength={joining ? 8 : undefined} value={password} onChange={(e) => setPassword(e.target.value)} hint={joining ? 'At least 8 characters.' : undefined} error={field === 'password' ? err.message : undefined} />
            {err && !field && <p role="alert" className="text-[#ff9aa9]">{err.message}</p>}
            {err && field && <p role="alert" className="sr-only">{err.message}</p>}
            <Button type="submit" variant="primary" size="lg" busy={send.isPending}>{joining ? 'Create account' : 'Sign in'}</Button>
          </form>
          {wallets.on && <Button className="mt-3 w-full" aria-haspopup="dialog" onClick={() => setAsking(true)}>{joining ? 'Create account with a wallet' : 'Sign in with a wallet'}</Button>}
          {!wallets.on && wallets.origin && <p className="mt-5 text-sm text-bone-dim">To use a wallet, open the game at <a href={`${wallets.origin}/enter`} className="font-bold wrap-anywhere text-ember underline underline-offset-4">{wallets.origin}</a>.</p>}
          <p className="mt-4 flex flex-wrap justify-center gap-x-1 text-bone-dim sm:mt-6">
            {joining ? 'Already climbing?' : 'New to the Tower?'}
            <button type="button" className="font-bold text-ember underline underline-offset-4" onClick={swap}>{joining ? 'Sign in' : 'Create an account'}</button>
          </p>
        </Slab>
      </main>
      <WalletDialog
        open={asking}
        onClose={() => setAsking(false)}
        purpose="login"
        onAccount={(address) => {
          setJoining(false);
          send.reset();
          setWaiting(address);
        }}
      />
    </div>
  );
}
