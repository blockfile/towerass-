import { spiritBlock } from '@ascension/shared';
import { memo, useEffect, useRef, useState } from 'react';
import { guardianLook } from '../three/guardianLooks.js';
import { Finial } from '../components/Nameplate.jsx';
import ItemBar from './ItemBar.jsx';
import { ATTACK_STYLE } from './attackStyle.js';
import { rageOf, PATTERNS, ENEMIES, ATTRS, BOUND, CLASSES, SUPERIOR, dodgeRecharge, PARRY, POTIONS, POTION_IDS, POTION_GAP, POTIONS_PER_RUN, STATUSES, stopsHero, difficultyOf, leadOf, skillAt, skillWords } from '@ascension/shared';
import { ElementIcon, Glyph, PotionIcon, SkillIcon, StatusIcon, SKILL_COLOR } from '../components/icons.jsx';
import HoverTip from '../components/HoverTip.jsx';
import SkillTip, { BindingTip } from '../components/SkillTip.jsx';
import { PropertyTip } from '../components/MonsterProfile.jsx';
import StatusTip from '../components/StatusTip.jsx';
import Experience from '../components/Experience.jsx';
import { castOffer } from './castClock.js';
import { draughtText } from '../lib/inspect.js';
import { useMe } from '../lib/me.js';
import { Bar, Button, Dialog } from '../components/ui.jsx';
import { FOE_SIGNS } from './signs.js';
import { cx, number, runTime, SLOT_KEYS as KEYS } from '../lib/format.js';
import { useMedia, usePhoneScreen } from '../lib/hooks.js';
import { boundArt } from '../art/bound.js';
import { JumpButton, Stick } from '../components/TravelActions.jsx';
import { PerformanceSettings } from '../components/ExplorationHud.jsx';
import { usePerformance } from '../lib/frameRate.js';
import FullScreenButton from '../components/FullScreenButton.jsx';
import Route from './Route.jsx';
import AtlasRoute from './AtlasRoute.jsx';
import { net } from '../net/socket.js';
import { ARC, POTION_KEYS } from './keys.js';
import { setSound, soundOn, unlockSound } from './sound.js';
import { useFight } from './store.js';
import useFace from '../lib/useFace.js';
import StairPuzzle from './StairPuzzle.jsx';
import EncounterPanel from './EncounterPanel.jsx';
import './hud.css';
import './phoneHud.css';
import { AtFeet, OnBoss, Statuses } from './Worn.jsx';

/** The drawings and pictures never change, while the numbers around them do many times a second. */
const Drawing = memo(SkillIcon);
const Flask = memo(PotionIcon);
const Sign = memo(StatusIcon);
const ManaDrop = memo(() => <svg viewBox="0 0 24 24" className="lack" aria-hidden="true"><path d="M12 2c4.5 5.7 7 9.3 7 12.8a7 7 0 0 1-14 0C5 11.3 7.5 7.7 12 2z" fill="currentColor" /></svg>);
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
function Action({ game, what, skill, free, left, name, hint, count, short, color, face, place, foot, children }) {
  const ref = useRef();
  const shade = useRef();
  const text = useRef();
  const glint = useRef();
  const was = useRef({ rest: 0, share: 0, down: false });
  const repeat = what === game.me?.repeat?.key;
  const hold = what === 'attack' || repeat;
  const bindKey = POTIONS[what] ? 'draught' : ({ attack: 'blow', dodge: 'space', parry: 'parry' })[what];
  const binding = game.me?.bound[bindKey];
  if (binding) name += ' · ' + BOUND[binding.id].name;
  const icon = boundArt[binding?.id];
  useEffect(() => {
    const tick = (now) => {
      const el = ref.current;
      if (!el) return;
      const w = was.current;
      const [rest, total] = left(now);
      const share = rest > 0 ? Math.round(Math.min(1, rest / total) * 500) / 500 : 0;
      const words = rest > 0.95 ? String(Math.ceil(rest)) : rest > 0.05 && total > 1.5 ? rest.toFixed(1) : '';
      const down = hold ? !!game.input?.held.has(what) : Math.abs(now - game.pressed[what]) < PRESS;
      if (share !== w.share) shade.current.style.setProperty('--cooldown', share * 100 + '%');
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
      <span className="slab" style={{ '--tint': color, '--edge': binding ? binding.level === 2 ? '#ffc554' : '#d49cfc' : undefined }}>
        {icon ? <img className="slab-fill" src={icon} alt="" draggable="false" /> : face}
      </span>
      {(!icon || bindKey !== 'draught') && children}
      {icon && bindKey === 'draught' && <span className={cx('draught-label absolute left-1 top-1 rounded px-1 text-xs font-bold text-white', what === 'health' ? 'bg-red-800' : what === 'fullMana' ? 'bg-purple-800' : 'bg-blue-800')}>{what === 'health' ? 'HP' : what === 'fullMana' ? 'MAX' : 'MP'}</span>}
      {bindKey === 'blow' && binding?.id === 'thirdStroke' && <span className="absolute top-0 text-xs text-gold">{'●'.repeat(game.me.strokes ?? 0)}{'○'.repeat(2 - (game.me.strokes ?? 0))}</span>}
      <span className="shade" ref={shade} />
      <span className="glint" ref={glint} />
      <span className="left" ref={text} />
      {short && <ManaDrop />}
      {count !== undefined && <span className="count">{count}</span>}
      {hint && <span className="hint">{hint}</span>}
      {foot}
    </>
  );
  const cls = cx('skill', bindKey && 'key-' + bindKey, short && 'is-short', count === 0 && 'is-gone');
  if (!place) {
    const tip = skill ? <SkillTip id={skill} game={game} hint={hint} free={free} binding={binding} /> : (
      <section>
        <header><strong>{name}</strong><kbd>{hint}</kbd></header>
        <p>{POTIONS[what] ? draughtText(what, binding) : (what === 'parry' ? 'Time a parry with a gold flash or an incoming shot to block the hit.' : 'Roll in your movement direction to evade a hit. Stand still to dodge backward.')}</p>
        {POTIONS[what] && <p className="tip-extra">{POTIONS[what].pool === 'health' ? 'HP cooldown' : 'Shared MP cooldown'} · {binding?.gap ?? POTION_GAP}s<br />Up to {POTIONS_PER_RUN} bottles of each kind per run</p>}
        <BindingTip binding={binding} />
      </section>
    );
    return <HoverTip as="div" ref={ref} className={cls} tabIndex={0} aria-label={name} tip={tip}>{inner}</HoverTip>;
  }
  // Around the thumb: [centre from the right edge, centre from the bottom edge, size].
  const style = { '--size': `${place[2]}px`, right: place[0] - place[2] / 2, bottom: place[1] - place[2] / 2 };
  const down = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    unlockSound();
    if (what === 'dodge') game.input?.hold(what, true);
    if (hold) game.input?.hold(what, true);
    game.input?.tap(what, e.timeStamp);
  };
  const up = () => (hold || what === 'dodge') && game.input?.hold(what, false);
  return <button type="button" ref={ref} className={cls} style={style} aria-label={name} onPointerDown={down} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}>{inner}</button>;
}

