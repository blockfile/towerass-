import { makeInstruments } from './instruments.js';
import { themes } from './themes.js';

export function scoreFor(path, stage) {
  if (path.startsWith('/fight/') || path.startsWith('/arena/')) {
    if (stage === 'boss' || stage === 'rage') return stage;
    if (stage === 'won' || stage === 'lost') return null;
    return stage === 'wave' ? 'battle' : 'tower';
  }
  if (path === '/tower') return 'tower';
  if (path.startsWith('/shop/') || path === '/vault') return 'shop';
  return 'town';
}

const picking = {
  town: [1, 2, 0, 3, 2, 0, 3, 2],
  tower: [1, 0, 3, 2, 0, 1, 0, 3],
  battle: [0, 1, 2, 3, 0, 2, 1, 3],
  boss: [1, 3, 2, 3, 1, 3, 2, 3],
};
const lead = {
  town: ['flute', 'piano'], shop: ['piano', 'guitar'], tower: ['bell', 'flute'],
  battle: ['fiddle', 'drive'], boss: ['drive', 'fiddle'],
};

function arrange({ note, drum }, scene, tick, time, step) {
  const { chords, tune, swing } = themes[scene];
  const i = tick % 8;
  const bar = Math.floor(tick / 8) % chords.length;
  const repeat = Math.floor(tick / (8 * chords.length)) % 2;
  const bridge = bar >= 8;
  const turnaround = bar % 4 === 3;
  const chord = chords[bar];
  const root = chord[0];
  const nextRoot = chords[(bar + 1) % chords.length][0];
  const at = time + (i % 2 ? swing * step : 0);
  const boss = scene === 'boss';
  const combat = boss || scene === 'battle';
  const shop = scene === 'shop';
  const tower = scene === 'tower';

  // Trade the lead at the bridge. On the second pass the two soloists swap.
  const solo = lead[scene][bridge ? 1 - repeat : repeat];
  for (const [beat, key, length] of tune[bar]) {
    if (beat !== i) continue;
    const volume = (i % 2 ? .124 : .143) * (combat ? .84 : 1);
    note(solo, at, key, length * step, volume, .1);
    if (boss || (combat && bridge)) note('drive', at + .013, key - 12, length * step, .067, -.28, -5);
    if (!combat && !i && bar % 2 === repeat && solo !== 'bell') {
      note('bell', at + .02, key + 12, step * 2, .039, .43);
    }
  }

  if (!i && !shop && (!combat || bridge || boss)) {
    for (const n of [1, 2, 3]) {
      note('strings', at, chord[n], step * 8.3, combat ? .034 : .043, n === 2 ? .49 : -.45, n === 2 ? 5 : -6);
    }
  }

  if (shop) {
    // Walking bass, clipped offbeat chords and brushes.
    if (!(i % 2)) {
      const walk = [root, root + 7, root + 12, nextRoot + (root < nextRoot ? -1 : 1)];
      note('bass', at, walk[i / 2], 1.5 * step, .149);
    }
    if (i === 1 || i === 4 || (i === 7 && bar % 2)) {
      for (const n of [1, 2, 3]) note('piano', at + n * .009, chord[n], .72 * step, .063, -.32);
    }
    if (i % 4 === 2) drum('brush', at, .12, .94);
    if (i === 0 || i === 4) drum('kick', at, .105, 1.23);
    if (i % 2 || i === 2) drum('hat', at, i === 2 ? .063 : .035, .84);
    return;
  }

  const pick = picking[scene][i];
  if (pick) {
    const pitch = chord[pick] + (tower || combat || (bridge && repeat) ? 12 : 0);
    note(tower || combat ? 'piano' : 'guitar', at + .011, pitch, step * 2.6, combat ? .059 : .085, -.37);
    if (tower) note('piano', at + step * 1.5, pitch, step * 2, .027, .55);
  }

  if (combat) {
    // Syncopated bass and muted fifths, with a pickup into each new phrase.
    if (i !== 2 && i !== 6) {
      note('bass', at, root + (i === 5 ? 12 : 0), step * (i % 2 ? .67 : .96), i % 2 ? .15 : .21);
    }
    if (!i || i === 3 || (boss && i === 5)) {
      for (const offset of [12, 19]) note('drive', at, root + offset, step * (i ? .72 : 2.4), .055, .37, 4);
    }
    if (i === 0 || i === 4 || i === (boss ? 5 : 3) || (boss && i === 1)) drum('kick', at, .41, 1.08);
    if (i % 4 === 2) drum('snare', at + .008, .29);
    drum('hat', at, i % 2 ? .104 : .066, 1 + .06 * (i % 3));
    if (turnaround && i === 7) {
      drum('snare', at, .103, .94);
      drum('snare', at + .5 * step, .135, 1.09);
    } else if (!i && !(bar % 4)) drum('brush', at, .21, .48);
    return;
  }

  if (!i || i === 4) note('bass', at, i ? root + 7 : root, step * 3.6, i ? .123 : .162);
  if (turnaround && i === 7) note('bass', at, nextRoot - 1, step * .77, .1);
  if (tower) {
    if (bridge && (i === 0 || i === 5)) drum('kick', at, .125, .82);
    if (i === 4) drum('brush', at, .076, .68);
  } else {
    if (i === 0 || i === 4 || (i === 3 && bar % 2)) drum('kick', at, i === 3 ? .12 : .201);
    if (i % 4 === 2) drum('snare', at + .013, .131, 1.16);
    if (i % 2) drum('hat', at, i === 7 ? .071 : .047, i === 7 ? .67 : .95);
    if (i === 2 || i === 5) {
      for (const n of [1, 2, 3]) note('guitar', at + n * .012, chord[n], step * 1.26, .05, .35);
    }
  }
}

/** One clock and a short lookahead, independent of the render loop. */
export function createScore(ctx, destination) {
  const createRoom = makeInstruments(ctx);
  const positions = new Map();
  let scene, timer, bus, room, next, tick;

  function schedule() {
    const theme = scene === 'rage' ? 'boss' : scene;
    const step = 30 / (themes[theme].bpm * (scene === 'rage' ? 1.14 : 1));
    const now = ctx.currentTime;
    // Avoid a backlog of notes after a suspended tab or a long frame.
    if (next < now) next = now + .02;
    while (next < now + .42) {
      arrange(room, theme, tick++, next, step);
      next += step;
    }
  }

  return (name) => {
    if (scene === name) return;
    // Keep the same phrase and instruments through the transformation.
    if (scene === 'boss' && name === 'rage') { scene = name; return; }
    const now = ctx.currentTime;
    if (bus) {
      clearInterval(timer);
      // Re-enter on a downbeat without replaying the intro on every shop visit.
      positions.set(scene, Math.ceil(tick / 8) * 8);
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, .13);
      const old = bus;
      setTimeout(() => old.disconnect(), 1200);
      bus = null;
      room = null;
    }
    scene = name;
    if (!scene) return;
    bus = ctx.createGain();
    bus.gain.setValueAtTime(0, now);
    bus.gain.linearRampToValueAtTime(1, now + .38);
    bus.connect(destination);
    room = createRoom(bus);
    tick = positions.get(name) ?? 0;
    next = now + .04;
    schedule();
    timer = setInterval(schedule, 115);
  };
}
