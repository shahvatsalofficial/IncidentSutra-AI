// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Opt-in read-only HTTP. Dry-run is the default. Credentials stay in the environment.
import http from 'node:http';
import https from 'node:https';
import {lookup as dnsLookup} from 'node:dns/promises';
import {buildQuery} from './queries.mjs';

export function isLoopback(address) {
  const a = String(address).toLowerCase().replace(/^\[|\]$/g, '');
  return a === '::1' || a === '0:0:0:0:0:0:0:1' || /^127\./.test(a);
}

export function isPrivateAddress(address) {
  const a = String(address).toLowerCase().replace(/^\[|\]$/g, '');
  if (isLoopback(a) || a === '0.0.0.0' || a.startsWith('0.')) return true;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(a);
  if (mapped) return isPrivateAddress(mapped[1]);
  if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(a)) return true; // hex-form mapped address: refuse
  if (a === '::' || a.startsWith('64:ff9b:')) return true;
  const cg = /^100\.(\d+)\./.exec(a);
  if (cg && Number(cg[1]) >= 64 && Number(cg[1]) <= 127) return true; // CGNAT 100.64.0.0/10
  if (a.startsWith('192.0.0.') || a.startsWith('198.18.') || a.startsWith('198.19.')) return true;
  if (/^2[24]\d\.|^2[5]\d\./.test(a)) return true; // multicast and reserved 224.0.0.0+
  if (a.startsWith('10.') || a.startsWith('192.168.') || a.startsWith('169.254.')) return true;
  const m = /^172\.(\d+)\./.exec(a);
  if (m && Number(m[1]) >= 16 && Number(m[1]) <= 31) return true;
  if (a === '::1' || a.startsWith('fe80:') || a.startsWith('fc') || a.startsWith('fd')) return true;
  return false;
}

export async function assertPublicUrl(raw, {allowLoopback = false, lookupFn = dnsLookup} = {}) {
  const u = new URL(raw);
  if (u.username || u.password) throw new Error('credentials in URL denied');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (host === '169.254.169.254' || host.endsWith('.metadata.google.internal') || host === 'metadata.google.internal') throw new Error('metadata address denied');
  if (u.protocol !== 'https:' && !(allowLoopback && u.protocol === 'http:' && (host === '127.0.0.1' || host === 'localhost'))) throw new Error('TLS required');
  const addrs = await lookupFn(host, {all: true, verbatim: true});
  if (!addrs.length) throw new Error('DNS returned no address');
  for (const a of addrs) {
    if (isPrivateAddress(a.address) && !(allowLoopback && isLoopback(a.address))) throw new Error('private address denied');
  }
  return addrs.map(a => a.address);
}

function requestOnce(url, headers, {timeoutMs, maxBytes, pinned}) {
  const u = new URL(url);
  const lib = u.protocol === 'https:' ? https : http;
  // Connect only to an address that already passed the check. A second DNS answer cannot swap it (rebinding).
  const lookup = (_host, opts, cb) => {
    const address = pinned[0];
    const family = address.includes(':') ? 6 : 4;
    if (opts && opts.all) cb(null, [{address, family}]); else cb(null, address, family);
  };
  return new Promise((resolve, reject) => {
    const deadline = setTimeout(() => { req.destroy(); reject(new Error('query exceeded the time budget')); }, timeoutMs);
    const done = fn => v => { clearTimeout(deadline); fn(v); };
    const ok = done(resolve), fail = done(reject);
    const req = lib.request(url, {method: 'GET', headers, timeout: timeoutMs, rejectUnauthorized: true, lookup}, res => {
      if (res.statusCode >= 300 && res.statusCode < 400) { res.resume(); fail(new Error('redirects are not followed')); return; }
      const chunks = []; let size = 0;
      res.on('data', c => { size += c.length; if (size > maxBytes) { req.destroy(); fail(new Error('response exceeded the size budget')); return; } chunks.push(c); });
      res.on('end', () => ok({status: res.statusCode, bytes: size, body: Buffer.concat(chunks).toString('utf8')}));
    });
    req.on('timeout', () => { req.destroy(); fail(new Error('query exceeded the time budget')); });
    req.on('error', fail);
    req.end();
  });
}

// Pull-only GET for Intel packs and leak-watch ranges. Same SSRF checks and pinning as the connectors.
// The host must be on the caller's fixed allowlist. No request body, no cookies, no credentials.
export async function fetchAllowed(raw, {allowHosts, allowLoopback = false, lookupFn, timeoutMs = 10_000, maxBytes = 64 * 1024 * 1024} = {}) {
  if (!Array.isArray(allowHosts) || !allowHosts.length) throw new Error('A host allowlist is required');
  const u = new URL(raw);
  if (!allowHosts.includes(u.hostname)) throw new Error(`Host ${u.hostname} is not on the allowlist`);
  const pinned = await assertPublicUrl(raw, {allowLoopback, lookupFn});
  const res = await requestOnce(raw, {Accept: 'application/json, text/plain', 'User-Agent': 'incidentsutra-intel'}, {timeoutMs, maxBytes, pinned});
  if (res.status !== 200) throw new Error(`Unexpected HTTP status ${res.status}`);
  return res;
}

export async function runConnector(kind, opts, {dryRun = true, allowLoopback = false, lookupFn, env = process.env} = {}) {
  const query = buildQuery(kind, opts);
  const recorded = {kind: query.kind, url: query.url, query: query.query, credentialEnv: query.credentialEnv, executed: false};
  if (dryRun) return {dryRun: true, ...recorded};
  const pinned = await assertPublicUrl(query.url, {allowLoopback, lookupFn});
  const token = env[query.credentialEnv];
  if (!token) throw new Error(`Set ${query.credentialEnv} in the environment. It is not read from a file.`);
  const headers = {Authorization: `Bearer ${token}`, Accept: 'application/json'};
  const res = await requestOnce(query.url, headers, {timeoutMs: opts.timeoutMs ?? 5000, maxBytes: opts.maxBytes ?? 1_000_000, pinned});
  return {dryRun: false, ...recorded, executed: true, status: res.status, bytes: res.bytes};
}
