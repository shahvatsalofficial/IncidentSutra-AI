// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Builds three Node launcher archives and SHA256SUMS. These are not native executables.
import {createHash} from 'node:crypto';
import {mkdirSync, readdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {zipStore} from './zip-store.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (flag, fallback) => {
  const index = process.argv.indexOf(flag);
  return index >= 0 ? process.argv[index + 1] : fallback;
};

function walk(dir, base) {
  const out = [];
  const entries = readdirSync(dir, {withFileTypes: true}).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (entry.name === 'node_modules') continue;
    const abs = path.join(dir, entry.name);
    const rel = path.posix.join(base, entry.name);
    if (entry.isDirectory()) out.push(...walk(abs, rel));
    else if (entry.isFile()) out.push({name: rel, data: readFileSync(abs)});
  }
  return out;
}

export function archiveFiles() {
  const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
  const note = `IncidentSutra ${version}\nThis archive is a Node launcher. It is not a native executable. Install Node 20 or newer, then run the launcher in this folder.\n`;
  const shared = [
    {name: 'INSTALL.txt', data: note},
    {name: 'package.json', data: readFileSync(path.join(root, 'package.json'))},
    ...walk(path.join(root, 'packages'), 'packages'),
    {name: 'examples/intel/sample-pack.json', data: readFileSync(path.join(root, 'examples/intel/sample-pack.json'))},
    {name: 'examples/intel/sample-pack.json.sig', data: readFileSync(path.join(root, 'examples/intel/sample-pack.json.sig'))},
    {name: 'examples/intel/sample-pack.pub.pem', data: readFileSync(path.join(root, 'examples/intel/sample-pack.pub.pem'))}
  ];
  const linux = '#!/bin/sh\ncd "$(dirname "$0")" || exit 1\nexec node packages/cli/index.mjs "$@"\n';
  const windows = '@echo off\r\nnode "%~dp0packages\\cli\\index.mjs" %*\r\n';
  return {
    version,
    'incidentsutra-linux-x64.zip': zipStore([...shared, {name: 'incidentsutra', data: linux}]),
    'incidentsutra-macos-x64.zip': zipStore([...shared, {name: 'incidentsutra', data: linux}]),
    'incidentsutra-windows-x64.zip': zipStore([...shared, {name: 'incidentsutra.cmd', data: windows}])
  };
}

export function writeArchives(outDir) {
  const built = archiveFiles();
  mkdirSync(outDir, {recursive: true});
  const sums = [];
  for (const name of Object.keys(built).filter(key => key.endsWith('.zip')).sort()) {
    writeFileSync(path.join(outDir, name), built[name]);
    sums.push(`${createHash('sha256').update(built[name]).digest('hex')}  ${name}`);
  }
  writeFileSync(path.join(outDir, 'SHA256SUMS'), `${sums.join('\n')}\n`);
  return {version: built.version, files: sums.map(line => line.split('  ')[1])};
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) {
  const out = path.resolve(arg('--out', path.join(root, 'dist')));
  const result = writeArchives(out);
  process.stdout.write(`${result.files.join('\n')}\n`);
}
