import { useId } from 'react';

// Each cut has a silhouette and a highlight. Keep it readable even on a locked tree node.
export const PASSIVE_ART = {
  viperShot: ['#82e648', 'M17 2 27 7 23 15 19 12 21 9 16 8 11 12 23 18 25 24 17 29 5 27 13 25 18 22 5 16 5 9Z', 'M6 10 17 3 26 7 14 6ZM19 23 22 19 24 23 16 28Z'],
  whistleBolt: ['#68edcf', 'M2 12 18 9 15 6 29 6 23 18 22 14 8 17ZM3 21 19 16 16 21ZM7 26 15 23 13 26Z', 'M3 12 21 10 29 6 21 12 7 15Z'],
  hailLine: ['#ffb94b', 'M4 13 9 5 14 13 10 11 10 23 8 23 8 11ZM11 10 16 2 21 10 17 8 17 27 15 27 15 8ZM18 13 23 5 28 13 24 11 24 23 22 23 22 11Z', 'M16 3V9L12 10ZM23 6V12L19 13ZM9 6V12L5 13Z'],
  stillBreath: ['#8fcaff', 'M3 13Q7 4 18 6T24 16Q21 17 19 15Q24 15 23 11Q21 7 3 13ZM2 19Q10 12 18 18T15 28Q10 27 11 22Q16 27 18 23Q19 20 2 19Z', 'M5 11Q19 2 24 10Q17 6 5 11ZM5 18Q17 14 20 22Q16 17 5 18Z'],
  siltShot: ['#ffd063', 'M2 16Q16 0 30 16Q16 33 2 16ZM6 16Q16 27 26 16Q16 6 6 16ZM11 16 16 10 21 16 16 22Z', 'M5 26 24 4 27 6 9 27Z'],
  foxFire: ['#abf34c', 'M16 2 21 10 28 8 26 17 30 21 21 23 16 30 11 23 2 21 6 17 4 8 11 10ZM16 9 10 18 16 23 22 18Z', 'M16 12 19 18 16 21 13 18ZM11 11 6 10 7 15ZM21 11 26 10 25 15Z'],
  tailTrack: ['#52ebbb', 'M8 4 11 11 5 10ZM16 2 19 10 13 10ZM24 4 27 10 21 11ZM6 15 11 12 21 12 26 15 20 22 16 29 12 22Z', 'M7 15 15 14 16 27 12 20ZM20 15 24 15 19 20Z'],
  shieldRush: ['#5cb8ff', 'M16 3 27 7 25 19 16 28 7 19 5 7ZM16 7 9 10 11 18 16 23 21 18 23 10Z', 'M4 14 13 9V13H21V16H13V20Z'],
  brace: ['#ffbf54', 'M7 5H25L28 16 24 25 16 29 8 25 4 16ZM11 10 9 18 16 24 23 18 21 10Z', 'M14 3H18V14H23L16 22 9 14H14Z'],
  barbedEdge: ['#ff585d', 'M4 25 19 9 17 6 28 4 26 16 23 13 9 28ZM21 19Q30 30 21 29Q14 29 21 19Z', 'M6 25 26 6 10 25ZM21 22 20 27 19 26Z'],
  redWind: ['#ff7855', 'M2 17Q8 8 22 8L19 4 30 10 21 18 22 14Q11 12 2 17ZM4 24Q15 14 28 19L22 24Q16 20 4 24Z', 'M4 15 15 10 24 10 22 12ZM8 22 17 18 24 20 17 20Z'],
  greenFlood: ['#67df6d', 'M7 4H25V8L19 16 25 24V28H7V24L13 16 7 8ZM11 9 16 15 21 9ZM11 24H21L16 18Z', 'M7 5H24V7H7ZM12 23 16 19 20 23Z'],
  smellingSalts: ['#ff8b4b', 'M15 2 23 12 25 8Q34 27 16 29Q1 28 6 11L11 16Z', 'M16 13 17 20 21 17Q23 27 16 27Q10 26 11 20Z'],
  mirrorFangs: ['#ba9cff', 'M3 8 14 5 10 17 11 28 5 20ZM29 8 18 5 22 17 21 28 27 20Z', 'M5 9 11 7 8 17 9 23ZM26 9 20 7 24 17 23 23Z'],
  hunterMoon: ['#9b90ff', 'M20 3A13 13 0 1 0 29 19A11 11 0 0 1 20 3Z', 'M23 5 24 10 29 11 24 13 22 18 21 13 16 11 21 10ZM7 11 6 18 12 25 6 22 4 16Z'],
  ionPulse: ['#83d5ff', 'M17 2 6 18 14 17 11 30 26 11 18 12Z', 'M16 5 8 17 16 14 13 25 20 13 16 14Z'],
  tailwind: ['#50eacf', 'M3 12 29 4 24 11 12 15 26 14 21 19 12 20 19 22 10 28Z', 'M4 12 26 6 9 14 12 25Z'],
  iceAnvil: ['#69c4ff', 'M16 2 26 10 23 23 16 30 8 22 5 10ZM16 6 12 14 17 15 14 25 21 12 16 11Z', 'M6 10 15 4 10 14 13 24 8 19ZM21 13 25 11 21 22 16 26Z'],
  polarStar: ['#96f3ff', 'M16 2 20 11 28 8 22 16 28 23 19 21 16 30 12 21 4 23 10 16 4 8 12 11Z', 'M16 4 16 16 6 10 13 12ZM16 16 26 22 19 20 16 28Z'],
  morningMist: ['#76edfa', 'M5 18A11 11 0 0 1 27 18ZM4 21 18 19 29 21 14 23ZM7 26 20 24 25 26 14 28Z', 'M16 2 18 10 26 6 21 14 26 17H7L11 14 6 6 14 10Z'],
  clearPool: ['#81ffca', 'M16 2Q0 23 16 23Q32 23 16 2ZM7 18Q0 23 16 25Q32 23 25 18Q38 24 16 29Q-6 24 7 18Z', 'M16 7Q6 19 15 20Q12 17 16 7Z'],
  sunWheel: ['#ffb658', 'M16 2 20 8 26 6 24 12 30 16 24 20 26 26 20 24 16 30 12 24 6 26 8 20 2 16 8 12 6 6 12 8ZM9 16A7 7 0 1 0 23 16A7 7 0 1 0 9 16Z', 'M16 10 21 16 16 22 11 16Z'],
  sunStance: ['#ffe179', 'M13 4H19V11L28 9 26 15 19 16 18 26 16 29 14 26 13 16 6 15 4 9 13 11Z', 'M16 5V25L14 14 8 13 14 12Z'],
  drumRoll: ['#ff984b', 'M4 13Q16 6 28 13V23Q16 30 4 23ZM6 14Q16 19 26 14Q16 10 6 14Z', 'M4 5 5 3 18 13 16 14ZM26 3 28 5 18 12 17 11ZM7 17 13 23 16 18 20 23 25 17 20 26 16 21 13 26Z'],
  upbeat: ['#ffdf72', 'M14 7 26 4V19Q17 28 17 19Q18 15 23 16V10L16 12V23Q6 32 6 23Q8 19 14 20Z', 'M7 4 8 9 13 10 8 12 7 17 5 12 1 10 5 9ZM16 8 24 6V8L16 10Z'],
  hush: ['#bf94ff', 'M3 16 10 9 16 11 22 9 29 16 21 23 11 23ZM7 16 16 18 25 16 16 14Z', 'M6 23 24 5 27 8 9 26Z'],
  requital: ['#f08cff', 'M3 16 11 8V13Q22 15 22 5Q33 20 11 19V24ZM25 19 27 22 24 24 22 21Z', 'M4 16 10 10V15Q23 17 24 10Q24 17 10 17Z'],
};

export function PassiveIcon({ motif, className = 'size-12', style }) {
  const id = useId();
  const [tint, cut, light] = motif;
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className} style={style}>
      <defs>
        <radialGradient id={id}>
          <stop stopColor={tint} stopOpacity=".55" />
          <stop offset="1" stopColor="#12142b" />
        </radialGradient>
      </defs>
      <rect width="32" height="32" fill="#17263c" />
      <rect width="32" height="32" fill={`url(#${id})`} />
      <circle cx="16" cy="16" r="13" fill="none" stroke={tint} strokeWidth=".6" strokeDasharray="7 1.17" opacity=".65" />
      <path d={cut} fill="#080e24" stroke="#080e24" strokeWidth="1.7" transform="translate(0 1)" />
      <path d={cut} fillRule="evenodd" fill={tint} stroke="#fff2bd" strokeWidth=".5" strokeLinejoin="round" />
      <path d={light} fill="white" opacity=".89" />
    </svg>
  );
}
