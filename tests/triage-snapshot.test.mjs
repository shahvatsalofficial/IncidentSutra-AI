// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// The unfamiliar-user study (5 people, under 2 minutes) has not been run.

import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {analyzeIncident} from '../packages/core/analyze.mjs';
import {triageText} from '../packages/core/release040.mjs';

const GOLDEN = `Time: 2026-06-01T03:00:00.000Z -> 2026-06-01T03:01:00.000Z
Services: checkout
Events: 2. Changes: 0.
Top hypotheses (unconfirmed):
- R-LAT-001 Pre-existing defect or coincidental alert noise for checkout. Disconfirm: No prior occurrences of the signature (not run)
- R-ALT-001 Independent service or dependency problem affecting checkout. Disconfirm: Evidence tying the errors to a specific supplied change
Gaps: missing_metrics, missing_traces, missing_changes
Export next: incidentsutra export --to github-issue
HTML: pass --out to write incident-report.html
No cause is confirmed.
`;

const cliPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'cli', 'index.mjs');

function runCli(...args) {
  return spawnSync(process.execPath, [cliPath, ...args], {encoding: 'utf8'});
}

test('triageText matches the golden summary for two events', () => {
  const events = [
    {id: 'evt_1', timestamp: '2026-06-01T03:00:00.000Z', type: 'error', severity: 'error', service: 'checkout', message: 'checkout failed', source: {file: 'a.jsonl', record: 0}},
    {id: 'evt_2', timestamp: '2026-06-01T03:01:00.000Z', type: 'alert', severity: 'critical', service: 'checkout', message: 'checkout error rate high', source: {file: 'a.jsonl', record: 1}}
  ];
  assert.equal(events.length, 2);
  assert.equal(triageText(analyzeIncident({events})), GOLDEN);
});

test('triage --help exits 0 and prints an example', () => {
  const r = runCli('triage', '--help');
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Example:/);
  assert.match(r.stdout, /incidentsutra triage --input/);
  assert.doesNotMatch(r.stdout, /\u001b/);
});

test('help <command> prints an example for analyze, connect and benchmark', () => {
  for (const name of ['analyze', 'connect', 'benchmark', 'triage']) {
    const viaHelp = runCli('help', name);
    const viaFlag = runCli(name, '--help');
    assert.equal(viaHelp.status, 0, viaHelp.stderr);
    assert.equal(viaFlag.status, 0, viaFlag.stderr);
    assert.match(viaHelp.stdout, /Example:/);
    assert.equal(viaHelp.stdout, viaFlag.stdout);
  }
});

test('unknown help falls through to the global usage', () => {
  const unknown = runCli('help', 'not-a-command');
  const globalHelp = runCli('--help');
  assert.equal(unknown.status, 0, unknown.stderr);
  assert.equal(globalHelp.status, 0, globalHelp.stderr);
  assert.match(unknown.stdout, /Usage:/);
  assert.equal(unknown.stdout, globalHelp.stdout);
  assert.match(globalHelp.stdout, /connect --kind prometheus\|loki\|sentry/);
});
