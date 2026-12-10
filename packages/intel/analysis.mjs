// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// One call that turns events (and optionally a verified pack) into the report's Intel section.
import {detectStack, matchAdvisories, checkEol} from './stack.mjs';
import {cloudEnvironment, multiCloudWarning, auditIndicators, kubernetesFindings, providerOverlap} from './cloud.mjs';
import {securityIndicators, SECURITY_FORK} from './security.mjs';
import {daysBetween} from './util.mjs';

export const INTEL_SCHEMA = 'incidentsutra.intel-section.v1';

export function runIntel(data, {pack = null, meta = null, security = false} = {}) {
  const events = data.events ?? [];
  const start = events[0]?.timestamp, end = events.at(-1)?.timestamp;
  const stack = detectStack(events);
  const env = cloudEnvironment(events);
  const out = {
    schema: INTEL_SCHEMA,
    labels: {observed: 'Observed in your logs', intel: 'Intel (external, dated). Not observed in your logs.'},
    pack: meta ? {version: meta.version, asOf: meta.asOf, synthetic: meta.synthetic, trust: meta.trust, ageDaysAtIncidentEnd: end ? daysBetween(meta.asOf, end) : null, sources: meta.sources.map(s => ({id: s.id, name: s.name, licence: s.licence}))} : null,
    stack: {label: 'observed', ...stack},
    advisories: pack ? matchAdvisories(stack.components, pack).map(a => ({...a, label: 'Intel (possible match)'})) : [],
    endOfLife: pack ? checkEol(stack.components, pack, end) : [],
    cloud: {label: 'observed', environment: env, multiCloud: multiCloudWarning(env, data.quality), audit: auditIndicators(events), kubernetes: kubernetesFindings(events), providerIncidents: pack ? providerOverlap(env, pack, start, end, events) : []},
    security: security ? {fork: SECURITY_FORK, findings: securityIndicators(events)} : null,
    notRun: [pack ? 'live provider status lookups' : 'Intel pack not supplied: advisories, end-of-life and provider incidents were not checked', 'vulnerability reachability analysis', 'confirmation of any breach']
  };
  return out;
}

// Short titles used for hypotheses. Everything is "may" or "possible".
export function intelHypotheses(intel) {
  const list = [];
  const sec = intel.security?.findings ?? [];
  if (sec.length) list.push({kind: 'security-indicator', family: 'security-indicators', diagKey: 'security', title: `Security indicators present (${sec.length}); a security incident cannot be ruled out`, reason: 'Rules matched patterns that can indicate an attack. Each can also have an innocent cause.', evidence: sec.flatMap(f => f.evidenceIds), mustBeTrue: ['At least one indicator reflects hostile activity'], disconfirming: ['Each indicator has an approved, documented explanation'], gaps: ['No host, network or identity-provider confirmation supplied']});
  for (const p of (intel.cloud.providerIncidents ?? []).slice(0, 3)) list.push({kind: 'provider-incident', family: 'provider-incident', diagKey: 'provider', title: `Provider incident "${p.title.slice(0, 80)}" overlaps the window`, reason: 'A provider incident (Intel, dated) overlaps the window and a region or service seen in the logs. Overlap is not proof.', evidence: [], mustBeTrue: ['The affected provider service is on the failing request path'], disconfirming: ['The failing requests do not use the provider service or region'], gaps: ['Provider status was not checked live'], seed: p.id});
  const adv = intel.advisories ?? [];
  if (adv.length) list.push({kind: 'known-advisory', family: 'known-advisory', diagKey: 'advisory', title: `Detected version ranges match ${adv.length} published advisor${adv.length === 1 ? 'y' : 'ies'} (possible)`, reason: 'The detected component versions fall inside an advisory range. Reachability is not known.', evidence: adv.flatMap(a => a.evidenceIds), mustBeTrue: ['The vulnerable code path is reachable and was exercised'], disconfirming: ['The vulnerable feature is disabled or not used'], gaps: ['Reachability not assessed']});
  return list;
}
