import { mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const destination = fileURLToPath(new URL('../dist/npm/', import.meta.url));
await mkdir(destination, { recursive: true });
const npmExec = process.env.npm_execpath;
const packArgs = ['pack', '--workspace=procedural-terrains', '--ignore-scripts', '--pack-destination', destination, '--json'];
// Invoke npm through Node on Windows when npm_execpath is a JS CLI script;
// fall back to the npm binary when invoked under Bun (where npm_execpath is an ELF executable).
const isJsCli = npmExec && /\.(c|m)?js$/i.test(npmExec);
const result = isJsCli
  ? spawnSync(process.execPath, [npmExec, ...packArgs], { cwd: root, encoding: 'utf8' })
  : spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', packArgs, { cwd: root, encoding: 'utf8' });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(result.stderr || 'Could not pack procedural-terrains');
const [archive] = JSON.parse(result.stdout);
if (!archive?.files.some((file) => file.path === 'dist/index.js'))
  throw new Error('Build the library with npm run build:lib before packing it.');
console.log('npm package: dist/npm/' + archive.filename + ' (' + archive.size + ' bytes)');