/**
 * Where the buttons sit under the right thumb: attack in the corner, the two answers beside it, the skills in an arc
 * around them. Centres from the right and bottom edge, then the size.
 */
const THUMB = {
  attack: [37, 37, 74], dodge: [114, 34, 62], parry: [34, 114, 62],
  skills: ARC,
  health: [88, 241, 46], mana: [142, 241, 46], fullMana: [196, 265, 46],
};

/** Everything the hero can do. `touch` turns the row into buttons. */
function actions(game, me, touch) {
  const m = game.me;
  const at = (place) => (touch ? place : undefined);
  const picture = (id) => <Drawing id={id} art={game.painted} eager className="slab-fill" />;
  const { order } = game.input;
  const skills = [];
  me.skills.slice(1).forEach((id, i) => {
    if (!id) return;
    const holding = m.repeat?.id === id && game.input.held.has(m.repeat.key);
    const free = castOffer(m.freeCasts[id], net.now(), holding);
    const key = order[i];
    const level = me.levels[id] ?? 1;
    const s = game.skill(id);
    const locked = me.lockedSkill === id;
    const blocked = me.classId === 'monk' && spiritBlock(id, me.spheres, me.fury, me.gate, me.mana);
    const costLabel = locked ? 'Equip card' : holding && !free ? s.mana + ' MP/pair' : free?.name;
    const left = (now) => [free && free.kind !== 'paid' ? 0 : (m.ready[id] ?? 0) - now, m.waits[id] || s.cd || s.dur];
    skills[key] = <Action key={id} game={game} skill={id} free={free} what={`skill${i + 1}`} name={`${s.name}, level ${level}: ${skillWords(id, level)}${blocked ? ` · ${blocked}` : ''}`} hint={touch ? null : KEYS[key]} left={left} short={locked || !!blocked || (!free && me.mana < s.mana)} foot={costLabel && <span className="free-cast absolute -top-5 rounded bg-dusk-950 px-2 text-xs font-bold whitespace-nowrap text-gold">{costLabel}</span>} color={SKILL_COLOR[id]} face={picture(id)} place={at(THUMB.skills[key])} />;
  });
  // A keyboard shows the keys that are still free; under a thumb they would only be in the way.
  if (!touch) for (const key of order.filter((key) => !skills[key])) skills[key] = <div key={key} className="skill is-empty"><span className="slab" /><span className="hint">{KEYS[key]}</span></div>;
  const potions = POTION_IDS.map(id => {
    const n = me.potions[id] ?? 0;
    if (touch && id === 'fullMana' && !n) return null;
    return (
      <Action key={id} game={game} what={id} name={POTIONS[id].name} hint={touch ? null : POTION_KEYS[id]} count={n} left={now => [n ? m.potionAt[POTIONS[id].pool] - now : 0, m.bound.draught?.gap ?? POTION_GAP]} place={at(THUMB[id])}>
        <Flask id={id} art={game.painted} eager className="flask" />
      </Action>
    );
  });
  const attack = <Action game={game} skill={me.skills[0]} what="attack" name={skillAt(me.skills[0]).name} hint={touch ? null : 'Left'} left={() => [0, 1]} face={picture(me.skills[0])} place={at(THUMB.attack)} />;
  const parry = (
    <Action game={game} what="parry" name="Parry" hint={touch ? null : 'Right'} left={(now) => [m.lockUntil - now, PARRY.recover]} color={SKILL_COLOR.parry} face={picture('parry')} place={at(THUMB.parry)} />
  );
  const dodge = (
    <Action game={game} what="dodge" name="Dodge" hint={touch ? null : game.travelling ? 'Shift' : 'Space'} left={(now) => [m.charges ? 0 : m.chargeAt - now, dodgeRecharge(m.stats)]} color={SKILL_COLOR.dodge} face={picture('dodge')} place={at(THUMB.dodge)} foot={touch && <Pips me={me} />} />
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
          {!skills[i] && <Flask id={POTION_IDS[i % POTION_IDS.length]} art eager className="flask" />}
          <span className="shade" style={{ '--cooldown': '50%' }} />
          <span className="left">0.123456789</span>
          <ManaDrop />
          <span className="count">0</span>
          <span className="hint">Q</span>
        </div>
      ))}
    </div>
  );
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

