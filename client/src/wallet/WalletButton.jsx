import { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { shortAddress } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import { toast } from '../components/ui.jsx';
import { useMe } from '../lib/me.js';
import WalletDialog from './WalletDialog.jsx';
import { useWalletOptions } from './options.js';

const LOOK = 'slab slab-btn flex h-11 min-w-11 items-center justify-center gap-2 px-2.5 text-bone no-underline [--cut:8px] sm:px-3 md:px-2.5 lg:px-3';
const WORDS = 'hidden whitespace-nowrap font-bold sm:inline md:hidden lg:inline';

/** In the header: connect a wallet, or the one that is connected, which leads to the Vault. */
export default function WalletButton() {
  const { data: me } = useMe();
  const { on } = useWalletOptions();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const link = useRef(null);
  const asked = useRef(false);
  const [first, second] = me.wallets;
  // The dialog belongs to the page it was opened on: Back closes it.
  useEffect(() => {
    setOpen(false);
    asked.current = false;
  }, [pathname]);
  // The button that had the focus turns into this link, sometimes a moment after the dialog has closed.
  useEffect(() => {
    if (first && asked.current && document.activeElement === document.body) link.current.focus();
  }, [first]);

  if (first) {
    const text = shortAddress(first.address);
    return (
      <NavLink ref={link} to="/vault" aria-current="true" className={LOOK} aria-label={`${text}, ${second ? 'one of your 2 wallets' : 'your wallet'}. Open the Vault`}>
        <Glyph id="vault" className="size-6 text-verdigris" />
        <span className={WORDS}>{text}</span>
      </NavLink>
    );
  }
  if (!on) return null;
  return (
    <>
      <button type="button" className={LOOK} aria-label="Connect wallet" aria-haspopup="dialog" onClick={() => { asked.current = true; setOpen(true); }}>
        <Glyph id="vault" className="size-6 text-dusk-300" />
        <span className={WORDS}>Connect wallet</span>
      </button>
      <WalletDialog
        open={open}
        onClose={() => setOpen(false)}
        purpose="link"
        // The Vault says it itself, beside the address.
        onDone={(_, wallet) => pathname !== '/vault' && toast(`${wallet.name} is connected. You can now sign in with it.`, 'good')}
      />
    </>
  );
}
