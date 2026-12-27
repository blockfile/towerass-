/**
 * npm run art -w client -- [filter ...] [--sheet picture.png] [--tiles picture.png] [--hands picture.png] [--columns n] [--size n] [--dry]
 * Paints pictures for equipment, things and skills into src/art and lists what is still missing.
 *   --variants weapons|equipment|all  Paint non-Common variants to public/gear. Use --sheet to preview a selection.
 *   filter   beginnings of ids or files: `en.`, `fireball`, `frost`, `skills/mage`; floors: `7`, `11-17`; the library of parts:
 *            `parts/BLADE`. Without one it paints everything.
 *   --sheet  everything it painted, large (`--size` 256) and on tiles; --tiles: equipment on every rarity; --hands: the weapons among it
 *            in the hands of the heroes. Paths count from where you typed.
 *   --dry    saves no pictures.   Needs an installed Chrome or Edge.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import react from '@vitejs/plugin-react';
import { createServer } from 'vite';

const client = fileURLToPath(new URL('..', import.meta.url));
const cache = path.join(client, 'node_modules/.vite-art');
const { values: { dry, columns, size, variants, ...sheets }, positionals } = parseArgs({ allowPositionals: true, options: { variants: { type: 'string' }, sheet: { type: 'string' }, tiles: { type: 'string' }, hands: { type: 'string' }, size: { type: 'string' }, dry: { type: 'boolean' }, columns: { type: 'string' } } });

if (variants && !['weapons', 'equipment', 'all'].includes(variants)) throw new Error('Choose weapons, equipment or all for --variants');

if (variants && (sheets.hands || sheets.tiles)) throw new Error('Use --sheet to preview rarity variants');

const BROWSERS = [
  ...[process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean).flatMap((d) => [path.join(d, 'Google/Chrome/Application/chrome.exe'), path.join(d, 'Microsoft/Edge/Application/msedge.exe')]),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/microsoft-edge', '/usr/bin/chromium',
];
const browser = process.env.BROWSER_PATH ?? BROWSERS.find(existsSync);
if (!browser) throw new Error('No Chrome or Edge found. Install one, or set BROWSER_PATH to its program file.');

let count = 0;
let finish;
const finished = new Promise((done) => (finish = done));
const save = {
  async picture(name, body) {
    if (!/^\w+\/[\w.]+\.webp$/.test(name)) return;
    count++;
    if (dry) return;
    const file = path.join(client, variants ? 'public' : 'src/art', name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, body);
  },
  log: (_, body) => console.log(body.toString()),
  failed(_, body) {
    console.error(body.toString());
    process.exitCode = 1;
  },
  sheet: (name, body) => writeFile(path.resolve(process.env.INIT_CWD ?? '.', sheets[name]), body),
  done: () => finish(),
};

const server = await createServer({
  root: client,
  configFile: false,
  logLevel: 'error',
  cacheDir: cache,
  server: { port: 5400, hmr: false, watch: null, fs: { allow: ['..'] } },
  optimizeDeps: { include: ['react', 'react/jsx-dev-runtime', 'three', 'three/addons/utils/BufferGeometryUtils.js'], entries: ['art/studio.html'] },
  plugins: [react(), {
    name: 'save',
    configureServer(s) {
      s.middlewares.use('/save', async (req, res) => {
        const url = new URL(req.url, 'http://x');
        const body = [];
        for await (const part of req) body.push(part);
        late.refresh();
        await save[url.pathname.slice(1)]?.(url.searchParams.get('name'), Buffer.concat(body));
        res.end();
      });
    },
  }],
});
await server.listen();

const query = new URLSearchParams({ save: 1, ...(variants && { variants }), filter: positionals.join(' '), ...Object.fromEntries(Object.keys(sheets).map((k) => [k, 1])), ...(columns && { columns }), ...(size && { size }) });
await mkdir(cache, { recursive: true });
// A run that was killed could not clear up after itself.
for (const old of (await readdir(cache)).filter((name) => name.startsWith('browser-')).map((name) => path.join(cache, name))) {
  if (Date.now() - (await stat(old)).mtimeMs > 600_000) await rm(old, { recursive: true, force: true });
}
const profile = await mkdtemp(path.join(cache, 'browser-'));
const chrome = spawn(browser, ['--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), `${server.resolvedUrls.local[0]}art/studio.html?${query}`], { stdio: 'ignore' });
// Counted from the last thing it said: with several painters at once a batch can take longer than that.
const late = setTimeout(() => { console.error('No answer from the browser for three minutes.'); process.exitCode = 1; finish(); }, 180_000);
chrome.on('error', (e) => { console.error(`Could not start ${browser}: ${e.message}`); process.exitCode = 1; finish(); });

for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK']) process.once(signal, () => { process.exitCode = 1; finish(); });

await finished;
clearTimeout(late);
const gone = new Promise((done) => chrome.once('exit', done));
if (chrome.exitCode === null && chrome.kill()) await gone;
await server.close();
await rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
console.log(dry ? 'Nothing saved.' : `${count} saved.`);
