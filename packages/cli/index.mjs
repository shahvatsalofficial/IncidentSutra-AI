#!/usr/bin/env node
import {promises as fs} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {loadEvents, redact, newRedactionStats, sha256, MAX_EVENTS, MAX_FILE_BYTES} from '../core/ingest.mjs';
import {prepareOut, writePrivate} from '../core/output.mjs';
import {signDetached, verifyDetached} from '../core/signature.mjs';
import {analyzeIncident, toMarkdown, toHTML, toPostmortem, toHypothesisRegister, verifyReport, verifySources, compareReports} from '../core/analyze.mjs';
import {runBenchmark} from '../core/benchmark.mjs';
import {runAudit} from '../core/audit.mjs';
import {auditToMarkdown, auditToHTML} from '../reporter/audit.mjs';
import {startServer} from '../server/index.mjs';
import {TOOL} from '../core/meta.mjs';
import {STACKS, stackSyntaxOk, readiness, appendLedger, verifyLedger, ruledOut, runRealCorpus, shareSafe, provenanceStatement, scaleCeiling, blastRadius, exportReport, compareHtml, explainHypothesis, triageText, suggest, completionScript, skillAction, tokenFileAllowed, EXIT_CODES, COMMAND_NAMES, COMMAND_EXAMPLES} from '../core/release040.mjs';
import {runConnector} from '../connectors/client.mjs';
import {buildPack, packBytes, signPack, verifyPack, importPack, loadStored, thirdPartyNotices, DEFAULT_MAX_AGE_DAYS} from '../intel/pack.mjs';
import {answerAdvisory} from '../intel/advisory.mjs';
import {ingestSource, mergeRecords} from '../intel/sources.mjs';
import {runIntel} from '../intel/analysis.mjs';
import {detectStack, matchAdvisories, checkEol} from '../intel/stack.mjs';
import {scanPath, scanGitLog, publishCheck, runbooksFor, rawSecrets, PROVIDERS} from '../intel/secrets.mjs';
import {findingsToSarif} from '../core/sarif.mjs';
import {brief, watchDigest, digestMarkdown, ask, serveStdio} from '../intel/assistant.mjs';
import {updateIntel, leakWatch} from '../intel/network.mjs';
import {message} from '../i18n/messages.mjs';
import {migrateReport, offlineProofView, scanPackages, verifyManifest} from '../core/supply.mjs';

const COMMANDS = COMMAND_NAMES;

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const args = process.argv.slice(2);
const command = args[0] ?? 'help';
const value = (key, dflt) => { const i = args.indexOf(key); return i >= 0 && args[i + 1] !== undefined && !args[i + 1].startsWith('--') ? args[i + 1] : dflt; };
const flag = key => args.includes(key);
function htmlOpts() {
  return {lang: value('--lang', 'en'), shareSafe: flag('--share-safe'), localTime: flag('--local-time'), timeZone: value('--time-zone', ''), interactive: flag('--interactive')};
}
export const HOSTS = {claude: '.claude/skills', cursor: '.cursor/skills', codex: '.agents/skills', agents: '.agents/skills', gemini: '.gemini/skills', antigravity: '.agents/skills', copilot: '.github/skills'};

function usage() {
  console.log(`IncidentSutra AI ${TOOL.version} — evidence-first, offline incident intelligence

Usage:
  incidentsutra doctor [--offline-proof]
  incidentsutra self-verify
  incidentsutra migrate-report --report <incident-report.json> [--out <file>]
  incidentsutra analyze --input <file-or-folder> --out <directory> [--window-minutes 15] [--synthetic] [--max-events N] [--max-bytes N] [--time-format epoch-s|epoch-ms|epoch-ns|apache|syslog] [--allow-space-time] [--assume-offset ±HH:MM] [--assume-year YYYY] [--keep-network-ids] [--force] [--umask-ok] [--lang en|hi|es|pt|ja|de] [--local-time] [--time-zone Area/City] [--interactive] [--share-safe]
  incidentsutra verify --report <incident-report.json> [--input <original-telemetry>] [--key <public.pem>] [--signature <file>] [--require-signature]
  incidentsutra sign --report <incident-report.json> --key <private.pem>
  incidentsutra compare --baseline <report.json> --candidate <report.json>
  incidentsutra redact --input <file-or-folder>          preview what would be masked (prints counts only)
  incidentsutra audit [--out <directory>]                run the automated self-audit (writes JSON, MD, HTML)
  incidentsutra benchmark [--out <directory>]            run the 26-case synthetic benchmark
  incidentsutra skills list
  incidentsutra skills install --host claude|cursor|antigravity|codex|gemini|copilot|agents --project <directory>
  incidentsutra serve --report <incident-report.json> [--port 0] [--token-file <path>] [--print-token]
  incidentsutra collect [--input <file-or-folder>]
  incidentsutra check record --hypothesis <id> --check <name> --result supports|contradicts|inconclusive --ledger <file> [--note <text>] [--evidence <file>] [--at <iso>]
  incidentsutra triage --input <file-or-folder> [--out <directory>] [--format text|json] [--no-color]
  incidentsutra explain <hypothesis-id-or-rule> --report <incident-report.json>
  incidentsutra export --report <incident-report.json> --to github-issue|jira|confluence|notion|plain
  incidentsutra connect --kind prometheus|loki|sentry|cloudwatch|elasticsearch|opensearch|grafana --base-url <https-url> [--query <text>] [--execute]
  incidentsutra completion bash|zsh|fish|powershell
  incidentsutra blast --input <file-or-folder>
  incidentsutra analyze ... [--intel <pack.json|store>] [--intel-key <public.pem>] [--require-signed-intel] [--security]
  incidentsutra intel build --manifest <file> --out <pack.json> | sign --pack <pack> --key <private.pem> | verify --pack <pack> [--key <public.pem>] [--require-signature]
  incidentsutra intel ask --cve <CVE-or-GHSA> [--pack <pack.json>]
  incidentsutra intel import --pack <pack> [--store <dir>] [--key <public.pem>] [--require-signature] [--force] | status [--store <dir>] [--max-age-days 14]
  incidentsutra intel update --allow-network --url <https-url> --key <public.pem> [--store <dir>]
  incidentsutra stack --input <file-or-folder> [--intel <pack>]
  incidentsutra secrets scan --input <path> [--git-log <file>] | watch --input <path> --allow-network --endpoint <https-url>
  incidentsutra publish-check --input <path> [--git-log <file>] [--format json|sarif]      exits 2 when a key is found
  incidentsutra brief --report <report.json> [--intel <pack>] [--previous <pack>]
  incidentsutra watch --old <pack> --new <pack> [--report <report.json>] [--out <directory>]
  incidentsutra ask "<question>" --intel <pack> [--report <report.json>]
  incidentsutra mcp --report <report.json> [--intel <pack>]          read-only MCP server on stdio
  incidentsutra --version

Examples:
  incidentsutra triage --input ./logs --out ./out
  incidentsutra check record --hypothesis H1 --check rollback --result contradicts --ledger ./ledger.json --note "errors continued"

Exit codes:
${EXIT_CODES.map(([c, n]) => `  ${c}  ${n}`).join('\n')}
Color: this CLI prints no ANSI color. NO_COLOR and --no-color are accepted.
Default path is offline. connect opens a socket only with --execute. Sigstore keyless signing is not in this tool.
Did you mean: unknown commands suggest the nearest command when the edit distance is under 3.`);
}

