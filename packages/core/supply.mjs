// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Supply-chain helpers: offline-entry guard, network-bypass scan, integrity manifest, report migration.
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {sha256} from './ingest.mjs';
import {LEGACY_REPORT_SCHEMAS, REPORT_SCHEMA} from './meta.mjs';

export const OFFLINE_ENTRY_REFUSES = Object.freeze([
  'serve',
  'connect',
  'intel update',
  'secrets watch',
  '--allow-network',
  '--execute'
]);

const SCANNER_FILES = new Set(['packages/core/supply.mjs', 'packages/core/audit.mjs']);
const CONNECTOR = 'packages/connectors/client.mjs';
const SERVER = 'packages/server/index.mjs';

const fetchCall = new RegExp(String.raw`\b${'fe'}tch\s*\(`);
const splitFetch = new RegExp(String.raw`\[['"]${'fe'}['"]\s*\+\s*['"]tch['"]\]`);

const RULES = [
  [/node:child_process|['"]child_process['"]/, 'child_process'],
  [/node:net['"]|node:dgram|node:tls|node:https|node:http2/, 'raw network module'],
  [/node:dns/, 'node:dns'],
  [/node:http['"]/, 'http'],
  [fetchCall, 'fetch()'],
  [splitFetch, 'split fetch'],
  [/process\.binding/, 'process.binding'],
  [/\beval\s*\(/, 'eval'],
  [/new Function\s*\(/, 'new Function'],
  [/import\s*\(/, 'dynamic import']
];

export function assertOfflineArgv(argv) {
  const list = Array.isArray(argv) ? argv : [];
  if (list.includes('--allow-network') || list.includes('--execute')) {
    throw Object.assign(new Error('Offline entry refuses a network flag'), {code: 'OFFLINE'});
  }
  const words = list.filter(a => typeof a === 'string' && !a.startsWith('-'));
  const command = words[0];
  const sub = words[1];
  const blocked = command === 'serve' || command === 'connect'
    || (command === 'intel' && sub === 'update')
    || (command === 'secrets' && sub === 'watch');
  if (blocked) {
    const name = (command === 'intel' || command === 'secrets') && sub ? `${command} ${sub}` : command;
    throw Object.assign(new Error(`Offline entry refuses ${name}`), {code: 'OFFLINE'});
  }
}

export function findingsInSource(relPath, source) {
  const rel = String(relPath).replaceAll('\\', '/');
  if (SCANNER_FILES.has(rel)) return [];
  const src = String(source).split('\n').filter(line => !line.trim().startsWith('//')).join('\n');
  const bad = [];
  for (const [re, label] of RULES) {
    if (!re.test(src)) continue;
    if (rel === CONNECTOR && (label === 'raw network module' || label === 'node:dns' || label === 'http')) continue;
    if (rel === SERVER && label === 'http') continue;
    bad.push(`${rel}: ${label}`);
  }
  return bad;
}

async function walkMjs(dir, root, out) {
  const ents = await fs.readdir(dir, {withFileTypes: true});
  for (const ent of ents) {
    if (ent.name === 'node_modules') continue;
    const abs = path.join(dir, ent.name);
    if (ent.isDirectory()) await walkMjs(abs, root, out);
    else if (ent.isFile() && ent.name.endsWith('.mjs')) out.push(path.relative(root, abs).replaceAll('\\', '/'));
  }
}

export async function scanPackages(root) {
  const files = [];
  await walkMjs(path.join(root, 'packages'), root, files);
  files.sort();
  const findings = [];
  for (const rel of files) {
    const src = await fs.readFile(path.join(root, rel), 'utf8');
    findings.push(...findingsInSource(rel, src));
  }
  return {findings, fileCount: files.length};
}

export function offlineProofView(scan) {
  return {
    offline: scan.findings.length === 0,
    fileCount: scan.fileCount,
    findings: scan.findings,
    optInNetworkFiles: [CONNECTOR, SERVER, 'packages/intel/network.mjs'],
    offlineEntry: 'packages/cli/offline.mjs',
    refuses: [...OFFLINE_ENTRY_REFUSES],
    note: 'The incidentsutra binary still has opt-in network commands so existing scripts keep working. The offline entry refuses them. This does not say the full binary can never open a socket.',
    repeat: [
      'node --permission --allow-fs-read=* --allow-fs-write=. node packages/cli/offline.mjs doctor --offline-proof',
      'node packages/cli/offline.mjs analyze --input fixtures/example-incident --out ./out',
      'node scripts/check-pack.mjs'
    ]
  };
}

const INTEGRITY_DIRS = ['packages', 'skills', 'schemas', 'policies', 'agents'];

async function walkFiles(dir, root, out) {
  let ents;
  try { ents = await fs.readdir(dir, {withFileTypes: true}); } catch (e) { if (e.code === 'ENOENT') return; throw e; }
  for (const ent of ents) {
    if (ent.name === 'node_modules' || ent.name.startsWith('.')) continue;
    const abs = path.join(dir, ent.name);
    if (ent.isSymbolicLink()) continue;
    if (ent.isDirectory()) await walkFiles(abs, root, out);
    else if (ent.isFile()) out.push(path.relative(root, abs).replaceAll('\\', '/'));
  }
}

export async function listIntegrityFiles(root) {
  const out = [];
  for (const dir of INTEGRITY_DIRS) await walkFiles(path.join(root, dir), root, out);
  out.sort();
  return out;
}

export async function buildManifest(root, version) {
  const files = {};
  for (const rel of await listIntegrityFiles(root)) files[rel] = sha256(await fs.readFile(path.join(root, rel)));
  return {schema: 'incidentsutra.integrity.v1', version, files};
}

export async function verifyManifest(root, manifest) {
  if (!manifest || manifest.schema !== 'incidentsutra.integrity.v1' || !manifest.files || typeof manifest.files !== 'object') {
    return {status: 'UNKNOWN', issues: ['manifest missing or not understood']};
  }
  const issues = [];
  const present = new Set(await listIntegrityFiles(root));
  const listed = Object.keys(manifest.files).sort();
  for (const rel of listed) {
    if (!present.has(rel)) issues.push(`missing ${rel}`);
    else if (manifest.files[rel] !== sha256(await fs.readFile(path.join(root, rel)))) issues.push(`modified ${rel}`);
  }
  for (const rel of present) if (!Object.hasOwn(manifest.files, rel)) issues.push(`extra ${rel}`);
  return issues.length ? {status: 'MODIFIED', issues} : {status: 'OK', issues};
}

export function lifecycleScripts(pkg) {
  const scripts = pkg?.scripts ?? {};
  return ['preinstall', 'install', 'postinstall'].filter(name => Object.hasOwn(scripts, name));
}

export function suspiciousPackPath(name) {
  const n = String(name).replaceAll('\\', '/');
  return /(?:^|\/)\.env(?:\.|$)/.test(n)
    || n.includes('node_modules/')
    || /[A-Za-z]:\//.test(n)
    || n.includes('/Users/')
    || n.includes('/home/')
    || n.includes('..');
}

export function migrateReport(report) {
  if (!report || typeof report !== 'object' || Array.isArray(report)) return {ok: false, status: 'rejected', issues: ['not an object']};
  const schema = report.schema ?? 'incidentsutra.report.v1';
  if (schema === REPORT_SCHEMA) return {ok: true, status: 'current', report};
  if (![...LEGACY_REPORT_SCHEMAS, 'incidentsutra.report.v1'].includes(schema)) return {ok: false, status: 'rejected', issues: [`unknown schema ${schema}`]};
  const next = {...report, schema: REPORT_SCHEMA, migratedFrom: schema};
  delete next.reportId;
  next.reportId = 'inc_' + sha256(JSON.stringify(next)).slice(0, 20);
  return {ok: true, status: 'migrated', report: next, note: '0.2 reports used incidentsutra.report.v1. Migration changes the schema id and recomputes the digest. It does not confirm a hypothesis.'};
}
