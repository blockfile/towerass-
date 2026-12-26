/**
 * Shows pictures on two sheets: large, then at 88 and 44 px on tiles as in the game; and equipment on tiles of every rarity.
 * /art/studio.html?filter=en. mage  paints everything whose id or file begins with one of the words. make.mjs opens this page to save.
 */
import { CLASSES, ITEM_TEMPLATES, MATERIAL_IDS, POTION_IDS, RARITY_IDS, SKILLS } from '@ascension/shared';
import { SKILL_COLOR } from '../src/components/icons.jsx';
import { RARITY_COLOR } from '../src/three/gear.js';
import { createStage } from './stage.js';

const query = new URLSearchParams(location.search);
const words = (query.get('filter') ?? '').split(/[\s,]+/).filter(Boolean);
document.querySelector('input').value = words.join(' ');

/** Everything that needs a picture: [folder, file it belongs in, id]. */
const WANTED = [
  ...Object.values(ITEM_TEMPLATES).map((t) => ['items', t.boss ? 'relics' : t.region, t.id]),
  ...['gold', ...MATERIAL_IDS, ...POTION_IDS].map((id) => ['things', 'things', id]),
  ...['parry', 'dodge'].map((id) => ['skills', 'moves', id]),
  ...Object.values(CLASSES).flatMap((c) => [c.basic, ...c.paths.flatMap((p) => p.skills)].map((id) => ['skills', c.id, id])),
];
const LIMIT = { items: 16, things: 16, skills: 20 };

let sent = Promise.resolve();
/** One after the other, so that nothing is said after `done`. */
const send = (kind, body, name = '') => (sent = sent.then(() => query.has('save') && fetch(`/save/${kind}?name=${encodeURIComponent(name)}`, { method: 'POST', body })));
function say(text, kind = 'log') {
  document.querySelector('pre').textContent += `${text}\n`;
  return send(kind, text);
}
const fail = (text) => say(text, 'failed');
const asked = ([folder, file, id]) => !words.length || words.some((w) => [id, file, `${folder}/${file}`].some((name) => name.startsWith(w)));

/** `folder/id` => how to paint it. A file with a mistake is reported and skipped, and so is a picture of something that does not exist. */
async function painters() {
  const known = new Set(WANTED.map(([folder, , id]) => `${folder}/${id}`));
  const all = new Map();
  for (const [path, load] of Object.entries(import.meta.glob(['./items/*.js', './things/*.js', './skills/*.js']))) {
    const folder = path.split('/')[1];
    let made;
    try {
      made = (await load()).default;
    } catch (e) {
      fail(`${path}: ${e.message}`);
      continue;
    }
    for (const [id, make] of Object.entries(made)) {
      const name = `${folder}/${id}`;
      if (!known.has(name)) fail(`${path}: nothing in the game has the id "${id}".`);
      else if (all.has(name)) fail(`${path}: "${id}" is already painted in another file.`);
      else all.set(name, make);
    }
  }
  return all;
}

/** Path of a skill, or the class for its basic attack. What every hero can do has a ground of its own. */
const pathOf = (id) => Object.values(CLASSES).flatMap((c) => [{ id: c.id, skills: [c.basic] }, ...c.paths]).find((p) => p.skills.includes(id))?.id ?? id;
const isPassive = (id) => SKILLS[id]?.kind === 'passive';

function octagon(g, x, y, size, cut) {
  g.beginPath();
  for (const [u, v] of [[cut, 0], [size - cut, 0], [size, cut], [size, size - cut], [size - cut, size], [cut, size], [0, size - cut], [0, cut]]) g.lineTo(x + u, y + v);
  g.closePath();
}
/** One picture on its tile, `size` across: equipment on the colour of its rarity, skills filling it. */
function tile(g, x, y, size, { folder, id, card }, rarity = 'common') {
  const skill = folder === 'skills';
  g.save();
  octagon(g, x, y, size, size * (skill && isPassive(id) ? 0.29 : 0.15));
  g.clip();
  const rank = RARITY_IDS.indexOf(rarity);
  if (!skill) {
    const mix = (k, to) => `color-mix(in oklab, ${RARITY_COLOR[rarity]} ${k}%, ${to})`;
    const light = g.createRadialGradient(x + size * 0.46, y + size * 0.42, 0, x + size / 2, y + size / 2, size * 0.68);
    light.addColorStop(0, mix(30 + rank * 9, '#30254d'));
    light.addColorStop(1, mix(8 + rank * 4, '#1b1430'));
    g.fillStyle = light;
    g.fillRect(x, y, size, size);
  }
  const k = skill ? 1 : 0.92;
  g.drawImage(card, x + (size * (1 - k)) / 2, y + (size * (1 - k)) / 2, size * k, size * k);
  g.restore();
  octagon(g, x + 0.75, y + 0.75, size - 1.5, (size - 1.5) * (skill && isPassive(id) ? 0.29 : 0.15));
  g.strokeStyle = skill ? `color-mix(in oklab, ${SKILL_COLOR[id]} 55%, #413463)` : RARITY_COLOR[rarity];
  g.lineWidth = 1.5;
  g.stroke();
}
function sheet(name, width, height) {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width, height, id: name });
  document.body.append(canvas);
  const g = canvas.getContext('2d');
  g.fillStyle = '#30254d';
  g.fillRect(0, 0, width, height);
  g.imageSmoothingQuality = 'high';
  return [g, async () => query.has(name) && send('sheet', await new Promise((done) => canvas.toBlob(done)), name)];
}