function commandExample(name) {
  const block = COMMAND_EXAMPLES[name];
  if (!block) return false;
  console.log(block);
  return true;
}

const json = async file => JSON.parse(await fs.readFile(path.resolve(file), 'utf8'));
const contained = (root, target) => { const r = path.relative(root, target); return !r.startsWith('..') && !path.isAbsolute(r); };
function intOpt(key, dflt, min, max) {
  const n = Number(value(key, String(dflt)));
  if (!Number.isInteger(n) || n < min || n > max) throw new Error(`${key} must be an integer from ${min} to ${max}`);
  return n;
}
function timeOpts() {
  const time = {formats: ['rfc3339']};
  const tf = value('--time-format');
  if (tf) {
    if (!['epoch-s', 'epoch-ms', 'epoch-ns', 'apache', 'syslog'].includes(tf)) throw new Error('--time-format must be epoch-s, epoch-ms, epoch-ns, apache, or syslog');
    time.formats.push(tf);
  }
  if (flag('--allow-space-time')) time.allowSpace = true;
  const off = value('--assume-offset');
  if (off) {
    if (!/^[+-]\d{2}:\d{2}$/.test(off)) throw new Error('--assume-offset must be ±HH:MM');
    time.assumeOffset = off;
  }
  const year = value('--assume-year');
  if (year) time.assumeYear = Number(year);
  return time;
}

async function installSkills(host, project) {
  if (!host || !Object.hasOwn(HOSTS, host)) throw new Error('Unsupported host. Choose ' + Object.keys(HOSTS).join(', '));
  if (!project) throw new Error('--project is required');
  const abs = path.resolve(project), st = await fs.lstat(abs);
  if (!st.isDirectory() || st.isSymbolicLink()) throw new Error('Project must be a real directory');
  const targetRoot = path.join(abs, HOSTS[host]); let count = 0; const copied = [];
  for (const ent of (await fs.readdir(path.join(ROOT, 'skills'), {withFileTypes: true})).filter(x => x.isDirectory())) {
    if (!/^incidentsutra-[a-z0-9-]+$/.test(ent.name)) continue;
    const parent = path.join(targetRoot, ent.name), dest = path.join(parent, 'SKILL.md');
    if (!contained(abs, dest)) throw new Error('Install path escapes project');
    await fs.mkdir(parent, {recursive: true});
    const bytes = await fs.readFile(path.join(ROOT, 'skills', ent.name, 'SKILL.md'));
    const digest = sha256(bytes);
    const rel = `skills/${ent.name}/SKILL.md`;
    let manifest;
    try { manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'integrity-manifest.json'), 'utf8')); } catch { manifest = null; }
    if (manifest?.files && Object.hasOwn(manifest.files, rel) && manifest.files[rel] !== digest) {
      throw new Error(`Refusing skill ${ent.name}: hash does not match the integrity manifest`);
    }
    try {
      await fs.writeFile(dest, bytes, {flag: 'wx'});
    } catch (e) {
      if (e.code === 'EEXIST' || e.code === 'EISDIR') throw new Error(`Refusing to overwrite existing skill: ${dest}`);
      throw e;
    }
    copied.push({name: ent.name, sha256: digest});
    count++;
  }
  console.log(JSON.stringify({host, project: abs, installed: count, directory: HOSTS[host], files: copied}, null, 2));
}

