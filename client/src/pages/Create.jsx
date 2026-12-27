import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { CHARACTER_LIMIT, CLASSES, CLASS_IDS, SKILLS } from '@ascension/shared';
import SkillList from '../components/SkillList.jsx';
import { useSignOut } from '../components/Shell.jsx';
import { SkillIcon } from '../components/icons.jsx';
import { Button, Slab } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { cx } from '../lib/format.js';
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
  const [name, setName] = useState('');
  const [shown, setShown] = useState({ skill: null, n: 0 });
  const cls = CLASSES[classId];
  const create = useMutation({
    mutationFn: () => api.post('/characters', { name, classId }),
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
    <div className="min-h-dvh bg-[#2b2046] lg:bg-[radial-gradient(90%_70%_at_50%_38%,#4a3568_0%,#2b2046_45%,#1b1430_100%)] lg:h-dvh lg:overflow-hidden">
      <form
        className="mx-auto max-w-[1500px] gap-x-8 px-4 pb-10 lg:grid lg:h-full lg:grid-cols-[14.5rem_1fr_23rem] xl:grid-cols-[17rem_1fr_27rem] 2xl:grid-cols-[18rem_1fr_31rem] lg:px-8 lg:pb-0"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate();
        }}
      >
        <div className="flex flex-col pt-5 lg:min-h-0 lg:overflow-y-auto lg:py-[min(4dvh,2.5rem)]">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-4xl lg:text-5xl">Choose your class</h1>
          </div>
          <fieldset className="mt-5 grid grid-cols-3 gap-2 border-0 p-0 sm:grid-cols-6 lg:mt-[2dvh] lg:grid-cols-1 lg:gap-[1dvh]">
            <legend className="sr-only">Class</legend>
            {CLASS_IDS.map((id) => (
              <label key={id} className="slab slab-btn slab-field class-card" style={id === classId ? { '--edge': 'var(--color-ember)', '--face': 'var(--color-dusk-700)', '--line': '2.5px' } : undefined}>
                <input type="radio" name="class" value={id} checked={id === classId} onChange={() => pick(id)} className="sr-only" />
                <SkillIcon id={CLASSES[id].starter} art eager className="class-art" />
                <span className="pb-1.5 lg:min-w-0 lg:pb-0 xl:pl-1.5">
                  <span className="block leading-tight font-bold max-lg:text-sm lg:font-display lg:text-[1.75rem] lg:leading-none lg:font-medium">{CLASSES[id].name}</span>
                  <span className="hidden text-sm text-bone-dim lg:block">{CLASSES[id].role}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="mt-auto hidden pt-[2dvh] lg:block">
            {me.characters.length ? <Button size="sm" to="/town">Back to {me.character?.name ?? 'your heroes'}</Button> : <Button size="sm" busy={signOut.isPending} onClick={() => signOut.mutate()}>Sign out</Button>}
          </div>
        </div>

        {/* On a phone the hero stays in sight above the skills being tried. */}
        <div className="relative h-[38dvh] min-h-64 max-lg:sticky max-lg:top-0 max-lg:z-10 max-lg:-mx-4 max-lg:bg-[radial-gradient(58%_62%_at_50%_55%,#54407a_0%,#2b2046_100%)] lg:h-full" role="img" aria-label={`A ${cls.name.toLowerCase()} in starting gear`}>
          <HeroView classId={classId} look={STARTER} clip={shown.skill ? SKILLS[shown.skill].clip : undefined} clipKey={shown.n} distance={6.2} aim={1.22} />
        </div>

        <div className="flex min-h-0 flex-col gap-5 max-lg:pt-3 lg:py-10">
          <div className="scroll-thin min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-2">
            {/* Where there is no room for both, the class gives way to the skill being tried. */}
            <div className={cx('mb-5', shown.skill && 'lg:max-xl:hidden')}>
              <p className="text-lg">{cls.summary}</p>
              <p className="mt-2 text-sm text-dusk-300">Select a skill to see it.</p>
            </div>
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
