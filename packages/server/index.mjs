// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import http from 'node:http';
import {createHash, timingSafeEqual} from 'node:crypto';
import {openApiSpec} from './openapi.mjs';

function secureEqual(a, b) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
const HOST_OK = /^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i;

export function formatAccess(method, route, status) { return `${method} ${route} ${status}`; }

// Loopback-only, bearer-token, GET-only report reader. Not an Internet-facing service.
export function startServer({report, port = 0, token, rateLimit = 100, maxBytes = 1_000_000, accessLog = false, log = () => {}}) {
  if (!token || token.length < 24) throw new Error('A strong local server token is required');
  const spec = openApiSpec();
  const hits = [];
  const limited = () => {
    const now = Date.now();
    while (hits.length && now - hits[0] > 1000) hits.shift();
    if (hits.length >= rateLimit) return true;
    hits.push(now);
    return false;
  };
  const routes = {
    '/health': () => ({ok: true, mode: 'localhost-read-only'}),
    '/v1/report': () => report,
    '/v1/summary': () => ({reportId: report.reportId, summary: report.summary, decision: report.decision}),
    '/v1/timeline': () => report.timeline,
    '/v1/events': (url) => {
      const u = new URL(url, 'http://127.0.0.1');
      const events = report.events ?? [];
      const limit = Number(u.searchParams.get('limit') || 0);
      if (!limit) return events;
      const offset = Number(u.searchParams.get('offset') || 0);
      const size = Math.min(Math.max(limit, 0), 100);
      return {total: events.length, offset, events: events.slice(offset, offset + size)};
    },
    '/v1/hypotheses': () => report.hypotheses,
    '/v1/gaps': () => report.gaps,
    '/openapi.json': () => spec
  };
  const server = http.createServer((req, res) => {
    const finish = (status, body, extra = {}) => {
      if (accessLog) log(formatAccess(req.method ?? 'GET', (req.url ?? '/').split('?')[0], status));
      res.writeHead(status, extra);
      res.end(body);
    };
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    if ((req.url ?? '').length > 2048) return finish(414, 'URI too long');
    if (req.method !== 'GET') return finish(405, 'Method not allowed', {Allow: 'GET'});
    if (!HOST_OK.test(String(req.headers.host ?? ''))) return finish(403, 'Forbidden host');
    if (limited()) return finish(429, 'Too many requests');
    if (!secureEqual(String(req.headers.authorization ?? ''), `Bearer ${token}`)) return finish(401, 'Unauthorized', {'WWW-Authenticate': 'Bearer'});
    const key = (req.url ?? '').split('?')[0].replace(/\/+$/, '') || '/';
    const route = Object.hasOwn(routes, key) ? routes[key] : null;
    if (!route) return finish(404, 'Not found');
    const body = JSON.stringify(route(req.url));
    if (Buffer.byteLength(body) > maxBytes) return finish(413, 'Response exceeds the size budget');
    const etag = '"' + createHash('sha256').update(body).digest('hex') + '"';
    if (req.headers['if-none-match'] === etag) return finish(304, '', {ETag: etag});
    finish(200, body, {'Content-Type': 'application/json; charset=utf-8', ETag: etag});
  });
  server.requestTimeout = 10_000;
  server.headersTimeout = 10_000;
  server.maxHeadersCount = 50;
  return new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', () => resolve(server)); });
}
