import { useEffect, useState } from 'react';
import { bossOf, recommendedParty } from '@ascension/shared';
import { cx } from '../lib/format.js';
import { Glyph } from './icons.jsx';

/** Picture of a boss, drawn from its real model once the page has settled. */
function useFace(id) {
  const [face, setFace] = useState({ id: null, src: '' });
  useEffect(() => {
    let live = true;
    const wait = setTimeout(async () => {
      const { portrait } = await import('../three/portrait.js');
      if (live) setFace({ id, src: portrait(id) });
    }, 120);
    return () => {
      live = false;
      clearTimeout(wait);
    };
  }, [id]);
  return face.id === id ? face.src : '';
}

/** Who waits on a floor, and how they fight. `--boss-face` sets the size of the picture. */
export default function BossCard({ floorId, className }) {
  const boss = bossOf(floorId);
  const face = useFace(boss.id);
  return (
    <div className={cx('flex items-start gap-4', className)}>
      <div className="slab grid size-[var(--boss-face,6rem)] shrink-0 place-items-center overflow-hidden [--edge:var(--color-dusk-500)] [--face:#43305f]">
        {face ? <img src={face} alt="" className="size-full animate-[settle_0.3s] object-cover" /> : <Glyph id="crown" className="size-9 text-dusk-500" />}
      </div>
      <div className="min-w-0">
        <h2 className="boss-name text-[1.75rem]">{boss.name}</h2>
        <p className="boss-title mt-0.5 leading-snug text-bone-dim">{boss.title}</p>
        <p className="boss-words mt-1.5 leading-snug">{boss.desc}</p>
      </div>
    </div>
  );
}

/** Recommended party, drawn as five places the width of the picture above, with what it means for a smaller one. */
export function PartySize({ floorId, className }) {
  const size = recommendedParty(floorId);
  return (
    <div className={cx('flex items-start gap-4', className)}>
      <span className="flex w-[var(--boss-face,6rem)] shrink-0" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => <Glyph key={n} id="hero" className={cx('w-1/5', n <= size ? 'text-ember' : 'text-dusk-700')} />)}
      </span>
      <p className="text-sm text-bone-dim">
        <strong className="text-base leading-none text-bone">{size === 1 ? 'Built for one hero.' : `Built for ${size} heroes.`}</strong>{' '}
        {size === 1 ? 'A party can enter too. Its enemies grow to match.' : `Fewer can enter, even one alone, but the boss keeps the strength meant for ${size}.`}
      </p>
    </div>
  );
}
