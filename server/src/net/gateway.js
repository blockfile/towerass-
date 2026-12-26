import { WebSocketServer } from 'ws';
import { GameError } from '../lib/errors.js';
import { log } from '../lib/logger.js';
import { Account } from '../models/index.js';
import { SESSION_COOKIE, readSession } from '../services/auth.js';
import { clientMessage, costOf } from './messages.js';

/** Close codes a client can act on. After 4000 it must not reconnect by itself, or two tabs would fight forever. */
export const CLOSE = { replaced: 4000, heroChanged: 4001, signedOut: 4002, flooding: 1008, tooSlow: 1013 };

const MAX_PAYLOAD = 4096;
const BACKLOG_SKIP = 64 * 1024;
const BACKLOG_DROP = 1024 * 1024;

function cookie(header, name) {
  for (const pair of (header ?? '').split(';')) {
    const i = pair.indexOf('=');
    if (i > 0 && pair.slice(0, i).trim() === name) return pair.slice(i + 1).trim();
  }
  return null;
}

/** Tokens that refill over time. take() is false, and takes nothing, when there are not enough. */
export function bucket(perSecond, burst, now = () => performance.now() / 1000) {
  let tokens = burst;
  let last = now();
  return {
    take(cost = 1) {
      const t = now();
      tokens = Math.min(burst, tokens + (t - last) * perSecond);
      last = t;
      if (tokens < cost) return false;
      tokens -= cost;
      return true;
    },
  };
}

/**
 * WebSocket endpoint. Knows who is connected and moves messages; it has no game rules.
 *   onOpen(characterId), onClose(characterId), onMessage(characterId, message) -> may return a promise or throw GameError
 */
