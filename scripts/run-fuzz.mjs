#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Installs the test-only fast-check pin and runs the property checks.
// The published incidentsutra package does not depend on fast-check.
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fuzzRoot = path.join(root, 'tests', 'fuzz');

function npm(args, cwd) {
  if (process.platform === 'win32') {
    execFileSync(process.env.ComSpec, ['/d', '/s', '/c', 'npm', ...args], {cwd, stdio: 'inherit', env: process.env});
    return;
  }
  execFileSync('npm', args, {cwd, stdio: 'inherit', env: process.env});
}

npm(['ci', '--ignore-scripts'], fuzzRoot);
npm(['audit', 'signatures'], fuzzRoot);
execFileSync(process.execPath, ['--test', path.join(fuzzRoot, 'redact.fuzz.js')], {cwd: root, stdio: 'inherit'});
console.log('fuzz ok');
