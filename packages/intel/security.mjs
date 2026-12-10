// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Security indicators from data rules (rules/security/*.json), tagged with MITRE ATT&CK ids. Indicators only.
import {readFileSync, readdirSync} from 'node:fs';

const DIR = new URL('../../rules/security/', import.meta.url);
const FAMILY = {auth: 'auth-abuse', web: 'web-attacks', cloud: 'cloud-iam-abuse', exfil: 'data-exfiltration-signs', persistence: 'persistence', evasion: 'defense-evasion'};

export const SECURITY_RULES = readdirSync(DIR).filter(f => f.endsWith('.json')).sort().flatMap(f => {
  const family = FAMILY[f.replace(/\.json$/, '')] ?? 'other';
  return JSON.parse(readFileSync(new URL(f, DIR), 'utf8')).map(r => ({...r, family, re: r.match ? new RegExp(r.match, 'i') : null}));
});

const text = e => `${e.type ?? ''} ${e.message ?? ''} ${Object.values(e.dimensions ?? {}).map(String).join(' ')} ${Object.values(e.attributes ?? {}).map(v => typeof v === 'object' ? '' : String(v)).join(' ')}`.slice(0, 2500);
const field = (e, keys) => { for (const k of keys) { const v = e.dimensions?.[k] ?? e.attributes?.[k]; if (v !== undefined && v !== '') return String(v); } return null; };
const ms = e => Date.parse(e.timestamp);
const USER_KEYS = ['user', 'username', 'userName', 'principal', 'actor'];
const COUNTRY_KEYS = ['country', 'geo_country', 'geoCountry', 'country_code'];

// Largest number of matching events (or distinct values) inside any sliding window.
function windowPeak(list, windowMs, valueOf) {
  const counts = new Map();
  let start = 0, bestSize = 0, bestRange = [0, 0];
  const add = (e, d) => { if (!valueOf) return; const v = valueOf(e); if (!v) return; const n = (counts.get(v) ?? 0) + d; if (n <= 0) counts.delete(v); else counts.set(v, n); };
  for (let i = 0; i < list.length; i++) {
    add(list[i], 1);
    while (ms(list[i]) - ms(list[start]) > windowMs) { add(list[start], -1); start++; }
    const size = valueOf ? counts.size : i - start + 1;
    if (size > bestSize) { bestSize = size; bestRange = [start, i + 1]; }
  }
  return list.slice(bestRange[0], bestRange[1]);
}

function impossibleTravel(rule, events) {
  const byUser = new Map();
  for (const e of events) {
    const user = field(e, USER_KEYS), country = field(e, COUNTRY_KEYS);
    if (!user || !country) continue;
    byUser.set(user, [...(byUser.get(user) ?? []), {e, country}]);
  }
  const hits = [];
  for (const list of byUser.values()) {
    for (let i = 1; i < list.length; i++) if (list[i].country !== list[i - 1].country && ms(list[i].e) - ms(list[i - 1].e) <= rule.windowSec * 1000) hits.push(list[i - 1].e, list[i].e);
  }
  return hits;
}

export function securityIndicators(events) {
  const findings = [];
  for (const rule of SECURITY_RULES) {
    let hits = [], group = null;
    if (rule.kind === 'impossible-travel') hits = impossibleTravel(rule, events);
    else {
      const matched = events.filter(e => rule.re.test(text(e)));
      if (matched.length >= rule.minCount) {
        if (rule.minCount <= 1) hits = matched;
        else {
          const groups = new Map();
          for (const e of matched) { const g = rule.groupBy ? (field(e, rule.groupBy) ?? '(unknown)') : '(all)'; groups.set(g, [...(groups.get(g) ?? []), e]); }
          for (const [g, list] of groups) {
            const peak = windowPeak(list, rule.windowSec * 1000, rule.distinct ? e => field(e, rule.distinct) : null);
            const size = rule.distinct ? new Set(peak.map(e => field(e, rule.distinct)).filter(Boolean)).size : peak.length;
            if (size >= rule.minCount) { hits = peak; group = g; break; }
          }
        }
      }
    }
    if (!hits.length) continue;
    const unique = [...new Map(hits.map(e => [e.id, e])).values()];
    findings.push({ruleId: rule.id, title: rule.title, family: rule.family, attack: rule.attack, count: unique.length, group, evidenceIds: unique.slice(0, 8).map(e => e.id), falsePositives: rule.falsePositives, next: rule.next, label: 'indicator', verdict: 'Indicator only. This tool never confirms a breach.'});
  }
  return findings;
}

// Guidance only. It is not legal or incident-response advice.
export const SECURITY_FORK = Object.freeze({
  question: 'Could this be a security incident?',
  note: 'A breach can look like an outage at first. Indicators below are signs to check, not a verdict.',
  preserve: ['Do not reboot or rebuild affected hosts yet. Memory and running processes may hold evidence.', 'Take disk snapshots or copy logs to a read-only location before changing anything.', 'Write down times, commands and who did what. Use UTC.', 'Tell your security or incident-response contact and, if your policy requires it, legal counsel, before sharing details outside the team.'],
  disclaimer: 'Guidance only. IncidentSutra cannot confirm a breach and does not replace your incident-response plan.'
});
