import { useEffect, useRef, useState } from 'react';
import { CLASSES, SKILLS, SUPERIOR, classSkills, jobSkills, learnBlock, placeOfSkill, pointsSpent, resetCost, spendPoints } from '@ascension/shared';
import { SLOT_KEYS } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import { useChange } from '../lib/me.js';
import { giveWay, hasKey, loose, moved, placed, useSpots } from './keys.js';
import JobSkills, { KeySets } from './JobSkills.jsx';
import { Answer } from './JobTab.jsx';
import Combos from './Combos.jsx';
import SkillDetail, { Performance, SkillHead } from './SkillDetail.jsx';
import SkillSlots, { Cap, useSkillDrag } from './SkillSlots.jsx';
import SkillTree, { SkillTile } from './SkillTree.jsx';
import { Button, Dialog, Money } from './ui.jsx';

/** What to show first: something new to learn, or else the first skill of the class. */
const first = (c) => (c.points ? classSkills(c.classId).find((id) => !c.skills[id] && !learnBlock(c, id)) : null) ?? CLASSES[c.classId].starter;

function Suggest({ c, path, busy, onClose, onConfirm }) {
  const s = useSpots();
  const { skills: after, slots } = path ? spendPoints(c, path.id) : {};
  const gains = path ? [...classSkills(c.classId), ...jobSkills(c.job)].filter((id) => after[id] > (c.skills[id] ?? 0)) : [];
  const n = c.points === 1 ? 'one point' : `${c.points} points`;
  return (
    <Dialog
      open={!!path}
      onClose={onClose}
      title={`Spend ${n} on ${path?.name}?`}
      actions={<><Button onClick={onClose}>Not now</Button><Button variant="primary" busy={busy} onClick={onConfirm}>Spend {n}</Button></>}
    >
      {path && <p className="mb-3 text-bone-dim">{path.desc}</p>}
      {/* It ends in the middle of a row, so that it is seen to go on. A row is 48 px and the gap 10. */}
      <ul className="scroll-thin grid max-h-[calc(round(down,45dvh,58px)+22px)] gap-2.5 overflow-y-auto">
        {gains.map((id) => (
          <li key={id} className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-dusk-700 pb-2">
            <SkillTile id={id} eager className="w-12" />
            <span className="min-w-20 flex-1 font-bold">{SKILLS[id].name}</span>
            <span className="text-bone-dim">{c.skills[id] ? `level ${c.skills[id]} to ${after[id]}` : `new, level ${after[id]}`}</span>
            {slots.includes(id) && !c.slots.includes(id) && <span className="flex items-center gap-1.5 text-bone-dim">on <span className="sr-only">{s.at(slots.indexOf(id))}</span><span aria-hidden="true"><Cap i={slots.indexOf(id)} s={s} /></span></span>}
          </li>
        ))}
      </ul>
      {path && <p className="mt-4 text-bone-dim">{giveWay(c.slots.filter((x) => x && !slots.includes(x)), 'gives way', s)}</p>}
    </Dialog>
  );
}

function Unlearn({ c, open, busy, onClose, onConfirm }) {
  const price = c.freeSkills ? 0 : resetCost(c.level);
  const { basic, starter } = CLASSES[c.classId];
  const spent = pointsSpent(c.classId, c.skills, c.job);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Unlearn everything?"
      actions={<><Button onClick={onClose}>Keep my skills</Button><Button variant="danger" busy={busy} disabled={c.gold < price} onClick={onConfirm}>Unlearn everything</Button></>}
    >
      <p>You get {spent === 1 ? 'your point' : `all ${spent} points`} back and keep {SKILLS[basic].name} and {SKILLS[starter].name}{c.job && <>, plus {SKILLS[SUPERIOR[c.job].craft].name}</>}. Your borrowed skills and way are cleared.</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-2">{price ? <>It costs <Money amount={price} short={c.gold < price} />{c.gold < price && <span className="text-bone-dim">You have {c.gold} Gold.</span>}</> : c.freeSkills ? 'This uses your free reset from promotion.' : 'It is free until base level 15.'}</p>
    </Dialog>
  );
}

