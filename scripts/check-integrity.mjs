#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildManifest, verifyManifest} from '../packages/core/supply.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dest = path.join(root, 'integrity-manifest.json');
const version = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const write = process.argv.includes('--write');
const manifest = await buildManifest(root, version);
if (write) {
  fs.writeFileSync(dest, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`wrote ${Object.keys(manifest.files).length} hashes`);
} else {
  const current = fs.existsSync(dest) ? JSON.parse(fs.readFileSync(dest, 'utf8')) : null;
  const result = await verifyManifest(root, current);
  if (result.status !== 'OK' || current.version !== version) {
    console.error(result.status, result.issues.slice(0, 12).join('\n') || 'version mismatch');
    process.exit(1);
  }
  console.log(`integrity ok: ${Object.keys(current.files).length} files`);
}
