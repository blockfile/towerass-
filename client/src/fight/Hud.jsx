import { memo, useEffect, useRef, useState } from 'react';
import { DODGE, PARRY, STATUSES, leadOf, skillAt, skillWords } from '@ascension/shared';
import { PotionIcon, SkillIcon, StatusIcon, SKILL_COLOR } from '../components/icons.jsx';
import { Bar, Button, Dialog } from '../components/ui.jsx';
import { FOE_SIGNS } from './signs.js';
import { cx } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import { net } from '../net/socket.js';
import { setSound, soundOn, unlockSound } from './sound.js';
import { useFight } from './store.js';

const NoteIcon = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" className="mx-auto size-3.5" aria-hidden="true"><path d="M9 18V4l9 4v3l-9-3" /><path d="M9 18a3 2.4 0 1 1-5.5 0a3 2.4 0 1 1 5.5 0" fill="currentColor" /></svg>;
/** The drawings and pictures never change, while the numbers around them do many times a second. */
const Drawing = memo(SkillIcon);
const Flask = memo(PotionIcon);
const Sign = memo(StatusIcon);
const ManaDrop = memo(() => <svg viewBox="0 0 24 24" className="lack" aria-hidden="true"><path d="M12 2c4.5 5.7 7 9.3 7 12.8a7 7 0 0 1-14 0C5 11.3 7.5 7.7 12 2z" fill="currentColor" /></svg>);
const KEYS = ['1', '2', '3', '4', 'Q', 'R'];
/** How long a key stays down after a press, in seconds. */
const PRESS = 0.14;

/**
 * One key of the fight. What changes with the clock is written straight to the page every frame, without re-rendering React.
 *   what               its name in input.js
 *   left(now)          [seconds until it is ready again, seconds in total]
 *   face               a picture that fills it; `children` stand on it
 *   short, count       not enough mana; how many are left
 *   place              only under a thumb, where a key is a button
 */
function Action({ game, what, left, name, hint, count, short, color, face, place, foot, children }) {
  const ref = useRef();
  const shade = useRef();
  const text = useRef();
  const glint = useRef();
  const was = useRef({ rest: 0, share: 0, down: false });
  const hold = what === 'attack';
  useEffect(() => {
    const tick = (now) => {
      const el = ref.current;
      if (!el) return;
      const w = was.current;
      const [rest, total] = left(now);
      const share = rest > 0 ? Math.round(Math.min(1, rest / total) * 500) / 500 : 0;
      const words = rest > 0.95 ? String(Math.ceil(rest)) : rest > 0.05 && total > 1.5 ? rest.toFixed(1) : '';
      const down = hold ? !!game.input?.held.has(what) : Math.abs(now - game.pressed[what]) < PRESS;
      if (share !== w.share) shade.current.style.transform = `scaleY(${share})`;
      if (rest > 0 !== w.rest > 0) el.toggleAttribute('data-cooling', rest > 0);
      if (down !== w.down) el.toggleAttribute(hold ? 'data-held' : 'data-down', down);
      if (text.current.textContent !== words) text.current.textContent = words;
      if (w.rest > 0 && rest <= 0 && total > 1.5 && !game.calm) glint.current.animate({ opacity: [0.9, 0] }, 420);
      Object.assign(w, { rest, share, down });
    };
    game.watchers.add(tick);
    return () => game.watchers.delete(tick);
  });
  const inner = (
    <>
      <span className="slab" style={color && { '--tint': color }}>{face}</span>
      {children}
      <span className="shade" ref={shade} />
      <span className="glint" ref={glint} />
      <span className="left" ref={text} />
      {short && <ManaDrop />}
      {count !== undefined && <span className="count">{count}</span>}
      {hint && <span className="hint">{hint}</span>}
      {foot}
    </>
  );
  const cls = cx('skill', short && 'is-short', count === 0 && 'is-gone');
  if (!place) return <div ref={ref} className={cls} title={name}>{inner}</div>;
  // Around the thumb: [centre from the right edge, centre from the bottom edge, size].
  const style = { '--size': `${place[2]}px`, right: place[0] - place[2] / 2, bottom: place[1] - place[2] / 2 };
  const down = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    unlockSound();
    if (hold) game.input?.hold(what, true);
    else game.input?.tap(what, e.timeStamp);
  };
  const up = () => hold && game.input?.hold(what, false);
  return <button type="button" ref={ref} className={cls} style={style} aria-label={name} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>{inner}</button>;
}

/**
 * Where the buttons sit under the right thumb: attack in the corner, the two answers beside it, the skills in an arc
 * around them. Centres from the right and bottom edge, then the size.
 */
