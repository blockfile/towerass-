import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { CHARACTER_LIMIT, CLASSES, CLASS_IDS, GENDERS, SKILLS } from '@ascension/shared';
import SkillList from '../components/SkillList.jsx';
import { useSignOut } from '../components/Shell.jsx';
import { SkillIcon } from '../components/icons.jsx';
import { Button, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { classColors } from '../lib/classColors.js';
import crest from '../art/gate-crest.svg';
import './create.css';
import { useTitle } from '../lib/hooks.js';
import { setMe, useMe } from '../lib/me.js';
import { net } from '../net/socket.js';
import HeroView from '../three/HeroView.jsx';
import { Field } from '../components/Field.jsx';

const plain = { rarity: 'common', region: 'entrance', enhance: 0 };
const STARTER = { weapon: plain, armor: plain };

export default function Create() {
  useTitle('Create a hero');
  const { data: me } = useMe();
  const go = useNavigate();
  const signOut = useSignOut();
  const { state } = useLocation();
  const [classId, setClassId] = useState(() => CLASS_IDS.includes(state?.classId) ? state.classId : CLASS_IDS[0]);
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [gender, setGender] = useState(GENDERS[0]);
  const [name, setName] = useState('');
  const [shown, setShown] = useState({ skill: null, n: 0 });
  const cls = CLASSES[classId];
  const create = useMutation({
    mutationFn: () => api.post('/characters', { name, classId, gender }),
    onSuccess: (data) => {
      go('/town', { replace: true });
      setMe(data.me);
      net.takeOver();
    },
  });
  if (me.characters.length >= CHARACTER_LIMIT) return <Navigate to="/town" replace />;
  const pick = (id) => {
    setClassId(id);
    setShown({ skill: null, n: 0 });
  };

  return (
    <main className="creation" style={{ '--aura': classColors[classId] }}>
      <form className="creation-layout" data-skills={skillsOpen} onSubmit={e => {
        e.preventDefault();
        create.mutate();
      }}>
        <header className="creation-header">
          <div><img src={crest} alt="" />The Ascension</div>
          {me.characters.length ? <Button size="sm" to="/town">Back to {me.character?.name ?? 'your heroes'}</Button> : <Button size="sm" busy={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>}
        </header>

        <section className="creation-choices">
          <h1>Choose your class</h1>
          <fieldset className="scroll-thin" style={{ '--classes': CLASS_IDS.length }}>
            <legend className="sr-only">Class</legend>
            {CLASS_IDS.map(id => (
              <label key={id} className="slab slab-btn slab-field class-card" style={{ '--class': classColors[id] }}>
                <input type="radio" name="class" value={id} checked={id === classId} onChange={() => pick(id)} className="sr-only" />
                <SkillIcon id={CLASSES[id].starter} art eager className="class-art" />
                <span><strong>{CLASSES[id].name}</strong><small>{CLASSES[id].role}</small></span>
              </label>
            ))}
          </fieldset>
        </section>

        <div className="creation-stage">
          <div className="creation-portrait" role="img" aria-label={`A ${gender} ${cls.name.toLowerCase()} in starting gear`}>
            <HeroView classId={classId} look={{ ...STARTER, gender }} clip={shown.skill ? SKILLS[shown.skill].clip : undefined} clipKey={shown.n} distance={6.7} aim={1.17} />
          </div>
          <div className="creation-caption" aria-live="polite">
            <h2>{cls.name}</h2>
            <p><svg aria-hidden="true" width="23" height="16" viewBox="0 0 24 16" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M9 13C-4 11 0 3 12 3s16 8 3 10m-3-3 3 3 4 2" /></svg>Drag to rotate</p>
          </div>
        </div>

        <button className="creation-switch" type="button" aria-expanded={skillsOpen} aria-controls="creation-skills" onClick={() => setSkillsOpen(!skillsOpen)}>
          {skillsOpen ? '‹ Back to hero' : 'Preview skills ›'}
        </button>
        <section id="creation-skills" className="creation-paths scroll-thin" aria-label="Class skills">
          <h2>Skill paths</h2>
          <p>{cls.summary}</p>
          <SkillList classId={classId} className="creation-skills" onTry={(id) => setShown(s => ({ skill: id, n: s.n + 1 }))} active={shown.skill} />
          {!shown.skill && <p className="creation-hint">Select a skill to preview it.</p>}
        </section>
        <Slab className="creation-name">
          <fieldset className="creation-gender">
            <legend className="sr-only">Gender</legend>
            {GENDERS.map(value => (
              <label key={value}>
                <input type="radio" className="sr-only" name="gender" value={value}
                  checked={gender === value} onChange={() => setGender(value)} />
                <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
                  {value === 'female' ? <><circle cx="12" cy="8" r="6"/><path d="M12 14v8m-4-4h8"/></>
                    : <><circle cx="9" cy="15" r="6"/><path d="m13.3 10.7 7-7M14 3.5h6.5V10"/></>}
                </svg>
                {value === 'female' ? 'Female' : 'Male'}
              </label>
            ))}
          </fieldset>
          <Field id="name" label="Name your hero" placeholder="Hero name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={16} autoComplete="off" spellCheck={false} hint="2 to 16 letters or numbers." error={create.error?.message} />
          <Button type="submit" variant="primary" size="lg" className="w-full" busy={create.isPending}>Create {cls.name.toLowerCase()}</Button>
        </Slab>
      </form>
    </main>
  );
}
