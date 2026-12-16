#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Installs the packed tarball the way a user would. Kept out of workflow YAML so
// `npm install` is not an unpinned workflow command.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPESCRIPT = '5.7.2';

function run(file, args, cwd) {
  if (process.platform === 'win32') {
    execFileSync(process.env.ComSpec, ['/d', '/s', '/c', file, ...args], {cwd, stdio: 'inherit', env: process.env});
    return;
  }
  execFileSync(file, args, {cwd, stdio: 'inherit', env: process.env});
}

function npm(args, cwd) {
  run('npm', args, cwd);
}

const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'is-user-'));
npm(['pack', '--pack-destination', dest, '--ignore-scripts'], root);
const tarballs = fs.readdirSync(dest).filter(name => name.endsWith('.tgz'));
if (tarballs.length !== 1) {
  console.error('expected one tarball, found ' + tarballs.length);
  process.exit(1);
}
const user = path.join(dest, 'user');
fs.mkdirSync(user);
npm(['init', '-y'], user);
npm(['install', '--ignore-scripts', path.join(dest, tarballs[0])], user);
const binName = process.platform === 'win32' ? 'incidentsutra.cmd' : 'incidentsutra';
const bin = path.join(user, 'node_modules', '.bin', binName);
const fixture = path.join(user, 'node_modules', 'incidentsutra', 'fixtures', 'example-incident');
run(bin, ['--version'], user);
run(bin, ['analyze', '--input', fixture, '--out', 'report'], user);
run(bin, ['verify', '--report', 'report/incident-report.json'], user);
run(bin, ['audit', '--out', 'audit'], user);
run(bin, ['benchmark'], user);
run(bin, ['self-verify'], user);
fs.copyFileSync(path.join(root, 'tests', 'consumer', 'use-lib.ts'), path.join(user, 'use-lib.mts'));
npm(['install', '--no-save', '--no-package-lock', '--ignore-scripts', 'typescript@' + TYPESCRIPT], user);
const installed = JSON.parse(fs.readFileSync(path.join(user, 'node_modules', 'typescript', 'package.json'), 'utf8'));
if (installed.version !== TYPESCRIPT) {
  console.error('typescript version ' + installed.version + ' != ' + TYPESCRIPT);
  process.exit(1);
}
const tsc = path.join(user, 'node_modules', 'typescript', 'bin', 'tsc');
execFileSync(process.execPath, [tsc, '--noEmit', '--module', 'nodenext', '--moduleResolution', 'nodenext', '--target', 'es2022', '--strict', 'use-lib.mts'], {cwd: user, stdio: 'inherit'});
console.log('consumer ok');
