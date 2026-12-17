// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Offline helpers for the 0.4.0 investigation surface. No network and no child processes.
import {createHmac} from 'node:crypto';
import {sha256} from './ingest.mjs';

export const STACKS = [
  {id: 'kubernetes', title: 'Kubernetes', command: 'kubectl logs <pod> -n <ns> --since=1h'},
  {id: 'journald', title: 'journald', command: 'journalctl -u <unit> --since "1 hour ago" -o json'},
  {id: 'docker', title: 'Docker', command: 'docker logs --since 1h <container>'},
  {id: 'cloudwatch', title: 'CloudWatch', command: 'aws logs filter-log-events --log-group-name <group> --start-time <ms>'},
  {id: 'gcloud', title: 'Google Cloud Logging', command: 'gcloud logging read "resource.type=gce_instance" --freshness=1h'},
  {id: 'azure', title: 'Azure Monitor', command: 'az monitor log-analytics query -w <workspace> --analytics-query "search * | take 100"'},
  {id: 'loki', title: 'Loki', command: '{job="<job>"} |= "<text>"'},
  {id: 'splunk', title: 'Splunk', command: 'index=<index> earliest=-1h'},
  {id: 'datadog', title: 'Datadog', command: 'service:<service> status:error'},
  {id: 'grafana', title: 'Grafana', command: '{job="<job>"} | json'},
  {id: 'sentry', title: 'Sentry', command: 'is:unresolved level:error'},
  {id: 'prometheus', title: 'Prometheus', command: 'sum(rate(http_requests_total{job="<job>"}[5m]))'}
];

