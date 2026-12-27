/** A location kept in history lets a panel close over the exact scene that opened it. */
export const panelPaths = ['/hero', '/market', '/forge', '/still'];

export function panelOptions(from, to, state) {
  const path = to.split('?')[0];
  if (!panelPaths.includes(path)) return { state };
  if (path === from.pathname) return { replace: true, state: { ...from.state, ...state } };
  return { state: { ...state, behind: from } };
}

export function panelLayers(location) {
  const panels = [];
  let base = location;
  while (panelPaths.includes(base.pathname)) {
    panels.unshift(base);
    base = base.state?.behind ?? { pathname: '/town' };
  }
  return { base, panels };
}
