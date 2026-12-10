// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Cloud environment extraction, audit-log indicators and provider incident overlap. Pure functions.
import {uniq} from './util.mjs';

const text = e => `${e.type ?? ''} ${e.message ?? ''} ${Object.values(e.dimensions ?? {}).map(String).join(' ')} ${Object.values(e.attributes ?? {}).map(v => typeof v === 'object' ? '' : String(v)).join(' ')}`.slice(0, 2500);
const AWS_REGION = /\b(?:us|eu|ap|sa|ca|me|af|il|mx)-(?:north|south|east|west|central|northeast|southeast|northwest|southwest)-\d\b/g;
const GCP_REGION = /\b(?:us|europe|asia|australia|southamerica|northamerica|me|africa)-(?:central|east|west|north|south|northeast|southeast|southwest)\d\b/g;
const AZURE_REGIONS = ['eastus', 'eastus2', 'westus', 'westus2', 'westus3', 'centralus', 'northcentralus', 'southcentralus', 'westeurope', 'northeurope', 'uksouth', 'ukwest', 'francecentral', 'germanywestcentral', 'switzerlandnorth', 'norwayeast', 'swedencentral', 'southeastasia', 'eastasia', 'japaneast', 'japanwest', 'koreacentral', 'australiaeast', 'centralindia', 'southindia', 'canadacentral', 'brazilsouth', 'uaenorth', 'southafricanorth'];
const AZURE_RE = new RegExp(`\\b(?:${AZURE_REGIONS.join('|')})\\b`, 'g');
const AWS_ACCOUNT = /\barn:aws[a-z-]*:[a-z0-9-]+:[a-z0-9-]*:(\d{12}):/g;
const AZURE_SUB = /\/subscriptions\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/gi;
const GCP_PROJECT = /\bprojects\/([a-z][a-z0-9-]{4,28}[a-z0-9])\b/g;

function all(re, s, group = 0) { re.lastIndex = 0; const out = []; let m; while ((m = re.exec(s)) !== null) { out.push(m[group]); if (out.length > 50) break; } return out; }

// Environment: regions and accounts per provider, with the event ids that show them.
export function cloudEnvironment(events) {
  const seen = {aws: {regions: new Map(), accounts: new Map()}, azure: {regions: new Map(), accounts: new Map()}, gcp: {regions: new Map(), accounts: new Map()}};
  const add = (m, k, id) => { const l = m.get(k) ?? []; if (l.length < 6) l.push(id); m.set(k, l); };
  for (const e of events) {
    const t = text(e);
    for (const r of all(AWS_REGION, t)) add(seen.aws.regions, r, e.id);
    for (const r of all(GCP_REGION, t)) add(seen.gcp.regions, r, e.id);
    for (const r of all(AZURE_RE, t)) add(seen.azure.regions, r, e.id);
    for (const a of all(AWS_ACCOUNT, t, 1)) add(seen.aws.accounts, a, e.id);
    for (const a of all(AZURE_SUB, t, 1)) add(seen.azure.accounts, a.toLowerCase(), e.id);
    for (const a of all(GCP_PROJECT, t, 1)) add(seen.gcp.accounts, a, e.id);
  }
  const out = [];
  for (const [provider, v] of Object.entries(seen)) {
    if (!v.regions.size && !v.accounts.size) continue;
    out.push({provider, regions: [...v.regions].map(([region, evidenceIds]) => ({region, evidenceIds})), accounts: [...v.accounts].map(([account, evidenceIds]) => ({account, evidenceIds}))});
  }
  return out;
}

export function multiCloudWarning(env, quality) {
  if (env.length < 2) return null;
  const mixed = Boolean(quality?.mixedOffsets);
  return {providers: env.map(e => e.provider), message: mixed ? 'Logs from more than one cloud use different UTC offsets. Check each source clock before ordering events across clouds.' : 'Logs mention more than one cloud. Each provider timestamps and delays logs differently; ordering across clouds is approximate.'};
}

