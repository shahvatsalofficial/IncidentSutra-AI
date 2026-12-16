#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {lifecycleScripts, suspiciousPackPath} from '../packages/core/supply.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const life = lifecycleScripts(pkg);
if (life.length) {
  console.error('lifecycle scripts present: ' + life.join(', '));
  process.exit(1);
}
const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'is-pack-'));
const env = {...process.env, SOURCE_DATE_EPOCH: '315532800'};
function packOnce(folder) {
  const args = ['pack', '--pack-destination', folder, '--ignore-scripts'];
  const cmd = process.platform === 'win32' ? process.env.ComSpec : 'npm';
  const cmdArgs = process.platform === 'win32' ? ['/d', '/s', '/c', 'npm', ...args] : args;
  execFileSync(cmd, cmdArgs, {cwd: root, env, stdio: ['ignore', 'pipe', 'pipe']});
  const names = fs.readdirSync(folder).filter(n => n.endsWith('.tgz'));
  if (names.length !== 1) throw new Error('expected one tarball');
  return path.join(folder, names[0]);
}
function members(tgz) {
  const list = execFileSync('tar', ['-tzf', tgz], {encoding: 'utf8'});
  const out = new Map();
  for (const line of list.split(/\r?\n/).filter(Boolean)) {
    if (suspiciousPackPath(line)) throw new Error('suspicious pack path: ' + line);
    out.set(line, true);
  }
  return out;
}
const aDir = path.join(dest, 'a');
const bDir = path.join(dest, 'b');
fs.mkdirSync(aDir);
fs.mkdirSync(bDir);
const a = packOnce(aDir);
const b = packOnce(bDir);
const bytesA = fs.readFileSync(a);
const bytesB = fs.readFileSync(b);
const size = bytesA.length;
if (size < 1000 || size > 25_000_000) {
  console.error('tarball size out of bounds: ' + size);
  process.exit(1);
}
const left = members(a);
const right = members(b);
if (left.size !== right.size) {
  console.error('two packs listed different files');
  process.exit(1);
}
const hashA = createHash('sha256').update(bytesA).digest('hex');
const hashB = createHash('sha256').update(bytesB).digest('hex');
console.log(JSON.stringify({files: left.size, bytes: size, tarballSha256Match: hashA === hashB, sha256: hashA}, null, 2));
if (hashA !== hashB) {
  console.error('two npm pack builds did not produce the same tarball hash');
  process.exit(1);
}
