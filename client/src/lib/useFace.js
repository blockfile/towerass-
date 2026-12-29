import { useEffect, useState } from 'react';

/** Draw the unit once from its real model, including a hero’s equipped look. */
export default function useFace(id, look) {
  const [face, setFace] = useState({ id: null, src: '' });
  useEffect(() => {
    if (!id) return;
    let live = true;
    const wait = setTimeout(async () => {
      const { portrait } = await import('../three/portrait.js');
      const src = await portrait(id, look).catch(() => '');
      if (live) setFace({ id, look, src });
    }, 120);
    return () => {
      live = false;
      clearTimeout(wait);
    };
  }, [id, look]);
  return face.id === id && face.look === look ? face.src : '';
}
