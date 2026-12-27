import { Link, Outlet } from 'react-router';
import { placeOf } from '@ascension/shared';
import { Glyph } from '../components/icons.jsx';
import canDraw from '../town/canDraw.js';
import { SHOPS } from './shops.js';
import './shop.css';

export function TownLink() {
  return (
    <Link to="/town" replace className="shop-leave">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M20 12H4m7-7-7 7 7 7" />
      </svg>
      Back to town
    </Link>
  );
}

/** Remains in reach even when the list of wares is long or a shortcut opened a particular item. */
export default function ShopNavigation({ place }) {
  const { merchant } = SHOPS[place];
  return (
    <>
      <nav className="shop-return" aria-label="Shop navigation">
        <div>
          <TownLink />
          <span className="shop-caption"><Glyph id={place} className="size-5" />{placeOf(place).name}</span>
          {canDraw() && (
            <Link to={'/shop/' + place} replace state={{ door: place, atCounter: true }} className="shop-return-merchant">
              <Glyph id={place} className="size-5 sm:hidden" />Back to {merchant.name}
            </Link>
          )}
        </div>
      </nav>
      <Outlet />
    </>
  );
}
