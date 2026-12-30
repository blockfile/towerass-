/**
 * Shows pictures on sheets: large, then at 88 and 44 px on tiles as in the game; equipment on tiles of every rarity; weapons in the hands
 * of the heroes; the parts in the library.
 * /art/studio.html?filter=en. mage 7  paints everything whose id or file begins with one of the words, or of the floor with this number.
 * make.mjs opens this page to save.
 */
import { BOUND_IDS, CLASSES, ITEM_TEMPLATES, MATERIAL_IDS, POTION_IDS, RARITY_IDS, SKILLS } from '@ascension/shared';
import { variantKey } from '../src/art/variant.js';
import { SKILL_COLOR } from '../src/components/icons.jsx';
import { RARITY_COLOR } from '../src/three/gear.js';
import { pictureOf } from './forged.js';
import { heroes } from './heroes.js';
import { INK } from './skills/bound.js';
import { createStage } from './stage.js';

const query = new URLSearchParams(location.search);
const typed = (query.get('filter') ?? '').split(/[\s,]+/).filter(Boolean);
document.querySelector('input').value = typed.join(' ');
/** `7` and `11-17` are floors. */
const floors = new Set(typed.flatMap((w) => { const [, a, b = a] = w.match(/^(\d+)(?:-(\d+))?$/) ?? []; return a ? Array.from({ length: b - a + 1 }, (_, i) => Number(a) + i) : []; }));
const words = typed.filter((w) => !/^[\d-]+$/.test(w));

