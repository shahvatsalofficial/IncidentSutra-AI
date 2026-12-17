// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Runs triage or analyze offline. Uploading the report is a separate action step.
import {appendFileSync} from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

export function runTimeline(env, spawn = spawnSync) {
  const command = env.INPUT_COMMAND === 'analyze' ? 'analyze' : env.INPUT_COMMAND === 'triage' || !env.INPUT_COMMAND ? 'triage' : '';
  if (!command) throw new Error('command must be triage or analyze');
  const root = env.GITHUB_ACTION_PATH || process.cwd();
  const workspace = env.GITHUB_WORKSPACE || process.cwd();
  const input = path.resolve(workspace, env.INPUT_PATH || 'fixtures/example-incident');
  const reportDir = path.join(env.RUNNER_TEMP || env.TEMP || env.TMPDIR || '/tmp', 'incidentsutra-report');
  const artifact = String(env.INPUT_ARTIFACT ?? '').toLowerCase() === 'true';
  const args = [path.join(root, 'packages/cli/index.mjs'), command, '--input', input, '--no-color'];
  if (command === 'analyze' || artifact) args.push('--out', reportDir, '--force');
  const child = spawn(process.execPath, args, {encoding: 'utf8', cwd: workspace});
  if (child.status !== 0) throw new Error(child.stderr || `${command} failed`);
  const summary = String(child.stdout || '').split(/\r?\n/).find(line => line.trim()) || 'IncidentSutra finished.';
  const report = command === 'analyze' || artifact ? reportDir : '';
  return {summary: summary.slice(0, 200), report, artifact};
}

function writeOutput(name, value) {
  const file = process.env.GITHUB_OUTPUT;
  const line = `${name}=${String(value).replace(/[\r\n]/g, ' ')}`;
  if (file) appendFileSync(file, `${line}\n`);
  else process.stdout.write(`${line}\n`);
}

const entry = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (import.meta.url === entry) {
  try {
    const result = runTimeline(process.env);
    writeOutput('summary', result.summary);
    writeOutput('report', result.report);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  }
}
