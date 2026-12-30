import { missingSkill } from '@ascension/shared';
import { Fragment, useState } from 'react';
import {
  cardSkill, CHAIN_TIME, ELEMENTS, GUARDIAN_FLOORS, HEALING, healingPower, usesHealingPower, HELP_SHARE, JOB_MAX, LOAN_PRICE, PER_POINT, SKILLS,
  STATS, attackStat, spellBonus, channelDuration, helpStatsOf, isActive, placeOfSkill, skillAt, skillMilestones, skillOf,
  skillText, raisedLimit, targetedAid, spellTiming, cooldownSeconds, statFactor, statsOf, supportStat,
} from '@ascension/shared';
import { cx } from '../lib/format.js';
import { buffInfo } from '../lib/inspect.js';
import { compare, gains } from '../lib/skillFacts.js';
import { ElementIcon, Glyph, SKILL_COLOR, StatusIcon } from './icons.jsx';
import SkillArea, { hasArea } from './SkillArea.jsx';
import { useSpots } from './keys.js';
import { SkillTile, standing } from './SkillTree.jsx';
import { Button, Dialog } from './ui.jsx';

/** A number as it is, and in green what the next level makes of it, or has made of it. */
const Grows = ({ now, next, word = 'next level' }) => (
  <>
    <strong className="text-bone">{now}</strong>
    {next && <strong className="ml-1 bg-verdigris/15 px-1 text-verdigris"><span className="sr-only">, {word} </span>{next}</strong>}
  </>
);

function Track({ level, max, id }) {
  return (
    <span className="mt-2 flex h-3 items-end gap-1" aria-hidden="true">
      {Array.from({ length: max }, (_, i) => (
        <i key={i} className={cx('flex-1', max > 5 && (i + 1) % 5 === 0 ? 'h-3' : 'h-1.5')} style={{ background: i < level ? SKILL_COLOR[id] ?? 'var(--color-dusk-300)' : 'var(--color-dusk-700)' }} />
      ))}
    </span>
  );
}

/** The selected skill at a glance: its picture, large and always in colour, its name, its element and how far it has come. `raised` strikes it. */
export function SkillHead({ c, id, raised }) {
  const level = c.skills[id] ?? 0;
  const { name, max, element } = SKILLS[id];
  const buff = buffInfo(skillAt(id, c.castRanks?.[id] ?? (level || 1)));
  return (
    <div className="skill-head">
      <SkillTile key={`${id} ${raised}`} id={id} eager className={raised ? 'is-raised' : 'is-new'} />
      <div>
        <h2 className="text-3xl">{name}</h2>
        <div className="mt-1 flex flex-wrap items-center gap-x-3">
          {SKILLS[id].kind === 'passive' && <span className="font-bold text-verdigris">Passive</span>}
          {element && <p className="flex items-center gap-1.5 font-bold"><ElementIcon id={element} className="size-5" />{ELEMENTS[element].name}</p>}
          {buff && <span className="flex items-center gap-1 font-bold text-verdigris"><StatusIcon id={buff.id} className="size-5" />{buff.party ? 'Party buff' : 'Self buff'}</span>}
          <p className="text-bone-dim" role="status">{c.grantedSkill === id ? 'The Last Usher · Rank 1' : level ? `Level ${level} of ${max}` : 'Not learned'}</p>
        </div>
        {c.grantedSkill !== id && <Track level={level} max={max} id={id} />}
      </div>
    </div>
  );
}

const Swatch = ({ className, children }) => <li className="flex items-center gap-2"><i className={cx('inline-block size-3.5 shrink-0', className)} />{children}</li>;

/**
 * What a level changes, in numbers and as an area on the ground. Before the skill is learned: what ten levels make of it.
 * `from` is the level it has just come from: then what the point has bought stands beside what the next one would bring.
 */
