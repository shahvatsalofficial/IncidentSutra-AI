#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Registry signature check for the lockfile. Zero dependencies still must verify.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const deps = Object.keys({
  ...pkg.dependencies,
  ...pkg.devDependencies,
  ...pkg.optionalDependencies,
  ...pkg.peerDependencies
});
const args = ['audit', 'signatures'];
const cmd = process.platform === 'win32' ? process.env.ComSpec : 'npm';
const cmdArgs = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm', ...args] : args;
let output = '';
try {
  output = execFileSync(cmd, cmdArgs, {cwd: root, encoding: 'utf8', env: process.env});
} catch (error) {
  output = `${error.stdout || ''}${error.stderr || ''}`;
  if (deps.length === 0 && output.includes('found no installed dependencies to audit')) {
    console.log('audit signatures ok: no third-party dependencies');
    process.exit(0);
  }
  console.error(output);
  process.exit(error.status || 1);
}
process.stdout.write(output);
console.log('audit signatures ok');