export function createGateway({ onOpen, onClose, onMessage, allowedOrigins = [], trustProxy = false, heartbeat = 15_000, budget = { perSecond: 60, burst: 120 } }) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_PAYLOAD, perMessageDeflate: false });
  /** characterId -> connection */
  const online = new Map();
  /** accountId -> connection attempts budget */
  const attempts = new Map();

  function originAllowed(req) {
    const { origin } = req.headers;
    if (!origin) return false;
    if (allowedOrigins.includes(origin)) return true;
    const host = (trustProxy && req.headers['x-forwarded-host']) || req.headers.host;
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  async function authenticate(req) {
    if (!originAllowed(req)) throw new GameError(403, 'origin', 'Forbidden');
    const accountId = readSession(cookie(req.headers.cookie, SESSION_COOKIE));
    if (!accountId) throw new GameError(401, 'signed_out', 'Unauthorized');
    if (!attempts.has(accountId)) attempts.set(accountId, bucket(1, 30));
    if (!attempts.get(accountId).take()) throw new GameError(429, 'slow_down', 'Too Many Requests');
    const account = await Account.findById(accountId).select('characterId').lean();
    if (!account) throw new GameError(401, 'signed_out', 'Unauthorized');
    if (!account.characterId) throw new GameError(409, 'no_character', 'Conflict');
    return { accountId: String(account._id), characterId: String(account.characterId) };
  }

  async function upgrade(req, socket, head) {
    const refuse = (status, text) => socket.end(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    socket.on('error', () => socket.destroy());
    if (new URL(req.url, 'http://local').pathname !== '/ws') return refuse(404, 'Not Found');
    try {
      const who = await authenticate(req);
      if (socket.destroyed) return undefined;
      return wss.handleUpgrade(req, socket, head, (ws) => connect(ws, who));
    } catch (err) {
      if (!(err instanceof GameError)) log.error('websocket sign-in failed', err);
      return refuse(err.status ?? 500, err instanceof GameError ? err.message : 'Internal Server Error');
    }
  }

  function connect(ws, who) {
    const conn = { ws, ...who, alive: true, budget: bucket(budget.perSecond, budget.burst), queue: Promise.resolve() };
    ws.on('error', () => {});
    ws.on('pong', () => (conn.alive = true));
    ws.on('close', () => disconnect(conn));
    ws.on('message', (data, isBinary) => receive(conn, data, isBinary));
    const old = online.get(who.characterId);
    if (old) {
      disconnect(old);
      old.ws.close(CLOSE.replaced, 'Opened somewhere else');
    }
    online.set(who.characterId, conn);
    onOpen(who.characterId);
  }

  function disconnect(conn) {
    if (online.get(conn.characterId) !== conn) return;
    online.delete(conn.characterId);
    onClose(conn.characterId);
  }

  function receive(conn, data, isBinary) {
    // A replaced or dropped socket may still have messages in flight.
    if (online.get(conn.characterId) !== conn) return;
    let raw = null;
    try {
      if (!isBinary) raw = JSON.parse(data);
    } catch {
      // handled below as an unreadable message
    }
    const parsed = clientMessage.safeParse(raw);
    if (!conn.budget.take(parsed.success ? costOf(parsed.data.t) : 10)) {
      disconnect(conn);
      conn.ws.close(CLOSE.flooding, 'Too many messages');
      return;
    }
    const re = typeof raw?.t === 'string' ? raw.t.slice(0, 40) : null;
    if (!parsed.success) {
      write(conn, { t: 'error', code: 'invalid', message: 'That message could not be read.', re });
      return;
    }
    const fail = (err) => {
      if (!(err instanceof GameError)) log.error(`message ${re} failed`, err);
      write(conn, { t: 'error', code: err instanceof GameError ? err.code : 'server', message: err instanceof GameError ? err.message : 'Something went wrong on the server. Try again.', re, ...(err instanceof GameError ? err.extra : null) });
    };
    if (!parsed.data.t.startsWith('party.')) {
      try {
        Promise.resolve(onMessage(conn.characterId, parsed.data)).catch(fail);
      } catch (err) {
        fail(err);
      }
      return;
    }
    // Party messages touch the database, so each socket's are handled one at a time and in order.
    conn.queue = conn.queue.then(() => (online.get(conn.characterId) === conn ? onMessage(conn.characterId, parsed.data) : undefined)).catch(fail);
  }

  function writeText(conn, text, droppable) {
    const { ws } = conn;
    if (ws.readyState !== ws.OPEN) return;
    if (ws.bufferedAmount > BACKLOG_DROP) {
      disconnect(conn);
      ws.terminate();
      return;
    }
    if (droppable && ws.bufferedAmount > BACKLOG_SKIP) return;
    ws.send(text);
  }
  const write = (conn, message) => writeText(conn, JSON.stringify(message), false);

  const pulse = setInterval(() => {
    for (const conn of [...online.values()]) {
      if (!conn.alive) {
        disconnect(conn);
        conn.ws.terminate();
        continue;
      }
      conn.alive = false;
      conn.ws.ping();
    }
    if (attempts.size > 5000) attempts.clear();
  }, heartbeat);
  pulse.unref();

  return {
    attach: (server) => server.on('upgrade', upgrade),
    isOnline: (characterId) => online.has(characterId),
    send(characterId, message) {
      const conn = online.get(characterId);
      if (conn) write(conn, message);
    },
    /** Same message to several heroes, encoded once. A droppable one is skipped for sockets that are falling behind. */
    broadcast(characterIds, message, { droppable = false } = {}) {
      const text = JSON.stringify(message);
      for (const id of characterIds) {
        const conn = online.get(id);
        if (conn) writeText(conn, text, droppable);
      }
    },
    /** Close every socket of an account, for example when it selects another hero. */
    dropAccount(accountId, [code, reason]) {
      for (const conn of [...online.values()]) {
        if (conn.accountId !== String(accountId)) continue;
        disconnect(conn);
        conn.ws.close(code, reason);
      }
    },
    close() {
      clearInterval(pulse);
      for (const conn of online.values()) conn.ws.terminate();
      online.clear();
      wss.close();
    },
  };
}
