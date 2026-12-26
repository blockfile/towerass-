import { useEffect, useRef, useState } from 'react';
import { CLASSES, SKILLS, classSkills, isActive, learnBlock, placeOfSkill, pointsSpent, resetCost, spendPoints } from '@ascension/shared';
import { SLOT_KEYS } from '../lib/format.js';
import { useMedia } from '../lib/hooks.js';
import { useChange } from '../lib/me.js';
import Combos from './Combos.jsx';
import SkillDetail, { Performance, SkillHead } from './SkillDetail.jsx';
import SkillSlots, { placed, useSkillDrag } from './SkillSlots.jsx';
import SkillTree, { SkillTile } from './SkillTree.jsx';
import { Button, Dialog, Money } from './ui.jsx';

/** What to show first: something new to learn, or else the first skill of the class. */
const first = (c) => (c.points ? classSkills(c.classId).find((id) => !c.skills[id] && !learnBlock(c, id)) : null) ?? CLASSES[c.classId].starter;

function Suggest({ c, path, busy, onClose, onConfirm }) {
  const after = path && spendPoints(c, path.id).skills;
  const gains = path ? classSkills(c.classId).filter((id) => after[id] > (c.skills[id] ?? 0)) : [];
  const n = c.points === 1 ? 'one point' : `${c.points} points`;
  return (
    <Dialog
      open={!!path}
      onClose={onClose}
      title={`Spend ${n} on ${path?.name}?`}
      actions={<><Button onClick={onClose}>Not now</Button><Button variant="primary" busy={busy} onClick={onConfirm}>Spend {n}</Button></>}
    >
      {/* It ends in the middle of a row, so that it is seen to go on. A row is 48 px and the gap 10. */}
      <ul className="scroll-thin grid max-h-[calc(round(down,45dvh,58px)+22px)] gap-2.5 overflow-y-auto">
        {gains.map((id) => (
          <li key={id} className="flex items-center gap-3">
            <SkillTile id={id} eager className="w-12" />
            <span className="flex-1 font-bold">{SKILLS[id].name}</span>
            <span className="text-bone-dim">{c.skills[id] ? `level ${c.skills[id]} to ${after[id]}` : `new, level ${after[id]}`}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function Unlearn({ c, open, busy, onClose, onConfirm }) {
  const price = resetCost(c.level);
  const { basic, starter } = CLASSES[c.classId];
  const spent = pointsSpent(c.classId, c.skills);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Unlearn everything?"
      actions={<><Button onClick={onClose}>Keep my skills</Button><Button variant="danger" busy={busy} disabled={c.gold < price} onClick={onConfirm}>Unlearn everything</Button></>}
    >
      <p>You get {spent === 1 ? 'your point' : `all ${spent} points`} back and keep only {SKILLS[basic].name} and {SKILLS[starter].name}.</p>
      <p className="mt-3 flex flex-wrap items-center gap-x-2">{price ? <>It costs <Money amount={price} short={c.gold < price} />{c.gold < price && <span className="text-bone-dim">You have {c.gold} Gold.</span>}</> : 'It is free until level 15.'}</p>
    </Dialog>
  );
}

/** Everything about a hero's skills: both paths, the one selected in full, and the keys for the fight. */
export default function SkillsTab({ c: hero, look }) {
  const wide = useMedia('(min-width: 1024px)');
  const [shown, setShown] = useState(() => ({ id: first(hero), n: 0 }));
  const [open, setOpen] = useState(false); // the selected skill in a dialog, where there is no room beside the paths
  const [raised, setRaised] = useState(null);
  const [path, setPath] = useState(null);
  const [unlearning, setUnlearning] = useState(false);
  const [table, setTable] = useState(false);

  const play = (id) => setShown((s) => ({ id, n: s.n + 1 }));
  const learn = useChange('/skills/learn', {
    onDone: ({ skillId }, { from }) => {
      setRaised((r) => ({ id: skillId, n: (r?.n ?? 0) + 1, from }));
      play(skillId);
    },
  });
  // Two quick clicks land before the button has gone busy, and the second would be refused as out of date.
  const learning = useRef(false);
  const raise = () => {
    if (learning.current) return;
    learning.current = true;
    learn.mutate({ skillId: shown.id, from: hero.skills[shown.id] ?? 0 }, { onSettled: () => { learning.current = false; } });
  };
  const keys = useChange('/skills/slots');
  const suggest = useChange('/skills/suggest', { onDone: () => setPath(null) });
  const reset = useChange('/skills/reset', {
    onDone: () => {
      setUnlearning(false);
      play(CLASSES[hero.classId].starter);
    },
  });

  // The new order shows at once; the server's answer replaces it.
  const c = keys.isPending ? { ...hero, slots: keys.variables.slots } : hero;
  const { id } = shown;
  const usable = (x) => c.skills[x] > 0 && isActive(x) && !!placeOfSkill(x).path;
  const asking = usable(id) && !c.slots.includes(id);
  const put = (x, i) => keys.mutate({ slots: i === null ? c.slots.filter((s) => s !== x) : placed(c.slots, x, i) });
  const pick = (x) => {
    if (raised?.id !== x) setRaised(null);
    play(x);
    if (!wide) setOpen(true);
  };
  const drag = useSkillDrag((x, i) => (i !== null || c.slots.includes(x)) && put(x, i));

  // The keys themselves work here too: press one to put the selected skill on it.
  useEffect(() => {
    if (!usable(id) || path || unlearning || table) return undefined;
    const press = (e) => {
      const i = SLOT_KEYS.indexOf(e.key.toUpperCase());
      if (i < 0 || e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.target.closest?.('input, select, textarea')) return;
      if (c.slots[i] !== id) put(id, i);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  });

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
      onAsk={wide ? undefined : () => setOpen(false)}
    />
  );
  const head = <SkillHead c={c} id={id} raised={raised?.id === id ? raised.n : 0} />;
  const { passive } = CLASSES[c.classId];

  return (
    <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[25rem_minmax(0,1fr)]">
      <h1 className="sr-only">{c.name}’s skills</h1>
      {wide && (
        <aside aria-label="Selected skill" className="sticky top-20 flex max-h-[calc(100dvh-11rem)] flex-col self-start">
          <Performance c={c} look={look} id={id} n={shown.n} className="ml-10 h-[clamp(10rem,100dvh-43rem,26rem)] shrink-0 xl:ml-14" />
          {head}
          <div className="scroll-thin min-h-0 overflow-y-auto pt-4">{detail}</div>
        </aside>
      )}
      <div className="grid min-w-0 content-start gap-6">
        <SkillTree
          c={c}
          selected={id}
          raised={raised}
          onPick={pick}
          grab={drag.grab}
          head={(p) => c.points > 0 && <Button size="sm" onClick={() => setPath(p)}>Choose for me</Button>}
        />
        <SkillSlots
          slots={c.slots}
          points={c.points}
          selected={id}
          asking={asking}
          drag={drag}
          onMove={put}
          onKey={(i) => {
            if (asking) put(id, i);
            else if (c.slots[i]) pick(c.slots[i]);
          }}
        />
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-4 pb-4">
          <p className="max-w-xl text-bone-dim"><strong className="text-bone">{passive.name}</strong> comes with your class. {passive.desc}</p>
          <div className="flex flex-wrap gap-3">
            <Button size="sm" onClick={() => setTable(true)}>All combos</Button>
            {pointsSpent(c.classId, c.skills) > 0 && <Button size="sm" onClick={() => setUnlearning(true)}>Unlearn everything</Button>}
          </div>
        </div>
      </div>
      {!wide && (
        <Dialog open={open} onClose={() => setOpen(false)} className="w-[92vw] max-w-md">
          <Performance c={c} look={look} id={id} n={shown.n} className="-mt-3 ml-10 h-[clamp(9rem,24dvh,14rem)] [@media(max-height:520px)]:hidden" />
          {head}
          <div className="pt-4">{detail}</div>
          <Button size="sm" className="mt-2.5 w-full" onClick={() => setOpen(false)}>Close</Button>
        </Dialog>
      )}
      <Suggest c={c} path={path} busy={suggest.isPending} onClose={() => setPath(null)} onConfirm={() => suggest.mutate({ path: path.id })} />
      <Unlearn c={c} open={unlearning} busy={reset.isPending} onClose={() => setUnlearning(false)} onConfirm={() => reset.mutate({ price: resetCost(c.level) })} />
      <Combos open={table} onClose={() => setTable(false)} c={c} />
      {drag.ghost}
    </div>
  );
}
