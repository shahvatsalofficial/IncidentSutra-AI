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
test('workspace steering knowledge base stays outside this repo', () => {
  assert.match(read('.gitignore'), /^\/steering\/$/m);
  const agents = read('AGENTS.md');
  assert.match(agents, /\.\.\/steering\/knowledge-base\.md/);
  assert.match(agents, /Do not copy the knowledge base into JIRA/);
  assert.match(agents, /Do not use ClickUp/);
  assert.match(agents, /Do not create, comment, or transition ClickUp tasks/);
  assert.match(agents, /Do not stage or commit `\.\.\/steering\/`/);
  assert.equal(agents.includes('docs/KNOWLEDGE.md'), false);
  const rule = read('.cursor/rules/knowledge-base.mdc');
  assert.match(rule, /\.\.\/steering\//);
  assert.match(rule, /Do not copy the knowledge base into JIRA/);
  assert.match(rule, /Do not use ClickUp/);
  assert.equal(existsSync('docs/KNOWLEDGE.md'), false);
  assert.equal(read('docs/RELEASE.md').includes('docs/KNOWLEDGE.md'), false);
});
test('logo and repo hygiene stay in the public tree', () => {
  assert.ok(existsSync('assets/logo.svg'));
  assert.ok(existsSync('assets/logo-horizontal-light.svg'));
  assert.ok(existsSync('assets/logo-horizontal-dark.svg'));
  assert.ok(existsSync('assets/favicon.svg'));
  const readme = read('README.md');
  assert.match(readme, /assets\/logo-horizontal-light\.svg/);
  assert.match(readme, /assets\/logo-horizontal-dark\.svg/);
  assert.match(read('scripts/build-docs.mjs'), /assets\/logo\.svg/);
  assert.match(read('AGENTS.md'), /Leave the tree clean/);
  assert.match(read('.agents/skills/repo-hygiene/SKILL.md'), /skills list` must stay at 20/);
  for (const f of ['.cursor/rules/repo-hygiene.mdc', '.kiro/steering/repo-hygiene.md']) {
    const t = read(f);
    assert.match(t, /repo-hygiene/, f);
    assert.ok(t.length < 800, f);
  }
  assert.equal(existsSync('skills/repo-hygiene'), false);
});
test('release version must be well formed and newer', () => {
  assert.equal(newer('0.2.3', '0.2.2'), true);
  assert.equal(newer('0.3.0', '0.2.9'), true);
  for (const bad of ['0.2.2', '0.2.1', 'v0.3.0', '0.3', '']) assert.equal(newer(bad, '0.2.2'), false, bad);
});
