// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {Worker} from 'node:worker_threads';
import {redactString, parseTimestamp} from '../packages/core/ingest.mjs';
import {loadEvents} from '../packages/core/ingest.mjs';
import {analyzeIncident, toHTML, toMarkdown} from '../packages/core/analyze.mjs';
import {sha256} from '../packages/core/ingest.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6D2B79F5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('random keyword secrets do not survive redaction', () => {
  const rand = mulberry32(20261216);
  const hex = 'abcdef0123456789';
  for (let i = 0; i < 40; i++) {
    let token = '';
    for (let n = 0; n < 16; n++) token += hex[Math.floor(rand() * hex.length)];
    const raw = `token=${token}`;
    const out = redactString(raw);
    assert.equal(out.includes(token), false, raw);
  }
});

test('RFC3339 timestamps with an explicit offset parse to the same instant twice', () => {
  const samples = ['2026-12-16T01:02:03Z', '2026-12-16T01:02:03.123Z', '2026-12-16T06:32:03+05:30'];
  for (const sample of samples) {
    const a = parseTimestamp(sample);
    const b = parseTimestamp(sample);
    assert.equal(a, b);
    assert.match(a, /Z$/);
  }
});

function dangerousQuantifier(body) {
  let out = '';
  for (let i = 0; i < body.length; i++) {
    const c = body[i];
    if (c === '\\') {
      i += 1;
      continue;
    }
    if (c === '[') {
      i += 1;
      if (body[i] === '^') i += 1;
      if (body[i] === ']') i += 1;
      while (i < body.length && body[i] !== ']') {
        if (body[i] === '\\') i += 1;
        i += 1;
      }
      continue;
    }
    out += c;
  }
  return /[*+?]/.test(out) || /\{\d*,\}/.test(out) || /\{\d+,\d+\}/.test(out);
}

function regexLiterals(source) {
  const found = [];
  const re = /(?<![\w$])\/((?:\\\/|[^/\n])+)\/([gimsuy]*)/g;
  for (const match of source.matchAll(re)) {
    if (match[1].length > 300 || !dangerousQuantifier(match[1])) continue;
    found.push([match[1], match[2]]);
  }
  return found;
}

test('package regexes finish on a long input', async () => {
  const files = [];
  const walk = dir => {
    for (const name of readdirSync(dir)) {
      const abs = path.join(dir, name);
      if (name === 'node_modules') continue;
      if (name.endsWith('.mjs')) files.push(abs);
      else try { if (readdirSync(abs)) walk(abs); } catch { /* file */ }
    }
  };
  walk(path.join(root, 'packages'));
  const input = `${'a'.repeat(2000)}\n${'a?'.repeat(200)}`;
  const worker = new Worker(new URL('./redos-worker.mjs', import.meta.url));
  let nextId = 0;
  const check = (source, flags) => new Promise(resolve => {
    const id = ++nextId;
    const timer = setTimeout(() => {
      worker.off('message', onMsg);
      resolve(false);
    }, 8000);
    const onMsg = msg => {
      if (!msg || msg.id !== id) return;
      clearTimeout(timer);
      worker.off('message', onMsg);
      resolve(msg.ok !== false);
    };
    worker.on('message', onMsg);
    worker.postMessage({id, source, flags, input});
  });
  let checked = 0;
  try {
    for (const file of files) {
      for (const [source, flags] of regexLiterals(readFileSync(file, 'utf8'))) {
        const ok = await check(source, flags);
        assert.equal(ok, true, `${path.relative(root, file)} /${source}/`);
        checked++;
      }
    }
  } finally {
    await worker.terminate();
  }
  assert.ok(checked > 20, `only ${checked} regexes checked`);
});

test('example incident report snapshot stays stable aside from the tool version', async () => {
  const data = await loadEvents(path.join(root, 'fixtures/example-incident'));
  const report = analyzeIncident(data);
  const stable = JSON.parse(JSON.stringify(report));
  stable.tool.version = 'VERSION';
  delete stable.reportId;
  const html = toHTML(report).replaceAll(report.tool.version, 'VERSION').replaceAll(report.reportId, 'REPORT');
  const md = toMarkdown(report).replaceAll(report.tool.version, 'VERSION').replaceAll(report.reportId, 'REPORT');
  const digest = sha256(JSON.stringify(stable) + '\n' + md + '\n' + html);
  const lock = path.join(root, 'tests/golden/example-incident.sha256');
  const expected = readFileSync(lock, 'utf8').trim();
  assert.equal(digest, expected);
});