const THUMB = {
  attack: [42, 42, 84], dodge: [126, 38, 70], parry: [38, 126, 70],
  skills: [[108, 108, 54], [207, 38, 54], [194, 101, 54], [158, 157, 54], [102, 194, 54], [39, 202, 54]],
  health: [30, 257, 46], mana: [84, 252, 46],
};

/** Everything the hero can do. `touch` turns the row into buttons. */
function actions(game, me, touch) {
  const m = game.me;
  const at = (place) => (touch ? place : undefined);
  const picture = (id) => <Drawing id={id} art={game.painted} eager className="slab-fill" />;
  const skills = me.skills.slice(1).map((id, i) => {
    const level = me.levels[id] ?? 1;
    const s = skillAt(id, level);
    const left = (now) => [(m.ready[id] ?? 0) - now, m.waits[id] || s.cd || s.dur];
    return <Action key={id} game={game} what={`skill${i + 1}`} name={`${s.name}, level ${level}: ${skillWords(id, level)}`} hint={touch ? null : KEYS[i]} left={left} short={me.mana < s.mana} color={SKILL_COLOR[id]} face={picture(id)} place={at(THUMB.skills[i])} />;
  });
  // A keyboard shows the keys that are still free; under a thumb they would only be in the way.
  if (!touch) for (const key of KEYS.slice(skills.length)) skills.push(<div key={key} className="skill is-empty"><span className="slab" /><span className="hint">{key}</span></div>);
  const potions = [['health', me.health, 'Z', 'Health draught'], ['mana', me.manaPotions, 'X', 'Mana draught']].map(([id, n, key, name]) => (
    <Action key={id} game={game} what={id} name={name} hint={touch ? null : key} count={n} left={(now) => [n ? m.potionAt - now : 0, 6]} place={at(THUMB[id])}>
      <Flask id={id} art={game.painted} eager className="flask" />
    </Action>
  ));
  const attack = <Action game={game} what="attack" name={skillAt(me.skills[0]).name} hint={touch ? null : 'Left'} left={() => [0, 1]} face={picture(me.skills[0])} place={at(THUMB.attack)} />;
  const parry = (
    <Action game={game} what="parry" name="Parry" hint={touch ? null : 'Right'} left={(now) => [m.lockUntil - now, PARRY.recover]} color={SKILL_COLOR.parry} face={picture('parry')} place={at(THUMB.parry)} />
  );
  const dodge = (
    <Action game={game} what="dodge" name="Dodge" hint={touch ? null : 'Space'} left={(now) => [m.charges ? 0 : m.chargeAt - now, DODGE.recharge]} color={SKILL_COLOR.dodge} face={picture('dodge')} place={at(THUMB.dodge)} foot={touch && <Pips me={me} />} />
  );
  return { skills, potions, attack, parry, dodge };
}

const LOOKS = [{ className: 'skill', 'data-down': '' }, { className: 'skill', 'data-cooling': '' }, { className: 'skill is-short' }, { className: 'skill is-gone' }];
/**
 * Every picture and every look of a key, for the loading screen, too faint to see. The first one of its kind takes the
 * browser a tenth of a second, which a fight does not have.
 */
export function KeysRehearsal({ skills }) {
  return (
    <div className="absolute inset-x-0 bottom-6 flex flex-wrap justify-center gap-2.5 opacity-[0.01] will-change-[opacity]" aria-hidden="true">
      {[...skills.map(() => ({ className: 'skill' })), ...LOOKS].map((look, i) => (
        <div key={i} {...look}>
          <span className="slab"><Drawing id={skills[i] ?? skills[0]} art eager className="slab-fill" /></span>
          {!skills[i] && <Flask id={i % 2 ? 'health' : 'mana'} art eager className="flask" />}
          <span className="shade" style={{ transform: 'scaleY(0.5)' }} />
          <span className="left">0.123456789</span>
          <ManaDrop />
          <span className="count">0</span>
          <span className="hint">Q</span>
        </div>
      ))}
    </div>
  );
}

