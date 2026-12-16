import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';

const dir = '.github/workflows';
const files = readdirSync(dir).filter(f => f.endsWith('.yml'));
const read = f => readFileSync(`${dir}/${f}`, 'utf8').replace(/\r\n/g, '\n');

test('security and quality workflows exist', () => {
  for (const f of ['ci.yml', 'codeql.yml', 'security.yml', 'workflow-lint.yml', 'scorecard.yml', 'quality.yml', 'release.yml', 'pages.yml']) assert.ok(files.includes(f), f);
});
for (const f of files) {
  test(`${f}: actions are pinned to a full commit or exact image version`, () => {
    for (const [, ref] of read(f).matchAll(/^\s*(?:- )?uses:\s*(\S+)/gm)) {
      if (ref.startsWith('docker://')) assert.match(ref, /(:\d+\.\d+\.\d+|@sha256:[0-9a-f]{64})$/, ref);
      else if (ref.startsWith('./') || ref.startsWith('$/')) assert.match(ref, /^[.$]\/\.github\/actions\/[A-Za-z0-9._/-]+$/, ref);
      else assert.match(ref, /@[0-9a-f]{40}$/, ref);
    }
  });
  test(`${f}: declares permissions, avoids risky triggers and does not keep git credentials`, () => {
    const t = read(f);
    assert.match(t, /^permissions:/m);
    assert.ok(!/pull_request_target|permissions:\s*write-all/.test(t));
    const checkouts = [...t.matchAll(/uses:\s*actions\/checkout@/g)].length;
    assert.equal([...t.matchAll(/persist-credentials: false/g)].length, checkouts);
  });
  test(`${f}: every job has a time limit`, () => {
    const t = read(f), jobs = [...t.matchAll(/^ {4}runs-on:/gm)].length;
    assert.equal([...t.matchAll(/^ {4}timeout-minutes:/gm)].length, jobs);
  });
}
test('only the release workflow can publish', () => {
  for (const f of files) assert.equal(/npm publish --/.test(read(f)), f === 'release.yml', f);
});
test('workflow files do not run npm install', () => {
  for (const f of files) assert.equal(/\bnpm install\b/.test(read(f)), false, f);
});
test('scorecard can publish with the workflow token', () => {
  const t = read('scorecard.yml');
  assert.match(t, /id-token: write/);
  assert.match(t, /workflow_dispatch:/);
});
test('property checks import fast-check from a .js file', () => {
  const src = readFileSync('tests/fuzz/redact.fuzz.js', 'utf8');
  assert.match(src, /from 'fast-check'/);
});
