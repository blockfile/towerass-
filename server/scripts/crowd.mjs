/**
 * Test heroes for the town, to see and measure it full. For a developer's own machine only.
 *   node scripts/crowd.mjs <heroes> --port 4100 [--seconds 60]
 * They have accounts of their own (crowd-1@test.dev, ...), used again on the next run, and names that begin with "Test".
 * They walk about, wave and write test lines until the time is up or Ctrl+C.
 */
import { parseArgs } from 'node:util';
import WebSocket from 'ws';
import { CLASS_IDS, EMOTE_IDS, PLACES, POND, TOWN_LIMIT, TOWN_SPEED, townPath } from '@ascension/shared';

const LOCAL = ['localhost', '127.0.0.1', '::1'];
const PASSWORD = 'crowd-test-pass-1';
const NAMES = [
  'Aldric', 'Brenna', 'Corvin', 'Dagny', 'Edric', 'Fenna', 'Garrick', 'Hesper', 'Ivo', 'Jorun', 'Kestrel', 'Linnet', 'Merek', 'Nerys', 'Osric', 'Petra', 'Quill', 'Rowan', 'Sigrid', 'Torvald',
  'Una', 'Viggo', 'Wren', 'Ysolde', 'Zoran', 'Astrid', 'Bram', 'Cedany', 'Doran', 'Elowen', 'Farrow', 'Gisela', 'Hakon', 'Ingrid', 'Jasper', 'Kaia', 'Leofric', 'Mirela', 'Njal', 'Orla',
];
const LINES = ['This is a test line.', 'Testing the chat.', 'Test hero, walking about.', 'Another test line, a little longer, to see how a bubble wraps when there is more to say.', 'Test.'];
const STEP_MS = 90;

const stop = (why) => {
  console.error(why);
  process.exit(1);
};
const args = () => {
  try {
    return parseArgs({ allowPositionals: true, options: { host: { type: 'string', default: 'localhost' }, port: { type: 'string' }, seconds: { type: 'string' } } });
  } catch (err) {
    return stop(err.message);
  }
};
const { values, positionals } = args();
const count = Number(positionals[0] ?? 10);
const port = Number(values.port);
const seconds = values.seconds === undefined ? Infinity : Number(values.seconds);
if (process.env.NODE_ENV === 'production') stop('The crowd is for development only.');
if (!LOCAL.includes(values.host)) stop(`The crowd only visits this computer, not ${values.host}.`);
if (!Number.isInteger(count) || count < 1 || count > 200) stop('Say how many heroes, from 1 to 200.');
if (!Number.isInteger(port) || port < 1 || port > 65535) stop('Say which server with --port, for example --port 4100.');
if (!(seconds > 0)) stop('--seconds has to be more than 0.');

const host = `${values.host.includes(':') ? `[${values.host}]` : values.host}:${port}`;
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const between = (a, b) => a + Math.random() * (b - a);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Asks again for a while when nobody answers: the development server restarts whenever a file is saved. */
async function api(path, data, cookie = '') {
  for (let tries = 1; ; tries++) {
    try {
      const res = await fetch(`http://${host}/api${path}`, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(data) });
      return { status: res.status, body: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
    } catch (err) {
      if (tries === 10) throw err;
      await pause(1000);
    }
  }
}

/** Sign in, or sign up on the first run. Resolves to the session cookie. */
async function account(i) {
  const entry = { email: `crowd-${i + 1}@test.dev`, password: PASSWORD };
  let r = await api('/auth/login', entry);
  if (r.status === 401) r = await api('/auth/register', entry);
  if (!r.cookie) throw new Error(r.body.error?.message ?? `sign-in answered ${r.status}`);
  if (r.body.character) return r.cookie;
  const turn = Math.floor(i / NAMES.length);
  const made = await api('/characters', { name: `Test ${NAMES[i % NAMES.length]}${turn ? ` ${turn + 1}` : ''}`, classId: CLASS_IDS[i % CLASS_IDS.length] }, r.cookie);
  if (made.status !== 201) throw new Error(made.body.error?.message ?? `creating a hero answered ${made.status}`);
  return r.cookie;
}

const seen = { put: 0, said: 0, errors: new Map(), bytes: 0 };
let leaving = false;

/** Somewhere worth walking to. Not the gate itself: that is a way out of the town. */
function errand() {
  const place = pick(PLACES);
  const [x, z] = Math.random() < 0.25 ? [POND.x + between(-14, 14), POND.z + between(-14, 14)] : Math.random() < 0.6 && place.id !== 'gate' ? place.door : place.out;
  return [x + between(-1.5, 1.5), z + between(-1.5, 1.5)];
}

