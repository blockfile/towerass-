import { useEffect, useState } from 'react';

/** Picture of an enemy, drawn from its real model once the page has settled. */
export default function useFace(id) {
  const [face, setFace] = useState({ id: null, src: '' });
  useEffect(() => {
    if (!id) return;
    let live = true;
    const wait = setTimeout(async () => {
      const { portrait } = await import('../three/portrait.js');
      const src = await portrait(id).catch(() => '');
      if (live) setFace({ id, src });
    }, 120);
    return () => {
      live = false;
      clearTimeout(wait);
    };
  }, [id]);
  return face.id === id ? face.src : '';
}
