/**
 * The live connection. One socket per signed-in hero, reconnecting by itself.
 *   net.send({ t, ... })          false when offline
 *   net.on(type, fn)              returns the function that stops listening; type 'open' and 'close' follow the connection
 *   net.now()                     seconds on the synchronised clock of the current fight
 *   net.aside()                   true while another window plays; net.takeOver() plays in this one
 *   useParty()                    { party, list, online, error }
 */
import { useSyncExternalStore } from 'react';
import { queryClient, refreshMe } from '../lib/me.js';
import { toast } from '../lib/toast.js';

/** Close codes that mean "do not come back by yourself"; see server/src/net/gateway.js. */
const CLOSE = { replaced: 4000, heroChanged: 4001, signedOut: 4002 };
export const ELSEWHERE = 'This hero is being played in another window. Reload to play here.';

const listeners = new Map();
let socket = null;
let wanted = null; // the hero to be connected as
let aside = false; // another window took over: coming back unasked would cut off whoever plays there
let retry = null;
let tries = 0;
let party = { party: null, list: [], online: false, error: null };
const watchers = new Set();

function setParty(change) {
  party = { ...party, ...change };
  for (const w of watchers) w();
}
function emit(type, data) {
  for (const fn of [...(listeners.get(type) ?? [])]) fn(data);
}

function connect() {
  clearTimeout(retry);
  if (!wanted || socket) return;
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
  ws.binaryType = 'arraybuffer';
  socket = ws;
  ws.onopen = () => {
    tries = 0;
    setParty({ online: true, error: null });
    emit('open');
  };
  ws.onmessage = (e) => {
    if (socket !== ws) return;
    if (e.data instanceof ArrayBuffer) return emit('voice', e.data);
    const m = JSON.parse(e.data);
    if (m.t === 'party') setParty({ party: m.party, error: null });
    else if (m.t === 'party.list') setParty({ list: m.parties });
    else if (m.t === 'error') {
      const chat = m.re === 'party.say' || m.re === 'party.voice';
      if (!chat && m.re?.startsWith('party')) setParty({ error: { code: m.code, message: m.message } });
      if (!chat && (!listeners.get('error')?.size || m.re?.startsWith('party'))) toast(m.message, 'bad');
    }
    emit(m.t, m);
  };
  ws.onclose = (e) => {
    if (socket !== ws) return;
    socket = null;
    aside = e.code === CLOSE.replaced || e.code === CLOSE.heroChanged;
    setParty({ online: false });
    emit('close', e);
    if (aside) {
      wanted = null;
      setParty({ party: null });
      const tell = () => aside && setParty({ error: { code: 'replaced', message: ELSEWHERE } });
      if (e.code === CLOSE.replaced) tell();
      // Another hero was chosen: show that one. If it was chosen in this window, takeOver() comes first.
      else refreshMe().catch(() => {}).then(tell);
      return;
    }
    if (e.code === CLOSE.signedOut) return;
    retry = setTimeout(connect, Math.min(8000, 400 * 2 ** tries++) * (0.8 + Math.random() * 0.4));
  };
}

/** Follow the signed-in hero: connect when there is one, reconnect when it changes, close when there is none. */
function follow() {
  const me = queryClient.getQueryData(['me']);
  const hero = me?.character?.id ?? null;
  if (!hero) aside = false;
  if (aside || hero === wanted) return;
  wanted = hero;
  tries = 0;
  setParty({ party: null, list: [], error: null });
  if (socket) {
    const old = socket;
    socket = null;
    old.close();
    setParty({ online: false });
  }
  connect();
}
// Deferred: the cache can change while React is rendering, and following may update the party store.
queryClient.getQueryCache().subscribe((e) => e.query.queryKey[0] === 'me' && queueMicrotask(follow));
follow();
addEventListener('online', () => {
  tries = 0;
  connect();
});

// ------------------------------------------------------------------ clock