const storeDir = () => path.resolve(value('--store', process.env.INCIDENTSUTRA_INTEL_DIR ?? '.incidentsutra/intel'));
async function publicKeyArg(key) { return key ? fs.readFile(path.resolve(key), 'utf8') : ''; }
// Loads and verifies a pack. A bad digest, or a bad signature against a supplied key, stops the run.
async function loadPackArg(arg) {
  const publicPem = await publicKeyArg(value('--intel-key', value('--key')));
  const maxAgeDays = intOpt('--max-age-days', DEFAULT_MAX_AGE_DAYS, 1, 3650);
  const requireSignature = flag('--require-signed-intel') || flag('--require-signature');
  let result, pack;
  if (arg === 'store') {
    result = await loadStored(storeDir(), {publicPem, requireSignature, maxAgeDays});
    pack = result.pack;
  } else {
    const file = path.resolve(arg), bytes = await fs.readFile(file);
    let signature = '';
    try { signature = await fs.readFile(value('--signature', file + '.sig'), 'utf8'); } catch { signature = ''; }
    result = verifyPack(bytes, {signature, publicPem, requireSignature, maxAgeDays});
    pack = result.ok ? JSON.parse(bytes.toString('utf8')) : null;
  }
  if (!result.ok) throw new Error(`Intel pack failed verification: ${result.issues.slice(0, 3).join('; ')}`);
  if (result.stale) console.error(`IncidentSutra warning: Intel pack as of ${result.meta.asOf} is ${result.meta.ageDays} days old (limit ${maxAgeDays}). Advisories and end-of-life data may be out of date.`);
  if (result.meta.synthetic) console.error('IncidentSutra warning: this Intel pack contains synthetic example records. Do not use it as real incident history.');
  return {pack, meta: {...result.meta, trust: result.trust}, result};
}

async function intelCommand() {
  const action = args[1];
  if (action === 'build') {
    const manifestPath = path.resolve(value('--manifest') ?? ''), out = value('--out');
    if (!value('--manifest') || !out) throw new Error('--manifest and --out are required');
    const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
    const parts = [], sources = [];
    for (const d of manifest.sources ?? []) {
      const file = path.resolve(path.dirname(manifestPath), String(d.file ?? ''));
      if (!contained(path.dirname(manifestPath), file)) throw new Error(`Source file escapes the manifest directory: ${d.id}`);
      const ingested = ingestSource(d, await fs.readFile(file));
      sources.push(ingested.source); parts.push(ingested.records);
    }
    const pack = buildPack({version: manifest.version, asOf: manifest.asOf, builtAt: manifest.builtAt ?? manifest.asOf, synthetic: manifest.synthetic, sources, records: mergeRecords(parts), builder: {name: TOOL.cli, version: TOOL.version}});
    const outPath = path.resolve(out);
    await fs.mkdir(path.dirname(outPath), {recursive: true});
    await fs.writeFile(outPath, packBytes(pack));
    await fs.writeFile(path.join(path.dirname(outPath), 'THIRD_PARTY_NOTICES.md'), thirdPartyNotices(pack));
    return console.log(JSON.stringify({pack: outPath, version: pack.version, asOf: pack.asOf, records: Object.fromEntries(Object.entries(pack.records).map(([k, v]) => [k, v.length])), notices: path.join(path.dirname(outPath), 'THIRD_PARTY_NOTICES.md')}, null, 2));
  }
  if (action === 'sign') {
    const packPath = path.resolve(value('--pack') ?? ''), key = value('--key');
    if (!value('--pack') || !key) throw new Error('--pack and --key are required');
    const bytes = await fs.readFile(packPath);
    if (!verifyPack(bytes).ok) throw new Error('Refusing to sign a pack that fails verification');
    await writePrivate(path.dirname(packPath), path.basename(packPath) + '.sig', signPack(bytes, await fs.readFile(path.resolve(key))) + '\n');
    return console.log(JSON.stringify({signature: packPath + '.sig', note: 'Detached Ed25519 over the exact pack bytes. You choose which public key to trust.'}, null, 2));
  }
  if (action === 'verify') {
    if (!value('--pack')) throw new Error('--pack is required');
    const {meta, result} = await loadPackArg(value('--pack')).catch(e => ({meta: null, result: {ok: false, trust: 'unverified', issues: [e.message]}}));
    console.log(JSON.stringify({ok: result.ok, trust: result.trust, issues: result.issues, stale: result.stale ?? false, meta}, null, 2));
    if (!result.ok) process.exitCode = 2;
    return;
  }
  if (action === 'import') {
    if (!value('--pack')) throw new Error('--pack is required');
    const file = path.resolve(value('--pack')), bytes = await fs.readFile(file);
    let signature = '';
    try { signature = await fs.readFile(value('--signature', file + '.sig'), 'utf8'); } catch { signature = ''; }
    const res = await importPack(storeDir(), bytes, {signature, publicPem: await publicKeyArg(value('--key')), requireSignature: flag('--require-signature'), force: flag('--force')});
    console.log(JSON.stringify({imported: res.imported, trust: res.trust, issues: res.issues, store: res.store ?? null, meta: res.meta}, null, 2));
    if (!res.imported) process.exitCode = 2;
    return;
  }
  if (action === 'status') {
    const maxAgeDays = intOpt('--max-age-days', DEFAULT_MAX_AGE_DAYS, 1, 3650);
    let res;
    try { res = await loadStored(storeDir(), {publicPem: await publicKeyArg(value('--key')), maxAgeDays}); } catch (e) { res = {ok: false, issues: [e.code === 'ENOENT' ? 'No pack imported yet. Run intel import.' : e.message]}; }
    console.log(JSON.stringify({ok: res.ok, trust: res.trust ?? 'unverified', stale: res.stale ?? null, maxAgeDays, meta: res.meta ?? null, issues: res.issues}, null, 2));
    if (!res.ok || res.stale) process.exitCode = 2;
    return;
  }
  if (action === 'update') {
    const res = await updateIntel({url: value('--url') ?? '', publicPem: await publicKeyArg(value('--key')), store: storeDir(), allowNetwork: flag('--allow-network'), allowLoopback: process.env.INCIDENTSUTRA_ALLOW_LOOPBACK === '1', allowHosts: process.env.INCIDENTSUTRA_ALLOW_LOOPBACK === '1' ? ['127.0.0.1', 'localhost', 'shahvatsalofficial.github.io'] : undefined, force: flag('--force')});
    console.log(JSON.stringify({imported: res.imported, trust: res.trust, issues: res.issues, meta: res.meta}, null, 2));
    if (!res.imported) process.exitCode = 2;
    return;
  }
  if (action === 'ask') {
    const id = value('--cve') || value('--id');
    if (!id) throw new Error('--cve or --id is required');
    const packPath = path.resolve(value('--pack') ?? path.join(ROOT, 'examples/intel/sample-pack.json'));
    const bytes = await fs.readFile(packPath);
    const checked = verifyPack(bytes);
    if (!checked.ok) throw new Error(`Intel pack failed verification: ${checked.issues.slice(0, 3).join('; ')}`);
    return console.log(answerAdvisory(JSON.parse(bytes.toString('utf8')), {id}).text);
  }
  throw new Error('Choose intel build, sign, verify, import, status, update or ask');
}