const all = await painters();
for (const w of words) if (!WANTED.some(([folder, file, id]) => [id, file, `${folder}/${file}`].some((name) => name.startsWith(w)))) fail(`Nothing begins with "${w}". Give the start of an id (en. or fireball) or of a file (frost, skills/mage).`);
const list = WANTED.filter(asked);
const picture = createStage();
const done = [];
for (const [folder, , id] of list) {
  const make = all.get(`${folder}/${id}`);
  if (!make) continue;
  try {
    const start = performance.now();
    const image = picture(id, make, folder === 'skills' ? { color: SKILL_COLOR[id], path: pathOf(id), quiet: isPassive(id) } : { whole: true });
    const ms = Math.round(performance.now() - start);
    const card = new OffscreenCanvas(image.width, image.height);
    card.getContext('2d').putImageData(image, 0, 0);
    done.push({ folder, id, card });
    if (!query.has('save')) continue;
    let blob;
    for (let quality = 0.9; quality > 0.4 && (!blob || blob.size > LIMIT[folder] * 1024); quality -= 0.06) blob = await card.convertToBlob({ type: 'image/webp', quality });
    if (blob.size > LIMIT[folder] * 1024) throw new Error(`${(blob.size / 1024).toFixed(1)} KB even at the lowest quality, the limit is ${LIMIT[folder]}. Calm its smallest details.`);
    await send('picture', blob, `${folder}/${id}.webp`);
    await say(`${folder}/${id}  ${ms} ms  ${(blob.size / 1024).toFixed(1)} KB`);
  } catch (e) {
    fail(`${folder}/${id}: ${e.stack ?? e.message}`);
  }
}

if (done.length) {
  const columns = Number(query.get('columns') ?? Math.min(4, Math.ceil(Math.sqrt(done.length))));
  const width = Math.max(columns * 272, 560) + 16;
  const [wide, small] = [Math.floor((width - 16) / 100), Math.floor((width - 16) / 60)];
  const rows = [columns, wide, small].map((n) => Math.ceil(done.length / n));
  const from = [16, 16 + rows[0] * 272 + 8, 16 + rows[0] * 272 + rows[1] * 100 + 16];
  const [g, keep] = sheet('sheet', width, from[2] + rows[2] * 60 + 4);
  done.forEach((d, i) => {
    g.drawImage(d.card, 16 + (i % columns) * 272, from[0] + Math.floor(i / columns) * 272);
    tile(g, 16 + (i % wide) * 100, from[1] + Math.floor(i / wide) * 100, d.folder === 'skills' ? 88 : 96, d);
    tile(g, 16 + (i % small) * 60, from[2] + Math.floor(i / small) * 60, d.folder === 'skills' ? 44 : 48, d);
  });
  await keep();
}
const things = done.filter((d) => d.folder !== 'skills');
if (things.length) {
  const [g, keep] = sheet('tiles', 5 * 104 + 5 * 60 + 40, things.length * 104 + 16);
  things.forEach((d, y) => RARITY_IDS.forEach((rarity, x) => {
    tile(g, 16 + x * 104, 16 + y * 104, 96, d, rarity);
    tile(g, 552 + x * 60, 40 + y * 104, 48, d, rarity);
  }));
  await keep();
}

const missing = list.filter(([folder, , id]) => !all.has(`${folder}/${id}`));
const byFile = Object.groupBy(missing, ([folder, file]) => `${folder}/${file}`);
await say([`${done.length} of ${list.length} painted.`, ...(missing.length ? ['Missing:'] : []), ...Object.entries(byFile).map(([file, ids]) => `  ${file}  ${ids.map((x) => x[2]).join(' ')}`)].join('\n'));
await send('done');
document.title = 'Done';
