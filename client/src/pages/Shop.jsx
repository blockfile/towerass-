import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { placeOf } from '@ascension/shared';
import { doorSound, sfx } from '../fight/sound.js';
import { ArrowIcon, ArrowShop } from '../components/BattleItems.jsx';
import { Glyph } from '../components/icons.jsx';
import { Button, Dialog } from '../components/ui.jsx';
import { useTitle } from '../lib/hooks.js';
import { useMe } from '../lib/me.js';
import '../shop/shop.css';
import Trade from '../shop/Trade.jsx';
import ShopScene from '../shop/ShopScene.jsx';
import { SHOPS, destination, nearby } from '../shop/shops.js';
import canDraw from '../town/canDraw.js';
import { DOORS } from '../town/doors.js';

function Conversation({ place, sales, onClose }) {
  const { merchant, choices, greeting, buysGear } = SHOPS[place];
  const [arrows, setArrows] = useState(false);
  const [selling, setSelling] = useState(false);
  if (arrows) return <ArrowShop onClose={() => setArrows(false)} />;
  if (selling) return <Trade merchant={merchant} onBack={() => setSelling(false)} />;
  return (
    <Dialog open onClose={onClose} title={merchant.name} className="shop-dialogue">
      <div className="shop-speaker"><Glyph id={place} className="size-5" />{merchant.role}</div>
      <p>{greeting}</p>
      <div className={place === 'forge' ? 'shop-choices smith-choices' : 'shop-choices'}>
        {choices.map(([label, search], i) => {
          const stall = search === '?tab=stall';
          return (
            <Button key={label} to={DOORS[place] + search} onClick={onClose}
              variant={(sales ? stall : i === 0) ? 'primary' : 'quiet'}>
              {label}{stall && sales > 0 && ' · ' + sales + ' sold'}
            </Button>
          );
        })}
        {place === 'forge' && <Button variant="party" onClick={() => setArrows(true)}>
          <ArrowIcon id="fire" />Buy arrows
        </Button>}
        {buysGear && <Button onClick={() => setSelling(true)}>Sell for gold</Button>}
        <Button onClick={onClose}>Goodbye</Button>
      </div>
    </Dialog>
  );
}

function Map({ marker, place, onPick }) {
  const { merchant } = SHOPS[place];
  return (
    <nav className="shop-map" aria-label="Shop map">
      <svg aria-hidden="true" viewBox="0 0 130 110" fill="none" strokeLinejoin="round">
        <path d="M52 105H12L5 98V12L12 5H118L125 12V98L118 105H78" stroke="#c19c61" strokeWidth="2" />
        <path d="M10 15H27V34H10ZM103 15H120V34H103ZM10 41H18V91H10ZM112 41H120V91H112ZM44 38H86V48H44Z" stroke="#9f8464" fill="#695641" />
        <path d="M53 89V70H77V89" stroke="#7c7296" fill="#453c64" />
        <g ref={marker}>
          <circle r="6" fill="#061c29" stroke="#76eddd" />
          <path d="M0 7 -4 -4 0 -2 4 -4Z" fill="#8cfff0" />
        </g>
      </svg>
      <button type="button" className="map-trader" aria-label={'Walk to ' + merchant.name} title={merchant.name} onClick={() => onPick('talk')}>
        <Glyph id={place} className="size-5" />
      </button>
      <button type="button" className="map-door" aria-label="Walk to the exit" title="Exit to town" onClick={() => onPick('exit')}>
        <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M4 14V3h16v11M12 8v13m-6-6 6 6 6-6" />
        </svg>
      </button>
    </nav>
  );
}