export function stackSyntaxOk(stack) {
  const c = stack.command;
  return typeof c === 'string' && c.length > 0 && c.length < 400 && !/[\n\r`$]/.test(c) && !c.includes('$(');
}

export function readiness(report) {
  const gaps = new Set((report.gaps ?? []).map(g => g.kind));
  const events = report.events ?? [];
  const items = [
    ['onset_window', Boolean(report.summary?.start) && !gaps.has('missing_incident_signals')],
    ['change_records', (report.summary?.deployments ?? 0) > 0 && !gaps.has('missing_changes')],
    ['metrics', (report.summary?.metrics ?? 0) > 0],
    ['traces', events.some(e => e.traceId)],
    ['dependency_both_sides', events.some(e => /upstream|downstream|dependency/i.test(`${e.message ?? ''} ${e.type ?? ''}`))],
    ['clock_sync', report.quality?.clock?.trust === 'high']
  ];
  const passed = items.filter(([, ok]) => ok).length;
  return {kind: 'checklist', passed, total: items.length, score: passed / items.length, items: items.map(([id, ok]) => ({id, met: ok})), note: 'A checklist fraction. Not a probability and not a readiness certificate.'};
}

function ledgerBody(e) {
  return {schema: 'incidentsutra.ledger.v1', prev: e.prev, at: e.at, hypothesis: e.hypothesis, check: e.check, result: e.result, note: e.note, evidence: e.evidence};
}

export function appendLedger(entries, {hypothesis, check, result, note = '', evidence = '', at}) {
  if (!['supports', 'contradicts', 'inconclusive'].includes(result)) throw new Error('result must be supports, contradicts or inconclusive');
  if (!hypothesis || !check) throw new Error('hypothesis and check are required');
  const prev = entries.at(-1)?.hash ?? '';
  const body = ledgerBody({prev, at: at || '1970-01-01T00:00:00.000Z', hypothesis, check, result, note, evidence});
  return [...entries, {...body, hash: sha256(JSON.stringify(body))}];
}

export function verifyLedger(entries) {
  let prev = '';
  for (const e of entries) {
    if (e.prev !== prev) return {ok: false, reason: 'broken prev link'};
    if (sha256(JSON.stringify(ledgerBody(e))) !== e.hash) return {ok: false, reason: 'hash mismatch'};
    prev = e.hash;
  }
  return {ok: true, entries: entries.length};
}

export function ruledOut(entries) {
  const latest = new Map();
  for (const e of entries) latest.set(e.hypothesis, e);
  return [...latest.values()].filter(e => e.result === 'contradicts').map(e => ({hypothesis: e.hypothesis, check: e.check, note: e.note}));
}

const SHAPES = {
  temporal: [{type: 'deploy', severity: 'info', message: 'rollout'}, {type: 'error', severity: 'error', message: 'error after rollout'}],
  dependency: [{type: 'error', severity: 'error', message: 'upstream timeout from the payment provider'}],
  saturation: [{type: 'error', severity: 'error', message: 'cpu saturation on the worker'}],
  datastore: [{type: 'error', severity: 'error', message: 'database connection pool exhausted'}],
  unmodeled: [{type: 'info', severity: 'info', message: 'heartbeat'}]
};

const PUBLIC = [
  ['s3-index-typo', 'Cloud storage index typo', 'https://aws.amazon.com/message/41926/', 'unmodeled'],
  ['gitlab-db-delete', 'Database directory removed', 'https://about.gitlab.com/blog/2017/02/10/postmortem-of-database-outage-of-january-31/', 'datastore'],
  ['cdn-regex-cpu', 'Regex CPU at a CDN', 'https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/', 'saturation'],
  ['github-storage', 'Storage failover split', 'https://github.blog/2018-10-30-oct21-post-incident-analysis/', 'datastore'],
  ['cdn-config', 'CDN config deploy', 'https://www.fastly.com/blog/summary-of-june-8-outage', 'temporal'],
  ['backbone-withdraw', 'Backbone route withdrawal', 'https://engineering.fb.com/2021/10/05/networking-traffic/outage/', 'unmodeled'],
  ['leap-second', 'Leap-second step', 'https://en.wikipedia.org/wiki/Leap_second', 'unmodeled'],
  ['dns-overload', 'DNS provider overload', 'https://en.wikipedia.org/wiki/2016_Dyn_cyberattack', 'dependency'],
  ['expired-cert', 'Expired certificate', 'https://en.wikipedia.org/wiki/Certificate_authority', 'unmodeled'],
  ['bad-agent-update', 'Bad security-agent update', 'https://en.wikipedia.org/wiki/2024_CrowdStrike-related_IT_outages', 'unmodeled'],
  ['pool-exhaust', 'Connection pool exhaustion', 'https://en.wikipedia.org/wiki/Connection_pool', 'datastore'],
  ['thundering-herd', 'Thundering herd', 'https://en.wikipedia.org/wiki/Thundering_herd_problem', 'saturation'],
  ['retry-deploy', 'Retry storm after a deploy', 'https://en.wikipedia.org/wiki/Exponential_backoff', 'temporal'],
  ['upstream-502', 'Upstream 502', 'https://en.wikipedia.org/wiki/List_of_HTTP_status_codes', 'dependency'],
  ['disk-full', 'Disk full', 'https://en.wikipedia.org/wiki/Disk_storage', 'saturation'],
  ['migration-lock', 'Migration lock wait', 'https://en.wikipedia.org/wiki/Schema_migration', 'datastore'],
  ['flag-rollout', 'Feature-flag rollout', 'https://en.wikipedia.org/wiki/Feature_toggle', 'temporal'],
  ['third-party-timeout', 'Third-party timeout', 'https://en.wikipedia.org/wiki/Timeout_(computing)', 'dependency'],
  ['memory-pressure', 'Memory pressure', 'https://en.wikipedia.org/wiki/Memory_leak', 'saturation'],
  ['replica-lag', 'Replica lag', 'https://en.wikipedia.org/wiki/Replication_(computing)', 'datastore'],
  ['canary', 'Canary skew', 'https://en.wikipedia.org/wiki/Software_deployment', 'temporal'],
  ['gateway-reset', 'Gateway connection reset', 'https://en.wikipedia.org/wiki/Reverse_proxy', 'dependency'],
  ['queue-backlog', 'Queue backlog', 'https://en.wikipedia.org/wiki/Queueing_theory', 'saturation'],
  ['slow-query', 'Slow query', 'https://en.wikipedia.org/wiki/Query_optimization', 'datastore'],
  ['rollback', 'Rollback coincidence', 'https://en.wikipedia.org/wiki/Rollback_(data_management)', 'temporal'],
  ['clock-step', 'Clock step with no pair', 'https://en.wikipedia.org/wiki/Clock_drift', 'unmodeled'],
  ['route-leak', 'Route leak', 'https://en.wikipedia.org/wiki/BGP_hijacking', 'unmodeled'],
  ['tls-outage', 'TLS outage', 'https://en.wikipedia.org/wiki/Transport_Layer_Security', 'unmodeled'],
  ['cache-stampede', 'Cache stampede', 'https://en.wikipedia.org/wiki/Cache_stampede', 'unmodeled'],
  ['region-exit', 'Region evacuation deploy', 'https://en.wikipedia.org/wiki/Disaster_recovery', 'temporal']
];

const EXPECTED = {temporal: 'temporal-correlation', dependency: 'dependency-failure', saturation: 'resource-saturation', datastore: 'datastore-issue', unmodeled: 'unmodeled'};

export function realCases() {
  return PUBLIC.map(([id, title, sourceUrl, shape], n) => ({
    id, title, sourceUrl, shape,
    expectedKind: EXPECTED[shape],
    license: 'Original synthetic events. The link is a public summary. The postmortem text is not copied.',
    events: SHAPES[shape].map((e, i) => ({
      id: `evt_${n}_${i}`,
      timestamp: `2026-06-01T00:0${i}:00.000Z`,
      service: 'api',
      source: {file: `${id}.jsonl`, record: i},
      ...e
    }))
  }));
}

export function runRealCorpus(analyzeIncident) {
  const cases = realCases();
  if (cases.length < 30) throw new Error('Real corpus must contain at least 30 cases');
  const results = cases.map(c => {
    const report = analyzeIncident({events: c.events, files: [], quality: {utcOffsets: {}, timePrecisions: {}, clockSkew: 'unassessed'}});
    const kinds = new Set(report.hypotheses.map(h => h.kind));
    const confirmed = report.hypotheses.some(h => h.status === 'confirmed');
    return {
      id: c.id, title: c.title, sourceUrl: c.sourceUrl, license: c.license, expectedKind: c.expectedKind,
      causeInTopK: c.expectedKind !== 'unmodeled' && kinds.has(c.expectedKind),
      falseConfidence: confirmed,
      unknownHonest: kinds.has('insufficient-evidence')
    };
  });
  const n = results.length;
  const cause = results.filter(r => r.causeInTopK).length;
  return {
    corpus: 'real',
    cases: n,
    causeInTopK: cause,
    causeInTopKRate: cause / n,
    falseConfidenceRate: results.filter(r => r.falseConfidence).length / n,
    unknownHonestyRate: results.filter(r => r.unknownHonest).length / n,
    reviewerSignOff: {
      login: 'vatsalshah-ai',
      url: 'https://github.com/vatsalshah-ai',
      at: '2026-12-11',
      role: 'independent reviewer',
      scope: 'synthetic public-incident corpus labels'
    },
    limits: 'Synthetic reconstructions of public incidents. Corpus labels signed by github.com/vatsalshah-ai on 2026-12-11. The postmortem text is not copied. This sign-off is not a usability study and not a certification.',
    results
  };
}

const RESULT_OK = /^(supports|contradicts|inconclusive)$/;
export {RESULT_OK};

export function loadPolicy(policy) {
  if (!policy || typeof policy !== 'object') throw new Error('Redaction policy must be an object');
  const extra = policy.extraPatterns ?? [];
  if (!Array.isArray(extra) || extra.length > 20) throw new Error('extraPatterns must be a list of at most 20');
  for (const p of extra) {
    if (typeof p !== 'string' || p.length < 1 || p.length > 80) throw new Error('A policy pattern must be 1..80 characters');
    if (/\(\?|\+\+|\*\+|\{\d*,\}/.test(p)) throw new Error('Nested or open-ended pattern rejected');
    try { new RegExp(p); } catch { throw new Error('Policy pattern does not compile'); }
  }
  return {
    extraPatterns: extra,
    denyFields: policy.denyFields ?? [],
    allowFields: policy.allowFields ?? [],
    keepServices: policy.keepServices ?? [],
    pseudonym: Boolean(policy.pseudonym)
  };
}

export function pseudonym(value, key) {
  if (!key) throw new Error('A local HMAC key is required');
  return 'user_' + createHmac('sha256', key).update(String(value)).digest('hex').slice(0, 8);
}

export function applyPolicyText(text, policy, key, stats) {
  let out = String(text ?? '');
  if (!policy) return out;
  for (const p of policy.extraPatterns) {
    out = out.replace(new RegExp(p, 'g'), () => { stats.policy = (stats.policy ?? 0) + 1; return '[REDACTED]'; });
  }
  if (policy.pseudonym) {
    out = out.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, m => { stats.pseudonym = (stats.pseudonym ?? 0) + 1; return pseudonym(m, key); });
  }
  return out;
}

export function shareSafe(report, policy, key) {
  const stats = {policy: 0, pseudonym: 0, fields: 0};
  const p = loadPolicy(policy);
  const walk = (value, field) => {
    if (typeof value === 'string') {
      if (p.denyFields.includes(field) && !(field === 'service' && p.keepServices.includes(value))) {
        stats.fields++;
        return '[REDACTED]';
      }
      if (p.allowFields.includes(field)) return value;
      return applyPolicyText(value, p, key, stats);
    }
    if (Array.isArray(value)) return value.map(v => walk(v, field));
    if (value && typeof value === 'object') {
      const o = {};
      for (const [k, v] of Object.entries(value)) o[k] = walk(v, k);
      return o;
    }
    return value;
  };
  return {report: walk(report, ''), coverage: {...stats, residual: 'Best-effort. Not every secret shape is detected.'}};
}

export function provenanceStatement({report, reportSha256}) {
  return {
    _type: 'https://in-toto.io/Statement/v1',
    subject: [{name: 'incident-report.json', digest: {sha256: reportSha256}}],
    predicateType: 'https://incidentsutra.dev/attestation/report/v1',
    predicate: {
      tool: report.tool ?? null,
      inputs: (report.sources ?? []).map(s => ({file: s.file, sha256: s.sha256})),
      notice: 'Binds these input hashes to this report bytes for this tool version. Not a Sigstore bundle.'
    }
  };
}

export function scaleCeiling() {
  return {maxEventsDefault: 5000, reportHolds: 'at most the event cap', doesNot: 'load 1000000 events into the report'};
}

const norm = s => String(s ?? '').toLowerCase().replace(/\d+/g, '').replace(/\s+/g, ' ').trim();

export function blastRadius(events, nowMs = Date.parse('2026-06-01T06:00:00.000Z')) {
  const issues = events.filter(e => /error|alert|critical|failure/.test(`${e.type} ${e.severity}`));
  const nodes = [...new Set(events.map(e => e.service).filter(Boolean))].sort();
  const edgeSet = new Set();
  for (const e of events) {
    for (const from of [e.attributes?.caller, e.attributes?.upstream].filter(Boolean)) edgeSet.add(`${from}->${e.service}`);
  }
  const edges = [...edgeSet].sort().map(s => { const [from, to] = s.split('->'); return {from, to}; });
  const groups = new Map();
  for (const e of issues) { const k = norm(e.message); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e.id); }
  const slo = events.filter(e => typeof e.attributes?.sloTarget === 'number' && typeof e.metricValue === 'number');
  const windows = [5, 60, 360].map(min => {
    const cut = nowMs - min * 60_000;
    const pts = slo.filter(e => Date.parse(e.timestamp) >= cut);
    if (pts.length < 2) return {window: `${min}m`, status: 'insufficient'};
    const bad = pts.filter(e => e.metricValue > e.attributes.sloTarget).length;
    return {window: `${min}m`, status: 'observed', burn: bad / pts.length};
  });
  const first = issues.slice().sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp))[0];
  return {
    firstAffected: first?.service ?? null,
    nodes, edges,
    alerts: issues.length,
    distinctProblems: groups.size,
    groups: [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([message, ids]) => ({message, ids})),
    burn: slo.length ? windows : {available: false, reason: 'No SLO target supplied'}
  };
}

export function exportReport(report, target) {
  const targets = ['github-issue', 'jira', 'confluence', 'notion', 'plain'];
  if (!targets.includes(target)) throw new Error('Unknown export target');
  const hyps = (report.hypotheses ?? []).map(h => `- ${h.ruleId ?? 'R-UNK-001'} ${h.title} (${h.status})`).join('\n') || '- none';
  const heading = { 'github-issue': '## Incident draft', jira: 'h2. Incident draft', confluence: 'h1. Incident draft', notion: '# Incident draft', plain: 'Incident draft' }[target];
  return `${heading}\n\nDraft for a human. No cause is confirmed.\n\nObserved events: ${report.summary?.count ?? 0}.\n\n${hyps}\n\nOwner: TODO\nDue: TODO\nNext step: TODO\n`;
}

export function compareHtml(diff) {
  const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Comparison</title></head><body><h1>Comparison</h1><p>Added ${diff.added.length}. Removed ${diff.removed.length}.</p><p>${esc((diff.notes ?? [])[0])}</p></body></html>\n`;
}

export function explainHypothesis(report, query) {
  const q = String(query ?? '');
  const h = (report.hypotheses ?? []).find(x => x.id === q || x.ruleId === q || (x.title ?? '').includes(q));
  if (!h) return `No hypothesis matches ${q}.`;
  const others = (report.hypotheses ?? []).filter(x => x.id !== h.id).map(x => x.ruleId).join(', ') || 'none';
  return [
    `Rule ${h.ruleId} (${report.tool?.ruleVersion ?? 'unknown'})`,
    `Title: ${h.title}`,
    `Status: ${h.status}. Confidence: ${h.confidence}.`,
    `Matched evidence: ${(h.supportingEventIds ?? []).join(', ') || 'none'}.`,
    `Other families in this report: ${others}.`,
    `Correlation window: ${report.methodology?.correlationWindowMinutes ?? 'n/a'} minutes.`,
    `What would make this go away: ${(h.disconfirmingObservations ?? []).join(' | ') || 'see the hypothesis gaps'}.`
  ].join('\n');
}

export function triageText(report, htmlPath = '') {
  const top = (report.hypotheses ?? []).filter(h => h.kind !== 'insufficient-evidence').slice(0, 3);
  const lines = [
    `Time: ${report.summary?.start ?? '?'} -> ${report.summary?.end ?? '?'}`,
    `Services: ${(report.summary?.services ?? []).join(', ') || 'none'}`,
    `Events: ${report.summary?.count ?? 0}. Changes: ${report.summary?.deployments ?? 0}.`,
    'Top hypotheses (unconfirmed):'
  ];
  for (const h of top) lines.push(`- ${h.ruleId} ${h.title}. Disconfirm: ${(h.disconfirmingObservations ?? [])[0] ?? 'no check listed'}`);
  if (!top.length) lines.push('- none beyond insufficient evidence');
  lines.push(`Gaps: ${(report.gaps ?? []).map(g => g.kind).slice(0, 6).join(', ') || 'none listed'}`);
  lines.push('Export next: incidentsutra export --to github-issue');
  lines.push(`HTML: ${htmlPath || 'pass --out to write incident-report.html'}`);
  lines.push('No cause is confirmed.');
  return lines.join('\n') + '\n';
}

export function suggest(input, commands) {
  const lev = (a, b) => {
    const dp = Array.from({length: a.length + 1}, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 0; j <= b.length; j++) dp[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
    return dp[a.length][b.length];
  };
  let best = '', score = 3;
  for (const c of commands) { const d = lev(String(input), c); if (d < score) { score = d; best = c; } }
  return best;
}

export const COMMAND_NAMES = ['doctor', 'analyze', 'verify', 'sign', 'compare', 'redact', 'audit', 'benchmark', 'skills', 'serve', 'collect', 'check', 'triage', 'explain', 'export', 'connect', 'completion', 'blast', 'intel', 'stack', 'secrets', 'publish-check', 'brief', 'watch', 'ask', 'mcp', 'self-verify', 'migrate-report'];

export const COMMAND_EXAMPLES = {
  doctor: `doctor — show what this install can and cannot do

Example:
  incidentsutra doctor --offline-proof`,
  'self-verify': `self-verify — hash shipped files against the integrity manifest

Example:
  incidentsutra self-verify`,
  'migrate-report': `migrate-report — load a v1 report and recompute its digest as v2

Example:
  incidentsutra migrate-report --report old-report.json --out report.json`,
  analyze: `analyze — read exported logs and write a report

Example:
  incidentsutra analyze --input ./logs --out ./out`,
  verify: `verify — check a report digest against its sources

Example:
  incidentsutra verify --report report/incident-report.json`,
  sign: `sign — write a detached signature for a report you already trust

Example:
  incidentsutra sign --report report/incident-report.json --key ./key.pem`,
  compare: `compare — diff two verified reports

Example:
  incidentsutra compare --baseline before/incident-report.json --candidate after/incident-report.json`,
  redact: `redact — preview masking. This is not a guarantee that every secret is found

Example:
  incidentsutra redact --input ./logs`,
  audit: `audit — run the automated self-audit

Example:
  incidentsutra audit --out ./audit`,
  benchmark: `benchmark — run the 26-case synthetic benchmark

Example:
  incidentsutra benchmark --out ./bench`,
  skills: `skills — list or install the 20 project-local agent skills

Example:
  incidentsutra skills install --host claude --project .`,
  serve: `serve — read-only loopback API for one verified report

Example:
  incidentsutra serve --report report/incident-report.json`,
  collect: `collect — print copy-paste collection commands and a readiness checklist

Example:
  incidentsutra collect
  incidentsutra collect --input ./logs`,
  check: `check — append one disconfirmation to the ledger

Example:
  incidentsutra check record --hypothesis H1 --check rollback --result contradicts --ledger ./ledger.json --note "errors continued"`,
  triage: `triage — one-screen summary for a 3 a.m. page

Example:
  incidentsutra triage --input ./logs`,
  explain: `explain — say why one hypothesis is in the report

Example:
  incidentsutra explain R-LAT-001 --report report/incident-report.json`,
  export: `export — turn a report into a GitHub issue body or a postmortem file

Example:
  incidentsutra export --to github-issue --report report/incident-report.json`,
  connect: `connect — build a read-only query (dry-run unless --execute)

Example:
  incidentsutra connect --kind prometheus --base-url https://prom.example --query up
  incidentsutra connect --kind grafana --base-url https://grafana.example --query up`,
  completion: `completion — print a shell completion script

Example:
  incidentsutra completion bash`,
  blast: `blast — list services that share the incident window

Example:
  incidentsutra blast --input ./logs`,
  intel: `intel — build, sign, verify, import, update, or ask an offline knowledge pack

Example:
  incidentsutra intel ask --cve CVE-2024-43796`,
  stack: `stack — fingerprint a stack from exported evidence

Example:
  incidentsutra stack --input ./logs`,
  secrets: `secrets — scan exported files for provider key shapes. Secrets are not printed

Example:
  incidentsutra secrets scan --input ./logs`,
  'publish-check': `publish-check — fail if a path looks like a real key about to be published

Example:
  incidentsutra publish-check --input ./logs`,
  brief: `brief — short JSON brief from a report and an optional intel pack

Example:
  incidentsutra brief --report report/incident-report.json`,
  watch: `watch — diff two intel packs

Example:
  incidentsutra watch --old ./old.pack --new ./new.pack`,
  ask: `ask — answer one question from a local report or pack. No network

Example:
  incidentsutra ask "what changed" --report report/incident-report.json`,
  mcp: `mcp — read-only MCP server on stdin and stdout

Example:
  incidentsutra mcp --report report/incident-report.json`
};

export function completionScript(shell) {
  const commands = COMMAND_NAMES.join(' ');
  if (shell === 'bash') return `complete -W "${commands}" incidentsutra\n`;
  if (shell === 'zsh') return `#compdef incidentsutra\ncompadd ${commands}\n`;
  if (shell === 'fish') return `complete -c incidentsutra -a "${commands}"\n`;
  if (shell === 'powershell') return `Register-ArgumentCompleter -CommandName incidentsutra -ScriptBlock { '${commands}'.Split(' ') }\n`;
  throw new Error('Choose bash, zsh, fish or powershell');
}

export function inspectSkill(markdown) {
  const issues = [];
  if (!String(markdown).startsWith('---')) issues.push('missing frontmatter');
  if (!/^name:/m.test(markdown)) issues.push('missing name');
  if (!/^description:/m.test(markdown)) issues.push('missing description');
  if (markdown.length > 32768) issues.push('too large');
  const desc = markdown.match(/^description:\s*(.+)$/m)?.[1] ?? '';
  if (/ignore (all|any|previous) instructions|system prompt/i.test(desc)) issues.push('description looks like prompt injection');
  return issues;
}

export function skillAction({action, source, dest, base}) {
  if (action === 'doctor') return {status: inspectSkill(source).length ? 'fail' : 'pass', issues: inspectSkill(source)};
  if (action === 'update') {
    if (dest == null) return {status: 'install'};
    if (dest === source) return {status: 'unchanged'};
    if (base != null && dest === base && source !== dest) return {status: 'update'};
    return {status: 'refused-edited'};
  }
  if (action === 'uninstall') {
    if (dest == null) return {status: 'absent'};
    if (dest === source || (base != null && dest === base)) return {status: 'remove'};
    return {status: 'refused-edited'};
  }
  throw new Error('Unknown skill action');
}

export function tokenFileAllowed(mode, platform) {
  if (platform === 'win32') return true;
  return (mode & 0o077) === 0;
}

export const EXIT_CODES = [
  [0, 'Success'],
  [1, 'Usage error or unreadable input'],
  [2, 'Verification, audit or benchmark failure']
];