function BossMove({ attack }) {
  const { name, icon, light } = ATTACK_STYLE[attack.school];
  const bar = useRef(null);
  useEffect(() => {
    // Sample the room clock directly, including when joining mid-cast.
    let frame;
    const tick = () => {
      const left = Math.max(0, (attack.hit - net.now()) / (attack.hit - attack.at));
      bar.current.style.transform = 'scaleX(' + (1 - Math.min(left, 1)) + ')';
      if (left) frame = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(frame);
  }, [attack.at, attack.hit]);
  const cue = attack.parry ? 'Parry' : attack.shot ? 'Shots' : attack.summon ? 'Summon' : 'Dodge';
  return (
    <div className="boss-move" style={{ '--ink': light, '--cue': attack.parry ? '#ffd768' : '#ff907c' }}>
      <ElementIcon id={icon} className="boss-element" title={name} />
      <span>{name}</span>
      <b>{PATTERNS[attack.id]?.name}</b>
      <strong>{cue}</strong>
      <i ref={bar} />
    </div>
  );
}

function GuardianFinial({ right }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 76 46" className={cx('boss-finial', right && 'is-right')}>
      <path d="M76 14H45L3 3l17 15-9-1 20 13 14 2 9 11 9-11h13" fill="#091728" stroke="#eabd76" strokeWidth="1.4" />
      <path d="M12 8l34 10-3 4-18-5zM22 21l19 4 3 4-12-2z" fill="#c08846" />
      <path d="M10 6l28 8-11-1zm13 14 16 3-7 1zM60 17h16v2H60z" fill="#fce5ad" />
      <path d="M54 1 70 23 54 45 38 23Z" fill="#1c3345" stroke="#ffdb99" strokeWidth="1.4"/>
      <path d="M54 6 65 23 54 39 43 23Z" fill="var(--jewel, #107687)"/>
      <path d="M54 6 43 23h11l7-7Z" fill="var(--facet, #89f5ef)"/>
      <path d="M54 11 60 23 54 34 48 23Z" fill="var(--glimmer, #b4fffa)"/>
      <path d="M54 15 56 22 54 29 52 23Z" fill="white"/>
    </svg>
  );
}

