// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// SARIF 2.1.0 for secret-shape findings. The secret value is never copied into the document.
import {sha256} from './ingest.mjs';

export const SARIF_SCHEMA = 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/main/sarif-2.1/schema/sarif-schema-2.1.0.json';

function uri(file) {
  const text = String(file || 'unknown').replaceAll('\\', '/').replace(/^\/+/, '');
  return text.slice(0, 300) || 'unknown';
}

export function findingsToSarif(findings, {version = '0.0.0'} = {}) {
  const list = Array.isArray(findings) ? findings : [];
  const rules = new Map();
  for (const finding of list) {
    const id = String(finding?.detector || 'secret-shape');
    if (!rules.has(id)) rules.set(id, {id, shortDescription: {text: `${finding?.provider || 'Secret'} token shape`}, help: {text: 'A person decides if this is a real key. The value is not in this file.'}});
  }
  return {
    $schema: SARIF_SCHEMA,
    version: '2.1.0',
    runs: [{
      tool: {driver: {name: 'incidentsutra', version: String(version), informationUri: 'https://github.com/shahvatsalofficial/IncidentSutra-AI', rules: [...rules.values()]}},
      results: list.map(finding => {
        const ruleId = String(finding?.detector || 'secret-shape');
        const file = uri(finding?.file);
        const line = Number.isInteger(finding?.line) && finding.line > 0 ? finding.line : 1;
        const column = Number.isInteger(finding?.column) && finding.column > 0 ? finding.column : 1;
        const fingerprint = sha256([ruleId, file, String(line), String(column), String(finding?.sha256Prefix || '')].join('\n'));
        return {
          ruleId,
          level: finding?.confidence === 'low' ? 'warning' : 'error',
          message: {text: `${finding?.provider || 'Secret'} token shape at ${file}:${line}. The value is not included.`},
          locations: [{physicalLocation: {artifactLocation: {uri: file}, region: {startLine: line, startColumn: column}}}],
          partialFingerprints: {primaryLocationLineHash: fingerprint}
        };
      })
    }]
  };
}

export function validateSarif(doc) {
  const errors = [];
  if (!doc || doc.version !== '2.1.0') errors.push('version must be 2.1.0');
  if (doc?.$schema !== SARIF_SCHEMA) errors.push('schema must be the SARIF 2.1.0 schema URL');
  const run = doc?.runs?.[0];
  if (!run?.tool?.driver?.name) errors.push('tool driver name is required');
  if (!Array.isArray(run?.results)) errors.push('results must be a list');
  for (const result of run?.results ?? []) {
    if (!result.ruleId) errors.push('result ruleId is required');
    if (!result.message?.text) errors.push('result message is required');
    const region = result.locations?.[0]?.physicalLocation;
    if (!region?.artifactLocation?.uri) errors.push('result location is required');
    if (!Number.isInteger(region?.region?.startLine) || region.region.startLine < 1) errors.push('startLine must be a positive integer');
    if (!/^[a-f0-9]{64}$/.test(result.partialFingerprints?.primaryLocationLineHash || '')) errors.push('fingerprint must be 64 hex characters');
    if (/ghp_|github_pat_|sk_live_|AKIA/.test(result.message.text)) errors.push('result message contains a token');
  }
  return {ok: errors.length === 0, errors};
}
