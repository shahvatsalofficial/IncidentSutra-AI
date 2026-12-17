// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import {readFileSync} from 'node:fs';
import {validateSarif} from '../packages/core/sarif.mjs';

const file = process.argv[2];
if (!file) {
  process.stderr.write('Give the SARIF file\n');
  process.exit(1);
}
const result = validateSarif(JSON.parse(readFileSync(file, 'utf8')));
if (!result.ok) {
  process.stderr.write(`${result.errors.join('\n')}\n`);
  process.exit(1);
}
process.stdout.write('sarif ok\n');
