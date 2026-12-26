import { useEffect, useRef, useState } from 'react';
import { DODGE, PARRY, SKILLS, STATUSES, leadOf } from '@ascension/shared';
import { PotionIcon, SkillIcon, StatusIcon, SKILL_COLOR } from '../components/icons.jsx';
import { Bar, Button, Dialog } from '../components/ui.jsx';
import { cx } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import { net } from '../net/socket.js';
import { setSound, soundOn, unlockSound } from './sound.js';
import { useFight } from './store.js';

const Svg = ({ children, ...rest }) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" {...rest}>{children}</svg>;
const DodgeIcon = () => <Svg style={{ color: '#8ff0dc' }}><path d="M4 17l5-5-5-5M10 17l5-5-5-5M16 17l5-5-5-5" /></Svg>;
const ParryIcon = () => <Svg style={{ color: '#ffd166' }}><path d="M5 4l13 13M15 20l5-5M19 4L6 17M9 20l-5-5" /></Svg>;

/**
 * One action. Its cooldown is drawn straight from the game clock every frame, without re-rendering React.
 *   left(now) -> [seconds remaining, seconds in total]
 */
function Action({ game, left, name, hint, count, poor, big, color, hold, press, children }) {
  const ref = useRef();
  const text = useRef();
  const shown = useRef('');
  useEffect(() => {
    let was = 0;
    const tick = (now) => {
      const [rest, total] = left(now);
      const el = ref.current;
      if (!el) return;
      const share = rest > 0 ? Math.min(1, rest / total).toFixed(3) : '0';
      const words = rest > 0.95 ? String(Math.ceil(rest)) : rest > 0.05 && total > 1.5 ? rest.toFixed(1) : '';
      if (shown.current !== share) el.style.setProperty('--cd', (shown.current = share));
      if (text.current.textContent !== words) text.current.textContent = words;
      if (was > 0 && rest <= 0 && total > 1.5) {
        el.classList.remove('is-back');
        void el.offsetWidth;
        el.classList.add('is-back');
      }
      was = rest;
    };
    game.watchers.add(tick);
    return () => game.watchers.delete(tick);
  });
  const inner = (
    <>
      <span className="slab" style={color && { '--edge': `color-mix(in oklab, ${color} 60%, var(--color-dusk-500))` }} />
      {children}
      <span className="shade" />
      <span className="left" ref={text} />
      {count !== undefined && <span className="count">{count}</span>}
      {hint && <span className="hint">{hint}</span>}
    </>
  );
  const cls = cx('skill', big && 'is-big', poor && 'is-poor');
  if (!press && !hold) return <div ref={ref} className={cls} title={name}>{inner}</div>;
  const down = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    unlockSound();
    if (hold) game.input?.hold(hold, true);
    else game.input?.tap(press, e.timeStamp);
  };
  const up = () => hold && game.input?.hold(hold, false);
  return <button type="button" ref={ref} className={cls} aria-label={name} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>{inner}</button>;
}

/** Everything the hero can do. `touch` turns the row into buttons. */
function actions(game, me, touch) {
  const m = game.me;
  const cooldown = (id) => (now) => [(m.ready[id] ?? 0) - now, SKILLS[id].cd || SKILLS[id].dur];
  const skills = me.skills.slice(1).map((id, i) => {
    const s = SKILLS[id];
    return (
      <Action key={id} game={game} name={`${s.name}: ${s.desc}`} hint={touch ? null : i + 1} left={cooldown(id)} poor={me.mana < s.mana} color={SKILL_COLOR[id]} press={touch && `skill${i + 1}`}>
        <SkillIcon id={id} />
      </Action>
    );
  });
  const potions = [['health', me.health, 'Z', 'Health draught'], ['mana', me.manaPotions, 'X', 'Mana draught']].map(([id, n, key, name]) => (
    <Action key={id} game={game} name={name} hint={touch ? null : key} count={n} poor={!n} left={(now) => [n ? m.potionAt - now : 0, 6]} press={touch && id}>
      <PotionIcon id={id} />
    </Action>
  ));
  const attack = (
    <Action game={game} name={SKILLS[me.skills[0]].name} hint={touch ? null : 'Left'} left={() => [0, 1]} big={touch} hold={touch && 'attack'}>
      <SkillIcon id={me.skills[0]} />
    </Action>
  );
  const parry = (
    <Action game={game} name="Parry" hint={touch ? null : 'Right'} left={(now) => [m.lockUntil - now, PARRY.recover]} color="#ffd166" big={touch} press={touch && 'parry'}>
      <ParryIcon />
    </Action>
  );
  const dodge = (
    <Action game={game} name="Dodge" hint={touch ? null : 'Space'} left={(now) => [m.charges ? 0 : m.chargeAt - now, DODGE.recharge]} color="#8ff0dc" big={touch} press={touch && 'dodge'}>
      <DodgeIcon />
    </Action>
  );
  return { skills, potions, attack, parry, dodge };
}

