/**
 * What things are made of: a surface, a colour in the shade and one in the light. `S.steel`, or your own:
 *   stuff('cloth', '#5a0820', '#d02a40')    dyed(S.oak, '#203a2a', '#7ab080')    glow('#ffb43a', 1.6)
 * Surfaces: steel gold bone bark wood stone leather cloth fur moss coral ice jewel glass skin (client/art/kit.js).
 * `back`: the colour of the half of a blade that turns away from the light, if `low` is not the one.
 * Pictures bleach: take colours darker and purer than you want to see them.
 */
export const stuff = (m, low, tip = low, more) => ({ m, low, tip, ...more });
export const dyed = (of, low, tip = low, more) => ({ ...of, low, tip, ...more });
/** The same in other settings of its surface: rough, metal, grain, tint, bump, puff, inner, innerPower, clear ... */
export const finish = (of, o) => ({ ...of, o: { ...of.o, ...o } });
/** Shines by itself. `white`: how far its heart burns out, 0 for panes and lamps. */
export const glow = (color, power = 1.6, white = 0.15) => ({ glow: power, low: color, tip: color, white });

const metal = (low, tip, o) => stuff('steel', low, tip, o && { o });
const noble = (low, tip, o) => stuff('gold', low, tip, o && { o });
const clothes = (low, tip) => stuff('cloth', low, tip);

export const S = {
  // metals
  steel: { ...metal('#6c7694', '#e2e9f7'), back: '#4a6cb4' },
  bright: { ...metal('#97a4c4', '#ffffff'), back: '#6a8ed8' },
  iron: { ...metal('#34324c', '#9aa4bf'), back: '#3a4470' },
  blued: metal('#26367c', '#86a4e6'),
  gunmetal: metal('#22222f', '#6c7088'),
  silver: metal('#6474a8', '#f2f7ff'),
  pewter: metal('#5d6270', '#c3c6c8', { rough: 0.55 }),
  rust: metal('#5a2618', '#c2703c', { rough: 0.8, metal: 0.35, tint: 0.4, bump: 0.8 }),
  verdigris: metal('#1f5a50', '#8fd8bc', { rough: 0.7, metal: 0.3, tint: 0.4 }),
  violet: metal('#4a3488', '#cdb8f4'),
  rosy: metal('#8a4456', '#f6c8c4'),
  brass: noble('#8f5a2a', '#ecc27c'),
  gold: noble('#a8701c', '#ffe08c'),
  copper: noble('#8a4426', '#f0a070'),
  bronze: noble('#5c3a20', '#c49a5a'),
  blackgold: noble('#3a2420', '#b88a48'),
  // what grew
  oak: stuff('wood', '#5a3528', '#c08a58'),
  pale: stuff('wood', '#8f6a42', '#f0d8a4'),
  honey: stuff('wood', '#a8641f', '#ffdf98'),
  dark: stuff('wood', '#2c1a22', '#6b4a44'),
  redwood: stuff('wood', '#5e1c18', '#c8623c'),
  drift: stuff('wood', '#5f6468', '#d2d4cc'),
  ebony: stuff('wood', '#17101f', '#4c4260'),
  plum: stuff('wood', '#33225e', '#8f74cc'),
  bark: stuff('bark', '#3c2618', '#a07848'),
  birch: stuff('bark', '#8b8478', '#f4eee0'),
  moss: stuff('moss', '#2f5a20', '#a8d050'),
  leaf: stuff('cloth', '#2f6b2c', '#a4cc54', { o: { inner: '#c8ff70', innerPower: 0.16 } }),
  autumn: stuff('cloth', '#9a2c14', '#f0a030', { o: { inner: '#ffb050', innerPower: 0.14 } }),
  bone: stuff('bone', '#a08458', '#f8ecd0'),
  ivory: stuff('bone', '#b8a488', '#fffaee'),
  horn: stuff('bone', '#3a2430', '#d8b890'),
  shell: stuff('bone', '#c07a80', '#ffe6d8'),
  coral: stuff('coral', '#a02c2c', '#ff9a80'),
  fur: stuff('fur', '#8a96b8', '#ffffff'),
  pelt: stuff('fur', '#4a2c1c', '#b88850'),
  // what was sewn
  leather: stuff('leather', '#4a2824', '#a8663e'),
  tan: stuff('leather', '#7a4a28', '#e0a868'),
  hide: stuff('leather', '#2c1a22', '#6a4648'),
  blackhide: stuff('leather', '#171220', '#4c4460'),
  redhide: stuff('leather', '#6a1420', '#d8504a'),
  bluehide: stuff('leather', '#1c2654', '#5a76c8'),
  greenhide: stuff('leather', '#1f3a24', '#6d9c4c'),
  linen: clothes('#a08c70', '#fbf0d8'),
  sacking: clothes('#6a5236', '#c8a870'),
  wool: clothes('#4c4a5c', '#aaa8b8'),
  red: clothes('#5a0820', '#d8324a'),
  blue: clothes('#1a2470', '#5474e0'),
  green: clothes('#143c2c', '#4fa86a'),
  purple: clothes('#331a66', '#8a5cd8'),
  yellow: clothes('#9a6414', '#ffd45a'),
  black: clothes('#17112a', '#463c62'),
  // what was dug up, poured or frozen
  stone: stuff('stone', '#565a70', '#c4cad8'),
  slate: stuff('stone', '#2c3048', '#7a84a4'),
  sandstone: stuff('stone', '#8a5a34', '#f0cc94'),
  marble: stuff('stone', '#8f8aa0', '#ffffff', { o: { rough: 0.45, bump: 0.3 } }),
  basalt: stuff('stone', '#1c1828', '#564e6c'),
  salt: stuff('stone', '#c07a78', '#ffe2da', { o: { bump: 0.5 } }),
  clay: stuff('stone', '#8a3c22', '#e08a58', { o: { bump: 0.4 } }),
  wax: stuff('bone', '#9a86a8', '#fbeee0', { o: { inner: '#ffb0c0' } }),
  ice: stuff('ice', '#1f62d0', '#d8f6ff'),
  snow: stuff('cloth', '#9ab4e0', '#ffffff', { o: { grain: [6, 6, 6], bump: 0.7, inner: '#a8c8ff', innerPower: 0.16 } }),
  pearl: stuff('jewel', '#b8a8c8', '#fff6ee', { o: { innerPower: 0.35, rough: 0.25 } }),
  ruby: stuff('jewel', '#a80c2c', '#ff5a6a'),
  sapphire: stuff('jewel', '#1a3cc0', '#7ab4ff'),
  emerald: stuff('jewel', '#0c8a4c', '#7affb0'),
  amethyst: stuff('jewel', '#5a28c0', '#c49aff'),
  amber: stuff('jewel', '#c05a0c', '#ffd05a'),
  aqua: stuff('jewel', '#0c8a9a', '#8affee'),
  rose: stuff('jewel', '#c02870', '#ffa4cc'),
  diamond: stuff('jewel', '#8ab4e0', '#ffffff'),
  obsidian: stuff('jewel', '#120a20', '#5a4a88', { o: { innerPower: 0.25 } }),
  glass: stuff('glass', '#a8d8e8', '#ffffff', { clear: true }),
  paper: stuff('cloth', '#c0a478', '#fff4d8', { o: { bump: 0.15 } }),
  ink: stuff('leather', '#120a1c', '#241a34'),
};
