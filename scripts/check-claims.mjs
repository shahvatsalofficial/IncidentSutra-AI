#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Fails when a claim has no local evidence file, or its wording is missing from a listed page.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ledger = JSON.parse(fs.readFileSync(path.join(root, 'docs/claims.json'), 'utf8'));
const errors = [];
if (!Array.isArray(ledger.claims) || ledger.claims.length < 25) errors.push('need at least 25 claims');
const seen = new Set();
for (const claim of ledger.claims ?? []) {
  if (!claim.id || seen.has(claim.id)) errors.push(`bad id ${claim.id}`);
  seen.add(claim.id);
  if (!claim.wording || claim.wording.length > 240) errors.push(`${claim.id} wording missing or too long`);
  if (!Array.isArray(claim.usedIn) || !claim.usedIn.length) errors.push(`${claim.id} has no usedIn`);
  if (!Array.isArray(claim.evidence) || !claim.evidence.length) errors.push(`${claim.id} has no evidence`);
  for (const file of claim.usedIn ?? []) {
    const abs = path.join(root, file);
    if (!fs.existsSync(abs)) errors.push(`${claim.id} missing page ${file}`);
    else if (!fs.readFileSync(abs, 'utf8').includes(claim.wording)) errors.push(`${claim.id} wording missing from ${file}`);
  }
  for (const evidence of claim.evidence ?? []) {
    const file = evidence.split('#')[0];
    if (!file || file.includes('..') || /^https?:/i.test(file)) errors.push(`${claim.id} evidence must be a local path`);
    else if (!fs.existsSync(path.join(root, file))) errors.push(`${claim.id} evidence missing ${file}`);
  }
}
const table = [
  '| Id | Claim | Evidence |',
  '|---|---|---|',
  ...ledger.claims.map(c => `| ${c.id} | ${c.wording} | ${c.evidence.join(', ')} |`)
].join('\n');
const trust = `# Trust\n\n> Every claim below has a file in this repository. A missing file fails \`npm run check:claims\`.\n\nThis page is not a certification. OpenSSF Gold is not claimed. The self-audit is not a third-party certification. There is no independent security review of the connectors.\n\n## Claim to proof\n\n${table}\n\n## Check it yourself\n\n1. \`node --permission --allow-fs-read=* --allow-fs-write=. packages/cli/offline.mjs doctor --offline-proof\`\n2. \`node packages/cli/offline.mjs analyze --input fixtures/example-incident --out ./out\`\n3. \`node scripts/check-pack.mjs\`\n\nThe offline entry refuses serve, connect, intel update, secrets watch, and network flags. The full \`incidentsutra\` binary still contains those opt-in commands so existing scripts keep working.\n\n## Verify this package\n\n\`incidentsutra self-verify\` hashes \`packages/\`, \`skills/\`, \`schemas/\`, \`policies/\` and \`agents/\` against \`integrity-manifest.json\`. \`OK\` means those bytes match the manifest shipped in the package. \`MODIFIED\` exits 2. \`UNKNOWN\` means the manifest is missing and also exits 2.\n\nnpm provenance is attached at publish (\`npm publish --provenance\`). The CLI does not verify a Sigstore bundle. Sigstore keyless signing is not implemented in the CLI. Read \`npm view incidentsutra dist.integrity\` and \`npm view incidentsutra dist.attestations\` on a machine that can reach the registry.\n\n## Live results\n\n- [OpenSSF Scorecard workflow](https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/scorecard.yml)\n- [CodeQL workflow](https://github.com/shahvatsalofficial/IncidentSutra-AI/actions/workflows/codeql.yml)\n- [npm package incidentsutra](https://www.npmjs.com/package/incidentsutra)\n\nOn 2026-12-16, Scorecard v5.7.0 scored commit \`dd1022b\` at 7.1. The job was then canceled while it waited for an interactive Sigstore device login. After pull request 31 (commit \`91869e9\`), the same Scorecard version scored 7.8. Pinned-Dependencies and Fuzzing scored 10. Maintained, Code-Review, CII-Best-Practices, and Contributors stayed at 0. OpenSSF Gold is not claimed. A score of 8 or higher was not shown.\n`;
const trustPath = path.join(root, 'documents/IncidentSutra-AI/21-trust.md');
if (process.argv.includes('--write')) {
  fs.writeFileSync(trustPath, trust);
  const readmePath = path.join(root, 'README.md');
  const readme = fs.readFileSync(readmePath, 'utf8');
  const block = `<!-- claims:start -->\n${table}\n<!-- claims:end -->`;
  if (!/<!-- claims:start -->[\s\S]*?<!-- claims:end -->/.test(readme)) {
    console.error('README is missing claims markers');
    process.exit(1);
  }
  const next = readme.replace(/<!-- claims:start -->[\s\S]*?<!-- claims:end -->/, block);
  if (next !== readme) fs.writeFileSync(readmePath, next);
  console.log('wrote trust page and README claim table');
}
if (!fs.existsSync(trustPath)) errors.push('missing documents/IncidentSutra-AI/21-trust.md');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`claims ok: ${ledger.claims.length}`);
