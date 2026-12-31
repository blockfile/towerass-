import { lazy, memo, Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { SKILLS } from '@ascension/shared';
import { useReducedMotion } from '../lib/hooks.js';
import { skillDemo } from '../lib/skillDemo.js';
import { loadFoe } from '../three/foes/index.js';
import { SKILL_COLOR } from './icons.jsx';

const SkillStage = lazy(async () => {
  const [stage] = await Promise.all([import('../three/SkillStage.jsx'), loadFoe('golem')]);
  return stage;
});

export default memo(function SkillPreview({ c, look, id, n, onClose }) {
  const { name } = SKILLS[id];
  const steps = useMemo(() => skillDemo(c, id), [c, id]);
  const calm = useReducedMotion();
  const progress = useRef(null);
  const [replay, setReplay] = useState({ selection: null, count: 0 });
  const [frame, setFrame] = useState({});
  const report = useCallback((index, landed) => setFrame({ index, landed }), []);
  const play = !calm || replay.selection === n;
  const index = steps[frame.index] ? frame.index : 0;
  const { cue, result } = steps[index];

  return (
    <div className="skill-stage" style={{ '--skill-light': SKILL_COLOR[id] ?? '#7362ae' }}>
      <div className="skill-example" role="img" aria-label={name + ' example. ' + steps.map(s => s.cue + '. ' + s.result).join('. ')}>
        <Suspense fallback={<span>Preparing example…</span>}>
          <SkillStage classId={c.classId} look={look} steps={steps} play={play} calm={calm}
            take={n + '/' + replay.count} report={report} progress={progress} />
        </Suspense>
      </div>
      <div className="skill-caption" aria-hidden="true">
        {steps.length > 1 && <b>{index + 1}/{steps.length}</b>}
        <span>{cue}</span>
        <svg viewBox="0 0 16 16"><path d="M1 8h13M9 3l5 5-5 5" /></svg>
        <strong className={frame.landed ? 'is-active' : ''}>{result}</strong>
      </div>
      <i aria-hidden="true" ref={progress} />
      {onClose && (
        <button type="button" className="example-close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M3 17 17 3" /></svg>
        </button>
      )}
      <button type="button" aria-label={(play ? 'Replay ' : 'Play ') + name + ' example'}
        onClick={() => setReplay(r => ({ selection: n, count: r.count + 1 }))}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          {play ? <path d="M3 9a7 7 0 1 1 1.6 5M3 3v6h6" /> : <path d="M5 3l11 7-11 7z" />}
        </svg>
        {play ? 'Replay' : 'Play'}
      </button>
    </div>
  );
});
