import { memo, useLayoutEffect, useRef } from 'react';
import { FOUNTAIN, HOUSES, PLACES, POND, TREES, TOWN_BOUNDS, TOWN_SITES } from '@ascension/shared';
import { useReducedMotion } from '../lib/hooks.js';

// Rotate the entire world projection around the plaza. Labels stay upright.
const Chart = memo(function Chart() {
  const { x0, x1, z0, z1, corner } = TOWN_BOUNDS;
  return <g>
    <defs>
      <clipPath id="ll-basin"><circle cx="0" cy="74" r="67" /></clipPath>
      <radialGradient id="ll-land">
        <stop stopColor="#658a55" /><stop offset=".72" stopColor="#3a634c" /><stop offset="1" stopColor="#234341" />
      </radialGradient>
    </defs>
    <circle cy="74" r="72" fill="#0a1526" stroke="url(#ll-gold)" strokeWidth="1.4" />
    <circle cy="74" r="69" stroke="#c8a467" strokeWidth="2.4" strokeDasharray=".6 3" fill="none" />
    <g clipPath="url(#ll-basin)">
      <circle cy="74" r="67" fill="#263c46" />
      <path d="M-72 36 Q-49 38 -46 71L-52 126H-72Z" fill="#226c7a" />
      <rect x={x0} y={z0} width={x1-x0} height={z1-z0} rx={corner} fill="url(#ll-land)" stroke="#a48a64" strokeWidth="2" />
      <path d="M0 24V125M-24 84H24M-19 107 0 101 19 107M-52 87 -40 91 -23 94 -20 84M-44 39 -42 59 -28 64 -21 61 0 61M0 57H24M10 84 27 37M0 93 24 98 22 84" stroke="#b39977" strokeWidth="3" opacity=".65" fill="none"/>
      <path d="M0 25V124M-24 84H24" stroke="#ead199" strokeWidth="1.5" opacity=".58" />
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r="7" stroke="#c5a26b" strokeWidth="2" fill="#655451"/>
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r="9" fill="none" stroke="#c5a26b" strokeDasharray="1 3"/>
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r="5" fill="#3ea8ac" stroke="#f6d694"/>
      <circle cx={POND.x} cy={POND.z} r={POND.r} fill="#348584" stroke="#6bb2a2"/>
      {TREES.map((t,i) => <circle key={i} cx={t.x} cy={t.z} r={2.7*t.k} fill={t.kind === 'blossom' ? '#b56b6e' : i%2 ? '#438473' : '#2d675a'} />)}
      {HOUSES.map((h,i) => <rect key={i} x={h.x-h.w/2} y={h.z-h.d/2} width={h.w} height={h.d} rx="1" transform={`rotate(${-h.ry*180/Math.PI} ${h.x} ${h.z})`} fill={i%2 ? '#846052' : '#996357'} stroke="#312b33"/>)}
      {PLACES.map(p => {
        const [x,,z] = TOWN_SITES[p.id]?.at ?? [0, 0, p.door[1]];
        return <g key={p.id} transform={`translate(${x} ${z})`}>
          <circle r={p.id === 'gate' ? 10 : 8.6} fill="#0f1c31" stroke={p.id === 'gate' ? '#ffcf78' : '#a99569'} />
          <g className="map-upright"><use href={'#ll-' + p.id} width="14" height="14" x="-7" y="-7" /></g>
        </g>;
      })}
    </g>
    <circle cy="74" r="67" fill="none" stroke="#edc380" />
    <path fill="url(#ll-gold)" d="m0-3 10 9-10 10-10-10zM-76 74l6-4 6 4-6 4zm152 0-6-4-6 4 6 4zM0 149l-4-5 4-6 4 6z" />
    <g transform="translate(0 6)"><text className="map-upright" y="3" textAnchor="middle" fill="#101522" fontWeight="900" fontSize="9">N</text></g>
  </g>;
});

export default function Compass({ town, open }) {
  const player = useRef();
  const route = useRef();
  const dial = useRef();
  const target = useRef();
  const yards = useRef();
  const still = useReducedMotion();
  useLayoutEffect(() => {
    let previous, line, angle;
    const folk = dial.current.querySelectorAll('.folk-pin');
    const update = ({ x, z, yaw }, way) => {
      const heading = still ? 0 : Math.round(town.view.yaw * 180/Math.PI);
      if (angle !== heading) {
        angle = heading;
        dial.current.setAttribute('transform', 'rotate(' + angle + ' 0 74)');
        dial.current.style.setProperty('--north', -angle + 'deg');
      }
      const pos = `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${Math.round(180 - yaw * 180/Math.PI)})`;
      if (previous !== pos) player.current.setAttribute('transform', previous = pos);
      const path = way?.corners.length ? [[x,z], ...way.corners].join(' ') : '';
      if (line !== path) {
        route.current.setAttribute('points', line = path);
        target.current.style.display = yards.current.style.display = path ? '' : 'none';
        if (path) {
          const [gx,gz] = way.corners.at(-1);
          target.current.setAttribute('transform', 'translate(' + gx + ' ' + gz + ')');
          let distance = 0;
          for (const [a,b] of way.corners) {
            distance += Math.hypot(a-x, b-z);
            x = a;
            z = b;
          }
          const label = Math.ceil(distance) + ' m';
          if (yards.current.textContent !== label) yards.current.textContent = label;
        }
      }
      town.folk.forEach((f,i) => {
        if (f.body.speed || !folk[i].hasAttribute('cx')) {
          folk[i].setAttribute('cx', f.x);
          folk[i].setAttribute('cy', f.z);
        }
      });
    };
    update(town.me, town.way);
    town.drawCompass = update;
    return () => { town.drawCompass = null; };
  }, [town, still]);
  return <button className="town-compass" aria-label="Open town map" title="Open town map (M)" onClick={open} type="button">
    <svg aria-hidden="true" viewBox="-77 -4 154 156">
      <g ref={dial}>
        <Chart />
        {town.folk.map(f => <circle key={f.id} className="folk-pin" r="2.7" fill="#ffe4a2" stroke="#201a2f" strokeWidth="1.25" />)}
        <polyline className="map-trail" ref={route} fill="none" stroke="#ffea98" strokeWidth="2.3" strokeDasharray="3 2" />
        <g ref={target} fill="none" stroke="#ffe5a0" strokeWidth="1.6">
          <circle r="8" className="map-ripple" /><circle r="4" fill="#fe903b" />
        </g>
        <g ref={player}>
        <path d="M0 0 -9 -16 Q0 -21 9 -16Z" fill="#8dffe0" opacity=".32" />
        <circle r="6.2" stroke="#fff9d1" strokeWidth=".7" fill="#12283a" />
        <path d="M0-7 5 5 0 3-5 5Z" fill="#62ffdd" stroke="#e6ffff" strokeWidth=".7" />
      </g>
      </g>
    </svg>
    <span className="map-distance" ref={yards} aria-hidden="true" />
  </button>;
}
