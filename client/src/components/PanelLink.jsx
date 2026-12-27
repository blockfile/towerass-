import { Link, useLocation, useNavigate } from 'react-router';
import { panelLayers, panelOptions } from '../lib/panels.js';

/** Reuse an open panel instead of stacking another copy when following a cross-link back. */
export default function PanelLink({ to, state, onClick, ...rest }) {
  const here = useLocation();
  const go = useNavigate();
  const { panels } = panelLayers(here);
  const index = panels.findIndex((p) => p.pathname === to.split('?')[0]);
  const back = panels.length - 1 - index;
  const follow = (event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    if (index >= 0 && back > 0) {
      event.preventDefault();
      go(-back);
    }
  };
  return <Link {...rest} to={to} {...panelOptions(here, to, state)} onClick={follow} />;
}
