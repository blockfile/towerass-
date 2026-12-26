/**
 * The live connection. One socket per signed-in hero, reconnecting by itself.
 *   net.send({ t, ... })          false when offline
 *   net.on(type, fn)              returns the function that stops listening; type 'open' and 'close' follow the connection
 *   net.now()                     seconds on the synchronised clock of the current fight
 *   useParty()                    { party, list, online, error }
 */
import { useSyncExternalStore } from 'react';
import { queryClient, refreshMe } from '../lib/me.js';
import { toast } from '../lib/toast.js';

/** Close codes that mean "do not come back by yourself"; see server/src/net/gateway.js. */
const CLOSE = { replaced: 4000, heroChanged: 4001, signedOut: 4002 };

const listeners = new Map();
let socket = null;
let wanted = null; // the hero to be connected as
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
  socket = ws;
  ws.onopen = () => {
    tries = 0;
    setParty({ online: true, error: null });
    emit('open');
  };
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'party') setParty({ party: m.party, error: null });
    else if (m.t === 'party.list') setParty({ list: m.parties });
    else if (m.t === 'error') {
      if (m.re?.startsWith('party')) setParty({ error: { code: m.code, message: m.message } });
      if (!listeners.get('error')?.size || m.re?.startsWith('party')) toast(m.message, 'bad');
    }
    emit(m.t, m);
  };
  ws.onclose = (e) => {
    if (socket !== ws) return;
    socket = null;
    setParty({ online: false });
    emit('close', e);
    if (e.code === CLOSE.replaced) {
      setParty({ party: null, error: { code: 'replaced', message: 'This hero is being played in another window. Reload to play here.' } });
      wanted = null;
      return;
    }
    if (e.code === CLOSE.signedOut) return;
    retry = setTimeout(connect, e.code === CLOSE.heroChanged ? 50 : Math.min(8000, 400 * 2 ** tries++) * (0.8 + Math.random() * 0.4));
  };
}

/** Follow the signed-in hero: connect when there is one, reconnect when it changes, close when there is none. */
function follow() {
  const me = queryClient.getQueryData(['me']);
  const hero = me?.character?.id ?? null;
  if (hero === wanted) return;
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
/** Forget the clock and measure it afresh. Room time stands still while a solo fight is paused, so call this on every join. */
function syncClock(roomNow) {
  samples = [];
  offset = roomNow - performance.now() / 1000;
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
  syncClock,
  stopClock,
};

net.on('sync', ({ c, s }) => {
  if (s === null || !pace) return;
  const t = performance.now();
  samples = [...samples, { rtt: t - c, offset: s - (t + c) / 2000 }].slice(-12);
  // The fastest reply had the least queueing, so its offset is the most truthful.
  const best = samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
  offset += (best.offset - offset) * (samples.length < 4 ? 1 : 0.35);
});

export const useParty = () => useSyncExternalStore((w) => (watchers.add(w), () => watchers.delete(w)), () => party);

/** The app passes its router's navigate function once; a starting fight takes everyone there. */
let go = null;
export const onFightStart = (navigate) => (go = navigate);
net.on('fight.go', ({ fightId }) => {
  refreshMe().catch(() => {});
  if (go) go(`/fight/${fightId}`);
  else location.assign(`/fight/${fightId}`);
});
