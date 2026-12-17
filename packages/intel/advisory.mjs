// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Plain-language answers from a local Intel pack. No network.
import {daysBetween} from './util.mjs';

export function snapshotAge(asOf, now = new Date()) {
  const age = daysBetween(asOf, now.toISOString());
  if (age === null) return {ageDays: null, text: 'The snapshot date cannot be read.'};
  if (age < 0) return {ageDays: age, text: 'The snapshot date is in the future.'};
  if (age === 0) return {ageDays: 0, text: 'The snapshot was built today.'};
  if (age === 1) return {ageDays: 1, text: 'The snapshot is 1 day old.'};
  return {ageDays: age, text: `The snapshot is ${age} days old.`};
}

export function answerAdvisory(pack, {id, now = new Date()} = {}) {
  const query = String(id ?? '').trim();
  const kev = (pack?.records?.kev ?? []).find(row => row?.cveId === query) ?? null;
  const advisories = (pack?.records?.advisories ?? []).filter(row => row?.id === query || (row?.aliases ?? []).includes(query));
  const age = snapshotAge(pack?.asOf, now);
  const lines = [];
  if (kev) lines.push(`${kev.cveId} is in the CISA KEV list in this snapshot, added ${kev.dateAdded}.`);
  else if (/^CVE-\d{4}-\d{4,}$/.test(query)) lines.push(`${query} is not in the CISA KEV list in this snapshot.`);
  else lines.push(`${query || 'This id'} is not a CVE id, so the KEV list was not matched by CVE.`);
  if (advisories.length) lines.push(`OSV lists ${advisories.map(row => row.id).join(', ')} for this id.`);
  else lines.push('OSV in this snapshot has no advisory with this id.');
  lines.push(age.text);
  if (pack?.synthetic) lines.push('Some rows in this snapshot are labelled examples.');
  return {text: lines.join(' '), foundKev: Boolean(kev), advisories: advisories.map(row => row.id), ageDays: age.ageDays};
}
