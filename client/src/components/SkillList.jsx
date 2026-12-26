import { useEffect, useRef } from 'react';
import { CLASSES, ELEMENTS, SKILLS, STATUSES, isStrong, placeOfSkill, skillReactions, skillWords } from '@ascension/shared';
import { cx, skillCost } from '../lib/format.js';
import { useReducedMotion } from '../lib/hooks.js';
import { ElementIcon, StatusIcon } from './icons.jsx';
import { SkillTile } from './SkillTree.jsx';

/** A path's name, what it makes of a hero in a party, and how it plays. */
function PathHead({ path }) {
  return (
    <div>
      <div className="flex items-baseline gap-3">
        <h3 className="text-3xl">{path.name}</h3>
        <p className="font-bold text-ember">{path.role}</p>
      </div>
      <p className="mt-1 text-bone-dim">{path.desc}</p>
    </div>
  );
}

function Brief({ id }) {
  const box = useRef(null);
  const calm = useReducedMotion();
  const { opens } = placeOfSkill(id);
  const { element } = SKILLS[id];
  const strong = skillReactions(id).combos.filter(isStrong);
  useEffect(() => {
    box.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [id, calm]);
  return (
    <div ref={box} className="flex scroll-mt-[40dvh] scroll-mb-4 items-start gap-4 pt-4 lg:scroll-mt-0" role="status">
      <SkillTile key={id} id={id} eager className="is-new w-26 xl:w-30" />
      <div className="min-w-0 flex-1">
        <strong className="block font-display text-2xl leading-none font-medium">{SKILLS[id].name}</strong>
        <p className="mt-1 text-sm text-dusk-300">{skillCost(id)}{opens > 1 && `, from job level ${opens}`}</p>
        <p className="mt-1 leading-snug">{skillWords(id)}</p>
        {element && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5"><ElementIcon id={element} className="size-6" /><strong>{ELEMENTS[element].name}</strong></span>
            {strong.length > 0 && <span className="flex flex-wrap items-center gap-x-2 gap-y-1">strong on {strong.map((k) => <span key={k.id} className="flex items-center gap-1"><StatusIcon id={k.on} className="size-5" />{STATUSES[k.on].name}</span>)}</span>}
          </p>
        )}
      </div>
    </div>
  );
}

/** Both paths of a class with their skills in the order they open. Choosing one plays it and shows it large, with its text. */
export default function SkillList({ classId, active, onTry, className = 'grid gap-6' }) {
  return (
    <div className={className}>
      {CLASSES[classId].paths.map((p) => (
        <section key={p.id} aria-label={`${p.name}: ${p.role}`} className="@container">
          <PathHead path={p} />
          <ul className="mt-3 grid grid-cols-4 gap-1.5 @min-[19rem]:grid-cols-7">
            {p.skills.map((id) => (
              <li key={id}>
                <button type="button" aria-pressed={active === id} aria-label={SKILLS[id].name} title={SKILLS[id].name} onClick={() => onTry(id)} className={cx('skill-pick', active === id && 'is-chosen')}>
                  <SkillTile id={id} className="w-full" />
                </button>
              </li>
            ))}
          </ul>
          {p.skills.includes(active) && <Brief id={active} />}
        </section>
      ))}
    </div>
  );
}