function Room({ place, character, covered }) {
  const { name } = placeOf(place);
  const { merchant } = SHOPS[place];
  useTitle(name);
  const go = useNavigate();
  const { state } = useLocation();
  const player = useRef({ x: 0, z: 2.4, yaw: Math.PI });
  const target = useRef(state?.withMerchant ? destination('talk') : null);
  const marker = useRef(null);
  const npc = useRef(null);
  const exit = useRef(null);
  const [talking, setTalking] = useState(false);
  const [near, setNear] = useState(null);
  const lastNear = useRef(null);
  const onFrame = useCallback(({ npcX, npcY, exitX, exitY, width }) => {
    const hero = player.current;
    if (!npc.current) return;
    // On a narrow screen the camera follows the player past the counter.
    // Hide the floating buttons as they reach the edge. The map remains usable.
    npc.current.hidden = width < 550 ? Math.abs(npcX - width / 2) > 12 : npcX < 160 || npcX > width - 160;
    exit.current.hidden = exitX < 45 || exitX > width - 45;
    npc.current.style.transform = 'translate(' + npcX + 'px,' + npcY + 'px) translate(-50%,-100%)';
    exit.current.style.transform = 'translate(' + exitX + 'px,' + exitY + 'px) translate(-50%,-50%)';
    marker.current.setAttribute('transform', 'translate(' + (65 + hero.x * 10) + ' ' + (55 + hero.z * 10) + ') rotate(' + (-hero.yaw * 180 / Math.PI) + ')');
    const action = nearby(hero);
    if (action !== lastNear.current) {
      lastNear.current = action;
      setNear(action);
    }
  }, []);
  const arrive = useCallback((action) => {
    if (action === 'exit') {
      doorSound(place, true);
      go('/town', { replace: true });
    }
    if (action === 'talk') {
      sfx.boon();
      setTalking(true);
    }
  }, [go, place]);
  const approach = useCallback((action) => {
    target.current = null;
    if (nearby(player.current) === action) arrive(action);
    else target.current = destination(action);
  }, [arrive]);

  useEffect(() => {
    function key(e) {
      if (talking || e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open], #hero-menu')) return;
      if (e.key === 'Escape') target.current = null;
      else if (e.code === 'KeyE' || (e.key === 'Enter' && !e.target.closest?.('button, a'))) approach(nearby(player.current) || 'talk');
      else return;
      e.preventDefault();
    }
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [approach, talking]);

  return (
    <div className="town shop-room">
      <ShopScene place={place} character={character} merchant={merchant} player={player} target={target}
        paused={talking || covered} onArrive={arrive} onFrame={onFrame} />
      <div className="shop-hud">
        <div className="shop-heading">
          <h1><Glyph id={place} className="size-6" />{name}</h1>
        </div>
        <Map marker={marker} place={place} onPick={approach} />
        <button ref={npc} type="button" className="shop-nameplate" onClick={() => approach('talk')} aria-label={'Talk to ' + merchant.name}>
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 4h12q3 0 3 3v7q0 3-3 3h-6l-6 4v-4q-3 0-3-3V7q0-3 3-3Z" />
            <path d="M7 10.5h2m2 0h2m2 0h2" />
          </svg>
          <span>{merchant.name}<small>{merchant.role}</small></span>
        </button>
        <button ref={exit} type="button" className="shop-exit" onClick={() => approach('exit')}>Exit <span aria-hidden="true">↓</span></button>
        <p className="shop-move">WASD to move <i /> Click to walk</p>
        <button className="shop-talk" type="button" onClick={() => approach(near || 'talk')}>
          <kbd>E</kbd>{near === 'exit' ? 'Leave for town' : 'Talk to ' + merchant.name}
        </button>
      </div>
      {talking && <Conversation place={place} sales={place === 'market' ? character.unseenSales : 0} onClose={() => setTalking(false)} />}
    </div>
  );
}

export default function Shop({ covered }) {
  const { place } = useParams();
  const { character } = useMe().data;
  if (!Object.hasOwn(SHOPS, place)) return <Navigate to="/town" replace />;
  if (!canDraw()) return <Navigate to={DOORS[place]} replace />;
  // Switching to an Archer at the counter keeps the conversation and the chosen element open.
  return <Room key={place} place={place} character={character} covered={covered} />;
}