function Boss({ game, boss, compact }) {
  const enemy = ENEMIES[boss.enemyId];
  const look = !boss.miniboss && enemy?.rank === 'boss' && guardianLook(enemy.floorId);
  const colors = look && look.floor !== 1 ? {
    '--jewel': look.accent, '--facet': look.lamp, '--glimmer': look.light,
  } : undefined;
  const Ornament = look ? GuardianFinial : Finial;
  const rage = boss.rageAt && rageOf(ENEMIES[boss.enemyId].floorId);
  return (
    <div style={colors} className={cx('boss-plate', look && 'guardian-plate', boss.miniboss && 'is-mini', (rage || boss.miniRageAt) && 'is-enraged', boss.wounded && 'is-wounded', boss.broken && 'is-broken')}>
      {boss.arriving && <div className="guardian-epithet">{boss.title}</div>}
      <div className="boss-title">
        {compact && rage && !boss.countdown ? <span className="rage-badge" role="status">Enraged<br/>+{rage.boost}%<span className="sr-only"> speed and damage</span></span> :
          <span className="boss-level">{boss.miniboss && <small>Miniboss</small>}Lv. {boss.level}</span>}
        <h2 className="truncate">
          <HoverTip data-inspect="" tabIndex={0} showOnPress className="pointer-events-auto" tip={<PropertyTip foe={ENEMIES[boss.enemyId]} />}>{boss.name}</HoverTip>
        </h2>
        <strong>{Math.max(boss.hp > 0 ? 1 : 0, Math.round(boss.hp / boss.maxHp * 100))}%</strong>
      </div>
      <div className="boss-track">
        <Bar className="boss-health" value={boss.hp} max={boss.maxHp} label={boss.name} showValue />
        <Ornament /><Ornament right />
      </div>
      <div className="boss-poise">
        <span>Break</span>
        <div className="grow" role="meter" aria-label="Break" aria-valuemin={0} aria-valuemax={100} aria-valuenow={boss.broken ? 100 : boss.brk}>
          <i className={cx('block h-full origin-left bg-gold', boss.broken && 'animate-pulse')} style={{ transform: 'scaleX(' + (boss.broken ? 1 : boss.brk / 100) + ')' }} />
        </div>
        <span>{boss.broken ? 100 : boss.brk}%</span>
      </div>
      {(rage || boss.miniRageAt || boss.attack || boss.incoming || boss.wounded || boss.pressure > 0 || boss.broken || boss.searches || boss.statuses.length > 0) && (
        <div className="boss-effects flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          {boss.countdown > 0 && <div className="rage-windup" role="alert">
            <b>Rage in {boss.countdown}s</b><span>Immune · Heals {rage.heal}%</span>
          </div>}
          {boss.miniRageAt && <span className="rage-flag" role="status">Enraged{!compact && <b>Faster attacks</b>}</span>}
          {boss.attack && <BossMove attack={boss.attack} />}
          {boss.incoming && (
            <span role="alert" className="boss-alert">
              <HoverTip data-inspect="" className="boss-warning" tip={<StatusTip id={boss.incoming} source="Incoming" />}>
                <Sign id={boss.incoming} className="size-5" />
                {boss.incoming === 'frightened' ? 'Fear' : STATUSES[boss.incoming].name}
              </HoverTip>
            </span>
          )}
          {!compact && rage && !boss.countdown && <span className="rage-flag" role="status">Enraged <b>+{rage.boost}% speed &amp; damage</b></span>}
          {!rage && boss.wounded && !game.encounters.some(e => e.phase) && <span role="status" className="boss-phase">Phase 2<span className="sr-only"> · Wounded, new attacks</span></span>}
          {boss.pressure > 0 && <strong className="boss-pressure">Boss hits +{boss.pressure}%</strong>}
          {boss.broken && <strong className={cx('text-gold [text-shadow:0_1px_3px_#1b1430]', compact ? 'text-sm' : 'text-lg')}>{compact ? 'Broken' : 'Broken: 50% more damage'}</strong>}
          {boss.searches && <strong className={cx('text-[#c9b8ff] [text-shadow:0_1px_3px_#1b1430]', compact ? 'text-sm' : 'text-lg')}>{compact ? 'Searching' : 'Searching for you'}</strong>}
          <OnBoss game={game} statuses={boss.statuses.slice(0, compact ? 5 - (boss.broken || boss.searches) : 8)} className={compact && 'is-small'} />
        </div>
      )}
    </div>
  );
}

/** Drawings that the small bars over enemies point to, since those are not made by React. */
const Signs = memo(() => (
  <svg width="0" height="0" className="absolute" aria-hidden="true">
    <defs>{FOE_SIGNS.map((id) => <g key={id} id={`sign-${id}`}><StatusIcon id={id} className="size-6" /></g>)}</defs>
  </svg>
));

function PartyPulse({ allies, expand }) {
  const down = allies.filter(a => a.down).length;
  return <button type="button" className="party-pulse" onClick={expand} aria-label="Show party health and HUD details">
    <Glyph id="party" className="size-4" />
    <span>{down ? down + ' down' : allies.length + 1}</span>
    {allies.map(a => <i key={a.id} data-down={a.down || a.offline || undefined}>
      <i style={{ width: Math.ceil(100 * a.hp / a.maxHp) + '%', background: a.hp <= .35 * a.maxHp ? '#ff7473' : undefined }} />
    </i>)}
    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.6" d="m2 4 4 4 4-4" /></svg>
  </button>;
}

function Allies({ game, allies, compact, selected }) {
  const support = game.me?.helps;
  const pick = (e, id) => {
    if (e.detail) e.currentTarget.blur();
    game.selectAlly(id);
  };
  const large = allies.length > 4 || allies.some((a) => a.marker);
  const slim = compact || large;
  const signs = (a, n, size) => a.statuses.slice(0, n).map((s) => (
    <HoverTip key={s} data-inspect="" aria-label={STATUSES[s].name}
      tip={<StatusTip game={game} id={s} source={a.name} {...game.units.get(a.id)?.st.get(s)} />}>
      <Sign id={s} className={size} />
    </HoverTip>
  ));
  return (
    <ul aria-label="Party health" data-support={support ? '' : undefined} className={cx('grid hud-allies', support && 'hud-support', large ? 'hud-allies-large w-52 gap-1' : compact ? 'w-36 gap-1.5' : 'w-52 gap-2.5')}>
      {support && <li className="support-controls">
        <span>Target</span>
        <button type="button" aria-pressed={selected == null} title="Clear selection and aim at a hero" onClick={(e) => pick(e, null)}>Aim</button>
        <button type="button" aria-pressed={selected === game.me.id} onClick={(e) => pick(e, game.me.id)}>Self</button>
      </li>}
      {allies.map((a) => (
        <li key={a.id} className={cx('min-w-0', support && 'support-ally', selected === a.id && 'is-target', (a.down || a.offline) && 'opacity-60')}>
          {support && <button type="button" disabled={a.offline} aria-pressed={selected === a.id} aria-label={`Target ${a.name}${a.linked ? ', protected by you' : ''}`} onClick={(e) => pick(e, a.id)} />}
          <div className="flex justify-between gap-2 text-sm leading-tight font-bold [text-shadow:0_1px_3px_#1b1430]">
            <span className="truncate" title={a.name}>{a.linked && <StatusIcon id="oath" className="mr-1 inline-block size-4 align-middle" />}{selected === a.id && <span className="mr-1 text-verdigris">◆</span>}{a.marker && <span className="mr-1 text-gold tabular-nums">{a.marker}</span>}{a.name}</span>
            <span className={cx('flex shrink-0 gap-0.5', a.down ? 'text-blood' : 'text-bone-dim')}>{a.offline ? 'Offline' : a.down ? 'Down' : support ? <>
              <span className="support-range">{a.distance} m</span>
              <b className={a.hp < a.maxHp * 0.35 ? 'text-blood' : 'text-bone'}>{Math.ceil(100 * a.hp / a.maxHp)}%</b>
            </> : slim ? signs(a, large && compact ? 2 : 4, 'size-4') : `Level ${a.level}`}</span>
          </div>
          <Bar value={a.hp} max={a.maxHp} shield={a.shield} tone="hp" label={`${a.name} HP`} className={slim ? 'mt-0.5 h-2' : 'mt-1 h-2.5'} />
          {(!slim || support) && a.statuses.length > 0 && !a.down && <span className={support ? 'support-status' : 'mt-1 flex gap-1'}>{signs(a, slim ? 2 : 6, slim ? 'size-4' : 'size-[18px]')}</span>}
        </li>
      ))}
    </ul>
  );
}

