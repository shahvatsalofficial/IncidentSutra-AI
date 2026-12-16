// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildComment, maskSecrets, planComment, STICKY_MARKER} from '../.github/actions/sticky-comment/comment.mjs';
import {runSticky} from '../.github/actions/sticky-comment/main.mjs';

const audit = {
  schema: 'incidentsutra.audit.v1',
  verdict: 'PASS_WITH_NOTES',
  counts: {total: 2, pass: 1, fail: 0, skipped: 1, warn: 0},
  checks: [
    {id: 'A01', title: 'Clean check', status: 'pass'},
    {id: 'A02', title: 'Skipped check token=ghp_abcdefghijklmnopqrstuvwxyz0123456789', status: 'skipped'}
  ]
};

test('comment is a short table and hides a token', () => {
  const body = buildComment({report: audit, artifactUrl: 'https://example.invalid/report', maxBytes: 8000});
  assert.match(body, new RegExp(STICKY_MARKER));
  assert.match(body, /PASS_WITH_NOTES/);
  assert.match(body, /\| Failed \| 0 \|/);
  assert.match(body, /A02: Skipped check/);
  assert.match(body, /Full report: https:\/\/example\.invalid\/report/);
  assert.equal(body.includes('ghp_'), false);
  assert.match(body, /token=\[REDACTED\]/);
  assert.match(body, /does not confirm a cause/);
});

test('maskSecrets hides bearer and action tokens', () => {
  const masked = maskSecrets('Authorization Bearer ghs_abc123 and github_pat_xyz');
  assert.equal(masked.includes('ghs_'), false);
  assert.equal(masked.includes('github_pat_'), false);
  assert.match(masked, /Bearer \[REDACTED\]/);
});

test('planComment edits the marked comment and creates when none exists', () => {
  assert.deepEqual(planComment([{id: 4, body: 'other'}, {id: 9, body: `${STICKY_MARKER}\nold`}]), {action: 'update', id: 9});
  assert.deepEqual(planComment([]), {action: 'create'});
  assert.deepEqual(planComment([{id: '9', body: STICKY_MARKER}]), {action: 'create'});
});

test('size cap keeps the marker and the report link', () => {
  const fat = {schema: 'incidentsutra.audit.v1', verdict: 'FAIL', counts: {pass: 0, fail: 1, skipped: 0}, checks: [
    {id: 'A99', title: 'x'.repeat(4000), status: 'fail'}
  ]};
  const body = buildComment({report: fat, artifactUrl: 'https://example.invalid/full', maxBytes: 500});
  assert.ok(Buffer.byteLength(body, 'utf8') <= 500);
  assert.match(body, new RegExp(STICKY_MARKER));
  assert.match(body, /https:\/\/example\.invalid\/full/);
  assert.match(body, /Truncated/);
});

test('unsafe artifact links are dropped', () => {
  const body = buildComment({report: audit, artifactUrl: 'javascript:alert(1)'});
  assert.equal(body.includes('javascript:'), false);
  assert.match(body, /not linked/);
});

function harness(reportText, env, fetchImpl) {
  const summaries = [];
  const calls = [];
  const fetch = async (url, options) => {
    calls.push({url, options});
    return fetchImpl(url, options, calls);
  };
  return {
    summaries,
    calls,
    run: () => runSticky({INPUT_REPORT: 'report.json', INPUT_ENABLED: 'true', INPUT_COMMENT: 'false', ...env}, {
      readFile: () => reportText,
      fetch,
      writeSummary: text => summaries.push(text)
    })
  };
}

const reportText = JSON.stringify(audit);

test('default and opt-out make no network call', async () => {
  const off = harness(reportText, {INPUT_COMMENT: 'false', INPUT_TOKEN: 'ghs_secret', INPUT_PR_NUMBER: '12', INPUT_REPOSITORY: 'acme/app'});
  const result = await off.run();
  assert.equal(result.network, false);
  assert.equal(result.mode, 'summary');
  assert.equal(off.calls.length, 0);
  assert.equal(off.summaries[0].includes('ghs_secret'), false);
  const skipped = harness(reportText, {INPUT_ENABLED: 'false', INPUT_COMMENT: 'true'});
  const skip = await skipped.run();
  assert.equal(skip.mode, 'skipped');
  assert.equal(skipped.calls.length, 0);
  assert.equal(skipped.summaries.length, 0);
});

test('a fork and a read-only token fall back to the job summary', async () => {
  const fork = harness(reportText, {INPUT_COMMENT: 'true', INPUT_IS_FORK: 'true', INPUT_TOKEN: 'ghs_secret', INPUT_PR_NUMBER: '3', INPUT_REPOSITORY: 'acme/app'});
  const forked = await fork.run();
  assert.equal(forked.network, false);
  assert.equal(fork.calls.length, 0);
  const denied = harness(reportText, {INPUT_COMMENT: 'true', INPUT_TOKEN: 'ghs_secret', INPUT_PR_NUMBER: '3', INPUT_REPOSITORY: 'acme/app'}, () => ({ok: false, status: 403, json: async () => []}));
  const fallback = await denied.run();
  assert.equal(fallback.mode, 'summary');
  assert.equal(fallback.status, 403);
  assert.equal(denied.calls.length, 1);
  assert.equal(denied.summaries.length, 1);
});

test('an existing marker is patched and a missing marker is posted', async () => {
  const updated = harness(reportText, {INPUT_COMMENT: 'true', INPUT_TOKEN: 'ghs_secret', INPUT_PR_NUMBER: '8', INPUT_REPOSITORY: 'acme/app'}, (url, options) => {
    if (options.method == null) return {ok: true, status: 200, json: async () => [{id: 44, body: `${STICKY_MARKER}\nold`}]};
    return {ok: true, status: 200, json: async () => ({})};
  });
  const patch = await updated.run();
  assert.equal(patch.mode, 'update');
  assert.match(updated.calls[1].url, /\/issues\/comments\/44$/);
  assert.equal(updated.calls[1].options.method, 'PATCH');
  assert.equal(JSON.parse(updated.calls[1].options.body).body.includes('ghp_'), false);
  const created = harness(reportText, {INPUT_COMMENT: 'true', INPUT_TOKEN: 'ghs_secret', INPUT_PR_NUMBER: '8', INPUT_REPOSITORY: 'acme/app'}, (url, options) => {
    if (options.method == null) return {ok: true, status: 200, json: async () => []};
    return {ok: true, status: 201, json: async () => ({})};
  });
  const post = await created.run();
  assert.equal(post.mode, 'create');
  assert.match(created.calls[1].url, /\/issues\/8\/comments$/);
  assert.equal(created.calls[1].options.method, 'POST');
});

test('example workflow and action default stay offline', () => {
  const example = readFileSync('examples/sticky-pr-comment.yml', 'utf8');
  const action = readFileSync('.github/actions/sticky-comment/action.yml', 'utf8');
  assert.match(example, /uses: \.\/\.github\/actions\/sticky-comment/);
  assert.match(example, /comment: 'false'/);
  const quality = readFileSync('.github/workflows/quality.yml', 'utf8');
  assert.match(quality, /node \.github\/actions\/sticky-comment\/main\.mjs/);
  assert.match(quality, /INPUT_COMMENT: 'false'/);
  assert.equal(/ghp_|github_pat_|ghs_/.test(example), false);
  assert.match(action, /default: 'false'/);
});
