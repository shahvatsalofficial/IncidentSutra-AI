// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {analyzeIncident} from '../packages/core/analyze.mjs';
import {loadEvents} from '../packages/core/ingest.mjs';
import {toHTML} from '../packages/reporter/index.mjs';
import {LOCALES, localeOf, message, reviewState, displayClock} from '../packages/i18n/messages.mjs';

test('locale falls back and draft languages stay marked', () => {
  assert.deepEqual(LOCALES, ['en', 'hi', 'es', 'pt', 'ja', 'de']);
  assert.equal(localeOf(undefined), 'en');
  assert.equal(localeOf('ES-mx'), 'es');
  assert.equal(localeOf('fr'), 'en');
  assert.equal(reviewState('en'), 'source');
  assert.equal(reviewState('hi'), 'needs-review');
  assert.equal(message('nope', 'missing-key'), 'missing-key');
  assert.match(message('ja', 'unconfirmed'), /確定/);
  assert.equal(message('de', 'banner'), message('de', 'banner'));
});

test('display clock keeps the UTC string', () => {
  const iso = '2026-06-01T03:00:00.000Z';
  assert.deepEqual(displayClock(iso, ''), {utc: iso, local: iso, zone: 'UTC'});
  assert.equal(displayClock('not-a-time', 'UTC').zone, 'UTC');
  assert.equal(displayClock(iso, 'Not/AZone').zone, 'UTC');
  const shown = displayClock(iso, 'Asia/Kolkata');
  assert.equal(shown.utc, iso);
  assert.equal(shown.zone, 'Asia/Kolkata');
  assert.notEqual(shown.local, iso);
});

test('default HTML stays script-free and English', async () => {
  const report = analyzeIncident(await loadEvents('fixtures/example-incident'), {synthetic: true});
  const html = toHTML(report);
  assert.match(html, /<html lang="en"/);
  assert.match(html, /:has\(#theme-dark:checked\)/);
  assert.doesNotMatch(html, /prefers-color-scheme/);
  assert.equal(html.includes('<script'), false);
  assert.match(html, /#0A5A88/);
  assert.match(html, /@media print/);
});

test('optional flags add a banner, a second clock, and a hashed filter', async () => {
  const report = analyzeIncident(await loadEvents('fixtures/example-incident'), {synthetic: true});
  const html = toHTML(report, {lang: 'hi', shareSafe: true, localTime: true, timeZone: 'UTC', interactive: true});
  assert.match(html, /lang="hi"/);
  assert.match(html, /needs review/);
  assert.match(html, /share-safe/i);
  assert.match(html, /Evidence time stays UTC|2026-06-01T03:00:00.000Z/);
  assert.match(html, /script-src 'sha256-/);
  const start = html.indexOf('<script>');
  const end = html.indexOf('</script>', start);
  assert.ok(start > 0 && end > start);
  const script = html.slice(start + '<script>'.length, end);
  const hash = createHash('sha256').update(script).digest('base64');
  assert.match(html, new RegExp(`sha256-${hash}`));
  assert.match(html, new RegExp(report.summary.start));
});

test('faq source has 48 questions and the brand tokens file exists', () => {
  const faq = JSON.parse(readFileSync('docs/faq.json', 'utf8'));
  assert.equal(faq.items.length, 48);
  assert.equal(faq.nonEngineerReview, 'not-run');
  const tokens = JSON.parse(readFileSync('docs/brand/brand-tokens.json', 'utf8'));
  assert.equal(tokens.colors['Incident Blue'], '#0A5A88');
  assert.equal(tokens.contrast['Incident Blue on Deep (do not use)'], 2.53);
  assert.ok(tokens.themes.includes('mix'));
  assert.match(readFileSync('docs/brand/brand-tokens.css', 'utf8'), /#0A5A88/);
  const brief = readFileSync('docs/website-brief.md', 'utf8');
  assert.ok(brief.includes('https://shahvatsal.com/open-source/incidentsutra'));
  assert.match(brief, /page is live/);
  assert.doesNotMatch(brief, /Do not link/);
});