const HUD_SIZES = ['Auto', 'Large', 'Compact'];
const SIZE_KEY = 'ascension.hudSize';
function readSize() {
  try {
    const value = localStorage.getItem(SIZE_KEY);
    if (HUD_SIZES.includes(value)) return value;
  } catch { /* Continue with automatic sizing when storage is disabled. */ }
  return HUD_SIZES[0];
}

// EXP changes when the room awards loot. The live HP and mana below update every frame.
const CombatExperience = memo(function CombatExperience() {
  const { data } = useMe();
  return <Experience character={data?.character} combat />;
});

function CombatStats({ base, bonus, attrs, recovery }) {
  return (
    <section>
      <header><strong>Combat stats</strong></header>
      <table className="combat-stats">
        <thead><tr><th>Stat</th><th>Trained</th><th>Job</th><th>Buff</th><th>Total</th></tr></thead>
        <tbody>{ATTRS.map(k => {
          const buff = attrs[k] - base[k];
          return (
            <tr key={k} className={buff ? 'is-buffed' : undefined}>
              <th scope="row">{k.toUpperCase()}</th>
              <td>{base[k] - bonus[k]}</td>
              <td className="text-verdigris">{bonus[k] ? '+' + bonus[k] : '0'}</td>
              <td>{buff > 0 && '+'}{buff}</td>
              <td className="text-gold">{attrs[k]}</td>
            </tr>
          );
        })}</tbody>
      </table>
      {recovery > 0 && <p className="tip-extra text-verdigris">Recovering {100 * recovery}% of maximum HP per second</p>}
    </section>
  );
}

const HeroMedallion = memo(function HeroMedallion({ id, look, level }) {
  const src = useFace(id, look);
  return (
    <div className="hero-rank" aria-label={'Level ' + level}>
      <div className="hero-portrait">{src ? <img draggable="false" src={src} alt="" /> : <Glyph id="tower" className="size-7" />}</div>
      <svg aria-hidden="true" viewBox="0 0 84 84" fill="none">
        <circle cx="42" cy="42" r="39" stroke="#bc8952" />
        <circle cx="42" cy="42" r="36" stroke="#ffdc92" strokeWidth="2" strokeDasharray="49 8" transform="rotate(6 42 42)" />
        <path d="m16 14 20-9 6-4 6 4 20 9-21-6-5 5-5-5Z" fill="#f5ce83" />
        <path d="M42 3 46 7 42 11 38 7Z" fill="#45d9d1" stroke="#815339" />
        <path d="m8 49 8 12 12 7h28l12-7 8-12-3 13-13 11H24L11 62Z" fill="#785437" stroke="#f3c574" />
      </svg>
      <strong><small>Lv.</small> {level}</strong>
    </div>
  );
});

function Me({ me, hero, orbs }) {
  const tip = hero?.baseAttrs && hero.jobBonus && me.attrs &&
    <CombatStats base={hero.baseAttrs} bonus={hero.jobBonus} attrs={me.attrs} recovery={me.recovery} />;
  return (
    <div className={cx('hud-hero', orbs && 'has-orbs', !me.down && me.hp <= me.maxHp * 0.25 && 'is-critical')}>
      <HeroMedallion id={me.classId} look={hero?.u.view.look} level={me.level} />
      <div className="min-w-0 grow">
        <HoverTip as="div" className="hero-name" showOnPress tabIndex={0} tip={tip}>
          <strong className="truncate">{me.name}</strong>
          {me.classId === 'monk'
            ? <span className="spirit-meter" data-fury={me.fury} aria-label={me.spheres + ' of 5 Spirit Spheres'}>
                {Array.from({ length: 5 }, (_, i) => <i key={i} data-lit={me.spheres > i} />)}
                {me.drained ? 'Drain' : me.fury ? me.gate ? 'Gate' : 'Fury' : ''}
              </span>
            : <span className="hero-class">{SUPERIOR[hero?.u.view.look?.job]?.name ?? CLASSES[me.classId].name}</span>}
          {me.shield > 0 && <span className="hero-shield" aria-label={number(me.shield) + ' shield'}><Sign id="shield" className="size-4" />+{number(me.shield)}</span>}
        </HoverTip>
        {!orbs && <>
          <div className={cx('hud-vital', me.recovery > 0 && 'is-recovering')}><b><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 18 2 10 1 6l3-4h4l2 2 2-2h4l3 4-1 4Z" /></svg><span>HP</span></b><Bar value={me.hp} max={me.maxHp} shield={me.shield} showValue label={me.recovery ? `Your HP, recovering ${me.recovery * 100}% per second` : "Your HP"} className="grow" /></div>
          <div className="hud-vital"><b><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0 17 11 16 16 10 20 4 16 3 11Z" /></svg><span>MP</span></b><Bar value={Math.floor(me.mana)} max={me.maxMana} showValue tone="mana" label="Your mana" className="grow" /></div>
        </>}
      </div>
      <CombatExperience />
    </div>
  );
}