/** One of your own statuses. The time left comes straight from the game clock. */
function Worn({ game, id, until, v }) {
  const text = useRef();
  useEffect(() => {
    if (until === null) return undefined;
    const tick = (now) => {
      const words = String(Math.max(0, Math.ceil(until - now)));
      if (text.current && text.current.textContent !== words) text.current.textContent = words;
    };
    game.watchers.add(tick);
    return () => game.watchers.delete(tick);
  }, [game, until]);
  const { name, desc, bad } = STATUSES[id];
  return (
    <li className={cx('worn', bad && 'is-bad')} title={`${name}: ${desc}`}>
      <Sign id={id} className="size-6" title={name} />
      {id === 'aegis' && v > 1 && <b className="worn-count">{v}</b>}
      {until === null ? <span key="song" className="worn-left"><NoteIcon /></span> : <span key="time" className="worn-left" ref={text} />}
    </li>
  );
}
function Statuses({ game, me, className }) {
  if (!me.statuses.length) return null;
  const list = [...me.statuses].sort((a, b) => STATUSES[b.id].bad - STATUSES[a.id].bad);
  return <ul aria-label="Your statuses" className={cx('flex flex-wrap gap-1', className)}>{list.map((s) => <Worn key={s.id} game={game} {...s} />)}</ul>;
}

