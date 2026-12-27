import { memo, useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, Navigate, useLocation } from 'react-router';
import { shortAddress } from '@ascension/shared';
import crest from '../art/gate-crest.svg';
import { Field } from '../components/Field.jsx';
import { Button, toast } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { setMe, useMe } from '../lib/me.js';
import TowerView from '../three/TowerView.jsx';
import { beginAt } from '../town/doors.js';
import WalletDialog from '../wallet/WalletDialog.jsx';
import { useWalletOptions } from '../wallet/options.js';
import './enter.css';

const paths = {
  back: 'M21 12H3m7-7-7 7 7 7',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m12-6v6h6m0 6h-6v6M3 15h6v6',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  show: 'M2 12Q12-2 22 12Q12 26 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide: 'M3 3l18 18M9 5.6Q16 3 22 12l-3 3.6M6 7.8 2 12Q9 22 16 17.6M10 10a3 3 0 0 0 4 4',
  wallet: 'M20 10V7H5a2 2 0 0 1-.4-4L17 2v5M3 5v14a2 2 0 0 0 2 2h15v-5m2-5h-6a2.5 2.5 0 0 0 0 5h6zM17 13.5h.4',
};

function Icon({ name }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

function GateBar() {
  const world = useQuery({ queryKey: ['world'], queryFn: () => api.get('/world'), refetchInterval: 30_000, retry: false });
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  const toggleFull = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      toast('Full screen is unavailable in this browser.');
    }
  };
  const status = world.isError || world.isPaused ? 'Server unavailable' : world.isPending ? 'Connecting' : 'Server online';
  return (
    <header className="gate-bar">
      <Link to="/" aria-label="Back to home"><Icon name="back" />Back</Link>
      <span role="status" className="gate-status" data-state={world.isPaused ? 'error' : world.status}>{status}</span>
      {document.fullscreenEnabled && (
        <button type="button" className="gate-screen" onClick={toggleFull} title={full ? 'Exit full screen' : 'Full screen'} aria-label={full ? 'Exit full screen' : 'Full screen'}>
          <Icon name={full ? 'shrink' : 'expand'} />
        </button>
      )}
    </header>
  );
}

const GateScene = memo(function GateScene() {
  return (
    <div className="gate-scene" aria-hidden="true">
      <TowerView mode="gate" />
      <div className="gate-shade" />
      <div className="gate-embers">
        {Array.from({ length: 36 }, (_, i) => (
          <i key={i} style={{ left: (i * 61) % 100 + '%', bottom: (i * 37) % 76 + '%', animationDelay: -i * 1.73 + 's', animationDuration: 8 + i % 7 + 's' }} />
        ))}
      </div>
    </div>
  );
});

function Filigree() {
  return (
    <div className="gate-etching" aria-hidden="true">
      {['nw', 'ne', 'sw', 'se'].map(side => (
        <svg key={side} className={side} viewBox="0 0 64 64" fill="none">
          <path d="M1 52V18L18 1H52L23 4 4 23Z" fill="#f4c16b"/>
          <path d="M8 45V23L23 8H45M12 55V33L33 12H55" stroke="#b9894f" strokeWidth=".8" />
          <path d="M12 24 24 12 21 21Z" fill="#ffe2a1"/>
          <path d="M8 46 11 52 8 58 5 52ZM46 8 52 5 58 8 52 11Z" fill="#e8b465"/>
        </svg>
      ))}
      <i />
    </div>
  );
}

const modes = ['Sign in', 'Create account'];

function AccountTabs({ joining, choose, disabled }) {
  function move(event) {
    const next = { ArrowLeft: !joining, ArrowRight: !joining, Home: false, End: true }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    if (next !== joining) choose(next);
    document.getElementById('gate-mode-' + Number(next)).focus();
  }
  return (
    <div role="tablist" aria-label="Account access" className="gate-modes" onKeyDown={move}>
      {modes.map((label, index) => {
        const selected = joining === Boolean(index);
        return (
          <button key={label} id={'gate-mode-' + index} type="button" role="tab" disabled={disabled}
            aria-controls="gate-access" aria-selected={selected} tabIndex={selected ? 0 : -1}
            onClick={() => { if (!selected) choose(Boolean(index)); }}>{label}</button>
        );
      })}
    </div>
  );
}

