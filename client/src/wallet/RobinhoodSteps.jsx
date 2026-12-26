import { Button } from '../components/ui.jsx';
import { useMe } from '../lib/me.js';
import { copy } from './copy.js';

export const NotRobinhood = ({ className }) => <p className={className}>Not affiliated with Robinhood Markets, Inc.</p>;

const Step = ({ n, children }) => (
  <li className="flex gap-4">
    <span className="w-5 shrink-0 text-right font-display text-3xl leading-none text-verdigris" aria-hidden="true">{n}</span>
    <div className="min-w-0 flex-1 pt-0.5">{children}</div>
  </li>
);

/**
 * How to bring Robinhood Wallet to the game: it has no browser extension, only a browser of its own in the iPhone app.
 * Its steps are those of Robinhood's help. Nobody has confirmed what that browser offers to websites, hence "should".
 */
export default function RobinhoodSteps({ purpose }) {
  const { data: me } = useMe();
  if (/android/i.test(navigator.userAgent)) {
    return <p className="text-bone-dim">Robinhood Wallet can be connected only from an iPhone for now. Robinhood describes a browser inside its iPhone app, and none for Android.</p>;
  }
  const { origin, hostname } = window.location;
  const address = `${origin}${purpose === 'link' ? '/vault' : '/enter'}`;
  const near = ['localhost', '127.0.0.1'].includes(hostname);
  return (
    <>
      <p className="text-bone-dim">Robinhood Wallet is a phone app without a browser extension. On an iPhone it has a browser of its own, and the game should open there too.</p>
      <ol className="mt-6 grid gap-5">
        <Step n={1}>On your iPhone, open Robinhood Wallet and tap Web3, the globe.</Step>
        <Step n={2}>
          Enter this address there:
          <span className="mt-2 flex flex-wrap items-center gap-3">
            <strong className="min-w-0 break-all select-all">{address}</strong>
            <Button size="sm" className="min-h-11" onClick={() => copy(address, 'Address')}>Copy address</Button>
          </span>
          {near && <span className="mt-2 block text-sm text-gold">This address works on this computer only. A phone needs the public address of the game.</span>}
        </Step>
        {purpose === 'link' ? (
          <Step n={3}>
            {me?.email ? 'Sign in with your email and password, then choose Connect Ethereum wallet.' : 'Sign in with an email and password, then choose Connect Ethereum wallet. Your account has none yet: add them in the Vault first.'} Robinhood Wallet should be in the list.
          </Step>
        ) : (
          <Step n={3}>Choose Sign in with a wallet. Robinhood Wallet should be in the list.</Step>
        )}
      </ol>
      {purpose === 'link' && <p className="mt-6 text-bone-dim">Once connected, it belongs to your account here as well.</p>}
    </>
  );
}
