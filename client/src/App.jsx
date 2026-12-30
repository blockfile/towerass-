import { Component, Suspense, lazy, useEffect, useLayoutEffect, useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router';
import { Soundscape } from './components/AudioSettings.jsx';
import Shell from './components/Shell.jsx';
import PartyChat from './components/PartyChat.jsx';
import SaleNews from './components/market/SaleNews.jsx';
import { Button, Loading, Problem, Toasts } from './components/ui.jsx';
import { useMe } from './lib/me.js';
import { onFightStart } from './net/socket.js';
import GamePanel from './components/GamePanel.jsx';
import { panelLayers } from './lib/panels.js';
import { Cover } from './town/Cover.jsx';
import { DOORS, visited } from './town/doors.js';
import WalletButton from './wallet/WalletButton.jsx';

const pages = import.meta.glob('./pages/*.jsx');
const page = (name) => lazy(pages[`./pages/${name}.jsx`] ?? (async () => ({ default: NotFound })));
const Landing = page('Landing');
const Enter = page('Enter');
const Create = page('Create');
const Town = page('Town');
const Tower = page('Tower');
const Party = page('Party');
const Arena = page('Arena');
const Hero = page('Hero');
const Shop = page('Shop');
const Forge = page('Forge');
const Market = page('Market');
const Still = page('Still');
const Vault = page('Vault');
const Fight = page('Fight');

/** Holds a page back until the account is known, and sends visitors where they need to go first. */
function Account({ hero = true }) {
  const { data: me, error, isPending, refetch } = useMe();
  const { pathname, search } = useLocation();
  if (isPending) return <Loading />;
  if (error && !me) return <Problem error={error} retry={refetch} />;
  if (!me) {
    // Signing out has already gone to the front page, and this page only stays until that one is drawn.
    if (window.location.pathname !== pathname) return null;
    return <Navigate to="/enter" replace state={{ from: pathname + search }} />;
  }
  if (hero && !me.character) return <Navigate to="/create" replace />;
  return <Outlet />;
}

/** Visitors see what the game is. Whoever is signed in goes straight to town. */
function Front() {
  const { data: me, isPending } = useMe();
  if (isPending) return <Loading />;
  if (me) return <Navigate to={me.character ? '/town' : '/create'} replace />;
  return <Landing />;
}

/** A crash in one screen leaves a way out instead of a blank page. */
class Catch extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <Problem error={{ message: 'This screen stopped working. Your progress is saved.' }} retry={() => window.location.reload()} />;
  }
}

function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-6xl">There is no floor here</h1>
      <p className="text-bone-dim">The address may be mistyped.</p>
      <Button to="/" variant="primary">Back to the entrance</Button>
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();
  const [chatSlot, setChatSlot] = useState(null);
  const { base, panels } = panelLayers(useLocation());
  const { pathname, state } = base;
  const covered = panels.length > 0;
  const way = useNavigationType();
  // Keep the page's scroll position when a panel opens or closes.
  useLayoutEffect(() => {
    if (way !== 'POP') window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    onFightStart(navigate);
  }, [navigate]);
  useEffect(() => visited(pathname, state?.door), [pathname, state]);
  return (
    <>
      <Soundscape path={pathname} />
      <Catch>
        <Suspense fallback={<Loading />}>
          <Routes location={base}>
            <Route path="/" element={<Front />} />
            <Route path="/enter" element={<Enter />} />
            <Route element={<Account hero={false} />}>
              <Route path="/create" element={<Create />} />
            </Route>
            <Route element={<Account />}>
              <Route path="/fight/:id" element={<Fight chatSlot={setChatSlot} />} />
              <Route path="/arena/:mode" element={<Fight />} />
              <Route element={<Shell wallet={<WalletButton />} />}>
                <Route path="/town" element={<Suspense fallback={<div className="town"><Cover /></div>}><Town covered={covered} /></Suspense>} />
                <Route path="/tower" element={<Tower />} />
                <Route path="/party" element={<Party chatSlot={setChatSlot} />} />
                <Route path="/arena" element={<Arena />} />
                <Route path="/shop/:place" element={<Shop covered={covered} />} />
                <Route path="/shop" element={<Navigate to="/shop/market" replace />} />
                {DOORS.vault && <Route path={DOORS.vault} element={<Vault />} />}
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
          {panels.map((panel) => (
            <Routes key={panel.pathname} location={panel}>
              <Route element={<Account />}>
                <Route element={<GamePanel active={panel === panels.at(-1)} />}>
                  <Route path="/hero" element={<Hero />} />
                  <Route path="/market" element={<Market />} />
                  <Route path="/forge" element={<Forge />} />
                  <Route path="/still" element={<Still />} />
                </Route>
              </Route>
            </Routes>
          ))}
        </Suspense>
      </Catch>
      <PartyChat path={pathname} covered={covered} slot={chatSlot} />
      <SaleNews />
      <Toasts />
    </>
  );
}
