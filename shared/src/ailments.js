/**
 * Boss signatures, keyed by boss and attack. The same move can carry a different
 * effect in another encounter. Power is a fraction of one normal hit per second.
 */
const stun = { id: 'stun', time: 0.75 };
const fear = { id: 'frightened', time: 1.1 };
const bleed = { id: 'bleed', time: 3, power: 0.06 };
const poison = { id: 'poison', time: 4, power: 0.045 };
const burn = { id: 'burn', time: 3, power: 0.05 };
const slow = { id: 'slow', time: 2.5, value: 0.25 };
const weaken = { id: 'weaken', time: 4, value: 0.15 };

export const BOSS_AILMENTS = {
  gatekeeper: { slam: stun },
  cisternHeart: { leap: poison },
  sergeantVane: { cleave: bleed },
  colossus: { shockwave: stun },
  lampkeeper: { volley: burn },
  broodmother: { volley: poison },
  howlback: { charge: fear },
  antlerPriest: { meteors: weaken },
  lastLantern: { blink: fear },
  eldergrove: { scatter: poison, inout: slow },

  sunder: { cleave: bleed },
  pilgrimKing: { blink: fear },
  ashwing: { volley: burn },
  tribune: { slam: stun },
  marrowwyrm: { volley: poison },
  glasswright: { scatter: bleed },
  parchedOne: { feint: weaken },
  warlordKesh: { charge: stun },
  mesaQueen: { volley: poison },
  embermaw: { sweep: burn, tremors: slow },

  tidewarden: { inout: slow },
  kindLight: { blink: fear },
  cantor: { halo: fear },
  mudlark: { slam: poison },
  anvilhead: { shockwave: stun, execution: bleed },
  oysterEye: { nova: weaken },
  ladyUndine: { blink: fear },
  kelpFather: { scatter: poison },
  longTeeth: { backhand: bleed },
  kingBelow: { execution: fear, storm: slow },

  rimefang: { pounces: slow },
  censor: { volley: weaken },
  admiralHoar: { cleave: bleed },
  lateSelf: { feint: fear },
  hallfather: { slam: stun },
  avalanche: { scatter: slow },
  loomMother: { spiral: poison },
  bellringer: { feint: stun },
  skyrend: { sweep: bleed },
  winterQueen: { volley: slow, storm: weaken },

  noonday: { nova: burn },
  gardener: { scatter: poison },
  orionHusk: { volley: bleed },
  abbessNil: { halo: fear },
  coalheart: { meteors: burn },
  stoker: { shockwave: stun },
  rubricant: { cross: bleed },
  stairWyrm: { pounces: poison },
  ninefold: { halo: weaken },
  regentOfNothing: { blink: fear, grid: slow },

  chamberlain: { feint: poison },
  stamper: { slam: stun },
  goodBoy: { pounces: bleed },
  taster: { volley: poison },
  mintmaster: { scatter: bleed },
  oathkeeper: { execution: stun },
  greenPrince: { scatter: poison },
  eighthChair: { blink: fear },
  headsman: { execution: bleed },
  kingAsh: { cleave: burn, tremors: weaken },

  usher: { halo: fear },
  nanny: { sweep: bleed },
  brushmarshal: { charge: stun },
  feathered: { nova: weaken },
  insomniac: { feint: fear },
  glassQueen: { cross: bleed },
  paymaster: { slam: stun },
  jester: { pounces: poison },
  eleventh: { phantoms: weaken },
  kingRain: { inout: slow, meteors: stun },

  huntsman: { volley: poison },
  archivist: { grid: weaken },
  duchessCinder: { meteors: burn },
  chamberKnight: { feint: stun },
  kingOfKings: { execution: fear, grid: bleed },
  omission: { blink: fear },
  wrongDetail: { grid: slow },
  devourHour: { inout: slow },
  overtow: { leap: stun },
  proof: { cross: bleed, phantoms: weaken },

  grandmother: { scatter: poison },
  hush: { feint: fear },
  maybeTree: { scatter: slow },
  packOfOne: { pounces: bleed },
  firstAscender: { halo: weaken },
  fifthCorner: { grid: bleed },
  cartographer: { volley: poison },
  sorrowEngine: { execution: fear },
  farSide: { meteors: burn },
  finalVerdict: { execution: stun, phantoms: bleed },

  sunSwallower: { sweep: burn },
  gravity: { leap: stun },
  legion: { nova: poison },
  secondGatekeeper: { execution: stun },
  victorious: { phantoms: bleed },
  lastFlame: { feint: fear },
  draughtsman: { grid: bleed },
  firstVoice: { nova: weaken },
  penultimate: { execution: fear },
  theAscendant: { execution: bleed, storm: fear, spiral: burn },
};

/** Both forms of lost control share a recovery window. */
const CONTROL = ['stun', 'frightened'];
export const stopsHero = (id) => CONTROL.includes(id);
export const heroControlled = (effects) => CONTROL.some((id) => effects.has(id));
export const CONTROL_RECOVERY = 6;
