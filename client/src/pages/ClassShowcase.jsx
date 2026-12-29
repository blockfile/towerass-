import { useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { CLASSES, CLASS_IDS, SKILLS, classSkills, isActive, placeOfSkill, skillWords } from '@ascension/shared';
import SkillList from '../components/SkillList.jsx';
import { SkillTile } from '../components/SkillTree.jsx';
import { ItemIcon } from '../components/icons.jsx';
import { Button } from '../components/ui.jsx';
import { classColors as colors } from '../lib/classColors.js';
import { skillCost } from '../lib/format.js';
import { useMedia, useNear, useReducedMotion } from '../lib/hooks.js';
import { ActorNode } from '../three/HeroView.jsx';
import Stage from '../three/Stage.jsx';
import canDraw from '../town/canDraw.js';

const fine = region => ({ rarity: 'rare', region, enhance: 7 });
const look = { weapon: fine('forest'), armor: fine('entrance'), helmet: fine('entrance'), gloves: fine('entrance'), boots: fine('entrance') };


/** One transparent canvas spans the entire grid, including both rows on phones. */
function Figures({ columns, shown, clip }) {
  const { width, height } = useThree(s => s.viewport);
  const h = height / Math.ceil(CLASS_IDS.length / columns);
  const scale = Math.min(width / columns / 1.8, h / 3.28);
  return CLASS_IDS.map((id, i) => {
    const selected = id === shown.id;
    const row = Math.floor(i / columns);
    const w = width / Math.min(columns, CLASS_IDS.length - row * columns);
    const x = (i % columns + .5) * w - width / 2;
    const y = height / 2 - (row + .765) * h;
    return (
      <group key={id} position={[x, y, 0]} scale={scale * (selected ? 1 : .94)}>
        <ActorNode kind={id} look={look} clip={selected ? clip : undefined} clipKey={shown.n} />
      </group>
    );
  });
}

function Banner({ id, selected, onPick, renderModels }) {
  return (
    <button type="button" className="hero-banner" data-class={id} aria-pressed={selected} onClick={onPick} style={{ '--aura': colors[id] }}>
      <span className="hero-banner-art" aria-hidden="true">
        <svg viewBox="0 0 160 160" fill="none" stroke="currentColor">
          <circle cx="80" cy="80" r="73" strokeWidth=".75" />
          <circle cx="80" cy="80" r="68" strokeWidth="3" strokeDasharray="1 6.12" />
          <path d="M80 5 143 80 80 155 17 80Z M5 80 80 17 155 80 80 143Z" strokeWidth=".6" />
          <path d="M80 0 84 9 80 18 76 9ZM80 160 84 151 80 142 76 151ZM0 80 9 76 18 80 9 84ZM160 80 151 76 142 80 151 84Z" fill="currentColor" />
        </svg>
        <i />
        {!renderModels && <ItemIcon item={{ templateId: 'en.' + CLASSES[id].weapon, rarity: 'rare' }} art />}
      </span>
      <span className="hero-banner-name">{CLASSES[id].name}</span>
    </button>
  );
}

function Preview({ hero, skill, close }) {
  const opens = skill && placeOfSkill(skill).opens;
  return (
    <div className="hero-preview" role="status" aria-live="polite" aria-atomic="true">
      {skill ? <SkillTile id={skill} eager /> : (
        <span className="hero-weapon"><ItemIcon item={{ templateId: 'en.' + hero.weapon, rarity: 'common' }} art eager /></span>
      )}
      <div>
        <div className="hero-preview-title">
          <h3>{skill ? SKILLS[skill].name : hero.name}</h3>
          <span>{skill ? skillCost(skill) + (opens > 1 ? ' · Job ' + opens : '') : hero.role}</span>
        </div>
        <p>{skill ? skillWords(skill) : hero.summary}</p>
      </div>
      {skill && (
        <button type="button" className="hero-close" aria-label="Close skill preview" onClick={close}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 5 14 14M19 5 5 19" stroke="currentColor" strokeWidth="1.8" /></svg>
        </button>
      )}
    </div>
  );
}

export default function ClassShowcase({ at }) {
  const box = useRef(null);
  const near = useNear(box, '460px');
  const phone = useMedia('(max-width: 47.99rem)');
  const calm = useReducedMotion();
  const columns = phone ? Math.ceil(CLASS_IDS.length / 2) : CLASS_IDS.length;
  const [shown, setShown] = useState({ id: CLASS_IDS[0], skill: null, n: 0 });
  const hero = CLASSES[shown.id];
  const skills = classSkills(shown.id).filter(isActive);
  const clip = shown.n && !calm ? SKILLS[shown.skill ?? skills[shown.n % skills.length]].clip : undefined;
  const pick = (id, skill = null) => setShown(s => ({ id, skill, n: s.n + 1 }));
  const close = () => setShown(s => ({ ...s, skill: null, n: 0 }));
  const draw = canDraw();
  return (
    <section id="classes" data-climb={at} className="journey-stop showcase" ref={box} aria-labelledby="classes-title"
      onKeyDown={e => { if (e.key === 'Escape' && shown.skill) close(); }}>
      <div className="showcase-inner">
        <div className="showcase-head">
          <div>
            <p className="journey-kicker">{CLASS_IDS.length} hero classes</p>
            <h2 id="classes-title">Choose your hero</h2>
          </div>
          <Button to="/enter" variant="primary" state={{ join: true, classId: hero.id }}>
            Start as {hero.name}
            <svg aria-hidden="true" viewBox="0 0 12 18" width="10" height="15" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M2 2L9 9L2 16" /></svg>
          </Button>
        </div>
        <div className="hero-banners" role="group" aria-label="Classes" style={{ '--columns': columns }}>
          {CLASS_IDS.map(id => <Banner key={id} id={id} onPick={() => pick(id)} selected={shown.id === id} renderModels={draw} />)}
          {near && draw && (
            <div className="hero-actors" aria-hidden="true">
              <Stage transparent shadows={false} camera={{ position: [0, 0, 32], fov: 11 }}>
                <hemisphereLight args={['#cbd2ff', '#55425a', 1.8]} />
                <directionalLight position={[4, 6, 6]} intensity={3.1} color="#ffe0c2" />
                <directionalLight position={[-4, 4, -4]} intensity={4} color="#8eecff" />
                <Figures columns={columns} shown={shown} clip={clip} />
              </Stage>
            </div>
          )}
        </div>
        <div className="hero-profile" style={{ '--aura': colors[hero.id] }}>
          <Preview hero={hero} skill={shown.skill} close={close} />
          <SkillList classId={hero.id} active={shown.skill} inlinePreview={false} onTry={skill => pick(hero.id, skill)} className="hero-paths" />
        </div>
      </div>
    </section>
  );
}
