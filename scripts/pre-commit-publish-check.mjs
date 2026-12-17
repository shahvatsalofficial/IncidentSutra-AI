#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Scans the named files only. No network.
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {scanPath, publishCheck} from '../packages/intel/secrets.mjs';

export async function checkFiles(files) {
  const findings = [];
  let scanned = 0;
  for (const file of files) {
    if (!file || file.startsWith('-')) continue;
    const result = await scanPath(path.resolve(file));
    findings.push(...result.findings);
    scanned += result.files;
  }
  const check = publishCheck(findings);
  return {ok: check.ok, found: check.found, scanned};
}

const entry = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (import.meta.url === entry) {
  const started = Date.now();
  const result = await checkFiles(process.argv.slice(2));
  const ms = Date.now() - started;
  if (!result.ok) {
    process.stderr.write(`publish-check found ${result.found} token shape${result.found === 1 ? '' : 's'}. The value is not printed. ${ms}ms\n`);
    process.exitCode = 2;
  } else process.stdout.write(`publish-check clean (${result.scanned} file${result.scanned === 1 ? '' : 's'}, ${ms}ms)\n`);
}
