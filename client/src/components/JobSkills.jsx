import { useState } from 'react';
import {
  classBuffs, CLASSES, FIRST_JOB, JOB_MAX, LOAN_LEVELS, LOAN_PRICE, SKILLS, SUPERIOR, WAY_LEVEL, borrowed, jobSkills, loanOptions, placeOfSkill, wayOf,
} from '@ascension/shared';
import { useChange } from '../lib/me.js';
import { Node } from './SkillTree.jsx';
import { Button, Dialog, toast } from './ui.jsx';

export function KeySets({ c, load }) {
  const [index, setIndex] = useState(null);
  const [name, setName] = useState('');
  const save = useChange('/skills/keys', { queue: 'skills', onDone: () => {
    setIndex(null);
    toast('Keys saved', 'good');
  } });
  return (
    <details className="border-y border-dusk-700 py-2">
      <summary className="cursor-pointer py-2 font-bold text-ember">Saved key sets</summary>
      <div className="grid gap-3 pb-2">
        {[0, 1, 2].map((i) => {
          const set = c.keySets?.[i];
          return (
            <div key={i} className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 flex-1">
                <strong className="break-words">{set?.name ?? 'Set ' + (i + 1)}</strong>
                <p className="text-sm text-bone-dim">{set?.slots.map((k) => SKILLS[k]?.name ?? '—').join(' · ') || 'Empty'}</p>
              </div>
              {set && <Button size="sm" onClick={() => load(set.slots)}>Use</Button>}
              <Button size="sm" onClick={() => { setName(set?.name ?? 'Set ' + (i + 1)); setIndex(i); }}>Save here</Button>
            </div>
          );
        })}
      </div>
      <Dialog open={index !== null} onClose={() => setIndex(null)} title="Save these keys?" actions={<><Button onClick={() => setIndex(null)}>Cancel</Button><Button variant="primary" disabled={!name.trim()} busy={save.isPending} onClick={() => save.mutate({ index, name })}>Save set</Button></>}>
        <label className="grid gap-1">Set name<input className="border border-dusk-500 bg-dusk-950 px-3 py-2" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} /></label>
        {c.keySets?.[index] && <p className="mt-3">This replaces {c.keySets[index].name}.</p>}
      </Dialog>
    </details>
  );
}

const ends = [FIRST_JOB + 7, FIRST_JOB + 15, JOB_MAX];
const TIERS = ends.map((end, i) => `Job ${(ends[i - 1] ?? FIRST_JOB) + 1}–${end}`);
const tier = id => ends.findIndex(end => placeOfSkill(id).opens <= end);

export default function JobSkills({ page, c, selected, raised, onPick, onSource, onSuggest, grab }) {
  const job = SUPERIOR[c.job];
  const way = wayOf(c);
  const available = jobSkills(c.job);
  const shown = tier(selected);
  const group = available.filter(id => tier(id) === shown);
  const skills = loanOptions(c.classId);
  const sources = Object.values(CLASSES).filter((cls) => cls.id !== c.classId);
  const source = SKILLS[selected].lent ? placeOfSkill(SKILLS[selected].lent).classId : sources[0].id;
  const nodes = (ids) => (
    <div className="grid gap-2 sm:grid-cols-2 [--tile:3.25rem] [--twig:0rem]">
      {ids.map((id) => <Node key={id} c={c} id={id} onPick={onPick} grab={grab} selected={selected === id} raised={raised?.id === id ? raised.n : 0} />)}
    </div>
  );
  return (
    <>
      {page === 'buffs' && (
        <section className="buff-skills">
          <h3 className="text-2xl">Stat buffs</h3>
          <p>Add a buff to your skill bar to cast it. Party buffs include you and need no target.</p>
          {nodes(classBuffs(c.classId))}
          <p>Different buffs add together. For the same skill, the strongest cast wins.</p>
        </section>
      )}
      {page === 'job' && job && <section className="grid gap-2 pt-2">
        <header className="flex flex-wrap items-center justify-between gap-1">
          <h2 className="text-2xl">Job skills <span className="font-body text-sm text-verdigris">{available.filter(id => c.skills[id]).length} learned</span></h2>
          {onSuggest && <Button size="sm" onClick={onSuggest}>Choose for me</Button>}
        </header>
        <div className="skill-pages job-tiers" role="group" aria-label="Second job levels">
          {TIERS.map((label, index) => (
            <button key={label} type="button" aria-pressed={shown === index} onClick={() => onSource(available.find(id => tier(id) === index))}>
              {label}
            </button>
          ))}
        </div>
        {nodes(group.filter(id => !SKILLS[id].way))}
        {shown === 1 && <>
          <h3 className="text-xl">{way ? 'Your way · ' + SKILLS[way].name : 'Choose a way · Job ' + WAY_LEVEL}</h3>
          <p className="text-sm text-bone-dim">Choose one. The first rank is free. Reset skills to change your choice.</p>
          {nodes(group.filter(id => SKILLS[id].way))}
        </>}
        <p className="text-sm text-bone-dim">Chains share a key with their opening skill. Five-rank active skills gain upgrades at ranks 3 and 5.</p>
      </section>}
      {page === 'borrowed' && <section>
        <h2 className="pb-2 text-2xl">Borrowed skills <span className="text-verdigris">{borrowed(c.skills).length} / {LOAN_LEVELS.filter((n) => c.jobLevel >= n).length}</span></h2>
        <p className="mb-4 text-bone-dim">Borrow a skill at job {LOAN_LEVELS[0]} and another at {LOAN_LEVELS[1]}. Each costs {LOAN_PRICE} points for rank {LOAN_PRICE}, without milestones. You can keep one on your keys. Equipping the other removes the first.</p>
        <div className="skill-pages mb-4" role="group" aria-label="Borrow from">
          {sources.map((cls) => (
            <button key={cls.id} type="button" aria-pressed={source === cls.id} onClick={() => onSource(skills.find((id) => placeOfSkill(SKILLS[id].lent).classId === cls.id))}>{cls.name}</button>
          ))}
        </div>
        {nodes(skills.filter((id) => placeOfSkill(SKILLS[id].lent).classId === source))}
      </section>}
    </>
  );
}
