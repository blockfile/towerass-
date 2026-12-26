import { Fragment, memo } from 'react';
import { GUARDIAN_FLOORS, MAX_LEVEL, SKILLS, isActive, placeOfSkill, skillAt, skillMilestones, skillText } from '@ascension/shared';
import { cx } from '../lib/format.js';
import HeroView from '../three/HeroView.jsx';
import { Glyph, SKILL_COLOR } from './icons.jsx';
import { useSpots } from './keys.js';
import { SkillTile, standing } from './SkillTree.jsx';
import { Button } from './ui.jsx';

/** The hero in what they wear, doing what the skill does. */
export const Performance = memo(function Performance({ c, look, id, n, className }) {
  const { name, clip } = SKILLS[id];
  return (
    <div role="img" aria-label={clip ? `${c.name} using ${name}` : c.name} className={cx('relative', className)} style={{ background: `radial-gradient(48% 43% at 50% 57%, color-mix(in oklab, ${SKILL_COLOR[id] ?? '#54407a'} 34%, #54407a) 0%, transparent 100%)` }}>
      <HeroView classId={c.classId} look={look} clip={clip} clipKey={n} distance={6.2} aim={1.22} />
    </div>
  );
});

/** A number as it is, and in green what the next level makes of it. */
const Grows = ({ now, next }) => (
  <>
    <strong className="text-bone">{now}</strong>
    {next && <strong className="ml-1 bg-verdigris/15 px-1 text-verdigris"><span className="sr-only">, next level </span>{next}</strong>}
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

/** The selected skill at a glance: its picture, large and always in colour, its name and how far it has come. `raised` strikes it. */
export function SkillHead({ c, id, raised }) {
  const level = c.skills[id] ?? 0;
  const { name, max } = SKILLS[id];
  return (
    <div className="skill-head">
      <SkillTile key={`${id} ${raised}`} id={id} eager className={raised ? 'is-raised' : 'is-new'} />
      <div>
        <h2 className="text-3xl">{name}</h2>
        <p className="mt-1 text-bone-dim" role="status">{level ? `Level ${level} of ${max}` : 'Not learned'}</p>
        <Track level={level} max={max} id={id} />
      </div>
    </div>
  );
}

/** What stands between this hero and the next level of the skill, and what to do about it. */
function Missing({ c, id, block, onPick }) {
  const { opens, needs } = placeOfSkill(id);
  const has = needs && (c.skills[needs.id] ?? 0);
  if (block === 'max') return <p className="text-gold">This is as good as it gets.</p>;
  if (block === 'points') {
    const guardian = GUARDIAN_FLOORS.find((f) => !c.progress[f]);
    const ways = [c.level < MAX_LEVEL && `at level ${c.level + 1}`, guardian && `for beating the guardian of floor ${guardian} for the first time`].filter(Boolean);
    return <p className="text-bone-dim">{ways.length ? `No points left. You get the next one ${ways.join(', or ')}.` : 'You have spent every point there is.'}</p>;
  }
  return (
    <ul className="grid gap-1 text-bone-dim">
      {c.level < opens && <li>Opens at level {opens}. You are level {c.level}.</li>}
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

/**
 * What a skill does, what the next level brings and what can be done with it. SkillHead stands above it.
 *   onAsk   lets the player choose its key, onOff takes it off
 */
export default function SkillDetail({ c, id, busy, onLearn, onPick, onOff, onAsk }) {
  const { level, block } = standing(c, id);
  const s = skillAt(id, Math.max(1, level));
  const next = level > 0 && level < s.max ? skillAt(id, level + 1) : null;
  const active = isActive(id);
  const milestones = skillMilestones(id);
  const words = skillText(id, Math.max(1, level));
  const grows = next && (words.some((p) => p.next) || next.cd !== s.cd);
  return (
    <div className="grid gap-4">
      <div>
        <p>{words.map((p, i) => (typeof p === 'string' ? <Fragment key={i}>{p}</Fragment> : <Grows key={i} now={p.now} next={level ? p.next : null} />))}</p>
        <p className="mt-1.5 text-sm text-bone-dim">
          {!active ? 'Always active, without a key.' : (
            <>
              {s.mana ? <><strong className="text-bone">{s.mana}</strong> mana</> : 'Costs no mana'}
              {s.cd >= 1 && <>, ready again after <Grows now={`${s.cd} s`} next={next && next.cd !== s.cd ? `${next.cd} s` : null} /></>}
            </>
          )}
        </p>
        {grows && <p className="mt-1.5 text-sm text-verdigris">In green: at level {level + 1}.</p>}
      </div>
      {milestones.length > 0 && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-dusk-700 pt-3">
          {milestones.map(([at, what]) => (
            <Fragment key={at}>
              <dt className={cx('flex items-center gap-1.5 self-start', level >= at ? 'text-verdigris' : 'text-dusk-300')}>
                Level {at}{level >= at && <><Glyph id="check" className="size-4" /><span className="sr-only">, reached</span></>}
              </dt>
              <dd className={level >= at ? 'text-bone' : 'text-bone-dim'}>{what}</dd>
            </Fragment>
          ))}
        </dl>
      )}
      {level > 0 && active && placeOfSkill(id).path && <OnKey c={c} id={id} onOff={onOff} onAsk={onAsk} />}
      {block ? <Missing c={c} id={id} block={block} onPick={onPick} /> : (
        <Button variant="primary" busy={busy} onClick={onLearn} className="!sticky bottom-0">{level ? `Raise to level ${level + 1}` : 'Learn'}</Button>
      )}
    </div>
  );
}
