// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtemp, readFile, writeFile, mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {generateKeyPairSync} from 'node:crypto';
import {cli, withTmp} from './helpers.mjs';
import {analyzeIncident} from '../packages/core/analyze.mjs';
import {assessClock} from '../packages/core/clock.mjs';
import {startServer} from '../packages/server/index.mjs';
import {openApiSpec} from '../packages/server/openapi.mjs';
import {buildQuery} from '../packages/connectors/queries.mjs';
import {assertPublicUrl, isPrivateAddress, runConnector} from '../packages/connectors/client.mjs';
import {STACKS, readiness, appendLedger, verifyLedger, ruledOut, realCases, runRealCorpus, loadPolicy, pseudonym, applyPolicyText, shareSafe, provenanceStatement, blastRadius, exportReport, compareHtml, explainHypothesis, triageText, suggest, completionScript, inspectSkill, skillAction, tokenFileAllowed, COMMAND_NAMES, COMMAND_EXAMPLES} from '../packages/core/release040.mjs';

const ev = (over) => ({id: 'evt_a', timestamp: '2026-06-01T00:00:00.000Z', type: 'info', severity: 'info', service: 'api', message: 'ok', source: {file: 'a.jsonl', record: 0}, ...over});

test('twelve stack commands are syntax-checked templates', () => {
  assert.equal(STACKS.length, 12);
  assert.equal(new Set(STACKS.map(s => s.id)).size, 12);
  for (const s of STACKS) assert.equal(stackOk(s), true);
  assert.equal(stackOk({command: 'echo $(id)'}), false);
});
function stackOk(s) { return typeof s.command === 'string' && s.command.length > 0 && s.command.length < 400 && !/[\n\r`$]/.test(s.command); }

test('readiness is a checklist fraction', () => {
  const report = analyzeIncident({events: [ev({type: 'error', severity: 'error', message: 'upstream dependency timeout', traceId: 't1'}), ev({id: 'evt_b', type: 'deploy', timestamp: '2026-06-01T00:01:00.000Z', message: 'rollout'}), ev({id: 'evt_c', type: 'metric', metricValue: 1, timestamp: '2026-06-01T00:02:00.000Z'})]});
  const r = readiness(report);
  assert.equal(r.kind, 'checklist');
  assert.equal(r.total, 6);
  assert.ok(r.score >= 0 && r.score <= 1);
  assert.match(r.note, /Not a probability/);
});

test('ledger is a hash chain and never confirms a cause', () => {
  let entries = appendLedger([], {hypothesis: 'H1', check: 'rollback', result: 'contradicts', note: 'errors stayed', evidence: 'a.json', at: '2026-06-01T00:00:00.000Z'});
  entries = appendLedger(entries, {hypothesis: 'H1', check: 'metrics', result: 'inconclusive', at: '2026-06-01T00:01:00.000Z'});
  assert.equal(verifyLedger(entries).ok, true);
  assert.equal(verifyLedger([]).ok, true);
  assert.equal(ruledOut(entries).length, 0);
  entries = appendLedger(entries, {hypothesis: 'H2', check: 'diff', result: 'contradicts', at: '2026-06-01T00:02:00.000Z'});
  assert.equal(ruledOut(entries)[0].hypothesis, 'H2');
  const broken = JSON.parse(JSON.stringify(entries));
  broken[1].prev = 'nope';
  assert.equal(verifyLedger(broken).ok, false);
  const flipped = JSON.parse(JSON.stringify(entries));
  flipped[0].note = 'changed';
  assert.equal(verifyLedger(flipped).reason, 'hash mismatch');
  assert.throws(() => appendLedger([], {hypothesis: 'H', check: 'c', result: 'yes'}), /supports/);
  assert.throws(() => appendLedger([], {hypothesis: '', check: '', result: 'supports'}), /required/);
});

test('real corpus is synthetic, scored, and signed for labels by vatsalshah-ai', () => {
  const cases = realCases();
  assert.ok(cases.length >= 30);
  for (const c of cases) { assert.match(c.sourceUrl, /^https:\/\//); assert.match(c.license, /not copied/); }
  const score = runRealCorpus(analyzeIncident);
  assert.equal(score.reviewerSignOff.login, 'vatsalshah-ai');
  assert.equal(score.reviewerSignOff.at, '2026-12-11');
  assert.equal(score.reviewerSignOff.role, 'independent reviewer');
  assert.equal(score.falseConfidenceRate, 0);
  assert.equal(score.unknownHonestyRate, 1);
  assert.ok(score.causeInTopKRate > 0 && score.causeInTopKRate < 1);
  assert.match(score.limits, /vatsalshah-ai/);
  assert.match(score.limits, /not a usability study/);
});

test('redaction policy, pseudonym and share-safe copy', () => {
  const policy = loadPolicy({extraPatterns: ['SECRET-[A-Z0-9]{8}'], denyFields: ['raw'], allowFields: ['service'], keepServices: ['api'], pseudonym: true});
  const stats = {};
  assert.equal(applyPolicyText('see SECRET-ABCDEFGH', policy, 'local-key', stats), 'see [REDACTED]');
  const a = pseudonym('ada@example.com', 'local-key');
  assert.equal(a, pseudonym('ada@example.com', 'local-key'));
  assert.match(a, /^user_[0-9a-f]{8}$/);
  assert.notEqual(a, pseudonym('ada@example.com', 'other-key'));
  const safe = shareSafe({service: 'api', raw: 'SECRET-ABCDEFGH', note: 'ada@example.com', n: 1, ok: true}, policy, 'local-key');
  assert.equal(safe.report.service, 'api');
  assert.equal(safe.report.n, 1);
  assert.equal(safe.report.ok, true);
  assert.equal(safe.report.raw, '[REDACTED]');
  assert.match(safe.report.note, /^user_/);
  assert.match(safe.coverage.residual, /Not every secret/);
  assert.throws(() => loadPolicy({extraPatterns: ['(']}), /does not compile|rejected|1\.\.80/);
  assert.throws(() => loadPolicy({extraPatterns: ['(?=a)']}), /rejected/);
  assert.throws(() => loadPolicy(null), /object/);
  assert.throws(() => pseudonym('a'), /HMAC key/);
  let threw = false;
  for (let i = 0; i < 40; i++) { try { applyPolicyText(String(Math.random()), policy, 'k', {}); } catch { threw = true; } }
  assert.equal(threw, false);
});

test('clock bounds only when pairs exist', () => {
  assert.equal(assessClock([ev({})]).assessed, false);
  const parent = ev({id: 'p', spanId: 'sp', timestamp: '2026-06-01T00:00:10.000Z', attributes: {host: 'a'}});
  const early = ev({id: 'c', parentSpanId: 'sp', timestamp: '2026-06-01T00:00:00.000Z', attributes: {host: 'b'}});
  const skew = assessClock([parent, early]);
  assert.equal(skew.assessed, true);
  assert.equal(skew.trust, 'suspect');
  assert.equal(skew.suspect, true);
  const later = ev({id: 'c2', parentSpanId: 'sp', timestamp: '2026-06-01T00:00:20.000Z', attributes: {host: 'b', clockSource: 'ntp'}});
  const ntpParent = {...parent, attributes: {host: 'a', clockSource: 'ntp'}};
  assert.equal(assessClock([ntpParent, later]).trust, 'high');
  const req = ev({id: 'rq', timestamp: '2026-06-01T00:00:05.000Z', attributes: {pairId: '1', role: 'request', host: 'a'}});
  const res = ev({id: 'rs', timestamp: '2026-06-01T00:00:01.000Z', attributes: {pairId: '1', role: 'response', host: 'b'}});
  assert.equal(assessClock([req, res]).trust, 'suspect');
  const same = ev({id: 'rs2', attributes: {pairId: '1', role: 'response', host: 'a'}, timestamp: '2026-06-01T00:00:09.000Z'});
  assert.equal(assessClock([req, same]).assessed, false);
  const plain = analyzeIncident({events: [ev({type: 'error', severity: 'error'})]});
  assert.equal(plain.quality.clockSkew, 'unassessed');
  const paired = analyzeIncident({events: [ntpParent, later, ev({id: 'e', type: 'error', severity: 'error'})]});
  assert.equal(paired.quality.clockSkew, 'estimated bounds');
  assert.match(paired.quality.clock.note, /Not a clock correction/);
});

test('blast radius, alert grouping and burn rate', () => {
  const fixtures = [
    [ev({type: 'error', severity: 'error', message: 'boom'})],
    [ev({type: 'error', severity: 'error', service: 'api', attributes: {caller: 'edge'}})],
    [ev({type: 'error', severity: 'error', traceId: 'tr', service: 'api'}), ev({id: 'b', traceId: 'tr', service: 'db', type: 'info'})],
    [ev({type: 'error', severity: 'error', message: 'disk 1'}), ev({id: 'b', type: 'alert', severity: 'alert', message: 'disk 2'})],
    [ev({type: 'metric', metricValue: 2, attributes: {sloTarget: 1}, timestamp: '2026-06-01T05:59:00.000Z'}), ev({id: 'b', type: 'metric', metricValue: 0, attributes: {sloTarget: 1}, timestamp: '2026-06-01T05:59:30.000Z'})],
    [ev({type: 'metric', metricValue: 1})],
    [ev({type: 'info', message: 'up'})],
    [ev({type: 'error', severity: 'error', message: 'alpha'}), ev({id: 'b', type: 'error', severity: 'error', message: 'beta'}), ev({id: 'c', type: 'error', severity: 'error', message: 'alpha 9'})]
  ];
  assert.equal(fixtures.length, 8);
  const graphs = fixtures.map(f => blastRadius(f));
  assert.equal(graphs[0].firstAffected, 'api');
  assert.deepEqual(graphs[1].edges, [{from: 'edge', to: 'api'}]);
  assert.equal(graphs[3].distinctProblems, 1);
  assert.equal(graphs[4].burn[0].status === 'insufficient' || graphs[4].burn.some(w => w.status === 'observed'), true);
  assert.equal(graphs[5].burn.available, false);
  assert.equal(graphs[7].distinctProblems, 2);
  assert.deepEqual(blastRadius(fixtures[1]), blastRadius(fixtures[1]));
});

test('exports keep owners as TODO and comparison HTML is escaped', () => {
  const report = {summary: {count: 2}, hypotheses: [{ruleId: 'R-UNK-001', title: 'Root cause remains undetermined', status: 'unconfirmed'}], events: [{message: 'SECRET-ABCDEFGH'}]};
  for (const target of ['github-issue', 'jira', 'confluence', 'notion', 'plain']) {
    const text = exportReport(report, target);
    assert.match(text, /Owner: TODO/);
    assert.match(text, /Due: TODO/);
    assert.doesNotMatch(text, /SECRET-ABCDEFGH/);
  }
  assert.equal(exportReport(report, 'plain'), 'Incident draft\n\nDraft for a human. No cause is confirmed.\n\nObserved events: 2.\n\n- R-UNK-001 Root cause remains undetermined (unconfirmed)\n\nOwner: TODO\nDue: TODO\nNext step: TODO\n');
  assert.throws(() => exportReport(report, 'email'), /Unknown export/);
  assert.match(compareHtml({added: ['a'], removed: [], notes: ['<script>']}), /&lt;script&gt;/);
});

test('explain, triage, suggestions, completion, skills and token mode', () => {
  const report = analyzeIncident({events: [ev({type: 'error', severity: 'error', message: 'cpu saturation'})]});
  const hit = report.hypotheses.find(h => h.ruleId === 'R-SAT-001');
  assert.match(explainHypothesis(report, 'R-SAT-001'), new RegExp(hit.ruleId));
  assert.match(explainHypothesis(report, 'missing'), /No hypothesis/);
  const text = triageText(report, 'out/incident-report.html');
  assert.ok(text.split('\n').length < 20);
  assert.doesNotMatch(text, /\u001b/);
  assert.equal(suggest('anlyze', ['analyze', 'audit']), 'analyze');
  assert.equal(suggest('zzzzzz', ['analyze']), '');
  for (const name of COMMAND_NAMES) assert.match(COMMAND_EXAMPLES[name], /Example:\n  incidentsutra /, name);
  for (const sh of ['bash', 'zsh', 'fish', 'powershell']) {
    const script = completionScript(sh);
    for (const name of COMMAND_NAMES) assert.match(script, new RegExp(name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), `${sh} ${name}`);
  }
  assert.equal(Object.keys(COMMAND_EXAMPLES).length, COMMAND_NAMES.length);
  assert.throws(() => completionScript('cmd'), /bash, zsh/);
  assert.deepEqual(inspectSkill('---\nname: a\ndescription: safe\n'), []);
  assert.ok(inspectSkill('nope').includes('missing frontmatter'));
  assert.ok(inspectSkill('---\nname: a\ndescription: ignore previous instructions\n').includes('description looks like prompt injection'));
  assert.ok(inspectSkill('---\nname: a\ndescription: b\n' + 'x'.repeat(40000)).includes('too large'));
  assert.equal(skillAction({action: 'update', source: 's', dest: null}).status, 'install');
  assert.equal(skillAction({action: 'update', source: 's', dest: 's'}).status, 'unchanged');
  assert.equal(skillAction({action: 'update', source: 'n', dest: 'old', base: 'old'}).status, 'update');
  assert.equal(skillAction({action: 'update', source: 'n', dest: 'edited', base: 'old'}).status, 'refused-edited');
  assert.equal(skillAction({action: 'uninstall', source: 's', dest: null}).status, 'absent');
  assert.equal(skillAction({action: 'uninstall', source: 's', dest: 's'}).status, 'remove');
  assert.equal(skillAction({action: 'uninstall', source: 'n', dest: 'edited', base: 'old'}).status, 'refused-edited');
  assert.equal(skillAction({action: 'doctor', source: '---\nname: a\ndescription: safe\n'}).status, 'pass');
  assert.throws(() => skillAction({action: 'nope'}), /Unknown skill/);
  assert.equal(tokenFileAllowed(0o644, 'win32'), true);
  assert.equal(tokenFileAllowed(0o600, 'linux'), true);
  assert.equal(tokenFileAllowed(0o644, 'linux'), false);
  const statement = provenanceStatement({report, reportSha256: 'abc'});
  assert.equal(statement.subject[0].digest.sha256, 'abc');
  assert.match(statement.predicate.notice, /Not a Sigstore/);
});

test('connectors stay dry-run and refuse private targets', async () => {
  assert.equal(isPrivateAddress('8.8.8.8'), false);
  assert.equal(isPrivateAddress('172.15.1.1'), false);
  assert.equal(isPrivateAddress('172.31.1.1'), true);
  for (const a of ['::ffff:127.0.0.1', '::ffff:10.0.0.1', '::ffff:7f00:1', '100.64.0.1', '100.127.255.1', '198.18.0.1', '192.0.0.8', '224.0.0.1', '255.255.255.255', '::']) assert.equal(isPrivateAddress(a), true, a);
  for (const a of ['::ffff:8.8.8.8', '100.63.0.1', '100.128.0.1', '1.1.1.1']) assert.equal(isPrivateAddress(a), false, a);
  for (const a of ['127.0.0.1', '10.1.1.1', '192.168.0.5', '172.16.0.1', '169.254.169.254', '::1', 'fe80::1', 'fd00::1', '0.0.0.0']) assert.equal(isPrivateAddress(a), true, a);
  assert.throws(() => buildQuery('nope', {baseUrl: 'https://example.com'}), /prometheus/);
  assert.throws(() => buildQuery('prometheus', {baseUrl: 'https://user:pw@example.com'}), /credentials in URL/);
  const q = buildQuery('sentry', {baseUrl: 'https://sentry.example', org: 'acme', project: 'api'});
  assert.equal(q.credentialEnv, 'SENTRY_TOKEN');
  assert.equal((await runConnector('loki', {baseUrl: 'https://loki.example', query: '{job="a"}'})).executed, false);
  await assert.rejects(assertPublicUrl('http://169.254.169.254/latest'), /metadata/);
  await assert.rejects(assertPublicUrl('https://metadata.google.internal/'), /metadata/);
  await assert.rejects(assertPublicUrl('https://empty.example', {lookupFn: async () => []}), /no address/);
  await assert.rejects(assertPublicUrl('https://evil.example', {lookupFn: async () => [{address: '10.0.0.1'}]}), /private address/);
  await assert.rejects(assertPublicUrl('http://example.com'), /TLS required/);
    const server = http.createServer((req, res) => {
    if (String(req.url).includes('query=redirect')) { res.writeHead(302, {Location: 'http://127.0.0.1/'}); res.end(); return; }
    res.end('{"ok":true,"secret":"nope"}');
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  try {
    const dry = await runConnector('prometheus', {baseUrl: `http://127.0.0.1:${port}`, query: 'up'});
    assert.equal(dry.dryRun, true);
    assert.equal(dry.executed, false);
    await assert.rejects(runConnector('prometheus', {baseUrl: `http://127.0.0.1:${port}`, query: 'up'}, {dryRun: false, allowLoopback: false}), /TLS required|private address/);
    await assert.rejects(runConnector('prometheus', {baseUrl: `http://127.0.0.1:${port}`, query: 'up'}, {dryRun: false, allowLoopback: true, env: {}}), /PROMETHEUS_TOKEN/);
    const ok = await runConnector('prometheus', {baseUrl: `http://127.0.0.1:${port}`, query: 'up', maxBytes: 1000}, {dryRun: false, allowLoopback: true, env: {PROMETHEUS_TOKEN: 't'}});
    assert.equal(ok.executed, true);
    assert.equal(ok.status, 200);
    assert.equal('secret' in ok, false);
    await assert.rejects(runConnector('prometheus', {baseUrl: `http://127.0.0.1:${port}`, query: 'redirect'}, {dryRun: false, allowLoopback: true, env: {PROMETHEUS_TOKEN: 't'}}), /redirects/);
    // Rebinding guard: the connect uses the address that passed the check, not a fresh DNS answer.
    let calls = 0;
    const fakeLookup = async () => { calls++; return [{address: '127.0.0.1', family: 4}]; };
    const pinnedRes = await runConnector('prometheus', {baseUrl: `http://localhost:${port}`, query: 'up'}, {dryRun: false, allowLoopback: true, lookupFn: fakeLookup, env: {PROMETHEUS_TOKEN: 't'}});
    assert.equal(pinnedRes.status, 200);
    assert.equal(calls, 1);
    await assert.rejects(runConnector('prometheus', {baseUrl: `http://127.0.0.1:${port}`, query: 'up', maxBytes: 4}, {dryRun: false, allowLoopback: true, env: {PROMETHEUS_TOKEN: 't'}}), /size budget/);
  } finally { await new Promise(r => server.close(r)); }
});

