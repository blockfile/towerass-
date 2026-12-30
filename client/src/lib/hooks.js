import { useEffect, useState } from 'react';

export function useMedia(query) {
  const [on, setOn] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const change = () => setOn(m.matches);
    change();
    m.addEventListener('change', change);
    return () => m.removeEventListener('change', change);
  }, [query]);
  return on;
}
// Both orientations of a phone. Keep tablets and keyboard layouts unchanged.
export function usePhoneScreen() {
  return useMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (max-height: 540px)');
}

export const useReducedMotion = () => useMedia('(prefers-reduced-motion: reduce)');

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | The Ascension` : 'The Ascension';
  }, [title]);
}

/** True once the element has come near the viewport, so heavy 3D mounts only when needed. */
export function useNear(ref, margin = '300px') {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const o = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    o.observe(ref.current);
    return () => o.disconnect();
  }, [ref, margin]);
  return near;
}
