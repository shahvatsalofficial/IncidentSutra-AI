// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {createWriteStream} from 'node:fs';
import {mkdir, readFile, stat, writeFile} from 'node:fs/promises';
import {once} from 'node:events';
import {generateKeyPairSync} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import path from 'node:path';
import {loadEvents, parseTimestampDetailed, redactString} from '../packages/core/ingest.mjs';
import {analyzeIncident, verifyReport} from '../packages/core/analyze.mjs';
import {SECRET_DETECTORS, cardNetwork, ENV_KEY_NAMES} from '../packages/core/redact.mjs';
import {signDetached, verifyDetached} from '../packages/core/signature.mjs';
import {cli, trySymlink, withTmp} from './helpers.mjs';

const gone = (text, needle) => !redactString(text).includes(needle);

test('env-style secret names are masked', () => {
  for (const name of ENV_KEY_NAMES) {
    const text = `${name}=syntheticvalue123456`;
    assert.equal(gone(text, 'syntheticvalue123456'), true, name);
    assert.match(redactString(text), new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
});

test('url userinfo keeps the host when the password contains @', () => {
  const raw = 'postgres://admin:p@ssw0rd!tail@db.example:5432/app';
  const out = redactString(raw);
  assert.equal(out.includes('ssw0rd'), false);
  assert.match(out, /postgres:\/\/\[REDACTED\]@db\.example:5432\/app/);
  assert.match(redactString('redis://:pw@cache:6379/0'), /redis:\/\/\[REDACTED\]@cache:6379\/0/);
  assert.equal(redactString('Server=db;Password=s3cret;Database=app').includes('s3cret'), false);
  assert.equal(redactString('jdbc:postgresql://db/app?password=s3cret&user=a').includes('s3cret'), false);
});

test('quoted and JSON secret values are masked, including phrases', () => {
  assert.equal(gone('{"password":"hunter2-Correct-Horse"}', 'hunter2-Correct-Horse'), true);
  assert.equal(gone('password="my secret phrase"', 'my secret phrase'), true);
  assert.equal(gone("token: 'abc.def-ghi'", 'abc.def-ghi'), true);
  assert.equal(gone('--password "my secret phrase"', 'my secret phrase'), true);
  assert.equal(gone('start -p s3cret-value end', 's3cret-value'), true);
});

test('card detector ignores order ids and still masks a Visa test number', () => {
  const order = 'order 1731268320123 failed';
  assert.equal(redactString(order), order);
  assert.match(redactString('card 4111111111111111 declined'), /\[REDACTED_CARD\] declined/);
  assert.match(redactString('card 4111 1111 1111 1111 declined'), /\[REDACTED_CARD\] declined/);
  for (let i = 0; i < 1000; i++) {
    const n = String(1000000000000 + Math.floor(Math.random() * 8999999999999));
    const text = `order ${n} failed`;
    const out = redactString(text);
    if (out !== text) assert.ok(cardNetwork(n) && n[0] === '4');
    else assert.equal(out, text);
  }
});

test('detector catalog has a positive and a negative sample', () => {
  const pos = {
    aws_access_key: 'AKIA' + 'A'.repeat(16),
    github_token: 'ghp_' + 'a'.repeat(36),
    github_fine_grained: 'github_pat_' + 'a'.repeat(22),
    gitlab_pat: 'glpat-' + 'a'.repeat(20),
    slack_token: 'xoxb-' + 'a'.repeat(12),
    slack_webhook: 'https://hooks.slack.com/services/T' + 'A'.repeat(8) + '/B' + 'B'.repeat(8) + '/' + 'c'.repeat(16),
    stripe_restricted: 'rk_live_' + 'a'.repeat(12),
    stripe_secret: 'sk_live_' + 'a'.repeat(12),
    sendgrid: 'SG.' + 'a'.repeat(16) + '.' + 'b'.repeat(16),
    anthropic: 'sk-ant-' + 'a'.repeat(24),
    openai: 'sk-' + 'b'.repeat(24),
    huggingface: 'hf_' + 'a'.repeat(20),
    google_api: 'AIza' + 'a'.repeat(35),
    npm_token: 'npm_' + 'a'.repeat(36),
    pypi_token: 'pypi-' + 'a'.repeat(16),
    shopify: 'shpat_' + 'a'.repeat(16),
    digitalocean: 'dop_v1_' + 'a'.repeat(16),
    twilio: 'SK' + 'ab'.repeat(16),
    sentry_dsn: 'https://' + 'a'.repeat(16) + '@o1.ingest.sentry.io/1',
    azure_sas: '?sig=' + 'a'.repeat(20),
    razorpay: 'rzp_live_' + 'a'.repeat(12),
    planetscale: 'pscale_tkn_' + 'a'.repeat(16)
  };
  assert.deepEqual(Object.keys(pos).sort(), SECRET_DETECTORS.map(d => d.id).sort());
  for (const [id, sample] of Object.entries(pos)) {
    assert.equal(redactString(sample).includes(sample), false, id);
    const neg = sample.slice(0, 6);
    assert.equal(redactString(`note ${neg} end`).includes(neg), true, id);
  }
});

test('IPv6 and MAC redact, and the opt-out keeps them', () => {
  assert.match(redactString('client 2001:db8::1 connected'), /\[REDACTED_IP\]/);
  assert.match(redactString('mac aa:bb:cc:dd:ee:ff seen'), /\[REDACTED_MAC\]/);
  const raw = 'client 2001:db8::1 mac aa:bb:cc:dd:ee:ff';
  assert.equal(redactString(raw, null, {keepNetworkIds: true}), raw);
});

test('hidden characters are escaped and absent as raw code points', () => {
  const out = redactString('a\u202Eb\u200Bc\u001B[2Jd');
  assert.equal(out.includes('\u202E') || out.includes('\u200B') || out.includes('\u001B'), false);
  assert.match(out, /<U\+202E>/);
  assert.match(out, /<ESC>/);
});

test('keyword entropy masks a high-entropy token and leaves ordinary words', () => {
  const hot = 'Qm9x7K2pL8vN4cR1wY6tH3sD5fG0aZ';
  assert.match(redactString(`secret ${hot}`), /\[REDACTED_ENTROPY\]/);
  assert.equal(redactString(`note ${hot}`).includes('[REDACTED'), false);
});

test('redaction stays linear on a 1 MB input', () => {
  const blob = `${'a'.repeat(1_000_000)} password=syntheticvalue123456`;
  redactString(blob); // warm the fast path so suite load does not dominate the sample
  const samples = [];
  let out = '';
  for (let i = 0; i < 3; i++) {
    const t0 = performance.now();
    out = redactString(blob);
    samples.push(performance.now() - t0);
  }
  samples.sort((a, b) => a - b);
  const took = samples[1];
  // Fast path must stay under a half-second even under a busy suite. Quadratic ReDoS is seconds+.
  assert.ok(took < 500, `took ${took.toFixed(1)}ms (median of 3)`);
  assert.equal(out.includes('syntheticvalue123456'), false);
});

test('opt-in time formats, and the default stays strict', () => {
  assert.throws(() => parseTimestampDetailed('2026-11-10 19:52:00Z'));
  assert.equal(parseTimestampDetailed('2026-11-10 19:52:00Z', {allowSpace: true}).iso, '2026-11-10T19:52:00.000Z');
  assert.match(parseTimestampDetailed('2026-11-10 19:52:00Z', {allowSpace: true}).assumption, /space separator/);
  assert.throws(() => parseTimestampDetailed('2026-11-10T19:52:00'));
  const assumed = parseTimestampDetailed('2026-11-10T19:52:00', {assumeOffset: '+05:30'});
  assert.equal(assumed.iso, '2026-11-10T14:22:00.000Z');
  assert.match(assumed.assumption, /assumed/);
  assert.equal(parseTimestampDetailed('1762804320', {formats: ['epoch-s']}).iso, new Date(1762804320 * 1000).toISOString());
  assert.equal(parseTimestampDetailed('10/Nov/2026:19:52:00 +0530', {formats: ['apache']}).iso, '2026-11-10T14:22:00.000Z');
  const sys = parseTimestampDetailed('Nov 10 19:52:00', {formats: ['syslog'], assumeYear: 2026});
  assert.equal(sys.iso, '2026-11-10T19:52:00.000Z');
  assert.match(sys.assumption, /assumed/);
});

test('OTLP metrics, spans, gzip, TSV and nginx lines load', () => withTmp(async t => {
  const otlp = {
    resourceMetrics: [{resource: {attributes: [{key: 'service.name', value: {stringValue: 'pay'}}]}, scopeMetrics: [{metrics: [{name: 'latency', gauge: {dataPoints: [{timeUnixNano: '1794354000000000000', asDouble: 1.5, attributes: [{key: 'k', value: {arrayValue: {values: [{stringValue: 'a'}, {stringValue: 'b'}]}}}]}]}}]}]}],
    resourceSpans: [{resource: {attributes: [{key: 'service.name', value: {stringValue: 'pay'}}]}, scopeSpans: [{spans: [{name: 'charge', startTimeUnixNano: '1794354000000000001', traceId: 'abc', spanId: 'def', parentSpanId: 'ghi', status: {code: 2}, events: [{name: 'retry', timeUnixNano: '1794354000000000002'}]}]}]}]
  };
  await writeFile(path.join(t, 'otlp.json'), JSON.stringify(otlp));
  await writeFile(path.join(t, 'rows.csv'), 'message\ttype\ttimestamp\nhello\terror\t2026-11-10T20:00:00Z\n');
  await writeFile(path.join(t, 'access.log'), '10.1.2.3 - - [10/Nov/2026:19:52:00 +0000] "GET /health HTTP/1.1" 500 12\n');
  await writeFile(path.join(t, 'app.json.gz'), gzipSync(Buffer.from(JSON.stringify([{timestamp: '2026-11-10T21:00:00Z', type: 'alert', message: 'from-gzip'}]))));
  const d = await loadEvents(t);
  assert.ok(d.events.some(e => e.type === 'metric' && e.metricValue === 1.5 && e.service === 'pay'));
  assert.ok(d.events.some(e => e.type === 'span' && e.message === 'charge' && e.attributes.parentSpanId === 'ghi'));
  assert.ok(d.events.some(e => e.type === 'span-event'));
  assert.ok(d.events.some(e => e.message === 'hello'));
  assert.ok(d.events.some(e => e.service === 'nginx' && e.type === 'error'));
  assert.ok(d.events.some(e => e.message === 'from-gzip'));
  assert.equal(d.events.some(e => JSON.stringify(e).includes('10.1.2.3')), false);
}));

test('unknown JSON says what it saw', () => withTmp(async t => {
  await writeFile(path.join(t, 'shape.json'), JSON.stringify({foo: 1, bar: 2}));
  await writeFile(path.join(t, 'ok.json'), JSON.stringify([{timestamp: '2026-11-10T20:00:00Z', type: 'alert'}]));
  const d = await loadEvents(t);
  assert.match(d.ingestionErrors[0].error, /saw keys: foo, bar/);
}));

test('one million JSONL lines keep a fixed window', {timeout: 240000}, () => withTmp(async t => {
  const file = path.join(t, 'million.jsonl');
  const ws = createWriteStream(file);
  const head = '{"timestamp":"2026-11-10T20:00:00Z","type":"log","service":"s","message":"';
  for (let i = 0; i < 1_000_000; i++) if (!ws.write(head + i + '"}\n')) await once(ws, 'drain');
  ws.end();
  await once(ws, 'finish');
  const before = process.memoryUsage().heapUsed;
  const d = await loadEvents(file, {maxEvents: 100, maxBytes: 200_000_000});
  const grew = process.memoryUsage().heapUsed - before;
  assert.equal(d.events.length, 100);
  assert.equal(d.dropped.events, 999_900);
  assert.equal(d.partial, true);
  assert.ok(grew < 256 * 1024 * 1024, `heap grew ${grew}`);
}));

test('forged digest is intact-but-unsigned and fails when a signature is required', () => withTmp(async t => {
  const run = cli('analyze', '--input', 'fixtures/example-incident', '--out', t);
  assert.equal(run.status, 0, run.stderr);
  const reportPath = path.join(t, 'incident-report.json');
  const html = await readFile(path.join(t, 'incident-report.html'), 'utf8');
  assert.match(html, /UNSIGNED/);
  const plain = cli('verify', '--report', reportPath);
  assert.equal(plain.status, 0, plain.stdout);
  assert.match(plain.stdout, /intact-but-unsigned/);
  const required = cli('verify', '--report', reportPath, '--require-signature');
  assert.equal(required.status, 2);
  const {privateKey, publicKey} = generateKeyPairSync('ed25519');
  const priv = privateKey.export({type: 'pkcs8', format: 'pem'});
  const pub = publicKey.export({type: 'spki', format: 'pem'});
  await writeFile(path.join(t, 'priv.pem'), priv);
  await writeFile(path.join(t, 'pub.pem'), pub);
  const signed = cli('sign', '--report', reportPath, '--key', path.join(t, 'priv.pem'));
  assert.equal(signed.status, 0, signed.stderr);
  const ok = cli('verify', '--report', reportPath, '--key', path.join(t, 'pub.pem'), '--require-signature');
  assert.equal(ok.status, 0, ok.stdout);
  assert.match(ok.stdout, /"integrity": "signed"/);
  const bytes = await readFile(reportPath);
  const report = JSON.parse(bytes.toString('utf8'));
  report.summary.count += 1;
  delete report.reportId;
  const {createHash} = await import('node:crypto');
  const body = JSON.stringify(report);
  report.reportId = 'inc_' + createHash('sha256').update(body).digest('hex').slice(0, 20);
  const forged = path.join(t, 'forged.json');
  await writeFile(forged, JSON.stringify(report));
  assert.equal(verifyReport(report).integrity, 'intact-but-unsigned');
  const fail = cli('verify', '--report', forged, '--key', path.join(t, 'pub.pem'), '--signature', reportPath + '.sig', '--require-signature');
  assert.equal(fail.status, 2);
  assert.equal(verifyDetached(bytes, await readFile(reportPath + '.sig', 'utf8'), pub), true);
}));

test('output refuses a non-empty directory unless --force, and POSIX modes are private', () => withTmp(async t => {
  const out = path.join(t, 'out');
  await mkdir(out);
  await writeFile(path.join(out, 'keep.txt'), 'x');
  const denied = cli('analyze', '--input', 'fixtures/example-incident', '--out', out);
  assert.equal(denied.status, 1);
  assert.match(denied.stderr, /not empty/);
  const forced = cli('analyze', '--input', 'fixtures/example-incident', '--out', out, '--force');
  assert.equal(forced.status, 0, forced.stderr);
  if (process.platform !== 'win32') {
    const fileMode = (await stat(path.join(out, 'incident-report.json'))).mode & 0o777;
    const dirMode = (await stat(out)).mode & 0o777;
    assert.equal(fileMode, 0o600);
    assert.equal(dirMode, 0o700);
  }
  const link = path.join(t, 'link-out');
  if (await trySymlink(out, link)) {
    const refused = cli('analyze', '--input', 'fixtures/example-incident', '--out', link, '--force');
    assert.equal(refused.status, 1);
    assert.match(refused.stderr, /symlink/i);
  }
}));

test('assume-offset is recorded under unknowns', () => withTmp(async t => {
  await writeFile(path.join(t, 'e.json'), JSON.stringify([{timestamp: '2026-11-10T19:52:00', type: 'alert'}]));
  const d = await loadEvents(t, {time: {formats: ['rfc3339'], assumeOffset: '+05:30'}});
  const report = analyzeIncident(d);
  assert.ok(report.gaps.some(g => g.kind === 'time_assumption'));
}));

test('truncated input is an evidence gap and the process can still finish', () => withTmp(async t => {
  const rows = Array.from({length: 3}, (_, i) => ({timestamp: '2026-11-10T20:00:00Z', type: 'alert', service: 's', message: `m${i}`}));
  await writeFile(path.join(t, 'e.json'), JSON.stringify(rows));
  const d = await loadEvents(t, {maxEvents: 2});
  const report = analyzeIncident(d);
  assert.ok(report.gaps.some(g => g.kind === 'truncated_input'));
  assert.equal(verifyReport(report).ok, true);
}));
