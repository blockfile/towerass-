import { useEffect, useRef, useState } from 'react';
import { stickMotion } from '../fight/movement.js';
import { unlockSound } from '../fight/sound.js';
import './travel.css';

// The left thumb defines the centre on contact. Read the size once per
// gesture and update the knob directly so moves never have to wait on React.
export function Stick({ game, canSprint = false, left = 'max(14px, env(safe-area-inset-left))', rest = '30px' }) {
  const [at, setAt] = useState(null);
  const drag = useRef(null);
  const ring = useRef(null);
  const knob = useRef(null);
  const release = () => {
    if (!drag.current) return;
    drag.current = null;
    setAt(null);
    ring.current?.removeAttribute('data-sprint');
    if (knob.current) knob.current.style.transform = '';
    game.input?.steer(0, 0);
  };
  useEffect(() => {
    window.addEventListener('blur', release);
    return () => {
      window.removeEventListener('blur', release);
      if (drag.current) game.input?.steer(0, 0);
    };
  }, [game]);
  useEffect(() => {
    if (canSprint) return;
    // The party can enter a chamber without a new pointer event.
    game.input?.held.delete('stickSprint');
    ring.current.removeAttribute('data-sprint');
  }, [game, canSprint]);

  const start = e => {
    if (drag.current || e.button !== 0) return;
    unlockSound();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, radius: ring.current.offsetWidth / 2 };
    setAt(drag.current);
  };
  const move = e => {
    const origin = drag.current;
    if (e.pointerId !== origin?.id) return;
    const { x, z, sprint } = stickMotion(e.clientX - origin.x, e.clientY - origin.y,
      canSprint, game.input?.held.has('stickSprint'), origin.radius);
    const reach = origin.radius * (sprint ? .9 : .66);
    knob.current.style.transform = `translate(${x * reach}px, ${z * reach}px)`;
    ring.current.toggleAttribute('data-sprint', sprint);
    game.input?.steer(x, z, sprint);
  };
  const end = e => { if (e.pointerId === drag.current?.id) release(); };
  return (
    <div className="absolute inset-y-0 left-0 w-1/2" onPointerDown={start} onPointerMove={move}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}
      onContextMenu={e => e.preventDefault()}>
      <div ref={ring} className="hud-stick pointer-events-none fixed size-32 rounded-full"
        aria-hidden="true" data-active={!!at}
        style={at ? { left: at.x, top: at.y, translate: '-50% -50%' } : { left, bottom: `calc(env(safe-area-inset-bottom) + ${rest})` }}>
        {canSprint && <svg className="stick-boost" viewBox="0 0 72 40" fill="none">
          <path d="M5 37Q36 18 67 37" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M23 13 36 4l13 9-13-4Zm0 10 13-9 13 9-13-4Z" fill="currentColor" />
        </svg>}
        <div ref={knob} className="absolute inset-8 rounded-full" />
      </div>
    </div>
  );
}

export function JumpButton({ jump }) {
  return (
    <button type="button" className="travel-jump" aria-label="Jump" title="Jump"
      onPointerDown={e => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        jump(e);
      }}
      onClick={e => { if (e.detail === 0) jump(e); }}
      onContextMenu={e => e.preventDefault()}>
      <svg viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="21" cy="8.5" r="3.4" fill="currentColor" stroke="none" />
        <path d="m7 14 6 4 6-4 6-1 5-8m-11 9-4 8 8-1 3 6m-11-5-5 6H5" />
        <path d="M12 32h11" strokeWidth="1.8" />
      </svg>
    </button>
  );
}
