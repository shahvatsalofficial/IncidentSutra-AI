// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {answerAdvisory} from '../packages/intel/advisory.mjs';
import {problemsFromReport} from '../packages/editor/problems.mjs';
import {writeArchives} from '../scripts/build-archive.mjs';
import {vscodeZip} from '../scripts/pack-vscode.mjs';
import {zipStore} from '../scripts/zip-store.mjs';

test('advisory answers name the snapshot age and hide nothing secret', () => {
  const pack = {
    asOf: '2026-12-10',
    synthetic: true,
    records: {
      kev: [{cveId: 'CVE-2024-0001', dateAdded: '2024-01-02'}],
      advisories: [{id: 'GHSA-aaaa-bbbb-cccc', aliases: ['CVE-2024-43796']}]
    }
  };
  const hit = answerAdvisory(pack, {id: 'CVE-2024-43796', now: new Date('2026-12-17T00:00:00Z')});
  assert.equal(hit.foundKev, false);
  assert.deepEqual(hit.advisories, ['GHSA-aaaa-bbbb-cccc']);
  assert.equal(hit.ageDays, 7);
  assert.match(hit.text, /The snapshot is 7 days old/);
  const kev = answerAdvisory(pack, {id: 'CVE-2024-0001', now: new Date('2026-12-10T00:00:00Z')});
  assert.equal(kev.foundKev, true);
  assert.match(kev.text, /built today/);
  assert.match(answerAdvisory(pack, {id: 'CVE-2024-0001', now: new Date('2026-12-11T00:00:00Z')}).text, /1 day old/);
  assert.match(answerAdvisory({asOf: 'nope', records: {}}, {id: 'note', now: new Date('2026-12-17T00:00:00Z')}).text, /cannot be read/);
  assert.match(answerAdvisory(pack, {id: 'CVE-2024-0001', now: new Date('2026-12-01T00:00:00Z')}).text, /in the future/);
  assert.equal(problemsFromReport({}).length, 0);
  assert.equal(problemsFromReport({findings: [{line: 0}]}).line ?? problemsFromReport({findings: [{line: 0}]})[0].line, 1);
});

test('intel ask reads the bundled snapshot and does not use the network', () => {
  const run = spawnSync(process.execPath, ['packages/cli/index.mjs', 'intel', 'ask', '--cve', 'CVE-2024-43796'], {encoding: 'utf8'});
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /GHSA-qw6h-vgh9-j6wx/);
  assert.match(run.stdout, /snapshot is \d+ days old|snapshot was built today/);
  assert.equal(run.stdout.includes('fetch('), false);
});

test('editor problems stay local and omit the secret value', async () => {
  const secret = 'sk_live_' + 'a'.repeat(24);
  const rows = problemsFromReport({
    gaps: [{code: 'mixed_time_offsets', detail: 'Clocks disagree.'}],
    timeline: [{message: 'Deploy started'}],
    findings: [{provider: 'Stripe', file: 'pay.txt', line: 4, masked: secret}]
  });
  assert.equal(rows[0].severity, 'warning');
  assert.match(rows[0].message, /Clocks disagree/);
  assert.equal(rows[1].severity, 'information');
  assert.equal(rows[2].file, 'pay.txt');
  assert.equal(JSON.stringify(rows).includes(secret), false);
  const extension = await readFile('editors/vscode/extension.mjs', 'utf8');
  assert.equal(extension.includes('fetch('), false);
  assert.equal(extension.includes('https.request'), false);
});

test('archives and the editor zip are stable and carry checksum names', async () => {
  const zip = zipStore([{name: 'hello.txt', data: 'hi\n'}]);
  assert.equal(zip.subarray(0, 2).toString(), 'PK');
  const dir = await mkdtemp(path.join(tmpdir(), 'is-archive-'));
  const first = await readFile(path.join(dir, 'SHA256SUMS'), 'utf8').catch(() => '');
  writeArchives(dir);
  const sums = await readFile(path.join(dir, 'SHA256SUMS'), 'utf8');
  writeArchives(dir);
  assert.equal(await readFile(path.join(dir, 'SHA256SUMS'), 'utf8'), sums);
  assert.equal(first, '');
  assert.match(sums, /incidentsutra-linux-x64.zip/);
  assert.match(sums, /incidentsutra-macos-x64.zip/);
  assert.match(sums, /incidentsutra-windows-x64.zip/);
  const editor = vscodeZip();
  assert.equal(editor.subarray(0, 2).toString(), 'PK');
  assert.equal(editor.includes(Buffer.from('fetch(')), false);
  const pkg = JSON.parse(await readFile('package.json', 'utf8'));
  const brew = await readFile('packaging/homebrew/incidentsutra.rb', 'utf8');
  const mac = sums.split(/\r?\n/).find(line => line.endsWith('incidentsutra-macos-x64.zip'));
  assert.equal(brew.includes(mac.split(/\s+/)[0]), true);
  assert.match(brew, new RegExp(`download/v${pkg.version}/`));
});
