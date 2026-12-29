import { NavLink } from 'react-router';
import PanelLink from './PanelLink.jsx';

const actions = [
  ['town', 'Town', '/town'],
  ['hero', 'Hero', '/hero?tab=job'],
  ['bag', 'Inventory', '/hero'],
  ['skills', 'Skills', '/hero?tab=skills'],
  ['party', 'Party', '/party'],
  ['arena', 'Arena', '/arena'],
];

const signs = {
  town: <>
    <path d="M3 19 18 4l15 15-3 2L18 10 6 21Z" fill="#ffcd79" />
    <path d="M8 21 18 12l10 9v10h-7V21h-6v10H8Z" fill="#fff0bc" />
    <path d="M23 5h4v7l-4-3Z" fill="#dc8546" />
  </>,
  hero: <>
    <path d="m18 2 13 6-2 14-11 12L7 22 5 8Z" fill="#e4a954" />
    <path d="m18 5 10 5-2 11-8 9-8-9-2-11Z" fill="#354f86" />
    <path d="M18 5 8 10l2 11 8 9Z" fill="#5277ad" />
    <path d="m18 7 3 7 6-1-5 5 1 6-5-4-5 4 1-6-5-5 6 1Z" fill="#fff3bb" />
    <path d="M18 8v12l-4-2 2-4Z" fill="#ffbe58" />
    <path d="M5 8 18 2l13 6-13-3Z" fill="#fff5c8" />
  </>,
  bag: <>
    <path d="M13 10V6l3-2h4l3 2v4" stroke="#fbd78f" strokeWidth="3" fill="none" />
    <path d="M5 12h26l1 16-4 4H8l-4-4Z" fill="#a8522c" stroke="#ffcf83" />
    <path d="m6 9 12-2 12 2 2 9-14 5-14-5Z" fill="#eeaa5e" stroke="#ffe2a0" strokeLinejoin="round" />
    <path d="m6 15 12 5 13-5 1 3-14 5-14-5Z" fill="#713822" />
    <path d="M9 10h3v18H9zm15 0h3v18h-3Z" fill="#653020" />
    <path d="M8 16h5v4H8zm15 0h5v4h-5Z" fill="#fff1b0" />
    <path d="m18 16 5 5-5 6-5-6Z" fill="#ffe591" /><path d="m18 18 3 3-3 4-3-4Z" fill="#6ebcb4" />
  </>,
  skills: <>
    <path d="M3 10q8-2 15 3 7-5 15-3v19q-11-1-15 3-4-4-15-3Z" fill="#904ed7" stroke="#fbca84" strokeLinejoin="round" />
    <path d="M6 8q7 0 11 5v15L6 25Z" fill="#fff2d4" /><path d="M30 8q-7 0-11 5v15l11-3Z" fill="#d3b3ff" />
    <path d="M18 1 21 11l7 2-7 3-3 8-3-8-7-3 7-2Z" fill="#fff9c3" stroke="#8147b4" />
    <path d="m18 9 2 5-2 4-2-4Z" fill="#ca78f4" />
    <path d="m29 1 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="#fff" />
  </>,
  party: <>
    <path d="m6 9 5-1 1 6-3 3-4-3Zm24 0-5-1-1 6 3 3 4-3Z" fill="#a2edff" />
    <path d="m2 21 6-4 6 3v7H2Zm32 0-6-4-6 3v7h12Z" fill="#4caeb6" />
    <path d="M13 7l5-3 5 3v6l-5 4-5-4Z" fill="#ebffec" />
    <path d="m9 22 9-6 9 6v9H9Z" stroke="#16324a" strokeWidth="1.8" fill="#6feac6" />
    <path d="M18 17v13h-8v-8Z" fill="#c8fff3" />
  </>,
  arena: <>
    {[false,true].map(flip => <g key={String(flip)} transform={flip ? 'translate(36 0) scale(-1 1)' : undefined}>
      <path d="m3 3 7 2 16 18-3 3-18-16Z" fill="#fff2d7" stroke="#ae562f" />
      <path d="m3 3 21 21-2 1L5 10Z" fill="#ff9774" />
      <path d="m25 23 7 7-2 2-7-7Z" fill="#df784a" />
      <path d="m18 28 10-10 2 3-9 9Z" fill="#ffce6e" />
    </g>)}
  </>,
};

export default function FieldActions({ character, inTown }) {
  return <nav className="field-actions" aria-label="Main">
    {actions.map(([key, name, to]) => {
      if (key === 'town' && inTown) return null;
      const panel = to.startsWith('/hero');
      const Action = panel ? PanelLink : NavLink;
      const count = key === 'skills' ? character.points : key === 'hero' ? character.statPoints : 0;
      const note = count ? `, ${count} unspent ${key === 'hero' ? 'stat' : 'skill'} points` : '';
      return <Action key={key} to={to} state={key === 'bag' ? { showBag: true } : undefined}
        className="field-action" data-action={key} aria-label={name + note} title={name + note}>
        <span className="field-sign">
          <svg viewBox="0 0 36 36" aria-hidden="true">{signs[key]}</svg>
          {count > 0 && <b>{count > 99 ? '99+' : count}</b>}
        </span>
        <span>{name}</span>
      </Action>;
    })}
  </nav>;
}