function RunClock() {
  const [elapsed, setElapsed] = useState(() => runTime(net.now()));
  useEffect(() => {
    const timer = setInterval(() => setElapsed(runTime(net.now())), 500);
    return () => clearInterval(timer);
  }, []);
  return <span className="run-clock" role="timer" aria-label="Run time">{elapsed}</span>;
}

function HudTools({ game, minimal, onDetails, arena, floor, monsterLevel, difficulty, size, onSize, sound, onSound, onLeave, ping }) {
  const [performanceOpen, setPerformanceOpen] = useState(false);
  const { meter } = usePerformance();
  return (
    <div className="hud-tools">
      {performanceOpen && <Dialog open title="Performance" onClose={() => setPerformanceOpen(false)}
        className="display-sheet">
        <Button className="settings-done" size="sm" onClick={() => setPerformanceOpen(false)}>Done</Button>
        <PerformanceSettings />
      </Dialog>}
      <div className="hud-tool-row">
        <FullScreenButton className="hud-full-screen" />
        <button type="button" onClick={() => game.view.switchView()} aria-label="Switch camera view"
          className={game.view.iso ? 'is-iso' : undefined}
          title={(game.view.allowIso ? 'Follow / Overhead / Isometric' : 'Switch camera view') + ' (B) · Middle drag or Alt + drag to orbit · Scroll to zoom'}>
          {game.view.iso && <span className="lens-note">Isometric</span>}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h5l2-3h4l2 3h5v14H3z"/><circle cx="12" cy="13" r="4"/></svg>
        </button>
        <button type="button" onClick={onSize} aria-label={'HUD size: ' + size} title={'HUD size: ' + size + ' · Click to change'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM6 9h5m-5 3h3m5 3h4" /></svg>
          <span>{size}</span>
        </button>
        <button type="button" aria-label="Performance settings" title="Performance settings" aria-haspopup="dialog" onClick={() => setPerformanceOpen(true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6M5 13h1m6-7v1m6 6h1" /><circle cx="12" cy="14" r="1.4" /></svg>
        </button>
        <button type="button" aria-pressed={sound} onClick={onSound} aria-label={sound ? 'Sound on' : 'Sound off'} title={sound ? 'Mute sound' : 'Enable sound'}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-5v16l-5-5H3z"/><path d={sound ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'} /></svg>
        </button>
        <button type="button" aria-label="Leave" title="Leave" onClick={onLeave}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4H4v16h8M9 12h12m-5-5 5 5-5 5" /></svg><span>Leave</span>
        </button>
        {onDetails && <button type="button" className="hud-details" aria-expanded={!minimal}
          aria-label={minimal ? 'Show HUD details and controls' : 'Hide HUD details'} onClick={onDetails}>
          <svg viewBox="0 0 24 24" aria-hidden="true">{minimal
            ? <path strokeWidth="4" strokeLinecap="round" d="M5 12h.1m6.9 0h.1m6.9 0h.1" />
            : <path d="m5 15 7-7 7 7" />}</svg>
        </button>}
      </div>
      <div className="hud-floor">
        <RunClock />
        {!meter && ping > 90 && <span className="hud-latency">{ping} ms</span>}
        {arena ? <b>Player vs player</b> : <><div className="hud-location"><Glyph id="tower" className="size-4" /> Floor {floor} · Lv. {monsterLevel}</div>
        <b>{difficultyOf(difficulty).name}</b></>}
      </div>
    </div>
  );
}

/** Uses the same room clock and release time as the cast animation. */
function CastBar({ game, touch }) {
  const bar = useRef(null);
  const label = useRef(null);
  const remaining = useRef(null);
  const fill = useRef(null);
  useEffect(() => {
    const tick = (now) => {
      const cast = game.me?.u.casting;
      const el = bar.current;
      if (!el) return;
      const until = cast?.channelUntil ?? cast?.hit;
      el.hidden = !cast || game.over || now >= until;
      if (el.hidden) return;
      const channeling = cast.channelUntil && now >= cast.hit;
      const left = (channeling ? until : cast.hit) - now;
      const progress = channeling ? left / (until - cast.hit) : Math.max(0, 1 - left / (cast.hit - cast.at));
      const name = (channeling ? 'Channeling · ' : '') + skillAt(cast.s).name;
      el.classList.toggle('is-channeling', Boolean(channeling));
      if (label.current.textContent !== name) {
        label.current.textContent = name;
        el.setAttribute('aria-label', channeling ? name : 'Casting ' + name);
      }
      remaining.current.textContent = left.toFixed(2) + ' s';
      el.setAttribute('aria-valuenow', Math.round(progress * 100));
      fill.current.style.transform = 'scaleX(' + progress + ')';
    };
    game.watchers.add(tick);
    return () => game.watchers.delete(tick);
  }, [game]);
  return (
    <div ref={bar} hidden role="progressbar" aria-label="Casting" aria-valuemin="0" aria-valuemax="100"
      className={cx('spell-cast', touch && 'is-touch')}>
      <div className="flex items-center justify-between gap-2">
        <svg className="cast-sigil" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M10 0 12.8 7.2 20 10l-7.2 2.8L10 20l-2.8-7.2L0 10l7.2-2.8z" />
        </svg>
        <span className="grow truncate font-bold" ref={label} />
        <span className="shrink-0 tabular-nums text-gold" ref={remaining} />
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/60"><div ref={fill} className="h-full origin-left" /></div>
    </div>
  );
}

function Reservoir({ kind, value, max, recovery = 0 }) {
  const hp = kind === 'life';
  const label = hp ? 'HP' : 'MP';
  const level = Math.max(0, Math.min(1, value / Math.max(1, max)));
  return (
    <span className={'reservoir ' + kind} role="meter" aria-label={hp ? 'Your HP' : 'Your mana'}
      aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.floor(value)}
      aria-valuetext={Math.floor(value) + ' of ' + max + (recovery ? ', recovering ' + recovery * 100 + '% per second' : '')}>
      <span className="glass">
        <span className="elixir" style={{height: (level * 100) + '%'}} />
        <span className="reading">
          <small>{label}{recovery > 0 && <i>+</i>}</small>
          <b>{number(Math.floor(value))}</b>
          <small>{number(max)}</small>
        </span>
      </span>
      <svg viewBox="0 0 100 100" fill="none" stroke="currentColor">
        <circle cx="50" cy="50" r="44" strokeDasharray="1 4.76" strokeWidth="3" />
        <circle cx="50" cy="50" r="40" strokeWidth=".7" />
        <path d="M13 28Q19 6 46 5L50 0 54 5Q81 6 87 28Q73 8 54 10L50 16 46 10Q27 8 13 28Z" fill="#694020"/>
        <path d="M9 62Q15 84 44 89L50 83 56 89Q85 84 91 62L87 81 74 86 69 93 57 93 50 100 43 93 31 93 26 86 13 81Z" fill="#382724" />
        <path d="M50 3L54 8 50 13 46 8Z M50 86L55 91 50 97 45 91Z" fill="var(--ruby)" />
        <path d="M12 69L33 88M88 69L67 88M5 40L9 51 5 60 1 51Z M95 40L99 51 95 60 91 51Z" fill="#97663a"/>
      </svg>
    </span>
  );
}

export default function Hud({ game, leave, chatSlot }) {
  const s = useFight();
  const touch = useMedia('(hover: none) and (pointer: coarse)');
  const roomForOrbs = useMedia(game.onApproach ? '(min-width: 1280px) and (min-height: 560px)' : '(min-width: 1100px) and (min-height: 560px)');
  const phoneScreen = usePhoneScreen();
  const phone = touch && phoneScreen;
  const [details, setDetails] = useState(() => {
    try { return localStorage.getItem('ascension.phoneDetails') === 'on'; } catch { return false; }
  });
  const toggleDetails = () => {
    setDetails(!details);
    try { localStorage.setItem('ascension.phoneDetails', details ? 'off' : 'on'); } catch { /* Session only. */ }
  };
  const minimal = phone && !details;
  const [size, setSize] = useState(readSize);
  const changeSize = () => {
    const next = HUD_SIZES[(HUD_SIZES.indexOf(size) + 1) % HUD_SIZES.length];
    setSize(next);
    try { localStorage.setItem(SIZE_KEY, next); } catch { /* Session only. */ }
  };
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
  const vault = !game.arenaMode && game.floorId === 1;
  const a = actions(game, me, touch);
  const pocket = touch || !game.actionsReady;
  const orbs = vault && roomForOrbs && !pocket;
  /** Nothing can be done: no key may look ready. */
  const idle = me.down || s.offline || me.statuses.some((x) => stopsHero(x.id));
  const canSwitch = s.bar && (s.bar.keys.some(k => k?.gear && !k.missing) || (me.classId === 'archer' && (s.bar.quiver || Object.values(s.bar.arrows ?? {}).some(Boolean))));
  const items = canSwitch && !s.puzzle && !game.over && <ItemBar game={game} bar={s.bar} compact={pocket} touch={touch} idle={idle} boss={ENEMIES[s.boss?.enemyId]} />;
  return (
    <div className={cx('combat-hud pointer-events-none absolute inset-0', vault && 'vault-hud', touch && 'uses-touch', minimal && 'is-minimal', s.boss && 'has-boss', game.onSpan && 'on-span', game.onApproach && 'on-road')} data-size={size}>
      <div className={cx('edge is-focus', me.focus && 'is-on')} />
      <div className={cx('edge is-unseen', me.statuses.some((x) => x.id === 'veil') && 'is-on')} />
      <AtFeet game={game} me={me} />
      {touch && <CastBar game={game} touch />}
      {s.boss && <Boss game={game} boss={s.boss} compact={touch} />}

      <div className="hud-party" data-grouped={s.allies.length > 0 || undefined}>
        <Me me={me} hero={game.me} orbs={orbs} />
        <Statuses game={game} me={me} className="is-small max-w-full" />
        {s.allies.length > 0 && (minimal && !game.me.helps
          ? <PartyPulse allies={s.allies} expand={toggleDetails} />
          : <Allies game={game} selected={s.allyId} allies={s.allies} compact={touch || game.onSpan} />)}
        <Songs songs={s.songs} compact={touch} className="grid gap-1.5" />
      </div>
      <Signs />
      {!s.arena && (game.path?.navigation
        ? <AtlasRoute game={game} touch={touch} remaining={s.remaining} miniboss={s.boss?.miniboss} />
        : <Route game={game} touch={touch} remaining={s.remaining} />)}
      {!game.over && s.encounters.length > 0 && <EncounterPanel game={game} encounters={s.encounters} />}
      {touch && game.onApproach && !game.over && (
        <div className="travel-row">
          <div className="travel-chat-slot" ref={chatSlot} />
        </div>
      )}
      {game.me && (!game.path || game.stage === 'wave') && (
        <div className="hud-bound">
          {s.exposure > 0 && <div className="text-gold"><span className="max-sm:sr-only">Enemies take </span>+{s.exposure}% damage</div>}
          {Object.entries(game.me.bound).map(([key, b]) => <div key={key}>{key === 'space' && !touch ? (game.travelling ? 'Shift' : 'Space') : ({ space: 'Dodge', parry: 'Parry', blow: 'Attack', draught: 'Potion', help: 'Resurrection' })[key]} · {BOUND[b.id].name}</div>)}
        </div>
      )}

      {touch && <div className="pad pointer-events-auto absolute inset-0 z-0"><Stick game={game} canSprint={game.travelling} rest="var(--stick-rest, 30px)" /></div>}

      <HudTools game={game} minimal={minimal} onDetails={phone ? toggleDetails : null} arena={s.arena} floor={s.floorId} monsterLevel={s.monsterLevel} difficulty={s.difficultyId} size={size} onSize={changeSize} sound={sound} ping={ping}
        onSound={() => { unlockSound(); setSound(!sound); toggle(!sound); }} onLeave={() => setAsking(true)} />

      {!s.arena && me.down && s.phase === 'live' && s.allies.some((x) => !x.down) && (
        <p className="fight-call text-2xl font-bold [text-shadow:0_1px_4px_#1b1430]">You’re down. Await resurrection or a clear.</p>
      )}

      {pocket && items}
      {!game.actionsReady ? null : touch ? (
        <div className={cx('pad thumb absolute right-3 bottom-[calc(env(safe-area-inset-bottom)+12px)] z-10 [&_button]:pointer-events-auto', idle && 'is-idle')}>
          {game.travelling && !game.over && <JumpButton jump={e => game.input.tap('jump', e.timeStamp)} />}
          {a.potions}
          {a.skills}
          {a.parry}
          {a.dodge}
          {a.attack}
        </div>
      ) : (
        <div className={cx('hud-dock', idle && 'is-idle')}>
          <CastBar game={game} />
          {items}
          <div className="hud-keys" role="group" aria-label="Combat actions">
            {orbs && <>
              <Reservoir kind="life" value={me.hp} max={me.maxHp} recovery={me.recovery} />
              <Reservoir kind="mana" value={me.mana} max={me.maxMana} />
            </>}
            <div className="hud-pot"><span className="hud-group-title">Potions</span>{a.potions}</div>
            <div className="hud-attack"><span className="hud-group-title">Attack</span>{a.attack}</div>
            <div className="hud-spells"><span className="hud-group-title">Skills</span>{a.skills}</div>
            <div className="hud-defense"><span className="hud-group-title">Defense</span>{a.parry}{a.dodge}<Pips me={me} /></div>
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

      {s.puzzle && !game.over && !s.offline && <StairPuzzle puzzle={s.puzzle} floorId={s.floorId} me={game.me.id} leave={() => setAsking(true)} />}

      {s.offline && (
        <div className="absolute inset-x-0 top-1/2 text-center" role="alert">
          <p className="text-3xl font-bold [text-shadow:0_1px_6px_#1b1430]">Connection lost. Reconnecting…</p>
          {!s.arena && !s.allies.length && <p className="mt-2 text-lg [text-shadow:0_1px_4px_#1b1430]">The fight is paused and waits a minute for you.</p>}
        </div>
      )}

      <Dialog
        open={asking}
        onClose={() => setAsking(false)}
        title="Leave this fight?"
        actions={<><Button onClick={() => setAsking(false)}>Keep fighting</Button><Button variant="danger" onClick={() => { setAsking(false); leave(); }}>Leave the fight</Button></>}
      >
        {s.arena ? <p>You’ll leave the arena and give up your score. Your inventory and dungeon progress stay the same.</p>
          : <p>It counts as a defeat. You keep half the EXP and Gold for the progress made, and no loot. The fight goes on while you decide.</p>}
      </Dialog>
    </div>
  );
}