let offset = 0;
let samples = [];
let pace = null;
let lastPing, lastReply;
// Outside fights there is no room clock. Use the same WebSocket round
// trip without starting clock sync or disturbing the combat offset.
function watchLatency() {
  const ask = () => {
    if (!pace && !document.hidden) net.send({ t: 'sync', c: performance.now() });
  };
  const off = net.on('open', ask);
  ask();
  const timer = setInterval(ask, 4000);
  return () => { clearInterval(timer); off(); };
}
/** Forget the clock and measure it afresh. Room time stands still while a solo fight is paused, so call this on every join. */
function syncClock(roomNow) {
  samples = [];
  offset = roomNow - performance.now() / 1000;
  askOften();
}
/** Ask what time it is, several times within a second and then now and then. */
function askOften() {
  clearInterval(pace);
  let sent = 0;
  const ask = () => {
    net.send({ t: 'sync', c: performance.now() });
    if (++sent === 8) {
      clearInterval(pace);
      pace = setInterval(ask, 4000);
    }
  };
  ask();
  pace = setInterval(ask, 120);
}
function stopClock() {
  clearInterval(pace);
  pace = null;
}

export const net = {
  sendVoice(frame) {
    if (socket?.readyState === WebSocket.OPEN && socket.bufferedAmount < 4096) socket.send(frame);
  },
  send(message) {
    if (socket?.readyState !== WebSocket.OPEN) return false;
    socket.send(JSON.stringify(message));
    return true;
  },
  on(type, fn) {
    if (!listeners.has(type)) listeners.set(type, new Set());
    listeners.get(type).add(fn);
    return () => listeners.get(type).delete(fn);
  },
  now: () => performance.now() / 1000 + offset,
  /** An event's own timeStamp on the same clock, so a press is judged by when it happened, not when it was handled. */
  at: (timeStamp) => timeStamp / 1000 + offset,
  /** Round trip in milliseconds, best of the recent samples. */
  ping: () => (samples.length ? Math.round(Math.min(...samples.map((s) => s.rtt))) : null),
  online: () => socket?.readyState === WebSocket.OPEN,
  inParty: code => party.party?.code === code,
  aside: () => aside,
  /** For when the player chose this window: a fight opened or a hero picked here. The other window then steps aside. */
  takeOver() {
    aside = false;
    follow();
  },
  syncClock,
  stopClock,
  watchLatency,
  latency: () => net.online() && performance.now() - lastReply < 12000 ? lastPing : null,
};

net.on('sync', ({ c, s }) => {
  const t = performance.now();
  lastPing = Math.round(t - c);
  lastReply = t;
  if (s == null || !pace) return;
  const sample = { rtt: t - c, offset: s - (t + c) / 2000 };
  // An answer is wrong by half its way there and back at most, however unsteady the line. If this one and the clock
  // cannot both be right, one of the two times has jumped, and nothing measured before that counts any more.
  if (samples.length && Math.abs(sample.offset - offset) > (sample.rtt + net.ping()) / 2000 + 0.02) {
    samples = [];
    askOften();
  }
  samples = [...samples, sample].slice(-12);
  // The fastest reply had the least queueing, so its offset is the most truthful.
  const best = samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
  offset += (best.offset - offset) * (samples.length < 4 ? 1 : 0.35);
});

/** The server stood still and room time lost some seconds (see rooms.js there). So does this clock, and all it was measured by. */
net.on('clock', ({ lost }) => {
  offset -= lost;
  samples = samples.map((s) => ({ ...s, offset: s.offset - lost }));
});
// Whoever comes back to this page may have slept meanwhile, and the clock with them.
document.addEventListener('visibilitychange', () => pace && !document.hidden && askOften());

export const useParty = () => useSyncExternalStore((w) => (watchers.add(w), () => watchers.delete(w)), () => party);

/** The app passes its router's navigate function once; a starting fight takes everyone there. */
let go = null;
export const onFightStart = (navigate) => (go = navigate);
net.on('fight.go', ({ fightId }) => {
  refreshMe().catch(() => {});
  if (go) go(`/fight/${fightId}`);
  else location.assign(`/fight/${fightId}`);
});

// A fight can end while its hero is on another page. The header shows the reward, and no longer a fight that is over.
net.on('fight.end', () => refreshMe().catch(() => {}));
// The end is not told to a page that never joined, but only a hero without a fight is let into the town. Its result may
// still be on the way into the account.
net.on('town.state', () => {
  if (!queryClient.getQueryData(['me'])?.fight) return;
  refreshMe().then((me) => me?.fight && setTimeout(() => refreshMe().catch(() => {}), 2000), () => {});
});
