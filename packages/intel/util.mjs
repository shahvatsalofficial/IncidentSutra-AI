// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Small pure helpers shared by the Intel modules. No I/O.
import {createHash} from 'node:crypto';

export const sha256 = data => createHash('sha256').update(data).digest('hex');
export const uniq = list => [...new Set(list)];
export const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z)?$/.test(s) && Number.isFinite(Date.parse(s));

// Version parsing is deliberately strict: up to four numeric parts, optional leading v.
export function parseVersion(text) {
  const m = /^v?(\d{1,6})(?:\.(\d{1,6}))?(?:\.(\d{1,6}))?(?:\.(\d{1,6}))?(?:[-+._]?([0-9A-Za-z.-]{1,24}))?$/.exec(String(text ?? '').trim());
  if (!m) return null;
  return {parts: [m[1], m[2], m[3], m[4]].filter(x => x !== undefined).map(Number), pre: m[5] ?? ''};
}

export function compareVersions(a, b) {
  const x = parseVersion(a), y = parseVersion(b);
  if (!x || !y) return null;
  for (let i = 0; i < 4; i++) {
    const d = (x.parts[i] ?? 0) - (y.parts[i] ?? 0);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return x.pre < y.pre ? -1 : 1;
}

// Whole days between two date strings, using UTC calendar days. The host time zone cannot change the answer.
export function daysBetween(fromIso, toIso) {
  const f = new Date(fromIso), t = new Date(toIso);
  if (!Number.isFinite(f.getTime()) || !Number.isFinite(t.getTime())) return null;
  const day = d => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((day(t) - day(f)) / 86_400_000);
}

export function maskSecret(secret) {
  const s = String(secret);
  if (s.length < 8) return '****';
  return `${s.slice(0, 4)}***${s.slice(-2)}`;
}

export const clamp = (s, n) => String(s ?? '').slice(0, n);