function hero(cookie) {
  const me = { ws: null, x: 0, z: 0, yaw: 0, way: [], restUntil: 0, last: 0, timer: null };
  const send = (t, data) => me.ws.readyState === WebSocket.OPEN && me.ws.send(JSON.stringify({ t, ...data }));

  function step() {
    const now = performance.now();
    // A timer that comes late makes a longer step, as a slow computer would.
    let left = (Math.min(300, now - me.last) / 1000) * TOWN_SPEED;
    me.last = now;
    if (now < me.restUntil) return;
    if (!me.way.length) {
      if (Math.random() < 0.12) send('town.emote', { id: pick(EMOTE_IDS) });
      else if (Math.random() < 0.08) {
        seen.said += 1;
        send('town.say', { text: pick(LINES) });
      }
      me.restUntil = now + between(500, 5000);
      me.way = townPath(me.x, me.z, ...errand());
      return;
    }
    while (me.way.length && left > 0) {
      const [dx, dz] = [me.way[0][0] - me.x, me.way[0][1] - me.z];
      const d = Math.hypot(dx, dz);
      const k = d <= left ? 1 : left / d;
      if (d > 0.01) me.yaw = Math.atan2(dx, dz);
      me.x += dx * k;
      me.z += dz * k;
      left -= d;
      if (k === 1) me.way.shift();
    }
    send('town.go', { x: Math.round(me.x * 100) / 100, z: Math.round(me.z * 100) / 100, yaw: Math.round(me.yaw * 100) / 100 });
  }

  function hear(m) {
    if (m.t === 'town.put') seen.put += 1;
    if (m.t === 'town.put' || m.t === 'town.state') {
      Object.assign(me, { x: m.x, z: m.z, yaw: m.yaw, way: [] });
      if (m.t === 'town.put') return;
      clearInterval(me.timer);
      me.last = performance.now();
      me.restUntil = me.last + between(0, 3000);
      me.timer = setInterval(step, STEP_MS);
    } else if (m.t === 'party.invite') {
      setTimeout(() => send('party.decline', { code: m.code }), 3000);
    } else if (m.t === 'error') {
      seen.errors.set(m.message, (seen.errors.get(m.message) ?? 0) + 1);
    }
  }

  function connect() {
    me.ws = new WebSocket(`ws://${host}/ws`, { headers: { cookie, origin: `http://${host}` } });
    me.ws.on('open', () => send('town.enter', {}));
    me.ws.on('message', (data) => {
      seen.bytes += data.length;
      hear(JSON.parse(data));
    });
    me.ws.on('error', () => {});
    me.ws.on('close', (code) => {
      clearInterval(me.timer);
      if (!leaving && code !== 4000) setTimeout(connect, between(800, 2500));
    });
  }
  connect();
  return {
    here: () => me.ws.readyState === WebSocket.OPEN,
    leave() {
      clearInterval(me.timer);
      send('town.leave', {});
      me.ws.close();
    },
  };
}

const heroes = [];
async function finish() {
  if (leaving) return;
  leaving = true;
  for (const h of heroes) h.leave();
  console.log(`\nThe crowd went home. ${seen.said} lines written, ${seen.put} corrections by the server, ${(seen.bytes / 1024).toFixed(0)} KB received.`);
  for (const [message, n] of seen.errors) console.log(`  ${n} times: ${message}`);
  await pause(300);
  process.exit(0);
}
process.on('SIGINT', finish);
process.on('SIGTERM', finish);

console.log(`Bringing ${count} test heroes to ${host}. Ctrl+C to stop.`);
if (count > TOWN_LIMIT) console.log(`More than ${TOWN_LIMIT} do not fit into one square, so there will be several.`);
if (seconds < Infinity) setTimeout(finish, seconds * 1000);
try {
  for (let i = 0; i < count && !leaving; i++) heroes.push(hero(await account(i)));
} catch (err) {
  stop(err.cause?.code === 'ECONNREFUSED' ? `No server answers on ${host}. Start it with "npm run dev" first.` : `Test hero ${heroes.length + 1} could not come in: ${err.message}`);
}
const report = () => !leaving && process.stdout.write(`\r${heroes.filter((h) => h.here()).length} of ${count} connected, ${seen.put} corrections by the server `);
if (process.stdout.isTTY) setInterval(report, 1000);
else setTimeout(report, 1000);
