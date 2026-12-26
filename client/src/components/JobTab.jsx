import { useState } from 'react';
import {
  ANSWER_GAP, ANSWER_LEVEL, ANSWER_TIME, ATTRS, ATTR_MAX, CLASSES, CLASS_ANSWER, FIRST_JOB, JOB_BASE, JOB_MAX,
  PATH_STATS, SKILLS, SUPERIOR, WAYS, canPromote, heroStats, jobBonus, jobChangeCost, jobsOf, powerOf, resetCost,
  skillWords, spendStats, statCost, statPointsLeft, stepPrice,
} from '@ascension/shared';
import { cx, number } from '../lib/format.js';
import { useChange } from '../lib/me.js';
import { SkillTile } from './SkillTree.jsx';
import { Bar, Button, Dialog, Money, toast } from './ui.jsx';

const traits = {
  str: ['Strength', 'HP and Break damage'],
  agi: ['Agility', 'Movement speed and dodge recovery'],
  int: ['Intelligence', 'Mana'],
  dex: ['Dexterity', 'Shorter cooldowns and more time for chains'],
  luk: ['Luck', 'Critical chance and critical damage'],
};

export function JobBar({ c }) {
  const bank = !c.job && c.jobLevel === FIRST_JOB;
  const capped = c.jobLevel >= JOB_MAX;
  return (
    <div>
      <Bar tone="rise" value={bank || capped ? 1 : c.jobExp} max={bank || capped ? 1 : c.jobExpToNext} label="Job EXP" className="h-2.5" />
      <p className="mt-1.5 text-sm text-bone-dim">
        {capped ? 'Highest job level reached' : bank ? <>{number(c.jobExp)} job EXP saved for promotion</> : <>{number(c.jobExp)} of {number(c.jobExpToNext)} EXP to job level {c.jobLevel + 1}</>}
      </p>
    </div>
  );
}

function Training({ c }) {
  const [draft, setDraft] = useState(c.attrs);
  const [confirm, setConfirm] = useState(false);
  const apply = useChange('/stats/train', { queue: 'skills', onDone: () => toast('Stats raised', 'good') });
  const reset = useChange('/stats/reset', { queue: 'skills', onDone: () => { setConfirm(false); toast('Stat points returned', 'good'); } });
  const bonus = jobBonus(c.classId, c.jobLevel, c.job);
  const left = statPointsLeft({ level: c.level, attrs: draft });
  const spent = c.statPoints - left;
  const price = c.freeStats ? 0 : resetCost(c.level);
  const stats = heroStats({ ...c, attrs: draft, items: c.items.filter((i) => i.equipped) });
  const preview = [['Power', powerOf(stats)], ['HP', stats.hp], ['Mana', stats.mana], ['Speed', stats.speed], ['Crit', stats.crit + '%'], ['Crit damage', stats.critDmg + '%']];
  const suggest = (p) => {
    const [a, b] = PATH_STATS[p.id];
    setDraft(spendStats(c.statPoints, [[a, 2], [b, 1]], c.attrs));
  };
  return (
    <section aria-labelledby="train-title" className="border border-dusk-700 bg-dusk-950/75 p-4 sm:p-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="train-title" className="text-4xl">Stats</h2>
        <strong role="status" className="text-ember">{left} points left</strong>
      </header>
      <p className="mt-2 text-bone-dim">Gain 3 points per base level. Every third job level grants a bonus in green. The cost rises by one point every 25 ranks.</p>
      <div className="my-4 divide-y divide-dusk-700 border-y border-dusk-700">
        {ATTRS.map((k) => {
          const value = draft[k], cost = stepPrice(value + 1);
          const raise = (delta) => setDraft({ ...draft, [k]: value + delta });
          return (
            <div key={k} className="flex items-center justify-between gap-3 py-3">
              <div>
                <p><strong className="text-ember">{k.toUpperCase()}</strong> {traits[k][0]}</p>
                <p className="text-sm text-bone-dim">{traits[k][1]}</p>
              </div>
              <div className="grid shrink-0 grid-cols-[2.5rem_4.5rem_2.5rem] items-center text-center">
                <Button size="sm" disabled={value <= c.attrs[k]} onClick={() => raise(-1)} aria-label={'Undo ' + traits[k][0]}>−</Button>
                <strong className={cx('tabular-nums', value > c.attrs[k] && 'text-gold')}>{value}{bonus[k] > 0 && <span className="text-verdigris"> +{bonus[k]}</span>}</strong>
                <Button size="sm" disabled={value === ATTR_MAX || cost > left} onClick={() => raise(1)} aria-label={'Raise ' + traits[k][0]}>+</Button>
                <small className="col-span-3 mt-1 text-dusk-300">{value === ATTR_MAX ? 'Maximum' : cost === 1 ? '1 point' : cost + ' points'}</small>
              </div>
            </div>
          );
        })}
      </div>
      {c.statPoints > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-bone-dim">Preview a path</span>
          {CLASSES[c.classId].paths.map((p) => <Button key={p.id} size="sm" onClick={() => suggest(p)}>{p.name}</Button>)}
        </div>
      )}
      <dl className="my-5 grid grid-cols-3 gap-3 text-center">
        {preview.map(([k, v]) => <div key={k}><dt className="text-sm text-bone-dim">{k}</dt><dd className="text-xl font-bold">{v}</dd></div>)}
      </dl>
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" busy={apply.isPending} disabled={!spent} onClick={() => apply.mutate({ attrs: draft, from: c.attrs })}>{spent ? 'Spend ' + spent + (spent === 1 ? ' point' : ' points') : 'Apply stats'}</Button>
        {spent > 0 && <Button onClick={() => setDraft(c.attrs)}>Undo changes</Button>}
        {!spent && statCost(c.attrs) > 0 && <Button onClick={() => setConfirm(true)}>Reset stats{price ? '' : ' for free'}</Button>}
      </div>
      <Dialog open={confirm} title="Reset your stats?" onClose={() => setConfirm(false)} actions={<><Button onClick={() => setConfirm(false)}>Cancel</Button><Button variant="danger" busy={reset.isPending} disabled={c.gold < price} onClick={() => reset.mutate({ price, from: c.attrs })}>Reset stats</Button></>}>
        <p>Recover {statCost(c.attrs)} points and keep all job bonuses. {price ? <>This costs <Money amount={price} short={c.gold < price} />.</> : c.freeStats ? 'This uses your free reset from promotion.' : 'Free until base level 15.'}</p>
      </Dialog>
    </section>
  );
}

