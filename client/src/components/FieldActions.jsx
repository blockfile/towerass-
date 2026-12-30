import { NavLink } from 'react-router';
import Waymark from './Waymark.jsx';
import PanelLink from './PanelLink.jsx';

const actions = [
  ['town', 'Town', '/town'],
  ['hero', 'Hero', '/hero?tab=job'],
  ['bag', 'Inventory', '/hero'],
  ['skills', 'Skills', '/hero?tab=skills'],
  ['party', 'Party', '/party'],
  ['arena', 'Arena', '/arena'],
];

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
          <Waymark id={key} />
          {count > 0 && <b>{count > 99 ? '99+' : count}</b>}
        </span>
        <span>{name}</span>
      </Action>;
    })}
  </nav>;
}
