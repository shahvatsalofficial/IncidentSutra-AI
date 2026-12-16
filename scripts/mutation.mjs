#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Small zero-dependency mutation corpus. A mutant is killed when the original assertion fails.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL, fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mutants = [
  {id: 'decision-approved', file: 'packages/core/analyze.mjs', from: "status: 'HUMAN_REVIEW_REQUIRED', reason: 'Telemetry analysis is advisory.", to: "status: 'APPROVED', reason: 'Telemetry analysis is advisory."},
  {id: 'production-mutations-ran', file: 'packages/core/analyze.mjs', from: "productionDiagnostics: 'not_run', productionMutations: 'not_run'", to: "productionDiagnostics: 'not_run', productionMutations: 'run'"},
  {id: 'verify-expects-approved', file: 'packages/core/analyze.mjs', from: "report.decision?.status !== 'HUMAN_REVIEW_REQUIRED'", to: "report.decision?.status !== 'APPROVED'"},
  {id: 'redaction-label', file: 'packages/core/redact.mjs', from: "out += text.slice(last, valStart) + '[REDACTED]';", to: "out += text.slice(last, valStart) + '[VISIBLE]';"}
];

const secret = 'Authorization: Bearer abcdefghij123';
async function load(dir, rel) {
  return import(pathToFileURL(path.join(dir, rel)).href + `?m=${Date.now()}-${Math.random()}`);
}
async function killed(dir, id) {
  const {normalizeRecord} = await load(dir, 'packages/core/ingest.mjs');
  const {analyzeIncident, verifyReport} = await load(dir, 'packages/core/analyze.mjs');
  const {redactString} = await load(dir, 'packages/core/ingest.mjs');
  const event = normalizeRecord({timestamp: '2026-12-16T00:00:00Z', type: 'error', service: 'api', severity: 'error', message: 'disk full'}, {file: 'a.json', sha256: 'ab'}, 1);
  const report = analyzeIncident({events: [event]});
  const verified = verifyReport(report).ok;
  const masked = redactString(secret) === 'Authorization: [REDACTED]';
  if (id === 'redaction-label') return !masked;
  return !verified;
}

const controlDir = fs.mkdtempSync(path.join(os.tmpdir(), 'is-mut-'));
  fs.cpSync(path.join(root, 'packages'), path.join(controlDir, 'packages'), {recursive: true});
  fs.cpSync(path.join(root, 'rules'), path.join(controlDir, 'rules'), {recursive: true});
  fs.copyFileSync(path.join(root, 'package.json'), path.join(controlDir, 'package.json'));
try {
  const {normalizeRecord, redactString} = await load(controlDir, 'packages/core/ingest.mjs');
  const {analyzeIncident, verifyReport} = await load(controlDir, 'packages/core/analyze.mjs');
  const event = normalizeRecord({timestamp: '2026-12-16T00:00:00Z', type: 'error', service: 'api', severity: 'error', message: 'disk full'}, {file: 'a.json', sha256: 'ab'}, 1);
  if (!verifyReport(analyzeIncident({events: [event]})).ok) throw new Error('control report did not verify');
  if (redactString(secret) !== 'Authorization: [REDACTED]') throw new Error('control redaction failed');
} catch (e) {
  console.error('control failed: ' + e.stack);
  process.exit(1);
} finally {
  fs.rmSync(controlDir, {recursive: true, force: true});
}
const results = [];
for (const mutant of mutants) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'is-mut-'));
  fs.cpSync(path.join(root, 'packages'), path.join(tmp, 'packages'), {recursive: true});
  fs.cpSync(path.join(root, 'rules'), path.join(tmp, 'rules'), {recursive: true});
  fs.copyFileSync(path.join(root, 'package.json'), path.join(tmp, 'package.json'));
  const abs = path.join(tmp, mutant.file);
  const original = fs.readFileSync(abs, 'utf8');
  if (!original.includes(mutant.from)) {
    results.push({id: mutant.id, killed: false, reason: 'site missing'});
    fs.rmSync(tmp, {recursive: true, force: true});
    continue;
  }
  fs.writeFileSync(abs, original.replace(mutant.from, mutant.to));
  try {
    results.push({id: mutant.id, killed: await killed(tmp, mutant.id)});
  } catch (e) {
    results.push({id: mutant.id, killed: true, reason: 'mutant threw: ' + e.message});
  }
  fs.rmSync(tmp, {recursive: true, force: true});
}
const killedCount = results.filter(r => r.killed).length;
const score = killedCount / results.length;
  const body = {schema: 'incidentsutra.mutation.v1', corpus: 'four token replacements in analyze.mjs and redact.mjs', total: results.length, killed: killedCount, score, results};
console.log(JSON.stringify(body, null, 2));
if (score < 1) process.exitCode = 1;
