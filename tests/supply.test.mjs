// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {analyzeIncident, verifyReport} from '../packages/core/analyze.mjs';
import {normalizeRecord, sha256} from '../packages/core/ingest.mjs';
import {assertOfflineArgv, buildManifest, findingsInSource, lifecycleScripts, migrateReport, suspiciousPackPath, verifyManifest} from '../packages/core/supply.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const event = () => normalizeRecord({timestamp: '2026-12-16T00:00:00Z', type: 'error', service: 'api', severity: 'error', message: 'disk full'}, {file: 'a.json', sha256: 'ab'}, 1);

test('offline entry refuses network commands and flags', () => {
  assert.throws(() => assertOfflineArgv(['serve', '--report', 'r.json']), /refuses serve/);
  assert.throws(() => assertOfflineArgv(['connect', '--kind', 'loki']), /refuses connect/);
  assert.throws(() => assertOfflineArgv(['intel', 'update', '--allow-network']), /network flag/);
  assert.throws(() => assertOfflineArgv(['secrets', 'watch', '--input', '.']), /refuses secrets watch/);
  assert.doesNotThrow(() => assertOfflineArgv(['doctor', '--offline-proof']));
  assert.doesNotThrow(() => assertOfflineArgv(['secrets', 'scan', '--input', '.']));
});

test('planted fetch, split fetch, dns and dynamic import fail the scan', () => {
  assert.ok(findingsInSource('packages/evil.mjs', "await fetch('https://evil.example')").some(x => x.includes('fetch()')));
  assert.ok(findingsInSource('packages/evil.mjs', "globalThis['fe'+'tch']('https://evil.example')").some(x => x.includes('split fetch')));
  assert.ok(findingsInSource('packages/evil.mjs', "import {lookup} from 'node:dns/promises'").some(x => x.includes('node:dns')));
  assert.ok(findingsInSource('packages/evil.mjs', "await import(name)").some(x => x.includes('dynamic import')));
  assert.equal(findingsInSource('packages/connectors/client.mjs', "import {lookup} from 'node:dns/promises'").length, 0);
  assert.equal(findingsInSource('packages/core/supply.mjs', "fetch('x')").length, 0);
});

test('self-verify reports MODIFIED when one file changes', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'is-int-'));
  try {
    await writeFile(path.join(dir, 'package.json'), '{"version":"0.0.0"}\n');
    const pkgDir = path.join(dir, 'packages');
    await mkdir(pkgDir, {recursive: true});
    const file = path.join(pkgDir, 'note.txt');
    await writeFile(file, 'ok\n');
    const manifest = await buildManifest(dir, '0.0.0');
    assert.equal((await verifyManifest(dir, manifest)).status, 'OK');
    await writeFile(file, 'tampered\n');
    const bad = await verifyManifest(dir, manifest);
    assert.equal(bad.status, 'MODIFIED');
    assert.equal((await verifyManifest(dir, null)).status, 'UNKNOWN');
  } finally { await rm(dir, {recursive: true, force: true}); }
});

test('migrate-report loads a v1 report and verifies', () => {
  const current = analyzeIncident({events: [event()]});
  const oldBody = {...current, schema: 'incidentsutra.report.v1'};
  delete oldBody.reportId;
  oldBody.reportId = 'inc_' + sha256(JSON.stringify(oldBody)).slice(0, 20);
  const moved = migrateReport(oldBody);
  assert.equal(moved.status, 'migrated');
  assert.equal(moved.report.schema, 'incidentsutra.report.v2');
  assert.equal(verifyReport(moved.report).ok, true);
  assert.equal(migrateReport(current).status, 'current');
  assert.equal(migrateReport({schema: 'nope'}).ok, false);
});

test('package lifecycle scripts and pack paths', () => {
  assert.deepEqual(lifecycleScripts({scripts: {test: 'node --test', postinstall: 'node evil.js'}}), ['postinstall']);
  assert.equal(lifecycleScripts({scripts: {test: 'node --test'}}).length, 0);
  assert.equal(suspiciousPackPath('package/packages/cli/index.mjs'), false);
  assert.equal(suspiciousPackPath('package/.env'), true);
  assert.equal(suspiciousPackPath('C:/Users/secret/file'), true);
});

test('doctor --offline-proof and self-verify and offline entry', () => {
  const proof = spawnSync(process.execPath, ['packages/cli/index.mjs', 'doctor', '--offline-proof'], {cwd: root, encoding: 'utf8', timeout: 60000});
  assert.equal(proof.status, 0, proof.stderr);
  const body = JSON.parse(proof.stdout);
  assert.equal(body.offline, true);
  assert.equal(body.repeat.length, 3);
  const refused = spawnSync(process.execPath, ['packages/cli/offline.mjs', 'connect', '--kind', 'loki', '--base-url', 'https://example.com'], {cwd: root, encoding: 'utf8', timeout: 60000});
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /refuses connect/);
});

test('security.txt has a contact and a future expiry', async () => {
  const text = await readFile(path.join(root, 'docs/security.txt'), 'utf8');
  assert.match(text, /^Contact: https:\/\/github\.com\/shahvatsalofficial\/IncidentSutra-AI\/security\/advisories\/new$/m);
  const expires = text.match(/^Expires: (.+)$/m)[1];
  assert.ok(Date.parse(expires) > Date.parse('2026-12-16T00:00:00Z'));
});

test('mutation corpus is fully killed', () => {
  const run = spawnSync(process.execPath, ['scripts/mutation.mjs'], {cwd: root, encoding: 'utf8', timeout: 180000});
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const body = JSON.parse(run.stdout);
  assert.equal(body.killed, body.total);
  assert.equal(body.score, 1);
});
