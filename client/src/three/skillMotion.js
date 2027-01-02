// Skill gestures are applied to the weapon rig after its keyframed pose,
// before the string, fingers and instrument solve for the moving hands.
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const bell = (x, center, span) => smooth(1 - Math.abs(x - center) / span);

// Exceptions are about the physical action, not the colour of the effect.
// Borrowed skills keep the original gesture, using the borrower's weapon.
const actions = {
  volley: 'skyfallVolley wildHunt',
  pin: 'pinningShot ankleHook tripWire vineSplit',
  snipe: 'lastFeather horizonShot silentFlight',
  loose: 'quickArrow twinShot splitVolley fletching broadhead',
  aim: 'longDraw falconBolt lanceBolt spotter',
  vault: 'windstep ghostWalk spiritWalk',
  palm: 'palmStrike bellPalm templeClap earthPalm',
  uppercut: 'risingPalm skyHook mountainFall',
  spirit: 'zen gatherSpirit lotusWard unboundSoul ironBreath',
  fist: 'asuraStrike',
  block: 'shieldBash ironResolve stoneStance stormwall diamondBody mountainHeart bedrock',
  crush: 'earthshaker groundbreak gateBreaker heelTurn iceHammer hammerfall crashingTide',
  skewer: 'skysplitter rupture deathmark stayingAxe homewardHammer',
  toss: 'numbingDart throwSphere lampOil jars',
  scatter: 'fanOfKnives thousandStings',
  snare: 'thornSnare briarMaze adderNest boneCage graspingHands',
  summon: 'raiseDead phantomHost blackProcession soulVessel soulShelter',
  drain: 'soulSiphon evilEye coldDebt deathKnell nightTerrors',
  lift: 'callBack wakeBell blessing purify spellweave firstMorning',
  mend: 'mend renewal threadOfLight openHand lifeRaft secondCup',
  tempest: 'arcLightning skyAnswers cloudburst staticFence fork',
  fall: 'starfall cataclysm judgement thirdFire fallingShelf hallowedRain sunLance',
  vanish: 'smokeVeil secondShadow eclipse gone',
};
const byName = new Map(Object.entries(actions).flatMap(([pose, ids]) => ids.split(' ').map(id => [id, pose])));

export function gesture(s) {
  const pose = byName.get(s.id?.replace(/^lent_/, ''));
  if (pose) return pose;
  if (s.clip === 'strumBig') return 'chord';
  if (s.clip === 'strum' || s.kind === 'song') return 'pluck';
  if (s.kind === 'aid') return s.clip === 'shout' ? 'rally' : 'ward';
  if (s.kind === 'leap') return 'land';
  if (s.kind === 'blink' || s.kind === 'dash') return 'lunge';
  if (s.clip === 'spin') return 'rotate';
  if (s.kind === 'zone') return 'fall';
  if (s.kind === 'field') return 'weave';
  if (s.clip === 'flurry') return 'flurry';
  if (s.clip === 'heavy') return 'crush';
  if (s.clip === 'attack') return 'cut';
  if (s.kind === 'line' || s.kind === 'shot') return 'bolt';
  if (s.kind === 'nova' || s.kind === 'cone') return 'wave';
  return 'ward';
}

export function motionFor(skill, event) {
  const style = gesture(skill);
  const channel = event.channelUntil ?? event.hit;
  const power = Math.min(1, .35 + .33 * (skill.wind ?? .15) + .04 * (skill.poise ?? 0) + .014 * (skill.level ?? 1));
  return {
    style, power, skill, at: event.at, hit: event.hit, until: channel,
    gap: skill.every || 0, count: skill.hits || 1,
    launch: style === 'volley' ? .63 : style === 'pin' ? -.16 : 0,
    load: 0, drive: 0, recoil: 0, sway: 0, pulse: 0, time: 0,
  };
}

// Sample the server clock directly. Fast attacks, late snapshots and rejoined
// channels all get the same contact frame. A long windup holds a loaded
// stance, and an uninterrupted channel drives through its *first* pulse.
export function motionTime(m, clip, now, wind) {
  const t = now - m.hit, length = Math.max(.001, m.hit - m.at);
  const release = Math.min(.16, length * .42);
  const rest = clip.dur - clip.at;
  const sustain = m.until - m.hit;
  if (t < -release) {
    const prep = Math.min(.42, length - release);
    return wind * smooth((now - m.at) / prep);
  }
  if (t < 0) {
    const u = 1 + t / release;
    return wind + (clip.at - wind) * u * u;
  }
  if (sustain <= 0) return clip.at + t;
  // Nock a fresh arrow in the space between successive volleys.
  if (m.style === 'volley' && m.gap && now < m.until) {
    const f = (t / m.gap) % 1;
    return f < .32 ? clip.at + (rest - .00001) * smooth(f / .32) : clip.at * smooth((f - .32) / .68);
  }
  if (now >= m.until) return clip.at + (now - m.until);
  const phase = t / (m.gap || sustain);
  const held = Math.min(.12, rest * .36);
  // Recoil between beats. Each contact comes back to the release pose.
  return clip.at + held * Math.sin(Math.PI * phase) ** 2;
}

export function sampleMotion(m, clip, time, now) {
  const t = now - m.hit;
  const part = time < clip.at ? time / clip.at : 1;
  const back = clamp((time - clip.at) / Math.max(.001, clip.dur - clip.at));
  const elapsed = Math.max(0, now - m.at);
  const beats = m.gap ? t / m.gap : 0;
  const hit = Math.min(m.count - 1, Math.max(0, Math.round(beats)));
  const beat = m.count > 1 ? bell(beats, hit, .49) : 0;
  m.time = t;
  m.load = bell(part, .66, .34) + .56 * bell(part, .38, .38);
  m.drive = smooth((part - .58) / .42) * (1 - smooth(back / .84));
  m.recoil = bell(back, .26, .26) - .29 * bell(back,.62,.27);
  m.sway = Math.sin(elapsed * 5.4) * m.load;
  m.pulse = beat * (1 - smooth(back)) * (hit % 2 ? -1 : 1);
}

