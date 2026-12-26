/** Same-origin JSON client. The session lives in an httpOnly cookie. */
export class ApiError extends Error {
  constructor(status, data) {
    super(data.message);
    this.status = status;
    this.code = data.code;
    this.data = data;
  }
}

/** Every change says which hero the page shows, so that the server can refuse one meant for another. me.js knows who it is. */
let heroShown = () => null;
export const askHero = (fn) => (heroShown = fn);

async function send(method, path, body, signal) {
  const hero = heroShown();
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: 'same-origin',
      signal,
      ...(method === 'POST' && { headers: { 'Content-Type': 'application/json', ...(hero && { 'X-Hero': hero }) }, body: JSON.stringify(body ?? {}) }),
    });
  } catch {
    throw new ApiError(0, { code: 'offline', message: 'The server cannot be reached. Check your connection and try again.' });
  }
  const json = await res.json().catch(() => null);
  if (res.ok) return json;
  throw new ApiError(res.status, json?.error ?? { code: 'server', message: 'The server did not answer properly. Try again in a moment.' });
}

export const api = {
  get: (path) => send('GET', path),
  /** Aborting `signal` drops the request, with whatever cookie its answer would have set. */
  post: (path, body, { signal } = {}) => send('POST', path, body, signal),
};
