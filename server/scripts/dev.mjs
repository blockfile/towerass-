/**
 * The server for development: starts again when a file in server/src or shared/src was saved, and for nothing else.
 * `node --watch` cannot do that on Windows. It also restarts when a file was only read, because Windows notes the time
 * of reading about once an hour and reports that as a change, and it watches everything loaded from node_modules.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const FOLDERS = ['../src', '../../shared/src'].map((dir) => path.join(import.meta.dirname, dir));

/** Every source file with the time it was last written. */
const saved = () => FOLDERS.flatMap((dir) => fs.readdirSync(dir, { recursive: true }).map((name) => path.join(dir, name)))
  .filter((file) => file.endsWith('.js'))
  .map((file) => `${file} ${fs.statSync(file, { throwIfNoEntry: false })?.mtimeMs}`).join('\n');

let server;
let known = saved();
let timer;

function start() {
  server = spawn(process.execPath, ['src/index.js'], { cwd: path.join(import.meta.dirname, '..'), stdio: 'inherit' });
  server.once('exit', (code) => code && console.log('The server has stopped. It starts again when a file is saved.'));
}

function check() {
  const now = saved();
  if (now === known) return;
  known = now;
  console.log('A file was saved: starting the server again');
  if (server.exitCode !== null || server.signalCode !== null) return start();
  server.removeAllListeners('exit').once('exit', start);
  server.kill();
}

for (const dir of FOLDERS) {
  fs.watch(dir, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(check, 200);
  });
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    if (server.exitCode !== null || server.signalCode !== null) process.exit();
    server.removeAllListeners('exit').once('exit', (code) => process.exit(code ?? 0));
    server.kill(signal);
  });
}
start();
