// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Stack fingerprints from log text, advisory range tests and end-of-life checks. Pure functions.
import {FINGERPRINTS} from './fingerprint-rules.mjs';
import {parseVersion, compareVersions, daysBetween, uniq} from './util.mjs';

export const MAX_SCAN_EVENTS = 100_000;
const textOf = e => `${e.type ?? ''} ${e.message ?? ''} ${Object.values(e.dimensions ?? {}).map(String).join(' ')}`.slice(0, 2000);

// Returns [{product, name, category, version, confidence, evidenceIds, count}]. confidence: exact (banner with version) or pattern (error signature).
export function detectStack(events, {maxEvents = MAX_SCAN_EVENTS} = {}) {
  const found = new Map();
  const scanned = Math.min(events.length, maxEvents);
  for (let i = 0; i < scanned; i++) {
    const e = events[i], text = textOf(e);
    if (text.length < 6) continue;
    for (const [product, name, category, banner, signature] of FINGERPRINTS) {
      let version = null, confidence = null;
      if (banner) {
        const m = banner.exec(text);
        if (m && m[1] && parseVersion(m[1])) { version = m[1]; confidence = 'exact'; }
      }
      if (!confidence && signature && signature.test(text)) confidence = 'pattern';
      if (!confidence) continue;
      const key = `${product}@${version ?? ''}`;
      const hit = found.get(key) ?? {product, name, category, version, confidence, evidenceIds: [], count: 0};
      hit.count++;
      if (hit.evidenceIds.length < 10) hit.evidenceIds.push(e.id);
      found.set(key, hit);
    }
  }
  // A versioned detection of a product makes the unversioned one redundant.
  const all = [...found.values()];
  const versioned = new Set(all.filter(x => x.version).map(x => x.product));
  return {scanned, truncated: events.length > scanned, components: all.filter(x => x.version || !versioned.has(x.product)).sort((a, b) => a.product.localeCompare(b.product) || String(a.version).localeCompare(String(b.version)))};
}

// OSV-style events: [{introduced}, {fixed}] ... Returns {affected, test}. test shows the exact comparison made.
export function inRange(version, events) {
  const ordered = [...events].sort((a, b) => compareVersions(a.introduced ?? a.fixed ?? a.last_affected, b.introduced ?? b.fixed ?? b.last_affected) ?? 0);
  let affected = false;
  const parts = [];
  for (const ev of ordered) {
    if (ev.introduced !== undefined) { const c = compareVersions(version, ev.introduced); if (c !== null && c >= 0) affected = true; parts.push(`>= ${ev.introduced}`); }
    else if (ev.fixed !== undefined) { const c = compareVersions(version, ev.fixed); if (c !== null && c >= 0) affected = false; parts.push(`< ${ev.fixed}`); }
    else if (ev.last_affected !== undefined) { const c = compareVersions(version, ev.last_affected); if (c !== null && c > 0) affected = false; parts.push(`<= ${ev.last_affected}`); }
  }
  return {affected, test: `${version} tested against ${parts.join(' and ') || 'no bounds'} -> ${affected ? 'inside' : 'outside'} the affected range`};
}

// Possible matches only. A version-range hit is never proof that the code path is reachable.
export function matchAdvisories(components, pack) {
  const kev = new Map((pack?.records?.kev ?? []).map(k => [k.cveId, k]));
  const out = [];
  for (const c of components) {
    if (!c.version) continue;
    for (const adv of pack?.records?.advisories ?? []) {
      for (const aff of adv.affected) {
        if (aff.product !== c.product) continue;
        const r = inRange(c.version, aff.events);
        if (!r.affected) continue;
        const cves = [adv.id, ...(adv.aliases ?? [])].filter(x => /^CVE-/.test(x));
        const exploited = cves.map(id => kev.get(id)).find(Boolean);
        out.push({advisory: adv.id, aliases: adv.aliases ?? [], summary: adv.summary ?? '', product: c.product, version: c.version, rangeTest: r.test, label: 'possible', exploitedInTheWild: exploited ? {cveId: exploited.cveId, dateAdded: exploited.dateAdded, source: exploited.source} : null, evidenceIds: c.evidenceIds, source: adv.source, refs: adv.refs ?? []});
      }
    }
  }
  return out;
}

const dateOnly = v => (typeof v === 'string' ? v.slice(0, 10) : v);

// Support status relative to refDate (the incident end by default). Wording is "no longer receives fixes", never "vulnerable".
export function checkEol(components, pack, refDate) {
  const eolRecords = pack?.records?.eol ?? [];
  const out = [];
  for (const c of components) {
    if (!c.version) continue;
    const cycles = eolRecords.filter(r => r.product === c.product);
    if (!cycles.length) continue;
    const match = cycles.filter(r => c.version === r.cycle || c.version.startsWith(r.cycle + '.')).sort((a, b) => b.cycle.length - a.cycle.length)[0];
    if (!match) continue;
    let status = 'supported', daysSinceEol = null, daysUntilEol = null;
    if (match.eol === false) status = 'supported';
    else {
      const d = daysBetween(dateOnly(match.eol), dateOnly(refDate));
      if (d === null) status = 'unknown';
      else if (d >= 0) { status = 'unsupported'; daysSinceEol = d; } else daysUntilEol = -d;
    }
    const supported = cycles.filter(r => r.eol === false || daysBetween(dateOnly(refDate), dateOnly(r.eol)) > 0).sort((a, b) => compareVersions(b.cycle, a.cycle) ?? 0)[0];
    out.push({product: c.product, name: c.name, version: c.version, cycle: match.cycle, status, eolDate: match.eol === false ? null : dateOnly(match.eol), daysSinceEol, daysUntilEol, upgradeTarget: supported ? {cycle: supported.cycle, latest: supported.latest ?? null} : null, referenceDate: dateOnly(refDate), evidenceIds: c.evidenceIds, source: match.source,
      note: status === 'unsupported' ? 'This release no longer receives fixes from its maintainer. This does not say a vulnerability exists.' : status === 'supported' ? 'Still supported at the reference date.' : 'Support status could not be computed.'});
  }
  return out;
}

export const productsKnown = () => uniq(FINGERPRINTS.map(f => f[0]));
