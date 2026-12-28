import { BUFFS, buffLabel, classBuffs, skillAt, CLASSES, ELEMENTS, SUPERIOR, PATH_LEVELS, SKILL_SLOTS, SKILLS, canPromote, isActive, learnBlock, mainPath, placeOfSkill, skillAllocation } from '@ascension/shared';
import { SLOT_KEYS, cx } from '../lib/format.js';
import { ElementIcon, Glyph, SKILL_COLOR, SkillIcon } from './icons.jsx';
import { hasKey, useSpots } from './keys.js';
import HoverTip from './HoverTip.jsx';
import SkillTip from './SkillTip.jsx';
import './skills.css';
import './skill-board.css';

/** The counts exclude the ranks granted at creation, promotion and specialization. */
export function SkillGroups({ c, page, onPage }) {
  const { first, second, borrowed } = skillAllocation(c);
  const cls = CLASSES[c.classId];
  const job = SUPERIOR[c.job];
  const spent = classBuffs(c.classId).reduce((n, id) => n + (c.skills[id] ?? 0), 0);
  const groups = [
    ['paths', 'First job', cls.name, first - spent + ' spent', cls.basic],
    ['job', 'Second job', job?.name, job ? second + ' spent' : canPromote(c) ? 'Promote' : 'Unlock', job?.craft],
    ['buffs', 'Buffs', null, spent + ' spent'],
    ['borrowed', 'Borrowed', null, borrowed + ' spent'],
    ['loadout', 'Loadout', null, c.slots.filter(Boolean).length + ' / ' + SKILL_SLOTS],
  ];
  return (
    <div className="skill-pages skill-groups" role="group" aria-label="Skill groups">
      {groups.map(([key, label, name, count, icon]) => (
        <button key={key} type="button" aria-pressed={page === key} onClick={() => onPage(key)}>
          {icon && <SkillTile id={icon} className="group-icon" />}
          <span>
            <strong>{label}<span className="group-name">{name && ' · ' + name}</span></strong>
            <small>{key === 'job' && !job && <Glyph id="lock" className="size-3" />}{count}</small>
          </span>
        </button>
      ))}
    </div>
  );
}

/** How a skill stands for hero `c`: its level, why it cannot go up now (or null), and how its tile looks. */
export function standing(c, id) {
  const level = c.skills[id] ?? 0;
  const block = learnBlock(c, id);
  const look = level ? 'is-known' : !block ? 'is-open' : block === 'points' ? 'is-waiting' : 'is-shut';
  return { level, block, look };
}

/** One skill, its picture filling the tile. `look` comes from `standing`; without it the skill is shown as known. */
export function SkillTile({ id, look, eager, className, ...rest }) {
  return (
    <span className={cx('slab skill-tile', look, id && !isActive(id) && 'is-passive', className)} style={{ '--tint': SKILL_COLOR[id] ?? 'var(--color-dusk-300)' }} {...rest}>
      {id && <SkillIcon id={id} art eager={eager} hold className="slab-fill" />}
      {look === 'is-shut' && <Glyph id="lock" className="skill-lock" />}
    </span>
  );
}

const Plus = () => (
  <svg viewBox="0 0 16 16" className="skill-plus" aria-hidden="true">
    <path d="M5 0h6v5h5v6h-5v5H5v-5H0V5h5z" fill="var(--color-dusk-950)" />
    <path d="M6.5 1.5h3v5h5v3h-5v5h-3v-5h-5v-3h5z" fill="var(--color-ember)" />
  </svg>
);

/** Where this skill stands in the fewest words. */
function Status({ c, id, level, block }) {
  const s = useSpots();
  const at = c.slots.indexOf(id);
  if (level) {
    return (
      <span className={block === 'max' ? 'text-gold' : 'text-bone-dim'}>
        {level} of {SKILLS[id].max}{hasKey(id) && (at < 0 ? <>, <strong className="text-bone">no {s.one}</strong></> : <span className="sr-only">, on {s.at(at)}</span>)}
      </span>
    );
  }
  if (!block) return <span className="font-bold text-ember">Learn now</span>;
  const { opens, needs } = placeOfSkill(id);
  if (block === 'way') return <span className="text-dusk-300">Other way chosen</span>;
  if (block === 'loans') return <span className="text-dusk-300">Loan limit reached</span>;
  if (block === 'level') return <span className="text-dusk-300">Job {opens}</span>;
  if (block === 'needs') return (
    <span className="text-dusk-300">
      <span className="max-sm:sr-only">Needs {SKILLS[needs.id].name} at {needs.level}</span>
      <span aria-hidden="true" className="sm:hidden">Locked</span>
    </span>
  );
  return <span className="text-dusk-300">Not learned</span>;
}

/** The tile of a skill, its element on one corner and a plus on another when a point can go into it. */
const Mark = ({ id, look, raised, open }) => (
  <span className="skill-mark">
    <SkillTile key={raised} id={id} look={look} className={raised && 'is-raised'} />
    {SKILLS[id].element && <ElementIcon id={SKILLS[id].element} title={ELEMENTS[SKILLS[id].element].name} className={cx('skill-element', look === 'is-shut' && 'is-shut')} />}
    {open && <Plus />}
  </span>
);

