import { bossOf, propertyLabel } from '@ascension/shared';
import LiveFigure from '../three/LiveFigure.jsx';

// A distinct skyline for each of the eight stretches of the climb.
const skyline = {
  entrance: 'M0 90L38 72H60V57L70 37L80 57V70H95V47H91L107 18L123 47H119V67H140V58L150 42L160 58V73L200 61',
  forest: 'M0 86L50 71H65L77 53H71L88 24L105 52H100L111 68H134L147 45H140L156 16L173 45H166L179 69L200 60',
  wastes: 'M0 93L44 60L53 66L86 40L94 26L102 31L117 29L130 48L158 66L177 47L200 53',
  abyss: 'M0 85Q28 55 60 70Q77 76 103 57Q138 23 162 43Q141 41 143 55Q153 77 200 50',
  frost: 'M0 88L56 74L78 46L89 56L127 17L156 58L180 34L200 58',
  celestial: 'M0 80Q42 49 73 68C79 44 100 42 111 54Q149 24 163 57Q176 49 200 57',
  kings: 'M0 84L78 63V41H87V46H93V41H101V63H122V30H119L132 9L145 30H142V62H153V45H160V50H167V45H175V65L200 53',
  unknown: 'M0 79L83 63L91 30L108 65L126 48L144 5L148 58L169 32L164 75L200 36',
};
export function Horizon({ region }) {
  return <svg className="summit-sky" viewBox="0 0 200 100" aria-hidden="true" preserveAspectRatio="xMaxYMax slice">
    <circle cx="138" cy="48" r="33" fill="none" stroke="currentColor" strokeWidth=".65" />
    <circle cx="138" cy="48" r="28" fill="currentColor" opacity=".53" />
    <path fill="#102039" stroke="currentColor" strokeWidth=".65" d={skyline[region] + 'V100H0Z'} />
    <path d="M0 91L48 78L67 82L120 73L157 86L200 66V100H0Z" fill="#080e25"/>
    <path fill="currentColor" d="M90 14l1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM171 20l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" />
  </svg>;
}

const aura = {
  fire:'#ff8053', water:'#55baff', earth:'#ffa861', wind:'#78ffcb', undead:'#b6f695',
  shadow:'#bc8cff', holy:'#ffe097', poison:'#b3e961', ghost:'#97f6ff', ice:'#88deff',
};

export default function Guardian({ floorId, tint }) {
  const boss = bossOf(floorId);
  const light = aura[boss.property] ?? tint;
  return (
    <div className="summit-guardian" style={{ '--aura': light }} aria-hidden="true">
      <div className="summit-stage">
        <div className="summit-orbit" />
        <div className="summit-seal"><i /></div>
        {Array.from({ length: 15 }, (_, i) => (
          <i className="summit-spark" key={i} style={{ left: (i * 37 % 100) + '%', animationDelay: -(i * 1.23) + 's' }} />
        ))}
        <LiveFigure kind={boss.id} rim={light} />
      </div>
      <div className="summit-caption">
        <small>{propertyLabel(boss)}</small>
        <strong>{boss.name}</strong>
      </div>
    </div>
  );
}
