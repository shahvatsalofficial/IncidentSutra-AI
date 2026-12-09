#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// CycloneDX for a package with no runtime dependencies. No timestamp, so the file stays stable.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'documents/IncidentSutra-AI/evidence/sbom.cdx.json');

export function cyclonedx(pkg) {
  return {
    bomFormat: 'CycloneDX',
    specVersion: '1.5',
    version: 1,
    metadata: {component: {type: 'application', name: pkg.name, version: pkg.version, licenses: [{license: {id: 'Apache-2.0'}}]}},
    components: [],
    dependencies: [{ref: pkg.name, dependsOn: []}]
  };
}

function main() {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const text = JSON.stringify(cyclonedx(pkg), null, 2) + '\n';
  if (process.argv.includes('--check')) {
    const have = fs.readFileSync(out, 'utf8');
    if (have !== text) { console.error('sbom.cdx.json does not match package.json'); process.exitCode = 1; }
    return;
  }
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, text);
  console.log(out);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
