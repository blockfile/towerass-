import { existsSync, linkSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const history = 'retired-assets.json';

// An open tab can first request a floor (and all its imports) hours after a release.
// Start the grace period when a hash disappears, even if the last build ran for months.
export function retainAssets(previous, release, now = Date.now()) {
  const from = join(previous, 'client/dist/assets');
  const to = join(release, 'client/dist/assets');
  const record = join(previous, history);
  const retired = existsSync(record) ? JSON.parse(readFileSync(record, 'utf8')) : {};
  const fresh = new Set(readdirSync(to));
  const keep = {};
  for (const file of readdirSync(from, { withFileTypes: true })) {
    const name = file.name;
    if (!file.isFile() || !/^.+-[\w-]{8}\.[a-z0-9]+$/i.test(name) || fresh.has(name)) continue;
    const since = retired[name] ?? now;
    if (now - since >= WEEK) continue;
    linkSync(join(from, name), join(to, name));
    keep[name] = since;
  }
  // Keep the age record outside the public directory. Repeated builds do not renew old files.
  writeFileSync(join(release, history), JSON.stringify(keep));
  return Object.keys(keep).length;
}

if (import.meta.main) {
  console.log('Retained assets:', retainAssets(process.argv[2], process.argv[3]));
}