// Local +Z is forward. Shift weight before turning the shoulders, flex the
// knees under compression and leave the head tracking the line of aim.
export function articulate(j, m, moving) {
  const { load: l, drive: d, recoil: r, sway, pulse, power: p } = m;
  const { armR, armL, foreR, foreL, handR, chest, head, hips, body } = j;
  let coil = 0, lean = 0, bend = 0, lead = 0;
  const open = (amount) => {
    armL.rotation.z += amount;
    armR.rotation.z -= amount;
  };
  switch (m.style) {
    case 'loose': case 'volley': case 'snipe': case 'pin': {
      const high = m.launch * (.74 * l + d);
      const brace = m.style === 'snipe' ? 1.65 : m.style === 'pin' ? 2.15 : 1;
      bend = (.13*l + .08*d) * brace;
      lean = -.23 * high + .07*l*brace - .09*r;
      armR.rotation.x -= .79*high + .08*r;
      armL.rotation.z += .31*r + .11*d;
      head.rotation.z += .14*l;
      lead = .024*l - .042*r;
      break;
    }
    case 'aim':
      head.rotation.z += .19*l;
      armL.rotation.x -= .84*l;
      foreL.rotation.x -= .31*d;
      lean = .16*l - .28*d;
      open(.35*d);
      break;
    case 'block': case 'ward':
      bend = .18*l + .11*r;
      coil = .24*l - .21*d;
      lean = -.08*l + .19*d;
      foreL.rotation.x -= .43*l;
      armL.rotation.x -= .31*d;
      if (m.style === 'ward') open(.55*d);
      lead = .069*d - .05*r;
      break;
    case 'spirit': case 'rally':
      bend = .2*l;
      lean = .23*l - .29*d + .13*r;
      open((m.style === 'spirit' ? -.28 : .11)*l + .39*d);
      foreR.rotation.x -= .59*l;
      foreL.rotation.x -= .55*l;
      head.rotation.x -= .21*d;
      break;
    case 'palm': case 'fist': case 'uppercut': case 'flurry':
      coil = .26*l - .18*d - .21*pulse;
      bend = .24*l + .1*r;
      lean = -.1*l + .14*d + .05*r;
      armR.rotation.x -= (m.style === 'uppercut' ? .65 : .08)*d + .26*pulse;
      armL.rotation.x += .28*pulse;
      foreL.rotation.x -= .34*l;
      lead = -.035*l + .064*d;
      break;
    case 'crush': case 'land':
      bend = .11*l + .27*d + .19*r;
      lean = -.22*l + .23*d + .14*r;
      coil = .16*(l-d);
      armR.rotation.x -= .42*l - .24*r;
      handR.rotation.x += .29*d;
      break;
    case 'cut': case 'skewer': case 'lunge':
      coil = .31*l - .29*d - .13*r;
      bend = .19*l + .14*d;
      lean = .14*d;
      lead = -.032*l + (m.style === 'skewer' ? .105 : .058)*d;
      armR.rotation.z -= .24*l;
      handR.rotation.x -= .26*l - .18*r;
      break;
    case 'rotate': case 'scatter':
      bend = .25*l + .19*r;
      chest.rotation.z += .22*(l-d);
      open(.24*d - .31*l);
      break;
    case 'toss': case 'snare':
      coil = .47*l - .29*d;
      armR.rotation.x -= .58*l;
      handR.rotation.x += .56*d;
      bend = .28*d;
      lean = (m.style === 'snare' ? .45 : .23)*d;
      break;
    case 'summon': case 'drain': case 'lift':
      lean = .23*l - .22*d;
      open(.46*d - .25*l);
      armL.rotation.x -= .68*d;
      armR.rotation.x -= .52*d;
      foreL.rotation.x -= .34*l + .23*pulse;
      head.rotation.x -= .28*d;
      break;
    case 'mend': case 'weave': case 'wave':
      bend = .13*l;
      open(.13*l + .38*d);
      foreL.rotation.x -= .59*l;
      lean = .12*d - .07*l;
      break;
    case 'bolt': case 'tempest': case 'fall':
      coil = .21*l - .31*d;
      lean = -.16*l + .15*d - .09*r;
      armR.rotation.x -= .31*l + .16*pulse;
      handR.rotation.x += .29*d;
      open(.24*l - .12*d);
      break;
    case 'chord': case 'pluck':
      // The lute IK owns both hands.
      coil = -.17*l + .19*d;
      chest.rotation.z += .12*l - .14*d;
      head.rotation.x += .14*l + .085*r;
      bend = .13*l;
      break;
    case 'vanish': case 'vault':
      bend = .24*l;
      lean = .22*l - .17*d;
      open(.26*d);
      break;
  }
  const weight = (.64 + .36*p) * (1 - moving*.77);
  const knee = bend * weight;
  j.legL.rotation.x -= knee * .68;
  j.legR.rotation.x -= knee * .48;
  j.shinL.rotation.x += knee;
  j.shinR.rotation.x += knee * .86;
  body.position.y -= knee * .15;
  body.position.z += lead * weight;
  hips.rotation.y += .28*coil;
  chest.rotation.y += .72*coil;
  chest.rotation.x += lean + .032*sway;
  head.rotation.x -= lean*.59;
  head.rotation.y -= coil*.81;
}