function Pips({ me }) {
  return (
    <div className="flex gap-3" role="img" aria-label={`${me.charges} of ${me.maxCharges} dodges ready`}>
      {Array.from({ length: me.maxCharges }, (_, i) => <span key={i} className={cx('pip', i < me.charges && 'is-full')} />)}
    </div>
  );
}

function Boss({ boss }) {
  return (
    <div className="mx-auto w-[min(92vw,620px)] text-center">
      <h2 className="text-3xl leading-none sm:text-4xl [text-shadow:0_2px_0_#1b1430,0_0_14px_#1b1430]">{boss.name}</h2>
      <Bar className="mt-1.5 h-4" value={boss.hp} max={boss.maxHp} label={boss.name} />
      <div className="mt-1 h-2 bg-dusk-950/80 p-px" role="meter" aria-label="Break" aria-valuemin={0} aria-valuemax={100} aria-valuenow={boss.broken ? 100 : boss.brk}>
        <i className={cx('block h-full origin-left bg-gold', boss.broken && 'animate-pulse')} style={{ transform: `scaleX(${boss.broken ? 1 : boss.brk / 100})` }} />
      </div>
      <div className="mt-1.5 flex min-h-7 items-center justify-center gap-2">
        {boss.broken && <strong className="text-lg text-gold [text-shadow:0_1px_3px_#1b1430]">Broken: 50% more damage</strong>}
        {!boss.broken && boss.statuses.map((s) => <StatusIcon key={s} id={s} className="size-6" title={STATUSES[s].name} />)}
      </div>
    </div>
  );
}

function Allies({ allies }) {
  return (
    <ul className="grid w-40 gap-2.5 sm:w-52">
      {allies.map((a) => (
        <li key={a.id} className={cx((a.down || a.offline) && 'opacity-60')}>
          <div className="flex justify-between gap-2 text-sm leading-tight font-bold [text-shadow:0_1px_3px_#1b1430]">
            <span className="truncate">{a.name}</span>
            <span className={a.down ? 'text-blood' : 'text-bone-dim'}>{a.offline ? 'Offline' : a.down ? 'Down' : `Level ${a.level}`}</span>
          </div>
          <Bar value={a.down ? a.revive : a.hp} max={a.down ? 100 : a.maxHp} shield={a.shield} tone={a.down ? 'mana' : 'hp'} label={a.down ? `Reviving ${a.name}` : `${a.name} HP`} className="mt-1 h-2.5" />
        </li>
      ))}
    </ul>
  );
}

