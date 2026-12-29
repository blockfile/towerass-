import { memo, useLayoutEffect, useRef } from 'react';
import { FOUNTAIN, HOUSES, PLACES, POND, TREES, TOWN_BOUNDS, TOWN_SITES } from '@ascension/shared';

// Draw in world units, north up. The road, route and hero share the same projection.
const Chart = memo(function Chart() {
  const { x0, x1, z0, z1, corner } = TOWN_BOUNDS;
  return <g>
    <defs>
      <clipPath id="ll-basin"><circle cx="0" cy="74" r="67" /></clipPath>
      <radialGradient id="ll-land">
        <stop stopColor="#526267" /><stop offset=".72" stopColor="#344850" /><stop offset="1" stopColor="#1b3141" />
      </radialGradient>
    </defs>
    <circle cy="74" r="72" fill="#0a1526" stroke="url(#ll-gold)" strokeWidth="1.4" />
    <circle cy="74" r="69" stroke="#c8a467" strokeWidth="2.4" strokeDasharray=".6 3" fill="none" />
    <g clipPath="url(#ll-basin)">
      <circle cy="74" r="67" fill="#173244" />
      <rect x={x0} y={z0} width={x1-x0} height={z1-z0} rx={corner} fill="url(#ll-land)" stroke="#a48a64" strokeWidth="2" />
      <path d="M0 24V125M-46 84H46M-23 111 0 84 23 111M-12 105 20 94M-44 61 0 42 24 34M0 57H40M-36 70H38" stroke="#b39977" strokeWidth="3" opacity=".65" fill="none"/>
      <path d="M0 25V124M-31 84H31" stroke="#ead199" strokeWidth="1.5" opacity=".58" />
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r="15" stroke="#c5a26b" strokeWidth="2" fill="#655451"/>
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r="9" fill="none" stroke="#c5a26b" strokeDasharray="1 3"/>
      <circle cx={FOUNTAIN.x} cy={FOUNTAIN.z} r="5" fill="#3ea8ac" stroke="#f6d694"/>
      <circle cx={POND.x} cy={POND.z} r={POND.r} fill="#348584" stroke="#6bb2a2"/>
      {TREES.map((t,i) => <circle key={i} cx={t.x} cy={t.z} r={2.7*t.k} fill={t.kind === 'blossom' ? '#b56b6e' : i%2 ? '#438473' : '#2d675a'} />)}
      {HOUSES.map((h,i) => <rect key={i} x={h.x-h.w/2} y={h.z-h.d/2} width={h.w} height={h.d} rx="1" transform={`rotate(${-h.ry*180/Math.PI} ${h.x} ${h.z})`} fill={i%2 ? '#846052' : '#996357'} stroke="#312b33"/>)}
      {PLACES.map(p => {
        const [x,,z] = TOWN_SITES[p.id]?.at ?? [0, 0, p.door[1]];
        return <g key={p.id} transform={`translate(${x} ${z})`}>
          <circle r={p.id === 'gate' ? 10 : 8.6} fill="#0f1c31" stroke={p.id === 'gate' ? '#ffcf78' : '#a99569'} />
          <use href={'#ll-' + p.id} width="14" height="14" x="-7" y="-7" />
        </g>;
      })}
    </g>
    <circle cy="74" r="67" fill="none" stroke="#edc380" />
    <path fill="url(#ll-gold)" d="m0-3 10 9-10 10-10-10zM-76 74l6-4 6 4-6 4zm152 0-6-4-6 4 6 4zM0 149l-4-5 4-6 4 6z" />
    <text x="0" y="9" textAnchor="middle" fill="#101522" fontWeight="900" fontSize="9">N</text>
  </g>;
});

export default function Compass({ town, open }) {
  const player = useRef();
  const route = useRef();
  useLayoutEffect(() => {
    // Only move two SVG elements during a walk, without rerendering the HUD.
    let previous, line;
    const update = ({ x, z, yaw }, way) => {
      const pos = `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${Math.round(180 - yaw * 180/Math.PI)})`;
      if (previous !== pos) player.current.setAttribute('transform', previous = pos);
      const path = way ? [[x,z], ...way.corners].join(' ') : '';
      if (line !== path) route.current.setAttribute('points', line = path);
    };
    update(town.me, town.way);
    town.drawCompass = update;
    return () => { town.drawCompass = null; };
  }, [town]);
  return <button className="town-compass" aria-label="Open town map" title="Open town map (M)" onClick={open} type="button">
    <svg aria-hidden="true" viewBox="-77 -4 154 156">
      <Chart />
      <polyline ref={route} fill="none" stroke="#ffde81" strokeWidth="2" strokeDasharray="2.6 1.9" />
      <g ref={player}>
        <circle r="6.2" stroke="#fff9d1" strokeWidth=".7" fill="#12283a" />
        <path d="M0-7 5 5 0 3-5 5Z" fill="#62ffdd" stroke="#e6ffff" strokeWidth=".7" />
      </g>
    </svg>
  </button>;
}
