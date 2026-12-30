// A common set of ink outlines and inlaid enamel for the navigation and
// destination controls. Leave labels and input handling to the buttons.
const marks = {
  town: ['M2 15 16 3l14 12M6 13v15h20V13m-14 15v-7a4 4 0 0 1 8 0v7M22 7V4h4v7', 'M16 9l3 4-3 4-3-4Z'],
  hero: ['M16 2Q11 6 4 7q0 16 12 23Q28 23 28 7 21 6 16 2ZM8 10q0 10 8 16 8-6 8-16', 'M16 6l2 7 4 1-4 2-2 7-2-7-4-2 4-1Z'],
  bag: ['M11 7a5 5 0 0 1 10 0M5 10q0-3 4-3h14q4 0 4 3l2 14q0 4-4 4H7q-4 0-4-4L5 10Zm0 2q11 9 22 0M9 8v7m14-7v7M8 20v4m16-4v4','M16 12l4 5-4 5-4-5Z'],
  skills: ['M12 9Q7 7 3 8v18q8-1 13 3 5-4 13-3V8q-4-1-9 1M16 19v10M7 16l5 2m-5 2 5 2m8-4 5-2m-5 6 5-2','M16 1l2 7 5 2-5 2-2 6-2-6-5-2 5-2Z'],
  party: ['M11 10a5 5 0 1 0 10 0 5 5 0 1 0-10 0M7 27c0-13 18-13 18 0M7 9a4 4 0 0 0 0 8M25 9a4 4 0 0 1 0 8M7 20q-5 0-5 6m23-6q5 0 5 6','M16 19l3 4-3 6-3-6Z'],
  arena: ['M17 12 25 4l4-1-1 5-16 16-4-4 5-5M6 18l8 8M4 28l6-6M21 18l3 2-4 4-3-3M3 3l5 1 8 8-4 4-8-8ZM18 26l8-8m-4 4 6 6','M16 2l1.2 3 3 1-3 1-1.2 3-1.2-3-3-1 3-1Z'],
  forge: ['M2 12h28l-3 5-8 3v3l6 3v2H7v-2l6-3v-3q-8-1-11-8ZM6 16h7', 'M14 1h4v7h-4ZM4 5l2-2 4 5-1 1Zm24 0-2-2-4 5 1 1Z'],
  market: ['M16 3v23m-8 2h16M4 10q4-4 12-3t12-1M7 10l-5 9h10ZM25 9l-5 9h10Z','M2 19a5 5 0 0 0 10 0Zm18-1a5 5 0 0 0 10 0ZM16 2l3 5-3 4-3-4Z'],
  still: ['M11 4h10m-8 0v8a9 9 0 1 0 6 0V4M8 19q3-3 8-1t8-1','M10 21q3-2 6 0t6 0a6 6 0 0 1-12 0M25 3l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z'],
  gate: ['M16 2l-6 10h12ZM11 13 8 28m13-15 3 15M4 29h24M7 17h18M5 21h22M3 9l1 10m25-10-1 10','M13 29v-4l3-3 3 3v4ZM16 5l2 5h-4Z'],
  hall: ['M3 12 16 3l13 9H3Zm4 3v9m6-9v9m6-9v9m6-9v9M5 25h22M2 29h28','M16 6l3 3-3 2-3-2Z'],
  inn: ['M22 25a13 13 0 0 1-10-22q-4 19 16 16-2 4-6 6Z','M22 1l2 6 5 2-5 2-2 6-2-6-5-2 5-2Z'],
  vault: ['M3 13q0-8 7-8h12q7 0 7 8v12l-2 2H5l-2-2ZM3 15h26M9 6v20M23 6v20','M16 10l5 6-5 6-5-6Z'],
};

export default function Waymark({ id, className }) {
  const [line, accent] = marks[id];
  return <svg className={className} viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <path d={line} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    <path d={accent} fill="var(--inlay, #89f4d4)" />
  </svg>;
}
