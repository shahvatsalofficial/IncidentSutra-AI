// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Packs the editor extension into a zip. Does not publish to a marketplace.
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {zipStore} from './zip-store.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function vscodeZip() {
  const extension = readFileSync(path.join(root, 'editors/vscode/extension.mjs'), 'utf8')
    .replace("from '../../packages/editor/problems.mjs'", "from './problems.mjs'");
  if (extension.includes('fetch(') || extension.includes('https.request') || extension.includes('telemetry')) {
    throw new Error('The editor extension must stay offline');
  }
  return zipStore([
    {name: 'extension.mjs', data: extension},
    {name: 'problems.mjs', data: readFileSync(path.join(root, 'packages/editor/problems.mjs'))},
    {name: 'package.json', data: readFileSync(path.join(root, 'editors/vscode/package.json'))}
  ]);
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : '';
if (entry === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(root, 'dist/incidentsutra-vscode.zip'));
  mkdirSync(path.dirname(out), {recursive: true});
  writeFileSync(out, vscodeZip());
  process.stdout.write(`${out}\n`);
}
