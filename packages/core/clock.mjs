// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Pairwise clock bounds. No pair means unassessed. Bounds are not a correction.

const ms = t => Date.parse(t);
const hostOf = e => e.attributes?.host || e.host || '';
const spanId = e => e.spanId || e.attributes?.spanId || '';
const parentId = e => e.parentSpanId || e.attributes?.parentSpanId || '';

export function assessClock(events) {
  const bySpan = new Map();
  for (const e of events) { const id = spanId(e); if (id) bySpan.set(id, e); }
  const pairs = [];
  for (const e of events) {
    const parent = parentId(e);
    const p = parent && bySpan.get(parent);
    if (!p || p === e) continue;
    const delta = ms(e.timestamp) - ms(p.timestamp);
    if (!Number.isFinite(delta)) continue;
    pairs.push({kind: 'span', child: e.id, parent: p.id, deltaMs: delta, childStartsBeforeParent: delta < 0, hosts: [hostOf(p), hostOf(e)].filter(Boolean)});
  }
  const groups = new Map();
  for (const e of events) {
    const id = e.attributes?.pairId;
    if (id) { if (!groups.has(id)) groups.set(id, []); groups.get(id).push(e); }
  }
  for (const [id, list] of groups) {
    const req = list.find(e => e.attributes?.role === 'request');
    const res = list.find(e => e.attributes?.role === 'response');
    if (!req || !res || hostOf(req) === hostOf(res)) continue;
    const delta = ms(res.timestamp) - ms(req.timestamp);
    if (!Number.isFinite(delta)) continue;
    pairs.push({kind: 'request-response', pairId: id, child: res.id, parent: req.id, deltaMs: delta, childStartsBeforeParent: delta < 0, hosts: [hostOf(req), hostOf(res)]});
  }
  if (!pairs.length) return {assessed: false};
  const suspect = pairs.some(p => p.childStartsBeforeParent);
  const ntp = events.filter(e => e.attributes?.clockSource === 'ntp');
  const trust = suspect ? 'suspect' : (ntp.length >= 2 ? 'high' : 'unknown');
  return {
    assessed: true,
    trust,
    suspect,
    pairs: pairs.length,
    samples: pairs.slice(0, 8),
    note: 'Estimated bounds from observed pairs. Not a clock correction.'
  };
}