/** Everything about a hero's skills: both paths, the one selected in full, and the keys for the fight. */
export default function SkillsTab({ c: hero, look }) {
  const wide = useMedia('(min-width: 64rem) and (min-height: 35rem)');
  const [shown, setShown] = useState(() => ({ id: first(hero), n: 0 }));
  const [page, setPage] = useState('paths');
  const [open, setOpen] = useState(false); // the selected skill in a dialog, where there is no room beside the paths
  const [raised, setRaised] = useState(null);
  const [path, setPath] = useState(null);
  const [unlearning, setUnlearning] = useState(false);
  const [table, setTable] = useState(false);

  const spots = useSpots();
  const row = useRef(null);
  const [ask, setAsk] = useState(() => (hero.skills[shown.id] && hasKey(shown.id) && !hero.slots.includes(shown.id) ? { id: shown.id } : null));
  const [said, setSaid] = useState(null);
  const say = (what) => setSaid((x) => what && { ...what, n: (x?.n ?? 0) + 1 });
  const turn = useRef(null); // the key that gets the focus next, or 'ask' for the one the row suggests

  const play = (id) => {
    setPage(SKILLS[id].lent ? 'borrowed' : placeOfSkill(id)?.job ? 'job' : 'paths');
    setShown((s) => ({ id, n: s.n + 1 }));
  };
  const learnedAt = useRef(-Infinity);
  const learn = useChange('/skills/learn', {
    queue: 'skills',
    onDone: ({ skillId, level }, { from }) => {
      if (!from) learnedAt.current = performance.now();
      setRaised((r) => ({ id: skillId, n: (r?.n ?? 0) + 1, from }));
      play(skillId);
      if (!from && hasKey(skillId)) askFor(skillId, { fresh: true });
    },
  });
  // Two quick clicks land before this hero knows the skill, and the second would be refused as out of date.
  const learning = useRef(false);
  useEffect(() => {
    learning.current = false;
  }, [hero]);
  const raise = () => {
    if (learning.current) return;
    learning.current = true;
    learn.mutate({ manual: true, skillId: shown.id, from: hero.skills[shown.id] ?? 0 }, { onError: () => { learning.current = false; } });
  };
  // A new skill moves the page under the pointer. The second half of a double click on Learn is not meant for what is there now.
  const early = (e) => {
    if (performance.now() - learnedAt.current > 500) return;
    e.preventDefault();
    e.stopPropagation();
  };
  // One after the other, or the last of several quick changes might not be the one that counts.
  const keys = useChange('/skills/slots', { queue: 'skills' });
  const suggest = useChange('/skills/suggest', { queue: 'skills', onDone: () => setPath(null) });
  const spend = () => {
    const { slots: before, points } = c;
    const onSuccess = () => {
      setAsk(null);
      say({ before, points });
    };
    suggest.mutate({ path: path.id }, { onSuccess });
  };
  const reset = useChange('/skills/reset', {
    queue: 'skills',
    onDone: () => {
      setUnlearning(false);
      setAsk(null);
      say(null);
      play(CLASSES[hero.classId].starter);
    },
  });

  // The new order shows at once; the server's answer replaces it.
  const c = keys.isPending ? { ...hero, slots: keys.variables.slots } : hero;
  const { id } = shown;
  const rest = loose(c);
  // The answer to learning a skill comes a moment before the hero who knows it.
  const asked = ask?.id && !c.skills[ask.id] ? null : ask;

  function askFor(x, more) {
    setAsk({ id: x, ...more });
    say(null);
    setOpen(false);
    turn.current = 'ask';
  }
  const put = (x, i) => {
    keys.mutate({ slots: placed(c.slots, x, i) }, { onError: () => say(null) });
    say(moved(c.slots, x, i, spots));
    setAsk(null);
    // The focus stays with the skill, or with the key it has left.
    if (row.current.contains(document.activeElement)) turn.current = i ?? c.slots.indexOf(x);
  };
  /** No other key is wanted: a new skill stays where it was put, everything else as it was. */
  const settle = () => {
    const at = c.slots.indexOf(asked.id);
    if (asked.fresh && at >= 0) say(moved(c.slots, asked.id, at, spots));
    else if (asked.id && at < 0) {
      say({ at: 0, title: `Your ${spots.one}s stay as they are.`, text: `${SKILLS[asked.id].name} is on none of them.`, struck: [] });
      if (row.current.contains(document.activeElement)) turn.current = 0;
    }
    setAsk(null);
  };
  const onKey = (i) => {
    const on = c.slots[i];
    if (asked?.id) return on === asked.id ? settle() : put(asked.id, i);
    if (asked && on) return put(on, asked.key);
    say(null);
    if (on) play(on);
    return setAsk(on ? { id: on } : asked?.key === i ? null : { key: i });
  };
  const onLoose = (x) => {
    const to = asked?.key ?? (asked?.fresh ? -1 : c.slots.indexOf(asked?.id));
    play(x);
    return to < 0 ? askFor(x) : put(x, to);
  };
  const pick = (x) => {
    if (raised?.id !== x) setRaised(null);
    play(x);
    if (!asked?.fresh || asked.id !== x) {
      say(null);
      setAsk(rest.includes(x) ? { id: x } : null);
    }
    if (!wide) setOpen(true);
  };
  const drag = useSkillDrag((x, i) => (i !== null || c.slots.includes(x)) && c.slots[i] !== x && put(x, i));

  useEffect(() => {
    if (turn.current === null || (ask && !asked)) return;
    row.current.querySelector(turn.current === 'ask' ? '.is-suggested, .is-chosen, [data-leave]' : `[data-key="${turn.current}"]`)?.focus({ preventScroll: true });
    turn.current = null;
  });

  // The keys themselves work here too: press one to put the selected skill on it.
  useEffect(() => {
    if (path || unlearning || table) return undefined;
    const press = (e) => {
      if (document.querySelector('dialog[open] .skill-reference')) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('input, select, textarea')) return;
      if (asked && ((e.key === 'Escape' && !document.querySelector('dialog.sheet[open]')) || (e.key === 'Enter' && asked.fresh && e.target === document.body))) {
        e.preventDefault();
        settle();
        return;
      }
      const i = SLOT_KEYS.indexOf(e.key.toUpperCase());
      if (i < 0) return;
      if (asked) onKey(i);
      else if (c.skills[id] && hasKey(id) && c.slots[i] !== id) put(id, i);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

  // "Choose for me" says what is new once the hero has it.
  let note = said?.before ? null : said;
  if (said?.before && c.points !== said.points) {
    const list = c.slots.flatMap((x, i) => (x && !said.before.includes(x) ? [i] : []));
    note = { n: said.n, at: null, list, struck: list, title: list.length ? `New on your ${spots.one}s:` : `Your ${spots.one}s stay as they were.`, text: giveWay(said.before.filter((x) => x && !c.slots.includes(x)), 'gave way', spots) || (list.length ? '' : `${spots.click} a ${spots.one} to change it.`) };
  }

  const detail = (
    <SkillDetail
      c={c}
      id={id}
      busy={learn.isPending}
      from={raised?.id === id && c.skills[id] === raised.from + 1 ? raised.from : 0}
      onLearn={raise}
      onPick={pick}
      onTable={() => setTable(true)}
      onOff={() => put(id, null)}
      onAsk={() => askFor(id)}
    />
  );
  const head = <SkillHead c={c} id={id} raised={raised?.id === id ? raised.n : 0} />;
  const { passive } = CLASSES[c.classId];

  return (
    <div onMouseDownCapture={early} onClickCapture={early} className="skill-layout">
      <h1 className="sr-only">{c.name}’s skills</h1>
      {wide && (
        <aside aria-label="Selected skill" className="hero-panel skill-inspector">
          <Performance c={c} look={look} id={id} n={shown.n} className="skill-stage" />
          {head}
          <div key={id} className="scroll-thin min-h-0 overflow-y-auto pt-3">{detail}</div>
        </aside>
      )}
      <div className="hero-panel skill-board">
        <div className="skill-board-head">
          <h2 className="text-3xl">{SUPERIOR[c.job]?.name ?? CLASSES[c.classId].name} <span>Job {c.jobLevel}</span></h2>
          <Button size="sm" onClick={() => setTable(true)}>All combos</Button>
        </div>
        <div className="skill-pages" role="group" aria-label="Skill groups">
          {Object.entries({ paths: 'Class skills', ...(c.job && { job: 'Job skills' }), borrowed: 'Borrowed', loadout: 'Loadout' }).map(([key, label]) => (
            <button type="button" key={key} aria-pressed={key === page} onClick={() => setPage(key)}>{label}</button>
          ))}
        </div>
        <div key={page} className="skill-content scroll-thin">
          {page === 'paths' && (
            <SkillTree
              c={c}
              selected={id}
              raised={raised}
              onPick={pick}
              grab={drag.grab}
              head={(p) => c.points > 0 && <Button size="sm" aria-label={`Choose for me · ${p.name}`} onClick={() => setPath(p)}>Choose for me</Button>}
            />
          )}
          {(page === 'job' || page === 'borrowed') && (
            <JobSkills page={page} c={c} selected={id} raised={raised} onPick={pick} grab={drag.grab} />
          )}
          {page === 'loadout' && (
            <div className="grid gap-3">
              <div className="flex items-center justify-between sm:hidden">
                <h2 className="text-xl">{SUPERIOR[c.job]?.name ?? CLASSES[c.classId].name} · Job {c.jobLevel}</h2>
                <Button size="sm" onClick={() => setTable(true)}>All combos</Button>
              </div>
              <Answer c={c} />
              <KeySets c={c} load={(slots) => {
                setAsk(null);
                say(null);
                keys.mutate({ slots });
              }} />
              <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pb-4">
                <p className="max-w-xl text-bone-dim"><strong className="text-bone">{passive.name}</strong> comes with your class. {passive.desc}</p>
                <div className="flex flex-wrap gap-3">
                  {pointsSpent(c.classId, c.skills, c.job) > 0 && <Button size="sm" onClick={() => setUnlearning(true)}>Unlearn everything</Button>}
                </div>
              </div>
            </div>
          )}
        </div>
        <SkillSlots ref={row} slots={c.slots} points={c.points} ask={asked} note={note} rest={rest} drag={drag} s={spots} onKey={onKey} onLoose={onLoose} onOff={(x) => put(x, null)} onLeave={settle} />
      </div>
      {!wide && (
        <Dialog open={open} onClose={() => setOpen(false)} className="w-[92vw] max-w-md">
          <Performance c={c} look={look} id={id} n={shown.n} className="skill-stage" />
          {head}
          <div className="pt-4">{detail}</div>
          <Button size="sm" className="mt-2.5 w-full" onClick={() => setOpen(false)}>Close</Button>
        </Dialog>
      )}
      <Suggest c={c} path={path} busy={suggest.isPending} onClose={() => setPath(null)} onConfirm={spend} />
      <Unlearn c={c} open={unlearning} busy={reset.isPending} onClose={() => setUnlearning(false)} onConfirm={() => reset.mutate({ price: c.freeSkills ? 0 : resetCost(c.level) })} />
      <Combos open={table} onClose={() => setTable(false)} c={c} />
      {drag.ghost}
    </div>
  );
}
