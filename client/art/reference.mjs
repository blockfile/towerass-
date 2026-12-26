/**
 * npm run parts -w client -- [word ...]
 * npm run parts -w client -- --used [word ...]   which pieces already use a part: BLADE, HELM.turban
 * The library on one page: every part and shape with its sentence and what it takes. A word picks: BLADE HELM bits shapes ring.
 * The code of a part is one long line; this is what you need of it to use it.
 */
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const forge = path.join(here, '../src/three/forge');
const files = [...['bits', 'shapes', 'frame', 'blades', 'staffs', 'maces', 'lutes'].map((f) => path.join(forge, `${f}.js`)), ...readdirSync(path.join(here, 'parts')).filter((f) => f !== 'index.js').map((f) => path.join(here, 'parts', f))];
const asked = process.argv.slice(2);
const words = asked.filter((w) => w !== '--used').map((w) => w.toLowerCase());
if (asked.includes('--used')) {
  used();
  process.exit();
}

/** From an opening bracket to the one that closes it. */
function enclosed(text) {
  let depth = 0;
  for (let i = 0; i < text.length; i++) {
    if ('([{'.includes(text[i])) depth++;
    if (')]}'.includes(text[i]) && --depth === 0) return text.slice(0, i + 1);
  }
  return text;
}
for (const file of files) {
  const name = path.basename(file, '.js');
  const lines = readFileSync(file, 'utf8').split('\n');
  const out = [];
  let [said, group] = ['', ''];
  for (const [i, line] of lines.entries()) {
    if (/^\s*\*\/$/.test(line)) continue;
    const comment = line.match(/^\s*(?:\/\*\*|\*) ?(.*?)(?: ?\*\/)?$/);
    if (comment) {
      said = /\/\*\*/.test(line) ? comment[1] : `${said} ${comment[1]}`.trim();
      continue;
    }
    const opened = line.match(/^export const ([A-Z]{3,}) = \{/);
    if (opened) group = opened[1];
    if (/^\};/.test(line)) group = '';
    const part = group && line.match(/^ {2}(\w+): (.*)/);
    const loose = !group && line.match(/^export (?:const|function) (\w+)(?: = )?(.*)/);
    const [, id, rest] = part || loose || [];
    if (id) {
      const takes = rest.startsWith('(') ? enclosed(rest).replace(/ = \{\}\)$/, ')') : rest.startsWith('make(') ? '({ what `hollowed` takes })' : '';
      out.push([`${group ? `${group}.` : ''}${id}`, takes, said]);
    }
    if (lines[i].trim()) said = '';
  }
  const shown = out.filter(([id]) => !words.length || words.some((w) => name.startsWith(w) || id.toLowerCase().startsWith(w) || id.toLowerCase().endsWith(`.${w}`)));
  if (shown.length) console.log(`\n${path.relative(path.join(here, '..'), file).replaceAll('\\', '/')}\n${shown.map(([id, takes, text]) => `  ${id}${takes}${text ? `   ${text}` : ''}`).join('\n')}`);
}

/** Every part with the pieces made from it, the most used first. */
function used() {
  const pieces = new Map();
  for (const folder of [path.join(forge, 'floors'), path.join(here, 'loot')]) {
    for (const file of readdirSync(folder)) {
      let piece = '';
      for (const line of readFileSync(path.join(folder, file), 'utf8').split('\n')) {
        // Comments may name a part too.
        if (/^\s*(\/\/|\/?\*)/.test(line)) continue;
        piece = line.match(/^ {2}'([\w.]+)':/)?.[1] ?? piece;
        for (const [, part] of line.matchAll(/\b([A-Z]{3,}\.\w+)\(/g)) pieces.set(part, (pieces.get(part) ?? new Set()).add(piece));
      }
    }
  }
  const shown = [...pieces].filter(([part]) => !words.length || words.some((w) => part.toLowerCase() === w || part.toLowerCase().startsWith(`${w}.`)));
  for (const [part, by] of shown.sort(([a, x], [b, y]) => a.split('.')[0].localeCompare(b.split('.')[0]) || y.size - x.size)) console.log(`  ${part}   ${[...by].join(' ')}`);
}