/** The left thumb: a stick that appears where it lands, within `area`. `rest` is where it waits, above the bottom edge. */
export function Stick({ game, area = 'inset-y-0 left-0 w-1/2', rest = '34px' }) {
  const [at, setAt] = useState(null);
  const knob = useRef();
  const move = (e) => {
    if (!at) return;
    const [dx, dy] = [e.clientX - at.x, e.clientY - at.y];
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, 52 / d);
    knob.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const push = Math.min(1, Math.max(0, d - 8) / 44);
    game.input?.steer((dx / d) * push, (dy / d) * push);
  };
  const end = () => {
    setAt(null);
    knob.current.style.transform = '';
    game.input?.steer(0, 0);
  };
  return (
    <div
      className={cx('absolute', area)}
      onPointerDown={(e) => {
        if (at) return;
        unlockSound();
        e.currentTarget.setPointerCapture(e.pointerId);
        setAt({ x: e.clientX, y: e.clientY });
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div className="pointer-events-none fixed size-32 rounded-full border-2 border-bone/40 bg-dusk-950/30" style={at ? { left: at.x - 64, top: at.y - 64 } : { left: 28, bottom: `calc(env(safe-area-inset-bottom) + ${rest})` }}>
        <div ref={knob} className="absolute inset-8 rounded-full bg-bone/60" />
      </div>
    </div>
  );
}

function Me({ me, className }) {
  return (
    <div className={className}>
      <Bar value={me.hp} max={me.maxHp} shield={me.shield} showValue label="Your HP" className="h-6" />
      <Bar value={me.mana} max={me.maxMana} tone="mana" label="Your mana" className="mt-1.5 h-2.5" />
    </div>
  );
}

export default function Hud({ game, leave }) {
  const s = useFight();
  const touch = useMedia('(hover: none) and (pointer: coarse)');
  const narrow = useMedia('(max-width: 540px)');
  const [asking, setAsking] = useState(false);
  const [sound, toggle] = useState(soundOn);
  const [ping, setPing] = useState(null);
  useEffect(() => {
    const t = setInterval(() => setPing(net.ping()), 2000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const key = (e) => {
      if (e.code !== 'Escape' || document.querySelector('dialog[open]')) return;
      // Otherwise the same press would close the dialog again.
      e.preventDefault();
      setAsking(true);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  if (!s.me) return null;
  const { me } = s;
  const a = actions(game, me, touch);
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className={cx('edge is-focus', me.focus && 'is-on')} />
      <div className="absolute inset-x-0 top-3 px-3 sm:top-5">{s.boss && <Boss boss={s.boss} />}</div>

      <div className={cx('absolute left-3 sm:top-5 sm:left-5', s.boss ? 'top-28' : 'top-3')}>
        {touch && <Me me={me} className="mb-3 w-40 sm:w-52" />}
        {s.allies.length > 0 && <Allies allies={s.allies} />}
      </div>

      {touch && <div className="pad pointer-events-auto absolute inset-0 z-0"><Stick game={game} /></div>}

      <div className={cx('pointer-events-auto absolute right-3 z-10 flex items-center gap-2 sm:top-5 sm:right-5', s.boss ? 'top-28' : 'top-3')}>
        {ping > 90 && <span className="text-sm font-bold text-gold [text-shadow:0_1px_3px_#1b1430]">{ping} ms delay</span>}
        <Button size="sm" className="!px-3" aria-pressed={sound} onClick={() => { unlockSound(); setSound(!sound); toggle(!sound); }}>{sound ? 'Sound on' : 'Sound off'}</Button>
        <Button size="sm" className="!px-3" onClick={() => setAsking(true)}>Leave</Button>
      </div>

      {s.reviving && !me.down && (
        <div className="absolute inset-x-0 bottom-52 text-center text-xl font-bold [text-shadow:0_1px_4px_#1b1430]">
          {touch ? (
            <button type="button" className="slab slab-btn pointer-events-auto min-h-12 px-6" onPointerDown={() => game.input?.hold('revive', true)} onPointerUp={() => game.input?.hold('revive', false)} onPointerCancel={() => game.input?.hold('revive', false)}>Hold to revive {s.reviving}</button>
          ) : `Hold E to revive ${s.reviving}`}
        </div>
      )}
      {me.down && s.phase === 'live' && s.allies.some((x) => !x.down) && (
        <div className="absolute inset-x-0 bottom-52 text-center">
          <p className="text-2xl font-bold [text-shadow:0_1px_4px_#1b1430]">You are down. An ally can revive you.</p>
        </div>
      )}

      {touch ? (
        <div className="pad pointer-events-none absolute right-3 bottom-[calc(env(safe-area-inset-bottom)+14px)] z-10 grid justify-items-end gap-2.5 [&_button]:pointer-events-auto">
          <div className="flex gap-2">{a.potions}</div>
          {narrow ? (
            <div className="grid grid-cols-[auto_auto] items-end justify-items-end gap-2">
              <div className="grid grid-cols-2 gap-2 [direction:rtl]">{a.skills}</div>
              {a.parry}
              <div className="grid justify-items-center gap-3"><Pips me={me} />{a.dodge}</div>
              {a.attack}
            </div>
          ) : (
            <>
              <div className="flex gap-2">{a.skills}</div>
              <div className="flex items-end gap-2">
                {a.parry}
                <div className="grid justify-items-center gap-3"><Pips me={me} />{a.dodge}</div>
                {a.attack}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="absolute inset-x-0 bottom-6 flex flex-col items-center gap-3">
          <Pips me={me} />
          <Me me={me} className="w-[min(88vw,460px)]" />
          <div className="mt-1 flex items-center gap-2.5 [&>.skill]:pointer-events-auto">
            {a.potions}
            <span className="w-3" />
            {a.attack}
            {a.skills}
            <span className="w-3" />
            {a.parry}
            {a.dodge}
          </div>
        </div>
      )}

      {s.banner && (
        <div key={s.banner.key} className="fight-banner absolute inset-x-4 top-[24%] text-center" role="status">
          <h2 className={cx('text-6xl sm:text-8xl', s.banner.tone === 'lost' && 'text-blood', s.banner.tone === 'won' && 'text-gold')}>{s.banner.title}</h2>
          {s.banner.sub && <p className="mt-3 text-xl font-bold sm:text-2xl [text-shadow:0_1px_4px_#1b1430]">{s.banner.sub}</p>}
          {s.banner.tone === 'floor' && <p className="mt-1 text-lg [text-shadow:0_1px_4px_#1b1430]">After the flash you have {leadOf(s.floorId).toFixed(2)} seconds.</p>}
        </div>
      )}

      {s.offline && (
        <div className="absolute inset-x-0 top-1/2 text-center" role="alert">
          <p className="text-3xl font-bold [text-shadow:0_1px_6px_#1b1430]">Connection lost. Reconnecting…</p>
          {!s.allies.length && <p className="mt-2 text-lg [text-shadow:0_1px_4px_#1b1430]">The fight is paused and waits a minute for you.</p>}
        </div>
      )}

      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        title="Leave this fight?"
        actions={<><Button onClick={() => setAsking(false)}>Keep fighting</Button><Button variant="danger" onClick={() => { setAsking(false); leave(); }}>Leave the fight</Button></>}
      >
        <p>It counts as a defeat. You keep half the EXP and Gold for the progress made, and no loot. The fight goes on while you decide.</p>
      </Dialog>
    </div>
  );
}
