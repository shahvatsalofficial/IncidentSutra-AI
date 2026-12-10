// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Source adapters for the pack builder. Only facts and short excerpts are kept; vendor text is never copied whole.
import {sha256, clamp} from './util.mjs';
import {MAX_EXCERPT} from './pack.mjs';

const day = s => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null);

// OSV package names we can map to a fingerprinted product. Anything else is kept with its own name.
export const OSV_PRODUCTS = {
  'org.apache.logging.log4j:log4j-core': 'log4j', 'org.apache.logging.log4j:log4j-api': 'log4j', express: 'express', next: 'nextjs', django: 'django', flask: 'flask',
  fastapi: 'fastapi', laravel: 'laravel', 'laravel/framework': 'laravel', 'org.springframework:spring-core': 'spring-framework', 'org.springframework.boot:spring-boot': 'spring-framework', rails: 'rails', openssl: 'openssl'
};

function fromKev(json, source) {
  const list = Array.isArray(json?.vulnerabilities) ? json.vulnerabilities : [];
  return {kev: list.filter(v => /^CVE-\d{4}-\d{4,}$/.test(v.cveID)).map(v => ({cveId: v.cveID, vendor: clamp(v.vendorProject, 120), product: clamp(v.product, 120), name: clamp(v.vulnerabilityName, 300), dateAdded: day(v.dateAdded), ransomware: v.knownRansomwareCampaignUse === 'Known' ? true : (v.knownRansomwareCampaignUse === 'Unknown' ? null : false), source})).filter(v => v.dateAdded)};
}

function fromEol(json, source, opts) {
  const list = Array.isArray(json) ? json : [];
  // eol: true means "ended, date unknown". Treating it as supported would be wrong, so those cycles are left out.
  return {eol: list.filter(c => c && c.cycle !== undefined && (c.eol === false || day(String(c.eol)))).map(c => ({product: opts.product, cycle: String(c.cycle), eol: c.eol === false ? false : day(String(c.eol)), releaseDate: day(c.releaseDate) ?? undefined, latest: c.latest ? clamp(c.latest, 40) : undefined, lts: Boolean(c.lts), source}))};
}

function fromOsv(json, source) {
  if (!json || typeof json.id !== 'string') return {advisories: []};
  const affected = [];
  for (const a of json.affected ?? []) {
    const name = a.package?.name;
    const product = OSV_PRODUCTS[name] ?? (typeof name === 'string' ? name.slice(0, 80) : null);
    if (!product) continue;
    const events = (a.ranges ?? []).filter(r => r.type === 'SEMVER' || r.type === 'ECOSYSTEM').flatMap(r => r.events ?? []).filter(e => e.introduced !== undefined || e.fixed !== undefined || e.last_affected !== undefined).map(e => (e.introduced !== undefined ? {introduced: String(e.introduced)} : e.fixed !== undefined ? {fixed: String(e.fixed)} : {last_affected: String(e.last_affected)}));
    if (events.length) affected.push({product, ecosystem: a.package?.ecosystem ?? null, package: name, events});
  }
  if (!affected.length) return {advisories: []};
  return {advisories: [{id: json.id, aliases: (json.aliases ?? []).slice(0, 30), summary: clamp(json.summary ?? '', MAX_EXCERPT), published: day(json.published) ?? undefined, affected, refs: (json.references ?? []).map(r => r.url).filter(u => typeof u === 'string' && /^https:\/\//.test(u)).slice(0, 10), source}]};
}

function fromStatuspage(json, source, opts) {
  const list = Array.isArray(json?.incidents) ? json.incidents : [];
  return {providerIncidents: list.map(i => ({id: `${opts.provider}:${i.id}`, provider: opts.provider, service: opts.service, regions: opts.regions ?? [], start: day(i.created_at) ? i.created_at : null, end: i.resolved_at ?? null, title: clamp(i.name, 300), url: i.shortlink ?? opts.url, synthetic: Boolean(opts.synthetic), source})).filter(i => i.start && /^https:\/\//.test(i.url ?? ''))};
}

const fromEolBundle = (json, source) => ({eol: Object.entries(json && typeof json === 'object' && !Array.isArray(json) ? json : {}).flatMap(([product, cycles]) => fromEol(cycles, source, {product}).eol)});
const fromOsvBundle = (json, source) => ({advisories: (Array.isArray(json) ? json : []).flatMap(v => fromOsv(v, source).advisories)});

const ADAPTERS = {'cisa-kev': fromKev, endoflife: fromEol, 'eol-bundle': fromEolBundle, osv: fromOsv, 'osv-bundle': fromOsvBundle, statuspage: fromStatuspage, native: json => json};

// Returns {source, records}. The source entry records the SHA-256 of the exact bytes read.
export function ingestSource(descriptor, bytes) {
  const adapter = ADAPTERS[descriptor.format];
  if (!adapter) throw new Error(`Unknown source format "${clamp(descriptor.format, 30)}"`);
  let json;
  try { json = JSON.parse(Buffer.from(bytes).toString('utf8')); } catch { throw new Error(`Source ${clamp(descriptor.id, 40)} is not valid JSON`); }
  const source = {id: descriptor.id, name: descriptor.name, url: descriptor.url, licence: descriptor.licence, licenceUrl: descriptor.licenceUrl, attribution: descriptor.attribution, retrieved: descriptor.retrieved, sha256: sha256(bytes), redistribution: descriptor.redistribution ?? 'allowed'};
  return {source, records: adapter(json, descriptor.id, descriptor)};
}

export function mergeRecords(parts) {
  const out = {kev: [], advisories: [], eol: [], providerIncidents: []};
  for (const p of parts) for (const k of Object.keys(out)) out[k].push(...(p[k] ?? []));
  return out;
}
