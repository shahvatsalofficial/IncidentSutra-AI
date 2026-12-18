import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadEvents} from '../packages/core/ingest.mjs';
import {analyzeIncident} from '../packages/core/analyze.mjs';

// The scenario page makes claims about tool output; each claim is checked here.
const run = async n => analyzeIncident(await loadEvents(`fixtures/scenarios/${n}`), {synthetic: true});
const kinds = r => r.hypotheses.map(h => h.kind);
const page = n => readFileSync(`documents/IncidentSutra-AI/${n}`, 'utf8');

test('scenario 1: errors before the release are counter-evidence', async () => {
  const r = await run('deploy-blamed');
  assert.ok(r.contradictions.some(c => c.kind === 'errors_before_change'));
  assert.ok(kinds(r).includes('latent-defect'));
});
test('scenario 2: converted offset puts the deploy first', async () => {
  const r = await run('timezone-mixup');
  assert.equal(r.timeline[0].type, 'deploy');
  assert.equal(r.timeline[0].timestamp, '2026-11-10T19:45:00.000Z');
  assert.ok(r.gaps.some(g => g.kind === 'mixed_time_offsets'));
});
test('scenario 3: dependency raised, no change hypothesis against search', async () => {
  const r = await run('payment-provider');
  assert.ok(kinds(r).includes('dependency-failure'));
  assert.ok(!kinds(r).includes('temporal-correlation'));
});
test('scenario 4: release outside the window is not linked; datastore raised', async () => {
  const r = await run('database-pool');
  assert.ok(!kinds(r).includes('temporal-correlation'));
  assert.ok(kinds(r).includes('datastore-issue'));
  const m = r.metricSeries.find(s => s.name === 'accounts/db_connections');
  assert.deepEqual([m.first.value, m.last.value], [40, 200]);
});
test('scenario 5: one storm, saturation raised, secrets masked', async () => {
  const r = await run('night-alert-storm');
  assert.equal(r.alertStorms.length, 1);
  assert.ok(kinds(r).includes('resource-saturation'));
  const s = JSON.stringify(r);
  assert.ok(!s.includes('meera@example.com') && !s.includes('demo-not-a-real-token-123456'));
});
test('scenario 6: bad timestamp rejected and gaps stay unknown', async () => {
  const r = await run('thin-evidence');
  assert.equal(r.ingestionErrors.length, 1);
  for (const k of ['missing_metrics', 'missing_traces', 'missing_changes', 'invalid_records']) assert.ok(r.gaps.some(g => g.kind === k), k);
});
test('home and guide lead with triage, and the site publishes the brand icons', () => {
  const h = page('index.html');
  assert.match(h, /npx incidentsutra triage --input fixtures\/example-incident --no-color/);
  assert.match(h, /Disconfirm: No prior occurrences/);
  assert.match(h, /Export next: incidentsutra export --to github-issue/);
  assert.match(h, /No cause is confirmed\./);
  assert.match(h, /assets\/logo-horizontal-light\.svg/);
  assert.match(h, /assets\/logo-horizontal-dark\.svg/);
  assert.match(h, /assets\/favicon\.ico/);
  assert.match(h, /apple-touch-icon\.png/);
  assert.match(h, /site\.webmanifest/);
  assert.match(page('05-user-guide.html'), /npx incidentsutra triage --input fixtures\/example-incident --no-color/);
  for (const name of ['favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512-maskable.png']) {
    assert.ok(readFileSync(`documents/IncidentSutra-AI/assets/${name}`).length > 32, name);
  }
});
test('website is light by default with a dark toggle, search and mobile menu', () => {
  for (const f of ['index.html', '05-user-guide.html', '10-real-world-scenarios.html']) {
    const h = page(f);
    assert.match(h, /<html lang="en" data-theme="light">/);
    assert.ok(h.includes('theme-btn') && h.includes('id="q"') && h.includes('menu-btn') && h.includes('id="sidebar"') && h.includes('name="viewport"'), f);
    assert.ok(!h.includes('<!-- svg:') && !h.includes('<!-- scenario:'), `${f} has unexpanded directives`);
  }
  assert.match(page('index.html'), /class="faq-list"/);
  const faqPage = page('09-faq.html');
  const opened = faqPage.match(/<details class="qa">/g) || [];
  assert.equal(opened.length, 48);
  assert.equal(faqPage.match(/<p><strong>/g), null);
});
test('docs site gates GTM and GA4 behind consent and never loads them in HTML', () => {
  const js = readFileSync('site/site.js', 'utf8');
  const built = readFileSync('documents/IncidentSutra-AI/assets/site.js', 'utf8');
  const home = page('index.html');
  const privacy = page('06-security-privacy-legal.md');
  assert.match(js, /GTM-5Q3XHSL2/);
  assert.match(js, /G-VZMW397WRF/);
  assert.match(js, /is-docs-analytics/);
  assert.match(built, /GTM-5Q3XHSL2/);
  assert.match(privacy, /GTM-5Q3XHSL2/);
  assert.match(privacy, /G-VZMW397WRF/);
  assert.match(privacy, /16573833540/);
  assert.match(home, /id="consent"/);
  assert.match(home, /id="consent-accept"/);
  assert.match(home, /id="consent-decline"/);
  assert.match(home, /id="consent-reopen"/);
  assert.doesNotMatch(home, /src="https:\/\/www\.googletagmanager\.com/);
  const banner = home.match(/<div id="consent"[\s\S]*?<\/div><\/div><\/div>/)?.[0] ?? '';
  assert.match(banner, /Optional visit count/);
  assert.doesNotMatch(banner, /GTM-5Q3XHSL2/);
  assert.doesNotMatch(banner, /G-VZMW397WRF/);
});
test('diagram labels cannot break out of an HTML attribute', async () => {
  const {DIAGRAMS} = await import('../site/diagrams.mjs');
  for (const [name, draw] of Object.entries(DIAGRAMS)) assert.match(draw(), /aria-label="[^"]*"><defs>/, name);
  assert.ok(DIAGRAMS.trust().includes('&quot;ignore your rules&quot;'));
});
test('every wide diagram ships a narrow-screen version', () => {
  const h = page('11-visual-guide.html');
  assert.equal(h.split('class="dia-wide"').length, h.split('dia-narrow"').length);
});