/** The first set of each region and the first twelve relics have files of their own. Everything else belongs to its floor: weapons where the game finds them too. */
const FIRST_RELICS = ['gatekeeper', 'lampkeeper', 'eldergrove', 'embermaw', 'kingBelow', 'winterQueen', 'firstAscender', 'kingAsh', 'kingRain', 'kingOfKings', 'regentOfNothing', 'theAscendant'];
const collections = { knuckles: 'forge/knuckles', bow: 'forge/bows', grimoire: 'forge/grimoires' };
const fileOf = (t) => collections[t.weapon] ?? (/^[a-z]{2}\./.test(t.id) ? t.region : FIRST_RELICS.includes(t.boss) ? 'relics' : t.weapon ? `forge/floors/f${t.floor}` : `loot/f${t.floor}`);
const PATHS = { items: (file) => (/\//.test(file) ? (file.startsWith('forge') ? `../src/three/${file}.js` : `./${file}.js`) : `./items/${file}.js`), things: (file) => `./things/${file}.js`, skills: (file) => `./skills/${file}.js` };

const necroArt = { soulPyre: 'revenants', blackProcession: 'revenants', spiritWalk: 'revenants', deathless: 'revenants',
  plagueBearer: 'hexes', lastJudgment: 'hexes', nightTerrors: 'hexes', undertaker: 'hexes' };
const jobArt = { coldSpring: 'mercy', fountain: 'mercy' };

/** Everything that needs a picture: [folder, file it belongs in, id]. */
const WANTED = [
  ...Object.values(ITEM_TEMPLATES).map((t) => ['items', fileOf(t), t.id]),
  ...['gold', ...MATERIAL_IDS, ...POTION_IDS].map((id) => ['things', 'things', id]),
  ...Object.keys(necroArt).map((id) => ['skills', 'necromancer', id]),
  ...Object.keys(jobArt).map((id) => ['skills', 'cleric', id]),
  ...BOUND_IDS.map((id) => ['skills', 'bound', id]),
  ...['parry', 'dodge'].map((id) => ['skills', 'moves', id]),
  ...Object.values(CLASSES).flatMap((c) => [c.basic, ...c.paths.flatMap((p) => p.skills)].map((id) => ['skills', c.id, id])),
];
const LIMIT = { gear: 16, items: 16, things: 16, skills: 20 };

let sent = Promise.resolve();
/** One after the other, so that nothing is said after `done`. */
const send = (kind, body, name = '') => (sent = sent.then(() => query.has('save') && fetch(`/save/${kind}?name=${encodeURIComponent(name)}`, { method: 'POST', body })));
function say(text, kind = 'log') {
  document.querySelector('pre').textContent += `${text}\n`;
  return send(kind, text);
}
const fail = (text) => say(text, 'failed');
const begins = (w, [folder, file, id]) => [id, file, `${folder}/${file}`].some((name) => name.startsWith(w));
const asked = (x) => !typed.length || words.some((w) => begins(w, x)) || floors.has(ITEM_TEMPLATES[x[2]]?.floor);

/**
 * `folder/id` => how to paint it, from the files these pictures belong in. A file with a mistake is reported and skipped, and so is a
 * picture of something that does not exist.
 */
async function painters(list) {
  const known = new Set(WANTED.map(([folder, , id]) => `${folder}/${id}`));
  const all = new Map();
  const files = import.meta.glob(['./items/*.js', './things/*.js', './skills/*.js', './loot/*.js', '../src/three/forge/floors/*.js', '../src/three/forge/bows.js', '../src/three/forge/grimoires.js', '../src/three/forge/knuckles.js']);
  const needed = new Map(list.map(([folder, file]) => [PATHS[folder](file), folder]).filter(([path]) => files[path]));
  for (const [path, folder] of needed) {
    const load = files[path];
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
      else all.set(name, folder === 'items' ? pictureOf(id, make) : make);
    }
  }
  return all;
}

/** Path of a skill, or the class for its basic attack. What every hero can do has a ground of its own. */
const colorOf = (id) => INK[id]?.[1] ?? SKILL_COLOR[id] ?? (pathOf(id) === 'hexes' ? '#d8a2ff' : '#60fada');
const pathOf = (id) => INK[id]?.[0] ?? necroArt[id] ?? jobArt[id] ?? Object.values(CLASSES).flatMap((c) => [{ id: c.id, skills: [c.basic] }, ...c.paths]).find((p) => p.skills.includes(id))?.id ?? id;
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
  g.strokeStyle = skill ? `color-mix(in oklab, ${colorOf(id)} 55%, #413463)` : RARITY_COLOR[rarity];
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

/** `parts/BLADE` or `parts/HEAD.crook` shows the library instead. */
const shelf = words.filter((w) => w.startsWith('parts/'));
const parts = shelf.length ? Object.entries((await import('./parts/index.js')).PARTS).filter(([id]) => shelf.some((w) => `parts/${id}`.startsWith(w))) : [];
for (const w of words) if (!shelf.includes(w) && !WANTED.some((x) => begins(w, x))) fail(`Nothing begins with "${w}". Give the start of an id (en. or fireball), of a file (frost, skills/mage), or the number of a floor (7, 11-17).`);
const variants = query.get('variants');
const list = [...(shelf.length && shelf.length === typed.length ? [] : WANTED.filter(asked)), ...parts.map(([id]) => ['parts', '', id])];
const all = variants ? new Map() : await painters(list.filter(([folder]) => folder !== 'parts'));
for (const [id, make] of parts) all.set(`parts/${id}`, pictureOf(id, make));
if (variants) {
  const { weaponVariant } = await import('../src/three/forge/variants.js');
  const { equipmentVariant } = await import('./variants.js');
  for (const [folder, , id] of list.splice(0)) {
    const piece = ITEM_TEMPLATES[id];
    if (folder !== 'items' || variants !== 'all' && Boolean(piece.weapon) !== (variants === 'weapons')) continue;
    for (const rarity of RARITY_IDS.slice(1)) {
      const key = variantKey(id, rarity);
      const recipe = piece.weapon ? weaponVariant : equipmentVariant;
      all.set('gear/' + key, pictureOf(id, () => recipe(piece, rarity)));
      list.push(['gear', '', key]);
    }
  }
}
const picture = createStage();
const done = [];
const showSheet = !variants || query.has('sheet') || !query.has('save');
for (const [folder, , id] of list) {
  const make = all.get(`${folder}/${id}`);
  if (!make) continue;
  try {
    const start = performance.now();
    const image = picture(id, make, folder === 'skills' ? { color: colorOf(id), path: pathOf(id), quiet: isPassive(id) } : { whole: true });
    const ms = Math.round(performance.now() - start);
    const card = new OffscreenCanvas(image.width, image.height);
    card.getContext('2d').putImageData(image, 0, 0);
    done.push({ folder, id, card: showSheet ? card : null });
    if (!query.has('save') || folder === 'parts') continue;
    let blob;
    for (let quality = variants ? 0.82 : 0.9; quality > (variants ? 0.22 : 0.4) && (!blob || blob.size > LIMIT[folder] * 1024); quality -= 0.06) blob = await card.convertToBlob({ type: 'image/webp', quality });
    if (blob.size > LIMIT[folder] * 1024) throw new Error(`${(blob.size / 1024).toFixed(1)} KB even at the lowest quality, the limit is ${LIMIT[folder]}. Calm its smallest details.`);
    await send('picture', blob, `${folder}/${id}.webp`);
    await say(`${folder}/${id}  ${ms} ms  ${(blob.size / 1024).toFixed(1)} KB`);
  } catch (e) {
    fail(`${folder}/${id}: ${e.stack ?? e.message}`);
  }
}

if (done.length && showSheet) {
  const columns = Number(query.get('columns') ?? Math.min(4, Math.ceil(Math.sqrt(done.length))));
  const width = Math.max(columns * (Number(query.get('size') ?? 256) + 16), 560) + 16;
  const [wide, small] = [Math.floor((width - 16) / 100), Math.floor((width - 16) / 60)];
  const rows = [columns, wide, small].map((n) => Math.ceil(done.length / n));
  const [step, big] = [Number(query.get('size') ?? 256) + 16, Number(query.get('size') ?? 256)];
  const from = [16, 16 + rows[0] * (step + 14) + 8, 16 + rows[0] * (step + 14) + rows[1] * 100 + 16];
  const library = done.every((d) => d.folder === 'parts');
  const [g, keep] = sheet('sheet', width, library ? from[1] : from[2] + rows[2] * 60 + 4);
  g.font = '13px "Alegreya Sans", "Segoe UI", sans-serif';
  done.forEach((d, i) => {
    const [x, y] = [16 + (i % columns) * step, from[0] + Math.floor(i / columns) * (step + 14)];
    g.drawImage(d.card, x, y, big, big);
    g.fillStyle = '#d8ccec';
    g.fillText(ITEM_TEMPLATES[d.id] ? `${d.id}  ${ITEM_TEMPLATES[d.id].name}` : d.id, x + 2, y + big + 11, big + 6);
    if (library) return;
    const rarity = d.folder === 'gear' ? d.id.split('.').at(-1) : 'common';
    tile(g, 16 + (i % wide) * 100, from[1] + Math.floor(i / wide) * 100, d.folder === 'skills' ? 88 : 96, d, rarity);
    tile(g, 16 + (i % small) * 60, from[2] + Math.floor(i / small) * 60, d.folder === 'skills' ? 44 : 48, d, rarity);
  });
  await keep();
}
const things = done.filter((d) => d.folder !== 'skills' && d.folder !== 'parts');
if (query.has('hands')) {
  const armed = done.map((d) => ITEM_TEMPLATES[d.id]).filter((t) => t?.weapon);
  const [g, keep] = sheet('hands', 5 * 300, Math.max(1, Math.ceil(armed.length / 5)) * 400);
  await heroes(armed, (canvas, i, label) => {
    g.drawImage(canvas, (i % 5) * 300, Math.floor(i / 5) * 400, 300, 400);
    g.fillStyle = '#d8ccec';
    g.fillText(label, (i % 5) * 300 + 10, Math.floor(i / 5) * 400 + 390);
  }, fail);
  await keep();
}
if (things.length && !variants) {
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
