import { useMemo } from 'react';
import useFace from '../lib/useFace.js';
import { lookOf } from '../three/actor.js';

export default function TownPortrait({ character }) {
  const { classId, items, job } = character;
  const look = useMemo(() => ({ ...lookOf(items), job }), [items, job]);
  const face = useFace(classId, look);
  return face ? <img src={face} alt="" draggable="false" /> : null;
}
