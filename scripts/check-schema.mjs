#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Fails when schema bytes change but the schema id in the lock does not.
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {REPORT_SCHEMA} from '../packages/core/meta.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'schemas');
const lockPath = path.join(dir, 'schema.lock.json');
const names = fs.readdirSync(dir).filter(n => n.endsWith('.schema.json')).sort();
const hash = createHash('sha256');
for (const name of names) hash.update(name + '\0' + fs.readFileSync(path.join(dir, name)));
const sha256 = hash.digest('hex');
const write = process.argv.includes('--write');
if (write) {
  fs.writeFileSync(lockPath, JSON.stringify({reportSchema: REPORT_SCHEMA, sha256, files: names}, null, 2) + '\n');
  console.log('schema lock written');
} else {
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  if (lock.sha256 === sha256 && lock.reportSchema === REPORT_SCHEMA) {
    console.log('schema lock ok');
  } else if (lock.sha256 !== sha256 && lock.reportSchema === REPORT_SCHEMA) {
    console.error('schema bytes changed but reportSchema did not bump');
    process.exit(1);
  } else {
    console.error('schema lock does not match REPORT_SCHEMA or the file hash');
    process.exit(1);
  }
}
