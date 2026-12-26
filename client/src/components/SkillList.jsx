import { CLASSES, MAX_LEVEL, SKILLS, SKILL_UNLOCKS } from '@ascension/shared';
import { cx, skillCost } from '../lib/format.js';
import { Glyph, SkillIcon } from './icons.jsx';

/** A class's skills in unlock order, then its passive. With onTry each skill is a button that plays it. */
export default function SkillList({ classId, level = MAX_LEVEL, onTry, active }) {
  const cls = CLASSES[classId];
  return (
    <ul className="grid gap-2">
      {cls.skills.map((id, i) => {
        const s = SKILLS[id];
        const locked = level < SKILL_UNLOCKS[i];
        const Tag = onTry ? 'button' : 'div';
        return (
          <li key={id}>
            <Tag {...(onTry && { type: 'button', onClick: () => onTry(id), 'aria-pressed': active === id })} className={cx('slab flex w-full items-start gap-3.5 px-3.5 py-3 text-left [--cut:9px]', onTry ? 'slab-btn' : '[--face:var(--color-dusk-800)]')}>
              <SkillIcon id={id} className={cx('mt-0.5 size-9 shrink-0', locked && 'opacity-45 grayscale')} />
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-bold">{s.name}</span>
                  <span className="text-sm text-dusk-300">{skillCost(id)}</span>
                </span>
                <span className="block text-sm text-bone-dim">{s.desc}</span>
                {(onTry ? SKILL_UNLOCKS[i] > 1 : locked) && (
                  <span className={cx('mt-0.5 flex items-center gap-1.5 text-sm', locked ? 'text-ember' : 'text-dusk-300')}>
                    {locked && <Glyph id="lock" className="size-3.5" />}
                    Learned at level {SKILL_UNLOCKS[i]}
                  </span>
                )}
              </span>
            </Tag>
          </li>
        );
      })}
      <li className="px-3.5 pt-2">
        <span className="font-bold">{cls.passive.name}</span>
        <span className="ml-3 text-sm text-dusk-300">Always active</span>
        <span className="block text-sm text-bone-dim">{cls.passive.desc}</span>
      </li>
    </ul>
  );
}
