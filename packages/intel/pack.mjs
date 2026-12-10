// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Signed offline knowledge packs. The builder fails closed on any source without a recorded licence.
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {signDetached, verifyDetached} from '../core/signature.mjs';
import {sha256, isDate, daysBetween, clamp} from './util.mjs';

export const PACK_SCHEMA = 'incidentsutra.intel.v1';
export const MAX_PACK_BYTES = 64 * 1024 * 1024;
export const MAX_RECORDS = 250_000;
export const MAX_EXCERPT = 400;
export const KINDS = ['kev', 'advisories', 'eol', 'providerIncidents'];
// Only licences we have a reason to redistribute. Anything else is refused by the builder.
export const ALLOWED_LICENCES = ['CC0-1.0', 'CC-BY-4.0', 'MIT', 'Apache-2.0', 'US-Gov-Public-Domain', 'LicenseRef-Author-Synthetic'];
export const DEFAULT_MAX_AGE_DAYS = 14;

const str = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n;
const strOpt = (v, n) => v === undefined || v === null || v === '' || (typeof v === 'string' && v.length <= n);
const arr = (v, n) => Array.isArray(v) && v.length <= n;

const SHAPES = {
  kev: r => str(r.cveId, 40) && /^CVE-\d{4}-\d{4,}$/.test(r.cveId) && strOpt(r.vendor, 120) && strOpt(r.product, 120) && strOpt(r.name, 300) && isDate(r.dateAdded) && str(r.source, 60),
  advisories: r => str(r.id, 80) && arr(r.aliases ?? [], 30) && strOpt(r.summary, MAX_EXCERPT) && arr(r.affected, 200) && r.affected.every(a => str(a.product, 80) && arr(a.events, 100) && a.events.every(e => typeof e === 'object' && e && ['introduced', 'fixed', 'last_affected'].some(k => typeof e[k] === 'string' && e[k].length <= 40))) && arr(r.refs ?? [], 20) && str(r.source, 60),
  eol: r => str(r.product, 80) && str(r.cycle, 40) && (r.eol === false || isDate(r.eol)) && strOpt(r.latest, 40) && str(r.source, 60),
  providerIncidents: r => str(r.id, 80) && str(r.provider, 40) && arr(r.regions ?? [], 40) && isDate(r.start) && (r.end === null || r.end === undefined || isDate(r.end)) && str(r.title, 300) && typeof r.url === 'string' && /^https:\/\//.test(r.url) && str(r.source, 60)
};