export function Answer({ c }) {
  const answer = SUPERIOR[c.job]?.answer ?? CLASS_ANSWER[c.classId];
  return (
    <div className="border-l-2 border-verdigris pl-4">
      <h3 className="text-2xl">Perfect answer {c.jobLevel < ANSWER_LEVEL && '· Job ' + ANSWER_LEVEL}</h3>
      <p className="mt-1 text-bone-dim">After a perfect dodge or parry, use <strong className="text-bone">{SKILLS[answer.skill].name}</strong> within {ANSWER_TIME} s to ignore its cost and cooldown. This opens every {ANSWER_GAP} s.</p>
      <p className="mt-1">{answer.text}</p>
      {!c.slots.includes(answer.skill) && CLASSES[c.classId].basic !== answer.skill && <p className="mt-1 text-sm text-ember">Put {SKILLS[answer.skill].name} on a key to use this answer.</p>}
    </div>
  );
}

export default function JobTab({ c }) {
  const [choice, setChoice] = useState(null);
  const price = jobChangeCost(c);
  const change = useChange('/jobs/change', { queue: 'skills', onDone: ({ job }) => {
    setChoice(null);
    toast('You are now a ' + SUPERIOR[job].name, 'good');
  } });
  const title = SUPERIOR[c.job]?.name ?? CLASSES[c.classId].name;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
      <div className="grid min-w-0 gap-6 bg-dusk-950/65 p-4 sm:p-6">
        <section>
          <h1 className="text-4xl">{title} <span className="text-verdigris">· Job {c.jobLevel}</span></h1>
          <p className="mb-4 mt-2 text-bone-dim">Base {c.level} · {c.role} · {c.points} skill points left</p>
          <JobBar c={c} />
          <p className="mt-3 text-bone-dim">Job levels open skills and grant one point each. Win floors ending in 3 or 8 for triple job EXP. Each guardian grants two more skill points on your first victory.</p>
        </section>
        <Answer c={c} />
        <section>
          <h2 className="text-3xl">Superior jobs</h2>
          <p className="mt-2 text-bone-dim">{c.job ? 'You can switch jobs and keep your job level. Skills exclusive to your old job are refunded.' : <>Choose at base {JOB_BASE} and job {FIRST_JOB}. Extra job EXP waits for you, then counts toward your next levels up to {JOB_MAX}.</>}</p>
          <div className="mt-4 grid gap-4">
            {jobsOf(c.classId).map((j) => (
              <article key={j.id} className={cx('border bg-dusk-900/55 p-4', j.id === c.job ? 'border-verdigris' : 'border-dusk-700')}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h3 className="text-3xl">{j.name}</h3>
                  <strong className="text-ember">{j.role} · {j.stats.join(' / ').toUpperCase()}</strong>
                </div>
                <p className="mt-3 flex items-center gap-3"><SkillTile id={j.craft} className="w-12 shrink-0" /><span><strong>{SKILLS[j.craft].name}</strong> · Free on promotion</span></p>
                <p className="mt-2 text-bone-dim">{skillWords(j.craft)}</p>
                <details className="mt-3">
                  <summary className="cursor-pointer py-1 font-bold text-ember">See job skills</summary>
                  {[j.chain, ...WAYS[j.id].map(([id]) => id), j.master].map((id) => <p key={id} className="mt-2 text-bone-dim"><strong className="text-bone">{SKILLS[id].name} · Job {id === j.chain ? 35 : id === j.master ? 45 : 40}</strong> {skillWords(id)}</p>)}
                  <p className="mt-2 text-verdigris">Perfect answer · {j.answer.text}</p>
                </details>
                {j.id === c.job ? <Button className="mt-4" size="sm" to="/hero?tab=skills">Manage skills</Button> : <Button className="mt-4" size="sm" disabled={!canPromote(c)} onClick={() => setChoice(j)}>{price ? 'Switch to ' : 'Become a '}{j.name}{price > 0 && <Money amount={price} />}</Button>}
              </article>
            ))}
          </div>
        </section>
      </div>
      <Training key={JSON.stringify(c.attrs)} c={c} />
      <Dialog open={!!choice} title={'Become a ' + (choice?.name ?? '') + '?'} onClose={() => setChoice(null)} actions={<><Button onClick={() => setChoice(null)}>Cancel</Button><Button variant="primary" busy={change.isPending} disabled={price > c.gold} onClick={() => change.mutate({ job: choice.id, from: c.job, price })}>Confirm job</Button></>}>
        {choice && <><p>You gain {SKILLS[choice.craft].name}, one free stat reset and one free skill reset. Assign your new skill on the Skills tab.</p>
          {price > 0 && <p className="mt-3">This costs <Money amount={price} short={price > c.gold} />. Your old job skills and way are refunded. Your other skills and keys stay in place.</p>}</>}
      </Dialog>
    </div>
  );
}