export default function Enter() {
  const { data: me } = useMe();
  const { state } = useLocation();
  const [joining, setJoining] = useState(state?.join ?? false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [revealed, setRevealed] = useState(false);
  const wallets = useWalletOptions();
  const [asking, setAsking] = useState(false);
  /** A wallet to connect once the player is signed in to the account they already have. */
  const [waiting, setWaiting] = useState(null);
  const action = modes[Number(joining)];
  useTitle(joining ? 'Create an account' : action);
  useEffect(() => {
    if (waiting) document.getElementById('email').focus();
  }, [waiting]);
  const send = useMutation({ mutationFn: () => api.post(joining ? '/auth/register' : '/auth/login', { email, password }), onSuccess: setMe });
  if (me) return <Navigate to={me.character ? (waiting ? '/vault' : beginAt(state?.from ?? '/town')) : '/create'} state={!me.character && state?.classId ? { classId: state.classId } : undefined} replace />;

  const choose = (join, address = null) => {
    setJoining(join);
    setWaiting(address);
    setRevealed(false);
    send.reset();
  };
  const err = send.error;
  const field = err?.data?.field ?? { email_taken: 'email', bad_login: 'password' }[err?.code];
  return (
    <div className="gate">
      <GateScene />
      <GateBar />
      <main className="gate-main">
        <div className="gate-brand">
          <img alt="" src={crest} />
          <h1 aria-label="The Ascension"><span>The</span>Ascension</h1>
        </div>
        <div className="gate-frame">
          <Filigree />
          <AccountTabs joining={joining} choose={choose} disabled={send.isPending} />
          <div role="tabpanel" id="gate-access" aria-labelledby={'gate-mode-' + Number(joining)}>
            {waiting && <p className="gate-notice">Sign in to the account you already have. That takes you to the Vault, where you can connect {shortAddress(waiting)}.</p>}
            <form className="gate-form" aria-label={action} onSubmit={e => {
              e.preventDefault();
              if (!send.isPending) send.mutate();
            }}>
              <Field id="email" label="Email" type="email" autoComplete="email" placeholder="you@example.com"
                required autoFocus={window.matchMedia('(pointer: fine)').matches} value={email} leading={<Icon name="mail" />}
                onChange={e => setEmail(e.target.value)} error={field === 'email' ? err.message : undefined} />
              <Field id="password" label="Password" type={revealed ? 'text' : 'password'} autoComplete={joining ? 'new-password' : 'current-password'}
                required minLength={joining ? 8 : undefined} value={password} leading={<Icon name="lock" />}
                placeholder={joining ? '8+ characters' : 'Your password'}
                trailing={<button type="button" aria-label={revealed ? 'Hide password' : 'Show password'} onClick={() => setRevealed(!revealed)}><Icon name={revealed ? 'hide' : 'show'} /></button>}
                onChange={e => setPassword(e.target.value)} error={field === 'password' ? err.message : undefined} />
              {err && <p role="alert" className={field ? 'sr-only' : 'gate-error'}>{err.message}</p>}
              <Button type="submit" className="gate-submit" variant="primary" size="lg" busy={send.isPending}>{action}</Button>
            </form>
            {wallets.on && <>
              <div className="gate-or">or</div>
              <Button className="gate-wallet" aria-haspopup="dialog" disabled={send.isPending} onClick={() => setAsking(true)}>
                <Icon name="wallet" />{action} with a wallet
              </Button>
            </>}
            {!wallets.on && wallets.origin && <p className="gate-notice">To use a wallet, open the game at <a href={`${wallets.origin}/enter`}>{wallets.origin}</a>.</p>}
          </div>
        </div>
      </main>
      <div className="gate-place">
        <span>Lastlight</span>The Tower Gate
      </div>
      <WalletDialog open={asking} onClose={() => setAsking(false)} purpose="login" onAccount={address => choose(false, address)} />
    </div>
  );
}
