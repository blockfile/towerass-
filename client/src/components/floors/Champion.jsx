import { useQuery } from '@tanstack/react-query';

const idle = () => new Promise((go) => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 100)));

/** Drawn once per boss, when the page has nothing better to do, and kept. Until then, or without WebGL, there is none. */
export function useFigure(kind) {
  const { data } = useQuery({
    queryKey: ['figure', kind],
    queryFn: async () => {
      await idle();
      const { drawFigure } = await import('./figure.js');
      return drawFigure(kind);
    },
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    networkMode: 'always',
  });
  return data;
}

const EMBER = ['#2b2d42', '#a5683e', '#ffcc82'];
const GOLD = ['#125862', '#36aea0', '#c4ffe5'];

/** A boss standing in a lit arch. The light is gold once it is beaten. */
export default function Champion({ kind, beaten }) {
  const figure = useFigure(kind);
  return (
    <span className="fl-arch" aria-hidden="true">
      <svg viewBox="0 0 132 196" preserveAspectRatio="none">
        <defs>
          <linearGradient id="fl-light" x1="0" y1="0" x2="0" y2="1">
            {(beaten ? GOLD : EMBER).map((color, i) => <stop key={color} offset={[0, 0.45, 1][i]} stopColor={color} />)}
          </linearGradient>
        </defs>
        <path d="M0 196V76C0 44 34 20 66 0c32 20 66 44 66 76v120z" fill="#d2aa65" />
        <path d="M66 0c32 20 66 44 66 76v120h-9V80c0-26-28-50-57-69z" fill="#94673e" />
        <path d="M9 196V80c0-26 28-50 57-69 29 19 57 43 57 69v116z" fill="url(#fl-light)" />
        <path d="M9 196V80c0-26 28-50 57-69v185z" fill="#ffd9a8" opacity="0.14" />
      </svg>
      {figure && <img src={figure} alt="" draggable="false" />}
    </span>
  );
}