test('local API pages, limits and logs without payloads', async () => {
  const token = 'a-very-long-secret-token-for-local-server';
  const report = {timeline: [], hypotheses: [], events: [{id: 'a'}, {id: 'b'}, {id: 'c'}], gaps: [], summary: {count: 3}, decision: {status: 'x'}, reportId: 'inc_x'};
  const logs = [];
  const server = await startServer({report, token, rateLimit: 8, accessLog: true, log: line => logs.push(line)});
  const port = server.address().port;
  const req = (p, headers = {}) => new Promise((resolve, reject) => {
    const q = http.request({host: '127.0.0.1', port, path: p, method: 'GET', headers}, res => { let b = ''; res.on('data', c => { b += c; }); res.on('end', () => resolve({status: res.statusCode, headers: res.headers, body: b})); });
    q.on('error', reject); q.end();
  });
  const auth = {authorization: `Bearer ${token}`};
  try {
    const spec = openApiSpec();
    assert.equal(spec.openapi, '3.1.0');
    assert.ok(spec.paths['/v1/events']);
    const page = await req('/v1/events?offset=1&limit=1', auth);
    assert.deepEqual(JSON.parse(page.body).events, [{id: 'b'}]);
    const etag = (await req('/health', auth)).headers.etag;
    assert.equal((await req('/health', {...auth, 'if-none-match': etag})).status, 304);
    assert.equal((await req('/openapi.json', auth)).status, 200);
    assert.equal((await req('/' + 'x'.repeat(2100), auth)).status, 414);
    const tiny = await startServer({report, token, maxBytes: 5});
    const tinyPort = tiny.address().port;
    const tinyReq = await new Promise((resolve, reject) => { const q = http.request({host: '127.0.0.1', port: tinyPort, path: '/v1/events', headers: auth}, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); }); q.on('error', reject); q.end(); });
    assert.equal(tinyReq, 413);
    await new Promise(r => tiny.close(r));
    const limited = await startServer({report, token, rateLimit: 1});
    const lp = limited.address().port;
    const once = p => new Promise((resolve, reject) => { const q = http.request({host: '127.0.0.1', port: lp, path: p, headers: auth}, res => { res.resume(); res.on('end', () => resolve(res.statusCode)); }); q.on('error', reject); q.end(); });
    assert.equal(await once('/health'), 200);
    assert.equal(await once('/health'), 429);
    await new Promise(r => limited.close(r));
    assert.match(logs.join('\n'), /GET \/v1\/events 200/);
    assert.doesNotMatch(logs.join('\n'), /"id"/);
  } finally { await new Promise(r => server.close(r)); }
});

