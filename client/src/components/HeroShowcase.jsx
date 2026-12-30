import { useEffect, useRef, useState } from 'react';
import { CLASSES, SKILLS, SUPERIOR } from '@ascension/shared';
import HeroView from '../three/HeroView.jsx';
import { classColors } from '../lib/classColors.js';
import { number } from '../lib/format.js';
import SkillPreview from './SkillPreview.jsx';
import { SkillIcon } from './icons.jsx';
import './showcase.css';

// A rehearsal uses the same gear, rank and timing as the Skills tab. It has no
// connection to the live fight or the player's saved skill bar.
export default function HeroShowcase({ c, look, onClose }) {
  const ref = useRef(null);
  const [mode, change] = useState('idle');
  const [take, replay] = useState(0);
  const cls = CLASSES[c.classId];
  const job = SUPERIOR[c.job];
  const picks = [cls.basic, ...cls.paths.map(path => path.skills[0])];
  const demo = picks.includes(mode);
  useEffect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  const select = id => { change(id); replay(n => n + 1); };
  return <dialog ref={ref} className="hero-showcase" aria-labelledby="showcase-name"
    style={{ '--aura': classColors[c.classId] }}
    onClose={e => { if (!e.currentTarget.open) onClose(); }}
    onClick={e => { if (e.target === ref.current) ref.current.close(); }}>
    <div className="showcase-card">
      <button type="button" aria-label="Close hero preview" className="showcase-close" onClick={() => ref.current.close()}>
        <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path stroke="currentColor" strokeWidth="2" d="M5 5l14 14M5 19 19 5"/></svg>
      </button>
      <div className="showcase-scene">
        {demo ? <SkillPreview c={c} look={look} id={mode} n={take} /> : <>
          <HeroView classId={c.classId} look={look} portrait={mode === 'portrait'} running={mode === 'run'} />
          <span className="showcase-drag">‹　Drag to rotate　›</span>
        </>}
      </div>
      <section className="showcase-info">
        <div className="showcase-title">
          <span>{job?.name ?? cls.name}</span>
          <h2 id="showcase-name">{c.name}</h2>
        </div>
        <dl>{[['Base',c.level],['Job',c.jobLevel],['Power',number(c.power)]].map(([label,value])=>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <div className="showcase-modes">
          <button type="button" aria-pressed={mode === 'idle'} onClick={() => select('idle')}>Idle</button>
          <button type="button" aria-pressed={mode === 'portrait'} onClick={() => select('portrait')}>Portrait</button>
          <button type="button" aria-pressed={mode === 'run'} onClick={() => select('run')}>Sprint</button>
        </div>
        <h3>Skill previews</h3>
        <div className="showcase-skills">
          {picks.map(id => <button key={id} type="button" aria-pressed={mode === id} onClick={() => select(id)}>
            <SkillIcon id={id} art eager className="showcase-icon" />
            <span>{SKILLS[id].name}</span>
          </button>)}
        </div>
      </section>
    </div>
  </dialog>;
}
