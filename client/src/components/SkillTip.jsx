import { BOUND, boundWords } from '@ascension/shared';
import { skillInfo } from '../lib/inspect.js';
import { SkillIcon, SKILL_COLOR } from './icons.jsx';

export function BindingTip({ binding }) {
  if (!binding) return null;
  return <p className="tip-extra"><strong>{BOUND[binding.id].name}</strong> · {boundWords(binding).text}</p>;
}

/** Render only while inspected. Menu previews and live keys share rank and stat calculations. */
export default function SkillTip({ id, c, game, hint, free, binding, note }) {
  const m = game?.me;
  const rank = free?.level ?? m?.levels[id] ?? c?.castRanks?.[id] ?? c?.skills[id] ?? 1;
  const key = free?.id ?? id;
  const { name, kind, level, text, facts } = skillInfo(key, rank, m?.stats ?? c?.stats, {
    swift: m?.u.value('swift'), tempo: m?.u.value('tempo'), free,
  });
  return (
    <section style={{ '--accent': SKILL_COLOR[key] }}>
      <header>
        <SkillIcon id={key} art eager className="tip-art" />
        <div>
          <small>{kind} · {c && !rank ? 'Preview' : 'Level'} {level}</small>
          <strong>{name}</strong>
        </div>
        {hint && <kbd>{hint}</kbd>}
      </header>
      <p>{text}</p>
      {!!facts.length && <dl>{facts.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}</dl>}
      {(m ?? c)?.grantedSkill === id && <p className="tip-extra">The Last Usher · Rank 1 · Requires the card weapon</p>}
      <BindingTip binding={binding} />
      {c?.castRanks?.[id] && <p className="tip-extra">Casting rank {rank} · Learned {c.skills[id]}</p>}
      {note && <p className="tip-extra">{note}</p>}
    </section>
  );
}