async function secretsInput() {
  const input = value('--input'), gitLog = value('--git-log');
  if (!input && !gitLog) throw new Error('--input or --git-log is required');
  let findings = [], files = 0, skipped = 0;
  if (input) { const r = await scanPath(input); findings = r.findings; files = r.files; skipped = r.skipped; }
  if (gitLog) findings.push(...scanGitLog(await fs.readFile(path.resolve(gitLog), 'utf8'), {}));
  return {findings, files, skipped};
}

export async function main() {
  if (command === '--version' || command === '-v' || command === 'version') {
    if (!process.env.NO_COLOR && !flag('--no-color')) console.error(`IncidentSutra AI\n${message(value('--lang', 'en'), 'banner')}`);
    return console.log(TOOL.version);
  }
  if (command === 'help' && args[1] && commandExample(args[1])) return;
  if (flag('--help') && commandExample(command)) return;
  if (command === 'help' || flag('--help') || flag('-h')) return usage();
  if (command === 'doctor') {
    if (flag('--offline-proof')) {
      const scan = await scanPackages(ROOT);
      return console.log(JSON.stringify(offlineProofView(scan), null, 2));
    }
    const body = {
      name: TOOL.name, version: TOOL.version, ruleVersion: TOOL.ruleVersion, runtime: process.version, offline: true, aiApiKeyRequired: false, platform: process.platform,
      capabilities: ['json/jsonl/csv/log and OTLP logs, metrics and spans', 'strict RFC3339 plus opt-in epoch, Apache and syslog time', 'competing hypotheses with contradictions', 'read-only diagnostics catalogue (never executed)', 'MD, HTML, JSON and postmortem reports', 'report digest verification, source re-hash, optional Ed25519 detached signature', 'redaction preview', 'automated self-audit', '26-case synthetic benchmark', 'read-only loopback API', '20 project-local Agent Skills'],
      notImplemented: ['live observability connectors', 'LLM inference', 'production remediation', 'multi-tenant server', 'Sigstore keyless signing', 'verified native activation in every IDE', 'live secret verification (--verify-live)', 'official hosted signed intel pack', 'VS Code Marketplace listing', 'Open VSX listing', 'Homebrew tap', 'Scoop bucket', 'winget package'],
      optionalPackages: ['packages/connectors (dry-run unless connect --execute)']
    };
    if (flag('--bench')) {
      const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'is-bench-'));
      try {
        const lines = Array.from({length: 2000}, (_, i) => JSON.stringify({timestamp: '2026-11-10T20:00:00.000Z', type: 'info', service: 's', message: `ok ${i}`})).join('\n') + '\n';
        await fs.writeFile(path.join(dir, 'n.jsonl'), lines);
        const t0 = process.hrtime.bigint();
        const loaded = await loadEvents(dir, {maxEvents: 100});
        body.bench = {...scaleCeiling(), sampleLines: 2000, retained: loaded.events.length, sampleMs: Math.round(Number(process.hrtime.bigint() - t0) / 1e6)};
      } finally { await fs.rm(dir, {recursive: true, force: true}); }
    }
    return console.log(JSON.stringify(body, null, 2));
  }
  if (command === 'analyze') {
    const input = value('--input'), out = value('--out');
    if (!input || !out) throw new Error('--input and --out are required');
    const wm = Number(value('--window-minutes', '15'));
    if (!Number.isFinite(wm)) throw new Error('--window-minutes must be a number');
    let ledgerRuled;
    if (flag('--ledger')) {
      const entries = JSON.parse(await fs.readFile(path.resolve(value('--ledger')), 'utf8'));
      const checked = verifyLedger(entries);
      if (!checked.ok) throw new Error(`Ledger failed verification: ${checked.reason}`);
      ledgerRuled = ruledOut(entries);
    }
    const data = await loadEvents(input, {
      maxEvents: intOpt('--max-events', MAX_EVENTS, 1, 1_000_000),
      maxBytes: intOpt('--max-bytes', MAX_FILE_BYTES, 1, 512_000_000),
      time: timeOpts(),
      keepNetworkIds: flag('--keep-network-ids')
    });
    let intel;
    if (value('--intel') || flag('--security')) {
      const loaded = value('--intel') ? await loadPackArg(value('--intel')) : {pack: null, meta: null};
      intel = runIntel(data, {pack: loaded.pack, meta: loaded.meta, security: flag('--security')});
    }
    const report = analyzeIncident(data, {windowMinutes: wm, synthetic: flag('--synthetic'), ruledOut: ledgerRuled, intel});
    const output = await prepareOut(path.resolve(out), {force: flag('--force')});
    const umaskOk = flag('--umask-ok');
    const write = (name, content) => writePrivate(output, name, content, {umaskOk});
    const outputs = [];
    outputs.push(await write('incident-report.json', JSON.stringify(report, null, 2) + '\n'));
    outputs.push(await write('incident-report.md', toMarkdown(report)));
    outputs.push(await write('incident-report.html', toHTML(report, htmlOpts())));
    outputs.push(await write('normalized-events.jsonl', report.events.map(e => JSON.stringify(e)).join('\n') + '\n'));
    outputs.push(await write('incident-timeline.json', JSON.stringify(report.timeline, null, 2) + '\n'));
    outputs.push(await write('hypothesis-register.md', toHypothesisRegister(report)));
    outputs.push(await write('postmortem-draft.md', toPostmortem(report)));
    if (report.ingestionErrors.length || report.skippedInputs.length || report.duplicatesDropped.length || data.partial) outputs.push(await write('ingestion-errors.json', JSON.stringify({rejected: report.ingestionErrors, skipped: report.skippedInputs, duplicatesDropped: report.duplicatesDropped, partial: data.partial, dropped: data.dropped}, null, 2) + '\n'));
    outputs.push(await write('provenance.json', JSON.stringify({schema: 'incidentsutra.provenance.v1', reportId: report.reportId, tool: report.tool, inputs: report.sources, outputs, notice: 'SHA-256 hashes detect accidental change. They are not a signature, attestation or chain of custody.'}, null, 2) + '\n'));
    if (data.partial) console.error(`IncidentSutra warning: input truncated. recordsNotIngested=${data.dropped.events} unreadBytes=${data.dropped.bytes}. Report is partial.`);
    console.log(JSON.stringify({out: output, files: outputs.map(o => o.file), partial: data.partial, reportId: report.reportId, ...report.summary, hypotheses: report.hypotheses.length, contradictions: report.contradictions.length, gaps: report.gaps.map(g => g.kind), redactions: report.privacy.redactions, decision: report.decision.status}, null, 2));
    return;
  }
  if (command === 'verify') {
    const rp = value('--report'); if (!rp) throw new Error('--report is required');
    const reportPath = path.resolve(rp);
    const reportBytes = await fs.readFile(reportPath);
    const report = JSON.parse(reportBytes.toString('utf8'));
    const result = verifyReport(report);
    if (value('--identity')) {
      result.ok = false;
      result.issues.push('Sigstore keyless verify is not implemented. Verify a local Ed25519 public key with --key, or check a Sigstore bundle with sigstore-cli outside this tool.');
      console.log(JSON.stringify(result, null, 2));
      process.exitCode = 2;
      return;
    }
    const key = value('--key');
    if (key || flag('--require-signature')) {
      const sigPath = value('--signature', reportPath + '.sig');
      let sig = '';
      try { sig = await fs.readFile(sigPath, 'utf8'); } catch { sig = ''; }
      let publicPem = '';
      try { if (key) publicPem = await fs.readFile(key, 'utf8'); } catch { publicPem = ''; }
      if (publicPem && sig && verifyDetached(reportBytes, sig, publicPem)) result.integrity = 'signed';
      if (flag('--require-signature') && result.integrity !== 'signed') {
        result.ok = false;
        result.issues.push('Signature required. A matching digest is intact-but-unsigned and is not authentic.');
      }
    }
    if (result.ok && value('--input')) { const s = await verifySources(report, value('--input')); result.sources = s; if (!s.ok) { result.ok = false; result.issues.push(...s.issues); } }
    console.log(JSON.stringify(result, null, 2)); if (!result.ok) process.exitCode = 2; return;
  }
  if (command === 'sign') {
    const rp = value('--report'), key = value('--key');
    if (!rp || !key) throw new Error('--report and --key are required');
    const reportPath = path.resolve(rp);
    const reportBytes = await fs.readFile(reportPath);
    const sig = signDetached(reportBytes, await fs.readFile(path.resolve(key)));
    const written = await writePrivate(path.dirname(reportPath), path.basename(reportPath) + '.sig', sig + '\n');
    const statement = provenanceStatement({report: JSON.parse(reportBytes.toString('utf8')), reportSha256: sha256(reportBytes)});
    const statementFile = await writePrivate(path.dirname(reportPath), path.basename(reportPath) + '.intoto.json', JSON.stringify(statement, null, 2) + '\n');
    console.log(JSON.stringify({signature: path.join(path.dirname(reportPath), written.file), statement: path.join(path.dirname(reportPath), statementFile.file), integrity: 'signed', note: 'Detached Ed25519 over the exact report bytes, plus an in-toto-style statement. Not Sigstore and not a chain of custody.'}, null, 2));
    return;
  }
  if (command === 'compare') {
    const base = value('--baseline'), cand = value('--candidate'); if (!base || !cand) throw new Error('--baseline and --candidate are required');
    const [a, b] = await Promise.all([json(base), json(cand)]);
    if (!verifyReport(a).ok || !verifyReport(b).ok) throw new Error('Invalid baseline or candidate report');
    const diff = compareReports(a, b);
    if (value('--format') === 'html') return console.log(compareHtml(diff));
    return console.log(JSON.stringify(diff, null, 2));
  }
  if (command === 'redact') {
    if (flag('--share-safe')) {
      const policy = JSON.parse(await fs.readFile(path.resolve(value('--policy')), 'utf8'));
      const key = await fs.readFile(path.resolve(value('--key')));
      const safe = shareSafe(await json(value('--report')), policy, key);
      const out = value('--out');
      let written = null;
      if (out) { const d = await prepareOut(path.resolve(out), {force: flag('--force')}); written = await writePrivate(d, 'share-safe.json', JSON.stringify(safe.report, null, 2) + '\n', {umaskOk: flag('--umask-ok')}); }
      return console.log(JSON.stringify({coverage: safe.coverage, out: written?.file ?? null}, null, 2));
    }
    const input = value('--input'); if (!input) throw new Error('--input is required');
    const data = await loadEvents(input), stats = newRedactionStats();
    for (const e of data.events) redact(e.message, stats);
    return console.log(JSON.stringify({events: data.events.length, redactionsAppliedAtIngest: data.redaction.count, byKind: data.redaction.byKind, policy: data.redaction.policy, note: 'Counts only; no raw values printed. Review the generated report before sharing.'}, null, 2));
  }
  if (command === 'benchmark') {
    const b = runBenchmark(), out = value('--out');
    if (out) { const d = await prepareOut(path.resolve(out), {force: flag('--force')}); await writePrivate(d, 'benchmark.json', JSON.stringify(b, null, 2) + '\n', {umaskOk: flag('--umask-ok')}); }
    const payload = {cases: b.cases, casesPassed: b.casesPassed, expectations: b.expectations, expectationsPassed: b.expectationsPassed, labelProvenance: b.labelProvenance, failed: b.results.filter(r => !r.pass).map(r => r.id)};
    if (value('--corpus') === 'real') payload.real = runRealCorpus(analyzeIncident);
    console.log(JSON.stringify(payload, null, 2));
    if (b.casesPassed !== b.cases) process.exitCode = 2; return;
  }
  if (command === 'audit') {
    const a = await runAudit({root: ROOT}), out = value('--out');
    if (out) {
      const d = await prepareOut(path.resolve(out), {force: flag('--force')});
      const umaskOk = flag('--umask-ok');
      await writePrivate(d, 'audit-report.json', JSON.stringify(a, null, 2) + '\n', {umaskOk});
      await writePrivate(d, 'audit-report.md', auditToMarkdown(a), {umaskOk});
      await writePrivate(d, 'audit-report.html', auditToHTML(a), {umaskOk});
    }
    console.log(JSON.stringify({verdict: a.verdict, ...a.counts, failed: a.checks.filter(c => c.status === 'fail').map(c => `${c.id}: ${c.detail}`), out: out ? path.resolve(out) : null}, null, 2));
    if (a.verdict === 'FAIL') process.exitCode = 2; return;
  }
  if (command === 'skills') {
    const action = args[1];
    if (action === 'list') return console.log((await fs.readdir(path.join(ROOT, 'skills'))).sort().join('\n'));
    if (action === 'install') return installSkills(value('--host'), value('--project'));
    if (action === 'doctor' || action === 'update' || action === 'uninstall') {
      const names = (await fs.readdir(path.join(ROOT, 'skills'), {withFileTypes: true})).filter(x => x.isDirectory()).map(x => x.name).sort();
      const project = value('--project');
      const host = value('--host');
      const rows = [];
      for (const name of names) {
        const source = await fs.readFile(path.join(ROOT, 'skills', name, 'SKILL.md'), 'utf8');
        if (action === 'doctor') { rows.push({name, ...skillAction({action, source})}); continue; }
        if (!project || !host || !Object.hasOwn(HOSTS, host)) throw new Error('--project and a known --host are required');
        const destPath = path.join(path.resolve(project), HOSTS[host], name, 'SKILL.md');
        const basePath = destPath + '.incidentsutra-base';
        let dest = null, base = null;
        try { dest = await fs.readFile(destPath, 'utf8'); } catch { dest = null; }
        try { base = await fs.readFile(basePath, 'utf8'); } catch { base = null; }
        const plan = skillAction({action, source, dest, base});
        if (plan.status === 'install' || plan.status === 'update') {
          await fs.mkdir(path.dirname(destPath), {recursive: true});
          await fs.writeFile(destPath, source);
          await fs.writeFile(basePath, source);
        } else if (plan.status === 'remove') {
          await fs.rm(destPath, {force: true});
          await fs.rm(basePath, {force: true});
        }
        rows.push({name, ...plan});
      }
      return console.log(JSON.stringify({action, results: rows}, null, 2));
    }
    throw new Error('Choose skills list, install, doctor, update or uninstall');
  }
  if (command === 'serve') {
    const rp = value('--report'), port = Number(value('--port', '0')); if (!rp) throw new Error('--report is required');
    if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Invalid port');
    const report = await json(rp); if (!verifyReport(report).ok) throw new Error('Invalid report');
    let token = process.env.INCIDENTSUTRA_TOKEN ?? '';
    const tokenFile = value('--token-file');
    if (tokenFile) {
      const st = await fs.stat(path.resolve(tokenFile));
      if (!tokenFileAllowed(st.mode, process.platform)) throw new Error('token file must not be group or world readable');
      token = (await fs.readFile(path.resolve(tokenFile), 'utf8')).trim();
    } else if (!token && flag('--print-token')) {
      token = randomBytes(24).toString('hex');
      console.error('Local token printed once. Store it outside the report.');
      console.error(token);
    }
    if (!token || token.length < 24) throw new Error('Set INCIDENTSUTRA_TOKEN with at least 24 random characters');
    const server = await startServer({report, port, token, accessLog: true, log: line => console.error(line)});
    console.log(`IncidentSutra read-only API: http://127.0.0.1:${server.address().port}`); return;
  }
  if (command === 'collect') {
    const bad = STACKS.filter(s => !stackSyntaxOk(s));
    if (bad.length) throw new Error('A collection command failed the syntax check');
    const body = {stacks: STACKS, note: 'Commands are templates. This tool does not run them.'};
    if (value('--input')) {
      const data = await loadEvents(value('--input'), {time: timeOpts()});
      body.readiness = readiness(analyzeIncident(data, {}));
    }
    return console.log(JSON.stringify(body, null, 2));
  }
  if (command === 'check') {
    if (args[1] !== 'record') throw new Error('Choose check record');
    const ledgerPath = path.resolve(value('--ledger'));
    let entries = [];
    try { entries = JSON.parse(await fs.readFile(ledgerPath, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    const next = appendLedger(entries, {hypothesis: value('--hypothesis'), check: value('--check'), result: value('--result'), note: value('--note', ''), evidence: value('--evidence', ''), at: value('--at')});
    await fs.mkdir(path.dirname(ledgerPath), {recursive: true});
    await fs.writeFile(ledgerPath, JSON.stringify(next, null, 2) + '\n');
    return console.log(JSON.stringify({ok: verifyLedger(next).ok, entries: next.length, ruledOut: ruledOut(next), confirmed: false}, null, 2));
  }
  if (command === 'triage') {
    const input = value('--input'); if (!input) throw new Error('--input is required');
    console.error('triage: reading input');
    const data = await loadEvents(input, {time: timeOpts(), maxEvents: intOpt('--max-events', MAX_EVENTS, 1, 1_000_000)});
    const report = analyzeIncident(data, {synthetic: flag('--synthetic')});
    let htmlPath = '';
    const out = value('--out');
    if (out) {
      const output = await prepareOut(path.resolve(out), {force: flag('--force')});
      await writePrivate(output, 'incident-report.html', toHTML(report, htmlOpts()), {umaskOk: flag('--umask-ok')});
      await writePrivate(output, 'incident-report.json', JSON.stringify(report, null, 2) + '\n', {umaskOk: flag('--umask-ok')});
      htmlPath = path.join(output, 'incident-report.html');
    }
    const summary = {summary: report.summary, hypotheses: report.hypotheses.slice(0, 3).map(h => ({ruleId: h.ruleId, title: h.title, status: h.status})), gaps: report.gaps.map(g => g.kind), html: htmlPath};
    const text = triageText(report, htmlPath);
    console.error('triage: summary ready');
    if (value('--format', 'text') === 'json') return console.log(JSON.stringify(summary, null, 2));
    if (flag('--no-color') || process.env.NO_COLOR) return console.log(text.replace(/\u001b\[[0-9;]*m/g, ''));
    return console.log(text);
  }
  if (command === 'explain') {
    const report = await json(value('--report'));
    return console.log(explainHypothesis(report, args[1]));
  }
  if (command === 'export') {
    const report = await json(value('--report'));
    const text = exportReport(report, value('--to'));
    const out = value('--out');
    if (out) { const d = await prepareOut(path.resolve(out), {force: flag('--force')}); await writePrivate(d, `export-${value('--to')}.md`, text, {umaskOk: flag('--umask-ok')}); }
    return console.log(text);
  }
  if (command === 'connect') {
    const kind = value('--kind'), baseUrl = value('--base-url');
    if (!kind || !baseUrl) throw new Error('--kind and --base-url are required');
    const result = await runConnector(kind, {baseUrl, query: value('--query'), org: value('--org'), project: value('--project'), timeoutMs: 5000, maxBytes: 1_000_000}, {dryRun: !flag('--execute'), allowLoopback: process.env.INCIDENTSUTRA_ALLOW_LOOPBACK === '1'});
    return console.log(JSON.stringify(result, null, 2));
  }
  if (command === 'intel') return intelCommand();
  if (command === 'stack') {
    const input = value('--input'); if (!input) throw new Error('--input is required');
    const data = await loadEvents(input, {time: timeOpts()});
    const stack = detectStack(data.events), body = {label: 'observed', ...stack};
    if (value('--intel')) {
      const {pack, meta} = await loadPackArg(value('--intel'));
      body.pack = {version: meta.version, asOf: meta.asOf, trust: meta.trust};
      body.advisories = matchAdvisories(stack.components, pack);
      body.endOfLife = checkEol(stack.components, pack, data.events.at(-1).timestamp);
    }
    return console.log(JSON.stringify(body, null, 2));
  }
  if (command === 'secrets') {
    if (args[1] === 'scan') {
      const r = await secretsInput();
      return console.log(JSON.stringify({files: r.files, skipped: r.skipped, found: r.findings.length, findings: r.findings, runbooks: runbooksFor(r.findings), providersCovered: PROVIDERS.length, note: 'No secret value is printed. Findings show provider, location, first 4 and last 2 characters, and a hash prefix.'}, null, 2));
    }
    if (args[1] === 'watch') {
      const input = value('--input'); if (!input) throw new Error('--input is required');
      const texts = [];
      const st = await fs.stat(path.resolve(input));
      if (st.isFile()) texts.push(await fs.readFile(path.resolve(input), 'utf8'));
      else throw new Error('secrets watch takes one file');
      const found = texts.flatMap(t => rawSecrets(t));
      const res = await leakWatch(found, {endpoint: value('--endpoint'), allowNetwork: flag('--allow-network'), allowLoopback: process.env.INCIDENTSUTRA_ALLOW_LOOPBACK === '1'});
      return console.log(JSON.stringify({checked: res.length, leaked: res.filter(r => r.leaked).length, results: res, sent: 'Only the first 5 hex characters of a SHA-256 per secret. The secret never leaves this machine.'}, null, 2));
    }
    throw new Error('Choose secrets scan or secrets watch');
  }
  if (command === 'publish-check') {
    const r = await secretsInput(), res = publishCheck(r.findings);
    const format = value('--format', 'json');
    if (format === 'sarif') {
      const text = JSON.stringify(findingsToSarif(res.findings, {version: TOOL.version}), null, 2);
      const out = value('--out');
      if (out) await fs.writeFile(path.resolve(out), text);
      console.log(text);
    } else if (format !== 'json') throw new Error('--format must be json or sarif');
    else console.log(JSON.stringify({ok: res.ok, found: res.found, examplesIgnored: res.examplesIgnored, filesScanned: r.files, findings: res.findings, runbooks: res.runbooks}, null, 2));
    if (!res.ok) process.exitCode = 2;
    return;
  }
  if (command === 'brief') {
    const report = await json(value('--report') ?? '');
    const pack = value('--intel') ? (await loadPackArg(value('--intel'))).pack : null;
    const previous = value('--previous') ? (await loadPackArg(value('--previous'))).pack : null;
    return console.log(JSON.stringify(brief(report, pack, {previous}), null, 2));
  }
  if (command === 'watch') {
    if (!value('--old') || !value('--new')) throw new Error('--old and --new are required');
    const oldPack = (await loadPackArg(value('--old'))).pack, newPack = (await loadPackArg(value('--new'))).pack;
    const report = value('--report') ? await json(value('--report')) : null;
    const digest = watchDigest(oldPack, newPack, report);
    if (value('--out')) { const d = await prepareOut(path.resolve(value('--out')), {force: flag('--force')}); await writePrivate(d, `intel-digest-${newPack.asOf.slice(0, 10)}.md`, digestMarkdown(digest), {umaskOk: flag('--umask-ok')}); }
    return console.log(JSON.stringify(digest, null, 2));
  }
  if (command === 'ask') {
    const question = args[1];
    if (!question || question.startsWith('--')) throw new Error('Give a question in quotes');
    const pack = value('--intel') ? (await loadPackArg(value('--intel'))).pack : null;
    const report = value('--report') ? await json(value('--report')) : null;
    return console.log(JSON.stringify(ask(question.slice(0, 300), pack, report), null, 2));
  }
  if (command === 'mcp') {
    const report = await json(value('--report') ?? '');
    const pack = value('--intel') ? (await loadPackArg(value('--intel'))).pack : null;
    serveStdio({report, pack, version: TOOL.version}, process.stdin, process.stdout);
    return;
  }
  if (command === 'self-verify') {
    let manifest;
    try { manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'integrity-manifest.json'), 'utf8')); }
    catch { manifest = null; }
    const result = await verifyManifest(ROOT, manifest);
    console.log(JSON.stringify({status: result.status, issues: result.issues.slice(0, 20), issueCount: result.issues.length}, null, 2));
    if (result.status !== 'OK') process.exitCode = 2;
    return;
  }
  if (command === 'migrate-report') {
    const rp = value('--report');
    if (!rp) throw new Error('--report is required');
    const moved = migrateReport(JSON.parse(await fs.readFile(path.resolve(rp), 'utf8')));
    if (!moved.ok) {
      console.log(JSON.stringify(moved, null, 2));
      process.exitCode = 2;
      return;
    }
    const out = value('--out');
    if (out) await fs.writeFile(path.resolve(out), JSON.stringify(moved.report, null, 2) + '\n');
    console.log(JSON.stringify({status: moved.status, schema: moved.report.schema, reportId: moved.report.reportId, out: out ? path.resolve(out) : null, note: moved.note ?? null}, null, 2));
    return;
  }
  if (command === 'completion') return console.log(completionScript(args[1]));
  if (command === 'blast') {
    const data = await loadEvents(value('--input'));
    return console.log(JSON.stringify(blastRadius(data.events), null, 2));
  }
  const hint = suggest(command, COMMANDS);
  throw new Error(hint ? `Unknown command "${command}". Did you mean ${hint}?` : `Unknown command "${command}"`);
}
function ranAsCli() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}
if (ranAsCli()) {
  main().catch(e => {
    const msg = String(e.message ?? 'unknown failure');
    const next = msg.includes('Next:') ? '' : '\nNext: incidentsutra --help';
    console.error(`IncidentSutra error: ${msg}${next}`);
    process.exitCode = 1;
  });
}
