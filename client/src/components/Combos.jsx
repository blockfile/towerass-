import { useState } from 'react';
import { CLASSES, COMBOS, ELEMENTS, SKILLS, STATUSES, WRONG, classSkills, isStrong, reacts, skillAt } from '@ascension/shared';
import { cx, listOf } from '../lib/format.js';
import { ElementIcon, StatusIcon } from './icons.jsx';
import { SkillTile } from './SkillTree.jsx';
import { Button, Dialog } from './ui.jsx';
import './skills.css';

const EFFECTS = Object.keys(WRONG);
const all = Object.values(COMBOS);

/** Which skills of hero `c` strike with each element and leave each effect, the learned ones first. */
function partsOf(c) {
  const element = {};
  const effect = {};
  const known = (id) => c.skills[id] > 0;
  for (const id of [...new Set([...classSkills(c.classId), ...Object.keys(c.skills)])].sort((a, b) => known(b) - known(a))) {
    const s = skillAt(id, c.skills[id] || 1);
    if (reacts(s)) (element[s.element] ??= []).push(id);
    if (s.kind !== 'passive') for (const e of new Set(s.to.map((t) => t.id))) (effect[e] ??= []).push(id);
  }
  return { element, effect, known };
}

/** Skills in small. One that is not learned yet is faint. */
function Skills({ ids = [], known, className }) {
  if (!ids.length) return null;
  return (
    <ul className={cx('flex flex-wrap gap-1', className)}>
      {ids.map((id) => {
        const name = known(id) ? SKILLS[id].name : `${SKILLS[id].name}, not learned`;
        return <li key={id} title={name}><SkillTile id={id} className={cx('w-8', !known(id) && 'opacity-40 grayscale')} /><span className="sr-only">{name}</span></li>;
      })}
    </ul>
  );
}

const share = (n) => `${Math.round(n * 100)}%`;
/** What a combo does beside the damage, in numbers. */
function also({ to, burst, spread }) {
  if (to) return `${STATUSES[to.id].name} for ${to.time} s.`;
  if (burst) return `${share(burst.share)} damage to up to ${burst.n} others within ${burst.r} m.`;
  return spread ? `Reaches ${spread} m.` : null;
}

function Effect({ id, parts, mine }) {
  const { name, foe, desc, boss } = STATUSES[id];
  const [wrong, ends] = WRONG[id];
  const has = (element) => !!parts?.element[element];
  const rows = all.filter((k) => k.on === id && (!mine || has(k.with)));
  const resists = !mine || has(wrong);
  return (
    <section aria-labelledby={`combo-${id}`} className="combo-card">
      <header className="flex items-start gap-3">
        <StatusIcon id={id} className="mt-0.5 size-9 shrink-0" />
        <div className="min-w-0 flex-1">
          <h3 id={`combo-${id}`} className="text-2xl">{name}</h3>
          <p className="text-sm leading-snug text-bone-dim">{foe ?? desc}{boss && boss !== foe && ` A boss: ${boss[0].toLowerCase()}${boss.slice(1)}`}</p>
        </div>
        {parts && <Skills ids={parts.effect[id]} known={parts.known} className="max-w-26 shrink-0 justify-end" />}
      </header>
      <ul className="mt-3 grid gap-3">
        {rows.map((k) => (
          <li key={k.id} className="combo-row">
            <ElementIcon id={k.with} className="size-8" />
            <div className="min-w-0">
              <p className="leading-tight"><strong>{ELEMENTS[k.with].name}</strong>: {k.name}</p>
              <p className="text-sm leading-snug text-bone-dim">{k.text} {also(k)}</p>
              {parts && <Skills ids={parts.element[k.with]} known={parts.known} className="mt-1.5" />}
            </div>
            <strong className={cx('text-xl leading-tight', isStrong(k) ? 'text-gold' : 'text-dusk-300')}>{isStrong(k) ? `×${k.x}` : <><span aria-hidden="true">×1</span><span className="sr-only">No extra damage</span></>}</strong>
          </li>
        ))}
        {resists && (
          <li className="combo-row text-dusk-300">
            <ElementIcon id={wrong} className="size-8 opacity-60 grayscale-60" />
            <p className="self-center leading-tight"><strong>{ELEMENTS[wrong].name}</strong> does half{ends && ', and the effect is gone'}.</p>
            <strong className="text-xl leading-tight">×½</strong>
          </li>
        )}
      </ul>
    </section>
  );
}

/** What this hero brings to combos: their elements and the effects they leave, with the skills by name. */
function Mine({ parts, name }) {
  const line = (ids) => {
    const own = ids.filter(parts.known);
    return own.length ? listOf(own.map((id) => SKILLS[id].name)) : <span className="text-dusk-300">{listOf(ids.map((id) => SKILLS[id].name))}, not learned</span>;
  };
  const rows = (map, order, Icon, names) => order.filter((id) => map[id]).map((id) => (
    <li key={id} className="flex items-start gap-2.5">
      <Icon id={id} className="mt-px size-6 shrink-0" />
      <p className="text-sm"><strong>{names[id].name}:</strong> {line(map[id])}</p>
    </li>
  ));
  return (
    <div className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
      <section><h3 className="mb-2.5 text-2xl">{name} strikes with</h3><ul className="grid gap-1.5">{rows(parts.element, Object.keys(ELEMENTS), ElementIcon, ELEMENTS)}</ul></section>
      <section><h3 className="mb-2.5 text-2xl">And leaves enemies</h3><ul className="grid gap-1.5">{rows(parts.effect, EFFECTS, StatusIcon, STATUSES)}</ul></section>
    </div>
  );
}

/** The whole table of combos. With a hero `c` it shows which of their skills take part. */
export default function Combos({ open, onClose, c }) {
  const [mine, setMine] = useState(false);
  const parts = c && open ? partsOf(c) : null;
  const shown = EFFECTS.filter((id) => !mine || !parts || parts.element[WRONG[id][0]] || all.some((k) => k.on === id && parts.element[k.with]));
  return (
    <Dialog open={open} onClose={onClose} title="Combos" className="lg:w-[66rem] lg:max-w-[92vw]" actions={<Button onClick={onClose}>Close</Button>}>
      <p className="max-w-2xl">An enemy that carries an effect takes <strong>much more</strong> damage from the right element, and half from the wrong one. The combo uses the effect up. Only skills count, not the basic attack.</p>
      {parts && <Mine parts={parts} name={c.name} />}
      {parts && (
        <div role="group" aria-label="Combos to show" className="mt-6 flex flex-wrap gap-2">
          <Button size="sm" aria-pressed={!mine} onClick={() => setMine(false)}>All combos</Button>
          <Button size="sm" aria-pressed={mine} onClick={() => setMine(true)}>With {CLASSES[c.classId].name} skills</Button>
        </div>
      )}
      <div className="combo-table">{shown.map((id) => <Effect key={id} id={id} parts={parts} mine={mine} />)}</div>
    </Dialog>
  );
}
