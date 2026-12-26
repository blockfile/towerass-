import { useEffect, useRef } from 'react';
import { CLASSES, SKILLS, placeOfSkill, skillWords } from '@ascension/shared';
import { cx, skillCost } from '../lib/format.js';
import { SkillTile } from './SkillTree.jsx';

/** A path's name, what it makes of a hero in a party, and how it plays. */
export function PathHead({ path }) {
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
  const { opens } = placeOfSkill(id);
  useEffect(() => {
    box.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [id]);
  return (
    <div ref={box} className="scroll-mt-[40dvh] pt-3 lg:scroll-mt-0" role="status">
      <p className="flex flex-wrap items-baseline gap-x-3">
        <strong className="text-lg">{SKILLS[id].name}</strong>
        <span className="text-sm text-dusk-300">{skillCost(id)}{opens > 1 && `, from level ${opens}`}</span>
      </p>
      <p>{skillWords(id)}</p>
    </div>
  );
}

/** Both paths of a class with their skills in the order they open. Choosing one plays it and shows its text. */
export default function SkillList({ classId, active, onTry }) {
  return (
    <div className="grid gap-6">
      {CLASSES[classId].paths.map((p) => (
        <section key={p.id} aria-label={`${p.name}: ${p.role}`}>
          <PathHead path={p} />
          <ul className="mt-3 grid grid-cols-7 gap-1.5">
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
