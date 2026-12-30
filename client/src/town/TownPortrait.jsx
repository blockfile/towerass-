import { useMemo } from 'react';
import useFace from '../lib/useFace.js';
import { lookOf } from '../three/actor.js';
import LiveFigure from '../three/LiveFigure.jsx';
import { useMedia } from '../lib/hooks.js';

export default function TownPortrait({ character, live }) {
  const { classId, items, job, gender } = character;
  const look = useMemo(() => ({ ...lookOf(items), job, gender }), [items, job, gender]);
  const moving = useMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)') && live;
  const face = useFace(moving ? null : classId, look);
  if (moving) return <LiveFigure kind={classId} look={look} />;
  return face ? <img src={face} alt="" draggable="false" /> : null;
}