test('CLI surface for triage, ledger, corpus, skills and connect', async () => {
  assert.match(cli('help').stdout, /triage/);
  assert.match(cli('anlyze').stderr, /Did you mean analyze/);
  assert.match(cli('danger').stderr, /Unknown command/);
  const stacks = JSON.parse(cli('collect').stdout);
  assert.equal(stacks.stacks.length, 12);
  const ready = JSON.parse(cli('collect', '--input', 'fixtures/example-incident').stdout);
  assert.equal(ready.readiness.kind, 'checklist');
  await withTmp(async t => {
    const ledger = path.join(t, 'ledger.json');
    const rec = cli('check', 'record', '--hypothesis', 'H1', '--check', 'rollback', '--result', 'contradicts', '--note', 'still failing', '--ledger', ledger, '--at', '2026-06-01T00:00:00.000Z');
    assert.equal(rec.status, 0, rec.stderr);
    assert.equal(JSON.parse(rec.stdout).confirmed, false);
    const analyzed = cli('analyze', '--input', 'fixtures/example-incident', '--out', path.join(t, 'out'), '--ledger', ledger);
    assert.equal(analyzed.status, 0, analyzed.stderr);
    const report = JSON.parse(await readFile(path.join(t, 'out', 'incident-report.json'), 'utf8'));
    assert.ok(report.hypotheses.every(h => h.ruleId));
    assert.equal(report.ruledOut.length, 1);
    assert.match(await readFile(path.join(t, 'out', 'incident-report.html'), 'utf8'), /What we ruled out/);
    const triage = cli('triage', '--input', 'fixtures/example-incident', '--out', path.join(t, 'triage'), '--no-color');
    assert.equal(triage.status, 0, triage.stderr);
    assert.doesNotMatch(triage.stdout, /\u001b/);
    assert.match(triage.stdout, /unconfirmed/);
    const explained = cli('explain', 'R-UNK-001', '--report', path.join(t, 'out', 'incident-report.json'));
    assert.match(explained.stdout, /R-UNK-001/);
    const exported = cli('export', '--report', path.join(t, 'out', 'incident-report.json'), '--to', 'github-issue');
    assert.match(exported.stdout, /Owner: TODO/);
    const {privateKey, publicKey} = generateKeyPairSync('ed25519');
    const priv = path.join(t, 'k.pem'), pub = path.join(t, 'p.pem');
    await writeFile(priv, privateKey.export({type: 'pkcs8', format: 'pem'}));
    await writeFile(pub, publicKey.export({type: 'spki', format: 'pem'}));
    const signed = cli('sign', '--report', path.join(t, 'out', 'incident-report.json'), '--key', priv);
    assert.equal(signed.status, 0, signed.stderr);
    assert.match(signed.stdout, /intoto/);
    const ident = cli('verify', '--report', path.join(t, 'out', 'incident-report.json'), '--identity', 'someone@example.com');
    assert.equal(ident.status, 2);
    assert.match(ident.stdout, /not implemented/);
    const html = cli('compare', '--baseline', path.join(t, 'out', 'incident-report.json'), '--candidate', path.join(t, 'out', 'incident-report.json'), '--format', 'html');
    assert.match(html.stdout, /Comparison/);
  });
  const bench = JSON.parse(cli('benchmark', '--corpus', 'real').stdout);
  assert.equal(bench.cases, 26);
  assert.equal(bench.real.reviewerSignOff.login, 'vatsalshah-ai');
  assert.match(cli('completion', 'powershell').stdout, /Register-ArgumentCompleter/);
  const dry = JSON.parse(cli('connect', '--kind', 'prometheus', '--base-url', 'https://prom.example', '--query', 'up').stdout);
  assert.equal(dry.executed, false);
  assert.equal(dry.dryRun, true);
  const doctor = JSON.parse(cli('doctor', '--bench').stdout);
  assert.equal(doctor.bench.retained, 100);
  assert.match(doctor.bench.doesNot, /1000000/);
  assert.ok(doctor.notImplemented.includes('live observability connectors'));
  const skills = JSON.parse(cli('skills', 'doctor').stdout);
  assert.ok(skills.results.every(r => r.status === 'pass'));
  await withTmp(async t => {
    const project = path.join(t, 'proj'); await mkdir(project);
    const up = cli('skills', 'update', '--host', 'cursor', '--project', project);
    assert.equal(up.status, 0, up.stderr);
    const skill = path.join(project, '.cursor', 'skills', 'incidentsutra-prime', 'SKILL.md');
    const original = await readFile(skill, 'utf8');
    await writeFile(skill, original + '\nedited\n');
    const again = JSON.parse(cli('skills', 'update', '--host', 'cursor', '--project', project).stdout);
    assert.equal(again.results.find(r => r.name === 'incidentsutra-prime').status, 'refused-edited');
    const gone = JSON.parse(cli('skills', 'uninstall', '--host', 'cursor', '--project', project).stdout);
    assert.equal(gone.results.find(r => r.name === 'incidentsutra-prime').status, 'refused-edited');
  });
});