function Upgrade({ id, level, from = 0, lookup }) {
  const { max } = SKILLS[id];
  // What is drawn: the area as it was, and in green what the point adds or has added.
  const base = from || Math.max(1, level);
  const next = level && level < max ? level + 1 : null;
  const levels = !level ? [1, max] : [from, level, next].filter(Boolean);
  const rows = levels.length > 1 ? compare(id, levels, lookup) : [];
  const words = from ? gains(id, from, level) : [];
  const area = hasArea(id);
  // Passives have no table. Their sentence says what has changed.
  const told = from > 0 && !rows.length;
  if (!rows.length && !area && !told) return null;
  const plus = from ? level : next;
  const fresh = (i) => (level ? levels[i] === (from ? level : next) : i > 0);
  return (
    <section className={cx('skill-upgrade @container', from > 0 && 'is-fresh')} style={{ '--tint': SKILL_COLOR[id] }} aria-live="polite">
      {from > 0 && <h3 className="text-2xl text-verdigris">Raised to level {level}</h3>}
      {words.map((w) => <p key={w} className="my-1 font-bold">New: {w}</p>)}
      {told && <p>{skillText(id, from, lookup).map((p, i) => (typeof p === 'string' ? p : <Grows key={i} {...p} word="now" />))}</p>}
      <div className="flex flex-col gap-x-4 gap-y-3 @min-[24rem]:flex-row-reverse @min-[24rem]:items-start">
        {rows.length > 0 && (
          <table className="w-full self-start text-sm">
            <thead>
              <tr className="text-dusk-300">
                <td />
                {levels.map((l) => <th key={l} scope="col" className={cx(l === level && 'text-bone')}>{l === level && !from ? 'Now' : `Level ${l}`}</th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ name, at }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {at.map((x, i) => <td key={levels[i]} className={cx(fresh(i) && x !== at[i - 1] ? 'font-bold text-verdigris' : i && x === at[i - 1] ? 'text-dusk-300' : 'text-bone')}>{x}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {area && (
          <div className="flex flex-wrap items-center gap-3 @min-[24rem]:w-27 @min-[24rem]:shrink-0 @min-[24rem]:flex-col @min-[24rem]:items-start @min-[24rem]:gap-2">
            <SkillArea id={id} level={base} next={plus} grow={from > 0} className="size-27 shrink-0" />
            <ul className="grid gap-0.5 text-sm leading-snug whitespace-nowrap text-bone-dim">
              <Swatch className="skill-ground">Level {base}</Swatch>
              {plus && <Swatch className="bg-verdigris">Level {plus} {from ? 'added' : 'adds'}</Swatch>}
              {(plus ?? base) < max && <Swatch className="border-2 border-dashed border-dusk-300">Level {max}</Swatch>}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/** What stands between this hero and the next level of the skill, and what to do about it. */
function Missing({ c, id, block, onPick }) {
  const { opens } = placeOfSkill(id);
  const needs = missingSkill(c.skills, id);
  const has = needs && (c.skills[needs.id] ?? 0);
  if (block === 'max') return <p className="text-gold">This is as good as it gets.</p>;
  if (block === 'way') return <p className="text-bone-dim">Reset skills to choose this way.</p>;
  if (block === 'loans') return <p className="text-bone-dim">{c.jobLevel < 50 ? 'A second loan opens at job 50.' : 'Reset skills to change your borrowed skills.'}</p>;
  if (block === 'points') {
    if (SKILLS[id].lent) return <p className="text-bone-dim">Borrowing costs {LOAN_PRICE} points. You have {c.points}.</p>;
    const guardian = GUARDIAN_FLOORS.find((f) => !c.progress[f]);
    const ways = [c.jobLevel < JOB_MAX && `${c.jobLevel + 1 === JOB_MAX ? 2 : 1} at job level ${c.jobLevel + 1}`, guardian && `2 on your first clear of floor ${guardian}`].filter(Boolean);
    return <p className="text-bone-dim">{ways.length ? `No points left. Earn ${ways.join(', or ')}.` : 'You have spent every point there is.'}</p>;
  }
  return (
    <ul className="grid gap-1 text-bone-dim">
      {c.jobLevel < opens && <li>Opens at job {opens}. You are at job {c.jobLevel}.</li>}
      {needs && has < needs.level && (
        <li>
          Needs <button type="button" className="font-bold text-bone underline underline-offset-4" onClick={() => onPick(needs.id)}>{SKILLS[needs.id].name}</button> at level {needs.level}. {has ? `Yours is at ${has}.` : 'You have not learned it.'}
        </li>
      )}
    </ul>
  );
}

function OnKey({ c, id, onOff, onAsk }) {
  const at = c.slots.indexOf(id);
  const s = useSpots();
  const link = 'min-h-8 font-bold underline underline-offset-4 pointer-coarse:min-h-11';
  if (at < 0) return <p className="text-bone-dim">On no {s.one}, so you cannot use it in a fight. <button type="button" className={cx(link, 'text-ember')} onClick={onAsk}>Choose a {s.one}</button></p>;
  return (
    <p className="flex flex-wrap items-baseline gap-x-4 text-bone-dim">
      On {s.at(at)}.
      <button type="button" className={cx(link, 'text-bone')} onClick={onAsk}>Change the {s.one}</button>
      <button type="button" className={cx(link, 'text-bone')} onClick={onOff}>Take it off</button>
    </p>
  );
}

const pct = (n) => `${Math.round(n * 10000) / 100}%`;

/** The skill text and the comparison already include this bonus. */
function Scaling({ label, attrs, keys, stat, value, share = 1 }) {
  const hybrid = keys.length > 1;
  const rate = (hybrid ? PER_POINT.two : PER_POINT.one) * share;
  const bonus = (statFactor(attrs, keys) - 1) * share;
  const spell = stat === 'matk' && label === 'damage' ? spellBonus(value) : 0;
  const source = keys.map((k) => `${k.toUpperCase()} ${attrs[k]}`).join(' + ');
  return (
    <p className="skill-scaling">
      <strong>{STATS[stat].name} {value}</strong> · Includes <strong>+{pct(bonus)} {label}</strong> from {source} ({hybrid && share !== 1 ? '≈' : '+'}{pct(rate)} per rank{hybrid && ' in either stat'}).
      {spell > 0 && <> <strong>+{pct(spell)} spell damage</strong> from M.ATK.</>}
    </p>
  );
}

const seconds = n => Math.round(n * 1000) / 1000 + ' s';

function CastRank({ id, selected, learned, lookup, busy, onRank }) {
  return (
    <label className="cast-rank">
      <span>Cast rank <small>{selected < learned ? 'Learned ' + learned : 'Auto · highest'}</small></span>
      <select aria-label={'Cast rank for ' + SKILLS[id].name} value={selected} disabled={busy}
        onChange={e => onRank(Number(e.target.value))}>
        {Array.from({ length: learned }, (_, i) => {
          const rank = learned - i;
          return <option key={rank} value={rank}>{rank === learned ? 'Max ' : 'Rank '}{rank} · {seconds(lookup(id, rank).castSeconds)}</option>;
        })}
      </select>
    </label>
  );
}

/** Fixed buffs and effects based on maximum HP do not receive a stat multiplier. */
function SkillStats({ s, stats, classId }) {
  const damage = [s, s.ends, s.again, s.jar, s.dare, s.stands?.answer].find((part) => part?.power || part?.to.some((x) => x.power || x.id === 'cursed'));
  const stat = damage && attackStat(damage);
  const shield = s.home?.power || s.aid.some((a) => a.shield?.power);
  const aidStat = supportStat(classId);
  const target = targetedAid(s);
  return (
    <div className="mt-2 grid gap-2 text-sm text-bone-dim">
      {(!s.step || s.delay > 0 || s.castTime) && (
        <dl className="skill-costs">
          {!s.step && <div><dt>{s.attackPaced ? 'Mana per pair' : 'Mana'}</dt><dd>{s.id === 'asuraStrike' ? 'All remaining' : s.mana || 'Free'}</dd></div>}
          {s.castTime && <div><dt>Cast time</dt><dd>{seconds(s.castSeconds)}</dd></div>}
          {s.channel && <div><dt>Channel</dt><dd>{Number(channelDuration(s).toFixed(2))} s</dd></div>}
          {s.delay > 0 && <div><dt>Impact delay</dt><dd>{s.delay} s</dd></div>}
          {s.attackPaced && <div><dt>ASPD interval</dt><dd>{Math.round(spellTiming(s, stats).dur * 1000) / 1000} s</dd></div>}
          {s.cd > 0 && <div><dt>Cooldown</dt><dd>{s.cd} s</dd></div>}
        </dl>
      )}
      {s.castTime && <div className="cast-note">
        {s.castSeconds < s.wind && <p><strong>{seconds(s.wind)} base → {seconds(s.castSeconds)}</strong> with DEX{stats.castSpeed > 0 ? ' and gear' : ''}</p>}
        <p>Dodging or taking a direct hit that costs HP before release refunds mana and resets the cooldown.{s.channel && ' After the first pulse, only the remaining pulses are lost.'}</p>
      </div>}
      {damage && <Scaling label="damage" stat={stat} value={stats[stat]} attrs={stats.attrs} keys={statsOf(s.id, s)} />}
      {target && <p className="skill-scaling"><strong>{target.enemy ? 'Ally or enemy' : target.others ? 'One teammate' : 'One hero'}</strong>{Number.isFinite(target.r) && ` · ${target.r} m`} · Select or aim directly</p>}
      {usesHealingPower(s) && <p className="skill-scaling"><strong>Healing power {healingPower(stats.attrs)}</strong> · {HEALING.base} base + {HEALING.perInt} per INT ({stats.attrs.int} INT)</p>}
      {shield && <Scaling label="shielding" stat={aidStat} value={stats[aidStat]} attrs={stats.attrs} keys={helpStatsOf(s.id)} share={HELP_SHARE} />}
    </div>
  );
}

/**
 * What a skill does, what the next level brings and what can be done with it. SkillHead stands above it.
 *   onAsk   lets the player choose its key, onOff takes it off
 *   from      the level it had a moment ago, if a point has just gone into it
 */
export default function SkillDetail({ c, id, from, busy, onLearn, onPick, onOff, onAsk, changingRank, onRank }) {
  const { level, block } = standing(c, id);
  const granted = id === c.grantedSkill;
  const cardOnly = granted && placeOfSkill(id).classId !== c.classId;
  const [expanded, setExpanded] = useState(false);
  const preview = { attrs: c.stats.attrs };
  const lookup = (key, rank) => {
    const base = skillOf(preview, key, rank);
    const skill = isActive(key) ? cardSkill(base, c.stats.cards) : base;
    return { ...skill, cd: Math.round(cooldownSeconds(skill, c.stats) * 100) / 100,
      ...(skill.castTime && { castSeconds: spellTiming(skill, c.stats).wind }) };
  };
  const rank = c.castRanks?.[id] ?? (SKILLS[id].lent ? LOAN_PRICE : Math.max(1, level));
  const s = lookup(id, rank);
  const next = level > 0 && level < s.max ? skillAt(id, level + 1) : null;
  const active = isActive(id);
  const milestones = skillMilestones(id);
  const words = skillText(id, rank, lookup);
  return (
    <div className="skill-detail grid gap-4">
      {s.castTime && level > 1 && <CastRank id={id} selected={rank} learned={level} lookup={lookup} busy={changingRank} onRank={onRank} />}
      <div>
        <p>{words.map((p, i) => (typeof p === 'string' ? <Fragment key={i}>{p}</Fragment> : <Grows key={i} now={p.now} next={level && !active ? p.next : null} />))}</p>
        {id === 'raiseDead' && <p className="text-bone-dim"><strong className="text-verdigris">Summon limit {raisedLimit(c)}</strong> · 2 at Job 15, 3 at Job 30. Lich raises 4, then 5 at Job 70.</p>}
        {active ? <SkillStats s={s} stats={c.stats} classId={c.classId} /> : (
          <p className="mt-1.5 text-sm text-bone-dim">
            {s.steps ? 'Use the same key again within ' + (CHAIN_TIME + PER_POINT.chain * preview.attrs.dex).toFixed(3) + ' s.' : 'Always active, without a key.'}
          </p>
        )}
        {s.steps?.map((step) => (
          <div key={step} className="mt-2">
            <p><strong className="block text-ember">{SKILLS[step].name}</strong> {skillText(step, rank, lookup).map((p, i) => typeof p === 'string' ? p : <Grows key={i} {...p} />)}</p>
            <SkillStats s={lookup(step, rank)} stats={c.stats} classId={c.classId} />
          </div>
        ))}
        {s.steps && level < s.max && <p className="text-sm text-verdigris">Green numbers show the next rank.</p>}
        {!active && !s.steps && next && <p className="mt-1.5 text-sm text-verdigris">In green: at level {level + 1}.</p>}
      </div>
      {granted && <p className="text-verdigris">Rank 1 from The Last Usher. Uses one skill slot and no skill points. Switch to the weapon holding this card to cast it.</p>}
      {!cardOnly && (active || milestones.length > 0 || from > 0) && !s.steps && (
        <>
          <button type="button" className="skill-more" aria-haspopup="dialog" onClick={() => setExpanded(true)}>
            {from > 0 ? 'See level ' + level + ' gains' : active ? 'Rank details' : 'Skill milestones'} <span aria-hidden="true">›</span>
          </button>
          <Dialog open={expanded} title={s.name} onClose={() => setExpanded(false)} actions={<Button onClick={() => setExpanded(false)}>Close</Button>}>
            <div className="skill-reference grid gap-4">
              <p className="text-bone-dim">{s.lent ? 'Borrowed skill · rank ' + rank : (s.castTime ? 'Cast rank ' : 'Level ') + rank + ' of ' + s.max} · {words.map((p) => typeof p === 'string' ? p : p.now).join('')}</p>
              {rank < level && <p className="text-ember">Casting rank {rank}. Only bonuses up to this rank apply. You’ve learned rank {level}.</p>}
              {!s.lent && !s.steps && (active || from > 0) && <Upgrade key={id} id={id} level={level} lookup={lookup} from={from} />}
              {milestones.length > 0 && (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-dusk-700 pt-3">
                  {milestones.map(([at, what]) => (
                    <Fragment key={at}>
                      <dt className={cx('flex items-center gap-1.5 self-start', rank >= at ? 'text-verdigris' : 'text-dusk-300')}>
                        Level {at}{rank >= at && <><Glyph id="check" className="size-4" /><span className="sr-only">, reached</span></>}
                      </dt>
                      <dd className={rank >= at ? 'text-bone' : 'text-bone-dim'}>{what}</dd>
                    </Fragment>
                  ))}
                </dl>
              )}
            </div>
          </Dialog>
        </>
      )}
      {(level > 0 || granted) && active && placeOfSkill(id).path && <OnKey c={c} id={id} onOff={onOff} onAsk={onAsk} />}
      {cardOnly ? null : block ? <Missing c={c} id={id} block={block} onPick={onPick} /> : (
        // Not disabled while it is busy: it would lose the focus, and the next point its place on the keyboard.
        <div className="skill-raise"><Button variant="primary" aria-busy={busy || undefined} onClick={busy ? undefined : onLearn} className="w-full">{level ? `Raise to level ${level + 1}` : s.lent ? 'Borrow for ' + LOAN_PRICE + ' points' : s.way ? 'Choose this way' : 'Learn'}</Button></div>
      )}
    </div>
  );
}
