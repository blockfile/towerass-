import { Suspense, useLayoutEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';
import { placeOf } from '@ascension/shared';
import { useMe } from '../lib/me.js';
import { SHOPS } from '../shop/shops.js';
import { Glyph } from './icons.jsx';
import { Loading, Money } from './ui.jsx';
import Experience from './Experience.jsx';
import PanelLink from './PanelLink.jsx';
import './game-panel.css';

/** The scene stays mounted. A native dialog handles focus, inertness and nested confirmations. */
export default function GamePanel({ active }) {
  const { pathname, state } = useLocation();
  const { character } = useMe().data;
  const go = useNavigate();
  const ref = useRef(null);
  const backdrop = useRef(false);
  const id = pathname.slice(1);
  const hero = id === 'hero';
  const name = hero ? 'Hero' : placeOf(id).name;
  const close = () => state?.behind ? go(-1) : go('/town', { replace: true });
  useLayoutEffect(() => {
    const dialog = ref.current;
    const title = document.title;
    dialog.showModal();
    dialog.querySelector('.panel-heading-name').focus({ preventScroll: true });
    return () => {
      dialog.close();
      document.title = title;
    };
  }, []);

  return (
    <dialog className={'game-panel panel-' + id} ref={ref} aria-label={name}
      onCancel={(e) => {
        if (e.target !== ref.current) return;
        e.preventDefault();
        close();
      }}
      onPointerDown={(e) => { backdrop.current = e.target === ref.current; }}
      onClick={(e) => { if (backdrop.current && e.target === ref.current && e.detail < 2) close(); }}>
      <div className="panel-frame">
        <header className="panel-heading">
          <div className="panel-heading-name" tabIndex={-1}>
            <Glyph id={id} className="size-6" />
            <strong>{name}</strong>
            <span>{hero ? character.name : SHOPS[id].merchant.name}</span>
          </div>
          {hero && <Experience character={character} />}
          <div className="panel-tools">
            <Money amount={character.gold} compact={character.gold >= 100000} />
            {!hero && <PanelLink to="/hero" className="panel-hero-link" aria-label="Hero"><Glyph id="hero" className="size-5" /><span>Hero</span></PanelLink>}
            <button className="panel-close" type="button" aria-label={'Close ' + name} title="Close (Esc)" onClick={close}>
              <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2">
                <path d="m5 5 14 14M19 5 5 19" />
              </svg>
            </button>
          </div>
        </header>
        <div className="panel-body scroll-thin">
          <Suspense fallback={<Loading />}>
            <Outlet context={{ active }} />
          </Suspense>
        </div>
      </div>
    </dialog>
  );
}
