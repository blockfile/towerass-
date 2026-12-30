import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import { retainAssets } from '../../deploy/retain-assets.mjs';
import { createApp } from '../src/app.js';

const DAY = 86_400_000;
const floor = 'f002-piksK9y6.js';
const kit = 'kit-0X8av-lt.js';
const dist = dir => join(dir, 'client/dist');

describe('open game tabs across deployments', () => {
  let root;
  beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'ascension-release-')); });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  function build(name, files = {}) {
    const dir = join(root, name);
    const assets = join(dist(dir), 'assets');
    mkdirSync(assets, { recursive: true });
    writeFileSync(join(dist(dir), 'index.html'), '<title>' + name + '</title>');
    for (const [file, text] of Object.entries(files)) writeFileSync(join(assets, file), text);
    return dir;
  }

  it('serves a retired floor and its imports while deep links always get the current game', async () => {
    const script = `import './${kit}'`;
    const old = build('old', { [floor]: script, [kit]: 'export {}', 'notes.txt': 'private' });
    const current = build('current', { 'f002-BleTmaBt.js': 'export const updated = true' });
    expect(retainAssets(old, current)).toBe(2);
    const app = request(createApp({ live: {}, clientDist: dist(current) }));
    for (const [name, body] of [[floor, script], [kit, 'export {}'], ['f002-BleTmaBt.js', 'export const updated = true']]) {
      await app.get('/assets/' + name).expect(200, body).expect('Content-Type', /javascript/).expect('Cache-Control', /immutable/);
    }
    for (const name of ['notes.txt', 'f002-missing0.js']) {
      await app.get('/assets/' + name).expect(404, '').expect('Cache-Control', 'no-store');
    }
    for (const url of ['/', '/index.html', '/fight/example']) {
      await app.get(url).expect(200, '<title>current</title>').expect('Cache-Control', 'no-store');
    }
  });

  it('expires retired files across successive releases without refreshing their age', () => {
    const old = build('old', { [floor]: 'old', [kit]: 'still used' });
    const first = build('first', { [kit]: 'still used' });
    expect(retainAssets(old, first, 0)).toBe(1);
    const second = build('second');
    expect(retainAssets(first, second, 6 * DAY)).toBe(2);
    const third = build('third');
    expect(retainAssets(second, third, 7 * DAY)).toBe(1);
    expect(existsSync(join(dist(third), 'assets', floor))).toBe(false);
    expect(existsSync(join(dist(third), 'assets', kit))).toBe(true);
  });
});