// Audit-log indicator rules. Each matches the event name or text; requires adds a second condition.
export const AUDIT_RULES = [
  ['CA-AWS-01', 'aws', 'IAM policy changed', /\b(?:PutUserPolicy|PutRolePolicy|PutGroupPolicy|AttachUserPolicy|AttachRolePolicy|AttachGroupPolicy|CreatePolicyVersion|SetDefaultPolicyVersion)\b/, null, 'T1098'],
  ['CA-AWS-02', 'aws', 'Security group opened', /\b(?:AuthorizeSecurityGroupIngress|AuthorizeSecurityGroupEgress|ModifySecurityGroupRules)\b/, null, 'T1562.007'],
  ['CA-AWS-03', 'aws', 'Access key created', /\bCreateAccessKey\b/, null, 'T1098.001'],
  ['CA-AWS-04', 'aws', 'Audit logging stopped or deleted', /\b(?:StopLogging|DeleteTrail|DeleteFlowLogs|DeleteDetector|DisableSecurityHub)\b/, null, 'T1562.008'],
  ['CA-AWS-05', 'aws', 'Bucket made public', /\b(?:PutBucketAcl|PutBucketPolicy|PutBucketPublicAccessBlock|DeletePublicAccessBlock)\b/, /AllUsers|AuthenticatedUsers|"Principal"\s*:\s*"\*"|\bpublic\b/i, 'T1530'],
  ['CA-AWS-06', 'aws', 'Root account console login', /\bConsoleLogin\b/, /\buserIdentityType\W{0,4}Root\b|\buserIdentity\.type\W{0,4}Root\b|\bRoot\b/, 'T1078.004'],
  ['CA-AWS-07', 'aws', 'Console login without MFA', /\bConsoleLogin\b/, /\bMFAUsed\W{0,4}No\b|\bmfaAuthenticated\W{0,4}false\b/i, 'T1078.004'],
  ['CA-AWS-08', 'aws', 'Instance metadata credentials requested', /169\.254\.169\.254|\biam\/security-credentials\b|\bfd00:ec2::254\b/, null, 'T1552.005'],
  ['CA-AZ-01', 'azure', 'Azure role assignment written', /Microsoft\.Authorization\/roleAssignments\/write/i, null, 'T1098.003'],
  ['CA-AZ-02', 'azure', 'Azure network security rule written', /Microsoft\.Network\/networkSecurityGroups\/securityRules\/write/i, null, 'T1562.007'],
  ['CA-AZ-03', 'azure', 'Azure diagnostic settings deleted', /Microsoft\.Insights\/diagnosticSettings\/delete/i, null, 'T1562.008'],
  ['CA-GCP-01', 'gcp', 'GCP IAM policy set', /\b(?:SetIamPolicy|google\.iam\.v1\.IAMPolicy\.SetIamPolicy)\b/, null, 'T1098'],
  ['CA-GCP-02', 'gcp', 'GCP service account key created', /\bCreateServiceAccountKey\b/, null, 'T1098.001'],
  ['CA-GCP-03', 'gcp', 'GCP logging sink deleted', /\b(?:DeleteSink|logging\.sinks\.delete)\b/, null, 'T1562.008'],
  ['CA-GCP-04', 'gcp', 'GCP firewall rule inserted', /\b(?:compute\.firewalls\.insert|compute\.firewalls\.patch)\b/, null, 'T1562.007']
];

export const K8S_REASONS = [
  ['OOMKilled', 'memory limit reached'], ['CrashLoopBackOff', 'container restarting repeatedly'], ['Evicted', 'node resource pressure'],
  ['FailedScheduling', 'no node has the requested resources'], ['ImagePullBackOff', 'image could not be pulled'], ['NodeNotReady', 'node reported not ready'],
  ['Unhealthy', 'readiness or liveness probe failing']
];

export function auditIndicators(events) {
  const findings = [];
  for (const [id, cloud, title, name, requires, attack] of AUDIT_RULES) {
    const hits = events.filter(e => { const t = text(e); return name.test(t) && (!requires || requires.test(t)); });
    if (hits.length) findings.push({ruleId: id, cloud, title, attack, count: hits.length, evidenceIds: hits.slice(0, 8).map(e => e.id), label: 'indicator', note: 'An audit event matched. This is not proof of misuse; confirm who made the change and why.'});
  }
  // New region usage: a region first seen after earlier events used a different region of the same provider.
  const firstSeen = new Map();
  for (const e of events) {
    const t = text(e);
    for (const [provider, re] of [['aws', AWS_REGION], ['gcp', GCP_REGION], ['azure', AZURE_RE]]) for (const r of all(re, t)) if (!firstSeen.has(`${provider}:${r}`)) firstSeen.set(`${provider}:${r}`, e.id);
  }
  const byProvider = new Map();
  for (const [key, id] of firstSeen) { const p = key.split(':')[0]; byProvider.set(p, [...(byProvider.get(p) ?? []), [key.split(':')[1], id]]); }
  for (const [provider, list] of byProvider) {
    if (list.length >= 2) findings.push({ruleId: 'CA-ALL-01', cloud: provider, title: 'Activity in more than one region', attack: 'T1535', count: list.length, evidenceIds: list.slice(0, 8).map(x => x[1]), regions: list.map(x => x[0]), label: 'indicator', note: 'Several regions appear. A region seen for the first time late in the window may be new usage; confirm it is expected.'});
  }
  return findings;
}

export function kubernetesFindings(events) {
  const out = [];
  for (const [reason, meaning] of K8S_REASONS) {
    const re = new RegExp(`\\b${reason}\\b`);
    const hits = events.filter(e => re.test(text(e)));
    if (hits.length) out.push({reason, meaning, family: 'saturation-or-traffic', count: hits.length, evidenceIds: hits.slice(0, 8).map(e => e.id)});
  }
  return out;
}

// Provider incidents overlapping the window and a region or service seen in the logs. Intel, not proof.
export function providerOverlap(env, pack, windowStart, windowEnd, events = []) {
  const regions = new Set(env.flatMap(e => e.regions.map(r => r.region)));
  const haystack = events.slice(0, 20_000).map(text).join(' ').toLowerCase();
  const s = Date.parse(windowStart), en = Date.parse(windowEnd);
  const out = [];
  for (const inc of pack?.records?.providerIncidents ?? []) {
    const a = Date.parse(inc.start), z = inc.end ? Date.parse(inc.end) : Infinity;
    if (!(a <= en && z >= s)) continue;
    const regionHit = (inc.regions ?? []).filter(r => regions.has(r));
    const serviceHit = inc.service && haystack.includes(String(inc.service).toLowerCase());
    if (!regionHit.length && !serviceHit && (inc.regions ?? []).length) continue;
    if (!regionHit.length && !serviceHit) continue;
    out.push({id: inc.id, provider: inc.provider, service: inc.service ?? null, start: inc.start, end: inc.end ?? null, title: inc.title, url: inc.url, matchedRegions: regionHit, matchedService: Boolean(serviceHit), synthetic: Boolean(inc.synthetic), label: 'Intel (provider said)', source: inc.source});
  }
  return out;
}

export const uniqRegions = env => uniq(env.flatMap(e => e.regions.map(r => r.region)));
