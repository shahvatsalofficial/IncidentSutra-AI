// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, writeFile, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {findingsToSarif, validateSarif} from '../packages/core/sarif.mjs';
import {checkFiles} from '../scripts/pre-commit-publish-check.mjs';
import {runWeekly} from '../scripts/weekly-issue.mjs';
import {FAKE} from './helpers-secrets.mjs';

test('SARIF rejects a bad document and fills missing fields', () => {
  const sparse = findingsToSarif([{confidence: 'low', file: '///secret\\key.txt', line: 0, column: 0}, {detector: 'stripe', provider: 'Stripe', file: 'pay.txt', line: 2, column: 1, sha256Prefix: 'ab'}]);
  const result = sparse.runs[0].results[0];
  assert.equal(result.ruleId, 'secret-shape');
  assert.equal(result.level, 'warning');
  assert.equal(result.locations[0].physicalLocation.region.startLine, 1);
  assert.equal(validateSarif(findingsToSarif(null)).ok, true);
  const bad = validateSarif({version: '1', $schema: 'nope', runs: [{tool: {}, results: [{message: {text: 'sk_live_secret'}, partialFingerprints: {primaryLocationLineHash: 'zz'}}]}]});
  assert.equal(bad.ok, false);
  assert.equal(validateSarif(null).ok, false);
});

test('SARIF 2.1.0 fingerprints stay stable and omit the secret', () => {
  const finding = {detector: 'stripe', provider: 'Stripe', file: 'pay.txt', line: 4, column: 2, sha256Prefix: 'abc1234567', confidence: 'high'};
  const first = findingsToSarif([finding], {version: '0.6.7'});
  const second = findingsToSarif([finding], {version: '9.9.9'});
  assert.equal(validateSarif(first).ok, true);
  assert.equal(first.runs[0].results[0].partialFingerprints.primaryLocationLineHash, second.runs[0].results[0].partialFingerprints.primaryLocationLineHash);
  assert.equal(JSON.stringify(first).includes('sk_live_'), false);
});

test('publish-check --format sarif hides the key', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'is-sarif-'));
  const key = FAKE.stripe_secret();
  const file = path.join(dir, 'dirty.txt');
  await writeFile(file, `token ${key}\n`);
  const run = spawnSync(process.execPath, ['packages/cli/index.mjs', 'publish-check', '--input', file, '--format', 'sarif'], {encoding: 'utf8'});
  assert.equal(run.status, 2);
  assert.equal(run.stdout.includes(key), false);
  const doc = JSON.parse(run.stdout);
  assert.equal(validateSarif(doc).ok, true);
  assert.equal(doc.runs[0].results.length > 0, true);
});

test('the commit hook stays under 3 seconds and prints no key', async () => {
  const dir = await mkdtemp(path.join(tmpdir(), 'is-hook-'));
  const clean = path.join(dir, 'note.txt');
  await writeFile(clean, 'on call note\n');
  const started = Date.now();
  const ok = await checkFiles([clean]);
  assert.equal(ok.ok, true);
  assert.ok(Date.now() - started < 3000);
  const key = FAKE.stripe_secret();
  const dirty = path.join(dir, 'leak.txt');
  await writeFile(dirty, `token ${key}\n`);
  const bad = spawnSync(process.execPath, ['scripts/pre-commit-publish-check.mjs', dirty], {encoding: 'utf8'});
  assert.equal(bad.status, 2);
  assert.equal(`${bad.stdout}${bad.stderr}`.includes(key), false);
});

test('the weekly issue script makes no network call unless opted in', async () => {
  const skipped = await runWeekly({OPEN_ISSUE: 'false', GITHUB_TOKEN: 'ghs_secret'}, {fetch: () => { throw new Error('network'); }});
  assert.equal(skipped.network, false);
  const calls = [];
  const fetch = async (url, options = {}) => {
    calls.push({url, method: options.method || 'GET'});
    if (options.method == null) return {ok: true, status: 200, json: async () => ({items: [{number: 7}]})};
    return {ok: true, status: 200, json: async () => ({number: 7})};
  };
  const updated = await runWeekly({OPEN_ISSUE: 'true', GITHUB_REPOSITORY: 'acme/app', GITHUB_TOKEN: 'ghs_secret'}, {fetch});
  assert.equal(updated.mode, 'update');
  assert.equal(updated.number, 7);
  assert.match(calls[1].url, /\/issues\/7$/);
  assert.equal(calls[1].method, 'PATCH');
});

test('action, reusable workflow, and examples stay opt-in', async () => {
  const action = await readFile('action.yml', 'utf8');
  const reusable = await readFile('.github/workflows/reusable-incidentsutra.yml', 'utf8');
  const weekly = await readFile('examples/weekly-tracking-issue.yml', 'utf8');
  const sarif = await readFile('examples/sarif-upload.yml', 'utf8');
  const timeline = await readFile('examples/action-timeline.yml', 'utf8');
  const hooks = await readFile('.pre-commit-hooks.yaml', 'utf8');
  assert.match(action, /default: 'false'/);
  assert.match(action, /icon: activity/);
  assert.match(action, /inputs\.artifact == 'true'/);
  assert.match(reusable, /workflow_call:/);
  assert.match(reusable, /contents: read/);
  assert.match(weekly, /cron: '17 6 \* \* 1'/);
  assert.match(sarif, /upload-sarif@915412ff23e8b7659517e607487dbeae018f2934/);
  assert.match(timeline, /if: failure\(\)/);
  assert.match(timeline, /IncidentSutra-AI@v1/);
  assert.match(hooks, /id: incidentsutra-publish-check/);
  assert.equal(/cron:/.test(await readFile('.github/workflows/reusable-incidentsutra.yml', 'utf8')), false);
});