function BuffSummary({ id, level }) {
  const { party, desc } = BUFFS[id];
  const { value, time } = skillAt(id, level || 1).aid[0].grant[0];
  return (
    <span className="buff-summary">
      <span className={cx('buff-scope', party && 'party-scope')}><Glyph id={party ? 'party' : 'hero'} />{party ? 'Entire party' : 'Self only'}</span>
      <strong>{buffLabel(id, value)} <small>· {time} s</small></strong>
      <span>{desc}</span>
    </span>
  );
}

export function Node({ c, id, selected, raised, onPick, grab }) {
  const { level, block, look } = standing(c, id);
  const cap = level && hasKey(id) ? SLOT_KEYS[c.slots.indexOf(id)] ?? '' : null;
  return (
    <HoverTip as="button" tip={<SkillTip c={c} id={id} hint={cap} />} type="button" aria-pressed={selected} onClick={() => onPick(id)} onPointerDown={cap === null ? undefined : grab(id)} style={cap ? { '--cap': `'${cap}'` } : undefined} className={cx('skill-node', !isActive(id) && 'is-passive', cap && 'has-key', cap === '' && 'is-keyless')}>
      <Mark id={id} look={look} raised={raised} open={!block} />
      <span className="skill-words min-w-0 text-sm leading-tight lg:text-lg lg:leading-tight">
        <span className="skill-name block font-bold">{SKILLS[id].name}</span>
        <span className="block text-sm">{SKILLS[id].kind === 'passive' && <span className="font-bold text-verdigris">Passive · </span>}<Status c={c} id={id} level={level} block={block} /></span>
      </span>
      {BUFFS[id] && <BuffSummary id={id} level={level} />}
    </HoverTip>
  );
}

/** Whether the line to a skill is lit: nothing but a point stands between the hero and it. */
const reached = (c, id) => {
  const { opens, needs } = placeOfSkill(id);
  return (c.jobLevel ?? c.level) >= opens && (!needs || (c.skills[needs.id] ?? 0) >= needs.level);
};

/**
 * Everything a class can learn, one row per hero level.
 *   head(path)   what stands under a path's description
 *   raised       { id, n }: the skill that has just gone up, to strike it once
 *   grab(id)     pointer handler that starts dragging a skill to a key
 */
export default function SkillTree({ c, selected, raised, onPick, grab, head }) {
  const cls = CLASSES[c.classId];
  const main = cls.paths.find((p) => p.id === SUPERIOR[c.job]?.path) ?? mainPath(c.classId, c.skills);
  const node = (id) => ({ c, id, onPick, grab, selected: selected === id, raised: raised?.id === id ? raised.n : 0 });
  return (
    <div className="tree" style={{ '--levels': PATH_LEVELS.length }}>
      <Root {...node(cls.basic)} />
      {cls.paths.map((p, side) => (
        <section key={p.id} aria-label={`${p.name}: ${p.role}`} className={cx('tree-path', side === 0 ? 'is-left col-start-1' : 'col-start-3')}>
          <header>
            <div className="path-title">
              <div>
                <h2 className="text-3xl lg:text-4xl">{p.name}</h2>
                <p className="text-sm font-bold text-ember">{p.role}{p === main && <span className="text-verdigris"> · Your role</span>}</p>
              </div>
              {head(p)}
            </div>
            <p className="mt-1 text-sm leading-tight text-bone-dim lg:text-base">{p.desc}</p>
          </header>
          <ol>
            {p.skills.map((id, i) => {
              const next = p.skills.slice(i + 1).find(isActive);
              const passive = !isActive(id);
              return (
                <li key={id} className={cx(reached(c, passive ? next : id) && 'is-reached', next && reached(c, next) && 'is-leading')}>
                  {passive && <span className={cx('tree-twig', reached(c, id) && 'is-reached')} />}
                  <Node {...node(id)} />
                </li>
              );
            })}
          </ol>
        </section>
      ))}
      <ol className="tree-levels col-start-2" aria-label="Job level each row opens at">
        {PATH_LEVELS.map((n, i) => (
          <li key={n} className={n <= (c.jobLevel ?? c.level) ? 'is-unlocked' : undefined}>
            <span className={cx('slab grid w-full place-content-center text-center font-display text-xl leading-none [--cut:7px] lg:text-2xl', (c.jobLevel ?? c.level) >= n ? 'text-bone [--edge:var(--color-dusk-500)] [--face:var(--color-dusk-700)]' : 'text-dusk-300 [--face:var(--color-dusk-950)]')}>
              {i === 0 && <span className="block font-body text-[0.75rem] leading-none font-medium text-bone-dim lg:text-sm lg:leading-none">Job</span>}
              {n}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The basic attack belongs to both paths, so it stands between them: beside their names, or below them where that is too narrow. */
function Root({ c, id, selected, raised, onPick }) {
  const { level, block, look } = standing(c, id);
  return (
    <HoverTip as="button" tip={<SkillTip c={c} id={id} />} type="button" aria-pressed={selected} onClick={() => onPick(id)} className="skill-node tree-root">
      <span className="skill-name leading-tight font-bold">{SKILLS[id].name}</span>
      <Mark id={id} look={look} raised={raised} open={!block} />
      <span className="skill-level text-sm leading-tight text-bone-dim">{level} of {SKILLS[id].max}</span>
    </HoverTip>
  );
}
