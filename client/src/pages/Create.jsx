import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Navigate, useNavigate } from 'react-router';
import { CHARACTER_LIMIT, CLASSES, CLASS_IDS, SKILLS } from '@ascension/shared';
import SkillList from '../components/SkillList.jsx';
import { ClassIcon, useSignOut } from '../components/Shell.jsx';
import { Button, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { setMe, useMe } from '../lib/me.js';
import HeroView from '../three/HeroView.jsx';
import { Field } from './Enter.jsx';

const plain = { rarity: 'common', region: 'entrance', enhance: 0 };
const STARTER = { weapon: plain, armor: plain };

export default function Create() {
  useTitle('Create a hero');
  const { data: me } = useMe();
  const go = useNavigate();
  const signOut = useSignOut();
  const [classId, setClassId] = useState('warrior');
  const [name, setName] = useState('');
  const [shown, setShown] = useState({ skill: null, n: 0 });
  const cls = CLASSES[classId];
  const create = useMutation({
    mutationFn: () => api.post('/characters', { name, classId }),
    onSuccess: (data) => {
      go('/tower', { replace: true });
      setMe(data.me);
    },
  });
  if (me.characters.length >= CHARACTER_LIMIT) return <Navigate to="/tower" replace />;
  const pick = (id) => {
    setClassId(id);
    setShown({ skill: null, n: 0 });
  };

  return (
    <div className="min-h-dvh bg-[radial-gradient(90%_70%_at_50%_38%,#4a3568_0%,#2b2046_45%,#1b1430_100%)] lg:h-dvh lg:overflow-hidden">
      <form
        className="mx-auto grid max-w-[1500px] gap-x-8 px-4 pb-10 lg:h-full lg:grid-cols-[17rem_1fr_25rem] lg:px-8 lg:pb-0"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <div className="flex flex-col pt-5 lg:py-10">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-4xl lg:text-5xl">Choose your class</h1>
          </div>
          <fieldset className="mt-5 grid grid-cols-4 gap-2 border-0 p-0 lg:mt-8 lg:grid-cols-1 lg:gap-3">
            <legend className="sr-only">Class</legend>
            {CLASS_IDS.map((id) => (
              <label key={id} className="slab slab-btn slab-field flex min-h-18 flex-col items-center justify-center gap-1 px-2 lg:flex-row lg:justify-start lg:gap-4 lg:px-5 lg:py-3" style={id === classId ? { '--edge': 'var(--color-ember)', '--face': 'var(--color-dusk-700)', '--line': '2.5px' } : undefined}>
                <input type="radio" name="class" value={id} checked={id === classId} onChange={() => pick(id)} className="sr-only" />
                <ClassIcon id={id} className="size-7 lg:size-8" />
                <span>
                  <span className="block leading-tight font-bold lg:font-display lg:text-[1.75rem] lg:leading-none lg:font-medium">{CLASSES[id].name}</span>
                  <span className="hidden text-sm text-bone-dim lg:block">{CLASSES[id].role}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="mt-auto hidden pt-6 lg:block">
            {me.characters.length ? <Button size="sm" to="/tower">Back to {me.character?.name ?? 'your heroes'}</Button> : <Button size="sm" busy={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>}
          </div>
        </div>

        <div className="relative h-[44dvh] min-h-72 lg:h-full" role="img" aria-label={`A ${cls.name.toLowerCase()} in starting gear`}>
          <HeroView classId={classId} look={STARTER} clip={shown.skill ? SKILLS[shown.skill].clip : undefined} clipKey={shown.n} />
        </div>

        <div className="flex min-h-0 flex-col gap-5 lg:py-10">
          <div className="scroll-thin min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
            <p className="mb-4 text-lg">{cls.summary}</p>
            <p className="mb-2 text-sm text-dusk-300">Select a skill to see it.</p>
            <SkillList classId={classId} onTry={(id) => setShown((s) => ({ skill: id, n: s.n + 1 }))} active={shown.skill} />
          </div>
          <Slab className="p-5 [--face:var(--color-dusk-800)]">
            <Field id="name" label="Name your hero" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={16} autoComplete="off" spellCheck={false} hint="2 to 16 letters or numbers." error={create.error?.message} />
            <Button type="submit" variant="primary" size="lg" className="mt-4 w-full" busy={create.isPending}>Create {cls.name.toLowerCase()}</Button>
          </Slab>
        </div>
      </form>
    </div>
  );
}
