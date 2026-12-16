#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Offline entry. Refuses opt-in network commands. The full binary stays in index.mjs.
import {assertOfflineArgv} from '../core/supply.mjs';
import {main} from './index.mjs';

try {
  assertOfflineArgv(process.argv.slice(2));
} catch (e) {
  console.error(`IncidentSutra error: ${e.message}\nNext: incidentsutra-offline doctor --offline-proof`);
  process.exit(1);
}
main().catch(e => {
  const msg = String(e.message ?? 'unknown failure');
  const next = msg.includes('Next:') ? '' : '\nNext: incidentsutra --help';
  console.error(`IncidentSutra error: ${msg}${next}`);
  process.exitCode = 1;
});