/** The songs in the air: which, whose, and whether you are close enough to hear them. */
function Songs({ songs, compact, className }) {
  if (!songs.length) return null;
  return (
    <ul aria-label="Songs" className={className}>
      {songs.map((o) => {
        const s = skillAt(o.s);
        // Enemies hear a dirge; the bard only has to stay close to them.
        const forFoes = !s.aid.length;
        return (
          <li key={`${o.by} ${o.s}`} className={cx('flex items-center gap-2 text-sm leading-tight font-bold [text-shadow:0_1px_3px_#1b1430]', !o.near && !forFoes && 'opacity-60')}>
            <Drawing id={o.s} className={cx('shrink-0', compact ? 'size-5' : 'size-6')} />
            <span>
              {s.name}
              {compact ? !o.near && !forFoes && ', too far' : <span className="block font-medium text-bone-dim">{o.mine ? 'You sing' : o.near || forFoes ? `${o.by} sings` : `Too far from ${o.by}`}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Pips({ me }) {
  return (
    <div className="pips flex gap-3" role="img" aria-label={`${me.charges} of ${me.maxCharges} dodges ready`}>
      {Array.from({ length: me.maxCharges }, (_, i) => <span key={i} className={cx('pip', i < me.charges && 'is-full')} />)}
    </div>
  );
}

function Boss({ boss }) {
  return (
    <div className="boss-plate mx-auto w-[min(92vw,620px)] text-center">
      <h2 className="text-3xl leading-none sm:text-4xl [text-shadow:0_2px_0_#1b1430,0_0_14px_#1b1430]">{boss.name}</h2>
      <Bar className="mt-1.5 h-4" value={boss.hp} max={boss.maxHp} label={boss.name} />
      <div className="mt-1 h-2 bg-dusk-950/80 p-px" role="meter" aria-label="Break" aria-valuemin={0} aria-valuemax={100} aria-valuenow={boss.broken ? 100 : boss.brk}>
        <i className={cx('block h-full origin-left bg-gold', boss.broken && 'animate-pulse')} style={{ transform: `scaleX(${boss.broken ? 1 : boss.brk / 100})` }} />
      </div>
      <div className="mt-1.5 flex min-h-7 flex-wrap items-center justify-center gap-x-3 gap-y-1">
        {boss.broken && <strong className="text-lg text-gold [text-shadow:0_1px_3px_#1b1430]">Broken: 50% more damage</strong>}
        {boss.statuses.map((s) => (
          <span key={s} className={cx('flex items-center gap-1 text-sm font-bold [text-shadow:0_1px_3px_#1b1430]', s === 'mark' && 'text-lg text-[#f3b4ff]')} title={STATUSES[s].desc}>
            <Sign id={s} className={s === 'mark' ? 'size-7' : 'size-6'} title={STATUSES[s].name} />
            <span className={cx('max-sm:hidden', boss.broken && 'hidden')} aria-hidden="true">{STATUSES[s].name}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** Drawings that the small bars over enemies point to, since those are not made by React. */
const Signs = memo(() => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>{FOE_SIGNS.map((id) => <g key={id} id={`sign-${id}`}><StatusIcon id={id} className="size-6" /></g>)}</defs>
  </svg>
));

/** On a phone the fight needs the room: there an ally's statuses take the place of the level. */
function Allies({ allies, compact }) {
  const signs = (a, n, size) => a.statuses.slice(0, n).map((s) => <Sign key={s} id={s} className={size} title={STATUSES[s].name} />);
  return (
    <ul className={compact ? 'grid w-36 gap-1.5' : 'grid w-52 gap-2.5'}>
      {allies.map((a) => (
        <li key={a.id} className={cx((a.down || a.offline) && 'opacity-60')}>
          <div className="flex justify-between gap-2 text-sm leading-tight font-bold [text-shadow:0_1px_3px_#1b1430]">
            <span className="truncate">{a.name}</span>
            <span className={cx('flex shrink-0 gap-0.5', a.down ? 'text-blood' : 'text-bone-dim')}>{a.offline ? 'Offline' : a.down ? 'Down' : compact ? signs(a, 4, 'size-4') : `Level ${a.level}`}</span>
          </div>
          <Bar value={a.down ? a.revive : a.hp} max={a.down ? 100 : a.maxHp} shield={a.shield} tone={a.down ? 'rise' : 'hp'} label={a.down ? `Reviving ${a.name}` : `${a.name} HP`} className={compact ? 'mt-0.5 h-2' : 'mt-1 h-2.5'} />
          {!compact && a.statuses.length > 0 && !a.down && <span className="mt-1 flex gap-1">{signs(a, 6, 'size-[18px]')}</span>}
        </li>
      ))}
    </ul>
  );
}

/** The left thumb: a stick that appears where it lands, within `area`. `left` and `rest` are where it waits, from the left and the bottom edge. */
export function Stick({ game, area = 'inset-y-0 left-0 w-1/2', left = 14, rest = '30px' }) {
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
      <div className="pointer-events-none fixed size-32 rounded-full border-2 border-bone/40 bg-dusk-950/30" style={at ? { left: at.x - 64, top: at.y - 64 } : { left, bottom: `calc(env(safe-area-inset-bottom) + ${rest})` }}>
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
  /** Nothing can be done: no key may look ready. */
  const idle = me.down || s.offline || me.statuses.some((x) => x.id === 'stun');
  return (
    <div className="pointer-events-none absolute inset-0">
      <div className={cx('edge is-focus', me.focus && 'is-on')} />
      <div className="absolute inset-x-0 top-3 px-3 sm:top-5">{s.boss && <Boss boss={s.boss} />}</div>

      <div className={cx('absolute left-3 grid justify-items-start sm:top-5 sm:left-5', touch ? 'gap-2' : 'gap-3', s.boss ? 'top-28' : 'top-3')}>
        {touch && <Me me={me} className="w-40 sm:w-52" />}
        {touch && <Statuses game={game} me={me} className="is-small max-w-[60vw] sm:max-w-52" />}
        {s.allies.length > 0 && <Allies allies={s.allies} compact={touch} />}
        <Songs songs={s.songs} compact={touch} className="grid gap-1.5" />
      </div>
      <Signs />

      {touch && <div className="pad pointer-events-auto absolute inset-0 z-0"><Stick game={game} /></div>}

      <div className={cx('pointer-events-auto absolute right-3 z-10 flex items-center gap-2 sm:top-5 sm:right-5', s.boss ? 'top-28' : 'top-3')}>
        {ping > 90 && <span className="text-sm font-bold text-gold [text-shadow:0_1px_3px_#1b1430]">{ping} ms delay</span>}
        <Button size="sm" className="!px-3" aria-pressed={sound} onClick={() => { unlockSound(); setSound(!sound); toggle(!sound); }}>{sound ? 'Sound on' : 'Sound off'}</Button>
        <Button size="sm" className="!px-3" onClick={() => setAsking(true)}>Leave</Button>
      </div>

      {s.reviving && !me.down && (
        <div className="fight-call text-xl font-bold [text-shadow:0_1px_4px_#1b1430]">
          {touch ? (
            <button type="button" className="slab slab-btn pointer-events-auto min-h-12 px-6" onPointerDown={() => game.input?.hold('revive', true)} onPointerUp={() => game.input?.hold('revive', false)} onPointerCancel={() => game.input?.hold('revive', false)}>Hold to revive {s.reviving}</button>
          ) : `Hold E to revive ${s.reviving}`}
        </div>
      )}
      {me.down && s.phase === 'live' && s.allies.some((x) => !x.down) && (
        <p className="fight-call text-2xl font-bold [text-shadow:0_1px_4px_#1b1430]">You are down. An ally can revive you.</p>
      )}

      {touch ? (
        <div className={cx('pad thumb absolute right-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-10 [&_button]:pointer-events-auto', idle && 'is-idle')}>
          {a.potions}
          {a.skills}
          {a.parry}
          {a.dodge}
          {a.attack}
        </div>
      ) : (
        <div className={cx('absolute inset-x-0 bottom-6 flex flex-col items-center gap-3', idle && 'is-idle')}>
          <Statuses game={game} me={me} className="max-w-[min(88vw,460px)] justify-center" />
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
