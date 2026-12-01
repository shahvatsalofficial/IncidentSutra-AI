import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {VERSION_SPOTS, newer} from '../scripts/release-prepare.mjs';

const read = f => readFileSync(f, 'utf8');
const version = JSON.parse(read('package.json')).version;

test('CLAUDE.md and GEMINI.md only point at the shared AGENTS.md', () => {
  for (const f of ['CLAUDE.md', 'GEMINI.md']) { const t = read(f); assert.match(t, /^@AGENTS\.md$/m, f); assert.ok(t.length < 400, `${f} must not carry its own rules`); }
});
test('every file and script AGENTS.md names exists', () => {
  const agents = read('AGENTS.md'), scripts = JSON.parse(read('package.json')).scripts;
  for (const f of ['docs/HANDOFF.md', 'docs/STATUS.md', 'docs/RELEASE.md', 'scripts/build-skills.mjs', 'tests/docs.test.mjs']) { assert.ok(agents.includes(f), f); assert.ok(existsSync(f), f); }
  for (const [, name] of agents.matchAll(/^npm run ([\w:-]+)/gm)) assert.ok(scripts[name], `missing npm script ${name}`);
});
test('every release version spot exists and matches package.json', () => {
  for (const [file, re] of VERSION_SPOTS) { const m = re.exec(read(file)); assert.ok(m, `no version in ${file}`); assert.ok(m[0].endsWith(version), `${file} has ${m[0]}, expected ${version}`); }
});
test('release version must be well formed and newer', () => {
  assert.equal(newer('0.2.3', '0.2.2'), true);
  assert.equal(newer('0.3.0', '0.2.9'), true);
  for (const bad of ['0.2.2', '0.2.1', 'v0.3.0', '0.3', '']) assert.equal(newer(bad, '0.2.2'), false, bad);
});