// Pure check of a parsed pack. Never throws on hostile input.
export function validatePack(pack) {
  const issues = [];
  if (!pack || typeof pack !== 'object' || Array.isArray(pack)) return {ok: false, issues: ['Pack is not an object']};
  if (pack.schema !== PACK_SCHEMA) issues.push(`Unknown pack schema ${clamp(pack.schema, 60)}`);
  if (!str(pack.version, 40)) issues.push('version is required');
  if (!isDate(pack.asOf)) issues.push('asOf must be a date');
  if (!isDate(pack.builtAt)) issues.push('builtAt must be a date');
  const sources = Array.isArray(pack.sources) ? pack.sources : [];
  if (!sources.length) issues.push('At least one source is required');
  const ids = new Set();
  for (const s of sources) {
    if (!s || typeof s !== 'object') { issues.push('Source entry is not an object'); continue; }
    if (!str(s.id, 60)) issues.push('Source id is required'); else ids.add(s.id);
    if (!str(s.name, 160)) issues.push(`Source ${s.id}: name is required`);
    if (!(typeof s.url === 'string' && /^https:\/\//.test(s.url))) issues.push(`Source ${s.id}: url must be https`);
    if (!ALLOWED_LICENCES.includes(s.licence)) issues.push(`Source ${s.id}: licence "${clamp(s.licence, 40)}" is missing or not allowed`);
    if (!str(s.attribution, 300)) issues.push(`Source ${s.id}: attribution is required`);
    if (!isDate(s.retrieved)) issues.push(`Source ${s.id}: retrieved date is required`);
    if (!/^[0-9a-f]{64}$/.test(s.sha256 ?? '')) issues.push(`Source ${s.id}: sha256 is required`);
    if (s.redistribution !== 'allowed') issues.push(`Source ${s.id}: redistribution must be "allowed"`);
  }
  const records = pack.records && typeof pack.records === 'object' ? pack.records : {};
  let total = 0;
  for (const kind of KINDS) {
    const list = records[kind] ?? [];
    if (!Array.isArray(list)) { issues.push(`records.${kind} must be an array`); continue; }
    total += list.length;
    if (total > MAX_RECORDS) { issues.push(`Pack exceeds ${MAX_RECORDS} records`); break; }
    list.forEach((r, i) => {
      if (!r || typeof r !== 'object' || !SHAPES[kind](r)) issues.push(`records.${kind}[${i}] is malformed`);
      else if (!ids.has(r.source)) issues.push(`records.${kind}[${i}] cites unknown source "${clamp(r.source, 40)}"`);
    });
  }
  if (issues.length > 50) issues.length = 50;
  return {ok: issues.length === 0, issues};
}

export const packBytes = pack => Buffer.from(JSON.stringify(pack, null, 2) + '\n', 'utf8');
const digestOf = pack => { const rest = {...pack}; delete rest.digest; return sha256(JSON.stringify(rest)); };

// Build a pack. Fails closed: a source without an allowed licence stops the build.
export function buildPack({version, asOf, builtAt, sources, records, synthetic = false, builder = {name: 'incidentsutra', version: '0'}}) {
  const pack = {schema: PACK_SCHEMA, version, asOf, builtAt, synthetic: Boolean(synthetic), builder, sources, records: Object.fromEntries(KINDS.map(k => [k, records?.[k] ?? []]))};
  const v = validatePack({...pack});
  if (!v.ok) throw new Error(`Pack build refused: ${v.issues.slice(0, 5).join('; ')}`);
  for (const s of pack.sources) s.records = KINDS.reduce((n, k) => n + pack.records[k].filter(r => r.source === s.id).length, 0);
  pack.digest = digestOf(pack);
  return pack;
}

export function signPack(bytes, privatePem) { return signDetached(bytes, privatePem); }

// Verify bytes. `trust` is "signed" only when a supplied public key matches the signature.
export function verifyPack(bytes, {signature = '', publicPem = '', requireSignature = false, maxAgeDays = DEFAULT_MAX_AGE_DAYS, now = new Date()} = {}) {
  const out = {ok: false, trust: 'unverified', issues: [], meta: null, stale: false};
  if (!Buffer.isBuffer(bytes) || bytes.length === 0 || bytes.length > MAX_PACK_BYTES) { out.issues.push('Pack size is out of bounds'); return out; }
  let pack;
  try { pack = JSON.parse(bytes.toString('utf8')); } catch { out.issues.push('Pack is not valid JSON'); return out; }
  const v = validatePack(pack);
  out.issues.push(...v.issues);
  if (v.ok && pack.digest !== digestOf(pack)) out.issues.push('Pack digest mismatch');
  if (!out.issues.length) out.trust = 'digest-only';
  if (publicPem && signature) {
    if (verifyDetached(bytes, signature, publicPem)) { if (!out.issues.length) out.trust = 'signed'; }
    else out.issues.push('Signature does not match the supplied public key');
  }
  if (requireSignature && out.trust !== 'signed') out.issues.push('A valid signature from a supplied public key is required');
  if (v.ok) {
    const age = daysBetween(pack.asOf, now.toISOString());
    out.stale = age !== null && age > maxAgeDays;
    out.meta = {version: pack.version, asOf: pack.asOf, builtAt: pack.builtAt, synthetic: Boolean(pack.synthetic), ageDays: age, digest: pack.digest, records: Object.fromEntries(KINDS.map(k => [k, pack.records[k].length])), sources: pack.sources.map(s => ({id: s.id, name: s.name, licence: s.licence, retrieved: s.retrieved, records: s.records}))};
  }
  out.ok = out.issues.length === 0;
  return out;
}

export function thirdPartyNotices(pack) {
  const lines = [`# Third-party notices for Intel pack ${pack.version}`, '', `As of ${pack.asOf}. Generated from the pack manifest. Only facts and short excerpts are stored.`, ''];
  for (const s of pack.sources) lines.push(`## ${s.name}`, `- Source: ${s.url}`, `- Licence: ${s.licence}${s.licenceUrl ? ` (${s.licenceUrl})` : ''}`, `- Attribution: ${s.attribution}`, `- Retrieved: ${s.retrieved}`, `- SHA-256 of retrieved data: ${s.sha256}`, `- Records used: ${s.records ?? 0}`, '');
  if (pack.synthetic) lines.push('> This pack contains synthetic example records. They are labelled and must not be used as real incident history.', '');
  return lines.join('\n');
}

// Store layout: <dir>/current.json, current.json.sig. A pack older than the stored one is refused (rollback guard).
export async function importPack(dir, bytes, opts = {}) {
  const v = verifyPack(bytes, opts);
  if (!v.ok) return {...v, imported: false};
  const target = path.resolve(dir);
  await fs.mkdir(target, {recursive: true, mode: 0o700});
  const current = path.join(target, 'current.json');
  let existing = null;
  try { existing = JSON.parse(await fs.readFile(current, 'utf8')); } catch { existing = null; }
  const incoming = JSON.parse(bytes.toString('utf8'));
  if (existing && !opts.force && Date.parse(incoming.asOf) < Date.parse(existing.asOf)) {
    return {...v, ok: false, imported: false, issues: [...v.issues, `Refusing to replace as-of ${existing.asOf} with older as-of ${incoming.asOf}. Use --force to override.`]};
  }
  await fs.writeFile(current, bytes, {mode: 0o600});
  if (opts.signature) await fs.writeFile(current + '.sig', opts.signature.trim() + '\n', {mode: 0o600}); else await fs.rm(current + '.sig', {force: true});
  return {...v, imported: true, store: target};
}

export async function loadStored(dir, opts = {}) {
  const current = path.join(path.resolve(dir), 'current.json');
  const bytes = await fs.readFile(current);
  let signature = '';
  try { signature = await fs.readFile(current + '.sig', 'utf8'); } catch { signature = ''; }
  const v = verifyPack(bytes, {signature, ...opts});
  return {...v, pack: v.ok ? JSON.parse(bytes.toString('utf8')) : null};
}
