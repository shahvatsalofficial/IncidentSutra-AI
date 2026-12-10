// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Exposed-key detection and response guidance. Findings never contain the secret or the line it was on.
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {SECRET_DETECTORS} from '../core/redact.mjs';
import {sha256, maskSecret} from './util.mjs';

const x = (id, provider, regex, hints, revoke) => ({id, provider, re: new RegExp(regex, 'g'), hints, revoke, extended: true});
export const EXTRA_DETECTORS = [
  x('google_oauth_secret', 'Google', String.raw`\bGOCSPX-[A-Za-z0-9_-]{28}\b`, ['GOCSPX-'], 'https://console.cloud.google.com/apis/credentials'),
  x('google_oauth_token', 'Google', String.raw`\bya29\.[A-Za-z0-9_-]{30,}`, ['ya29.'], 'https://myaccount.google.com/permissions'),
  x('gcp_service_account_key', 'Google Cloud', String.raw`"private_key_id"\s*:\s*"[0-9a-f]{40}"`, ['private_key_id'], 'https://console.cloud.google.com/iam-admin/serviceaccounts'),
  x('mailgun', 'Mailgun', String.raw`\bkey-[0-9a-f]{32}\b`, ['key-'], 'https://app.mailgun.com/settings/api_security'),
  x('square_access', 'Square', String.raw`\bsq0atp-[A-Za-z0-9_-]{22}\b`, ['sq0atp-'], 'https://developer.squareup.com/apps'),
  x('telegram_bot', 'Telegram', String.raw`\b\d{8,10}:AA[A-Za-z0-9_-]{33}\b`, [':AA'], 'https://t.me/BotFather'),
  x('discord_bot', 'Discord', String.raw`\b[MN][A-Za-z0-9]{23}\.[A-Za-z0-9_-]{6}\.[A-Za-z0-9_-]{27,38}\b`, ['.'], 'https://discord.com/developers/applications'),
  x('discord_webhook', 'Discord', String.raw`https://discord(?:app)?\.com/api/webhooks/\d{15,22}/[A-Za-z0-9_-]{60,}`, ['discord'], 'https://support.discord.com/hc/en-us/articles/228383668'),
  x('cloudflare_origin_ca', 'Cloudflare', String.raw`\bv1\.0-[0-9a-f]{24}-[0-9a-f]{146}\b`, ['v1.0-'], 'https://dash.cloudflare.com/profile/api-tokens'),
  x('newrelic_user', 'New Relic', String.raw`\bNRAK-[A-Z0-9]{27}\b`, ['NRAK-'], 'https://one.newrelic.com/api-keys'),
  x('newrelic_ingest', 'New Relic', String.raw`\bNRII-[A-Za-z0-9_-]{32}\b`, ['NRII-'], 'https://one.newrelic.com/api-keys'),
  x('linear', 'Linear', String.raw`\blin_api_[A-Za-z0-9]{40}\b`, ['lin_api_'], 'https://linear.app/settings/api'),
  x('doppler', 'Doppler', String.raw`\bdp\.(?:pt|st|sa|ct)\.[A-Za-z0-9]{40,44}\b`, ['dp.'], 'https://dashboard.doppler.com'),
  x('atlassian', 'Atlassian', String.raw`\bATATT3[A-Za-z0-9_=-]{100,}`, ['ATATT3'], 'https://id.atlassian.com/manage-profile/security/api-tokens'),
  x('databricks', 'Databricks', String.raw`\bdapi[0-9a-f]{32}\b`, ['dapi'], 'https://docs.databricks.com/dev-tools/auth/pat.html'),
  x('vault', 'HashiCorp Vault', String.raw`\bhvs\.[A-Za-z0-9_-]{24,}`, ['hvs.'], 'https://developer.hashicorp.com/vault/docs/concepts/tokens'),
  x('terraform_cloud', 'HashiCorp Terraform', String.raw`\b[A-Za-z0-9]{14}\.atlasv1\.[A-Za-z0-9_-]{60,}`, ['.atlasv1.'], 'https://app.terraform.io/app/settings/tokens'),
  x('grafana_service', 'Grafana', String.raw`\bglsa_[A-Za-z0-9]{32}_[0-9a-f]{8}\b`, ['glsa_'], 'https://grafana.com/docs/grafana/latest/administration/service-accounts/'),
  x('postman', 'Postman', String.raw`\bPMAK-[0-9a-f]{24}-[0-9a-f]{34}\b`, ['PMAK-'], 'https://go.postman.co/settings/me/api-keys'),
  x('docker_hub', 'Docker Hub', String.raw`\bdckr_pat_[A-Za-z0-9_-]{27}\b`, ['dckr_pat_'], 'https://hub.docker.com/settings/security'),
  x('mapbox_secret', 'Mapbox', String.raw`\bsk\.eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}`, ['sk.eyJ'], 'https://account.mapbox.com/access-tokens/'),
  x('jwt', 'JSON Web Token', String.raw`\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}`, ['eyJ'], 'https://owasp.org/www-community/attacks/jwt'),
  x('private_key_block', 'Private key', String.raw`-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY(?: BLOCK)?-----`, ['PRIVATE KEY'], 'https://docs.github.com/authentication/connecting-to-github-with-ssh'),
  x('notion', 'Notion', String.raw`\b(?:ntn_[A-Za-z0-9]{40,}|secret_[A-Za-z0-9]{43})\b`, ['ntn_', 'secret_'], 'https://www.notion.so/my-integrations'),
  x('brevo', 'Brevo', String.raw`\bxkeysib-[a-f0-9]{64}-[A-Za-z0-9]{16}\b`, ['xkeysib-'], 'https://app.brevo.com/settings/keys/api'),
  x('mailchimp', 'Mailchimp', String.raw`\b[0-9a-f]{32}-us\d{1,2}\b`, ['-us'], 'https://admin.mailchimp.com/account/api/'),
  x('azure_storage_key', 'Azure Storage', String.raw`AccountKey=[A-Za-z0-9+/]{86}==`, ['AccountKey='], 'https://portal.azure.com/#view/HubsExtension/BrowseResource/resourceType/Microsoft.Storage%2FStorageAccounts'),
  x('rubygems', 'RubyGems', String.raw`\brubygems_[a-f0-9]{48}\b`, ['rubygems_'], 'https://rubygems.org/profile/api_keys'),
  x('crates_io', 'crates.io', String.raw`\bcio[A-Za-z0-9]{32}\b`, ['cio'], 'https://crates.io/settings/tokens'),
  x('age_secret_key', 'age', String.raw`\bAGE-SECRET-KEY-1[QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L]{58}\b`, ['AGE-SECRET-KEY-1'], 'https://github.com/FiloSottile/age'),
  x('stripe_webhook', 'Stripe', String.raw`\bwhsec_[A-Za-z0-9]{32,}\b`, ['whsec_'], 'https://dashboard.stripe.com/webhooks'),
  x('openai_project', 'OpenAI', String.raw`\bsk-proj-[A-Za-z0-9_-]{40,}\b`, ['sk-proj-'], 'https://platform.openai.com/api-keys'),
  x('supabase', 'Supabase', String.raw`\bsbp_[0-9a-f]{40}\b`, ['sbp_'], 'https://supabase.com/dashboard/account/tokens'),
  x('replicate', 'Replicate', String.raw`\br8_[A-Za-z0-9]{37}\b`, ['r8_'], 'https://replicate.com/account/api-tokens'),
  x('groq', 'Groq', String.raw`\bgsk_[A-Za-z0-9]{52}\b`, ['gsk_'], 'https://console.groq.com/keys'),
  x('pinecone', 'Pinecone', String.raw`\bpcsk_[A-Za-z0-9_]{40,}\b`, ['pcsk_'], 'https://app.pinecone.io'),
  x('sentry_auth', 'Sentry', String.raw`\bsntrys_[A-Za-z0-9+/=_-]{60,}`, ['sntrys_'], 'https://sentry.io/settings/account/api/auth-tokens/')
];

export const DETECTORS = [...SECRET_DETECTORS.map(d => ({id: d.id, provider: d.provider, re: new RegExp(d.re.source, 'g'), hints: d.hints, revoke: d.revoke, extended: false})), ...EXTRA_DETECTORS];
export const PROVIDERS = [...new Set(DETECTORS.map(d => d.provider))];

const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
let CRC_TABLE = null;
function crc32(str) {
  if (!CRC_TABLE) { CRC_TABLE = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_TABLE[n] = c >>> 0; } }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < str.length; i++) c = CRC_TABLE[(c ^ str.charCodeAt(i)) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
const base62 = n => { let s = ''; let v = n; do { s = B62[v % 62] + s; v = Math.floor(v / 62); } while (v > 0); return s.padStart(6, '0'); };

// GitHub and npm tokens end in a 6 character CRC32 (base62) of the 30 characters before it.
export const tokenChecksum = first30 => base62(crc32(first30));
export function checksumOk(token) {
  const m = /^(?:gh[pousr]_|npm_)([A-Za-z0-9]{36})$/.exec(token);
  if (!m) return null;
  return tokenChecksum(m[1].slice(0, 30)) === m[1].slice(30);
}
export function entropy(s) {
  const f = new Map();
  for (const ch of s) f.set(ch, (f.get(ch) ?? 0) + 1);
  let h = 0;
  for (const n of f.values()) { const p = n / s.length; h -= p * Math.log2(p); }
  return h;
}
const EXAMPLE = /EXAMPLE|PLACEHOLDER|REDACTED|YOUR[_-]?(?:KEY|TOKEN)|0{8,}|x{8,}|\*{4,}/i;

export function classify(detectorId, secret) {
  if (EXAMPLE.test(secret)) return {confidence: 'example', checksum: null};
  const c = checksumOk(secret);
  if (c === true) return {confidence: 'high', checksum: 'valid'};
  if (c === false) return {confidence: 'low', checksum: 'mismatch'};
  const tail = secret.replace(/^[^_.-]*[_.-]/, '');
  if (secret.length >= 16 && entropy(tail || secret) < 2.5) return {confidence: 'low', checksum: null};
  return {confidence: 'high', checksum: null};
}

export function scanLine(line, ctx = {}) {
  const found = [];
  const text = line.length > 20_000 ? line.slice(0, 20_000) : line;
  for (const d of DETECTORS) {
    if (d.hints.length && !d.hints.some(h => text.includes(h))) continue;
    d.re.lastIndex = 0;
    let m;
    while ((m = d.re.exec(text)) !== null) {
      const secret = m[0];
      if (!secret) { d.re.lastIndex++; continue; }
      const cls = classify(d.id, secret);
      found.push({detector: d.id, provider: d.provider, ...ctx, column: m.index + 1, masked: maskSecret(secret), sha256Prefix: sha256(secret).slice(0, 10), confidence: cls.confidence, checksum: cls.checksum});
      if (found.length > 50) return found;
    }
  }
  return found;
}

// In-memory only, for the opt-in leak watch. The values must never be printed or written.
export function rawSecrets(text, max = 50) {
  const out = [];
  for (const line of text.split(/\r?\n/)) {
    if (line.length < 8) continue;
    for (const d of DETECTORS) {
      if (d.hints.length && !d.hints.some(h => line.includes(h))) continue;
      d.re.lastIndex = 0;
      let m;
      while ((m = d.re.exec(line.slice(0, 20_000))) !== null) {
        if (!m[0]) { d.re.lastIndex++; continue; }
        if (classify(d.id, m[0]).confidence !== 'example') out.push({id: `${d.id}:${sha256(m[0]).slice(0, 10)}`, secret: m[0]});
        if (out.length >= max) return out;
      }
    }
  }
  return out;
}

export function scanText(text, ctx = {}) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].length < 8) continue;
    for (const f of scanLine(lines[i], {...ctx, line: i + 1})) findings.push(f);
    if (findings.length > 5000) break;
  }
  return findings;
}

// Reads the added lines of a `git log -p` dump. This tool never runs git.
export function scanGitLog(text, ctx = {}) {
  const findings = [];
  let commit = '', file = '', n = 0;
  for (const line of text.split(/\r?\n/)) {
    n++;
    const c = /^commit ([0-9a-f]{7,40})\b/.exec(line);
    if (c) { commit = c[1]; continue; }
    const d = /^diff --git a\/.+ b\/(.+)$/.exec(line);
    if (d) { file = d[1]; continue; }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    for (const f of scanLine(line.slice(1), {file: ctx.file ?? file, commit: commit.slice(0, 12), line: n})) findings.push(f);
    if (findings.length > 5000) break;
  }
  return findings;
}

const SKIP_DIRS = new Set(['node_modules', '.git']);
export async function scanPath(target, {maxFiles = 5000, maxBytes = 5_000_000} = {}) {
  const root = path.resolve(target), findings = [];
  let files = 0, skipped = 0;
  async function readOne(p) {
    if (files >= maxFiles) return;
    let fh;
    try { fh = await fs.open(p, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0)); } catch { skipped++; return; }
    let buf;
    try {
      const fst = await fh.stat();
      if (!fst.isFile() || fst.size > maxBytes) { skipped++; return; }
      buf = await fh.readFile();
    } finally {
      await fh.close();
    }
    if (buf.subarray(0, 4096).includes(0)) { skipped++; return; }
    files++;
    const rel = path.relative(root, p) || path.basename(p);
    findings.push(...scanText(buf.toString('utf8'), {file: rel.split(path.sep).join('/')}));
  }
  async function visitDir(dir) {
    const entries = (await fs.readdir(dir, {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of entries) {
      if (files >= maxFiles) return;
      if (SKIP_DIRS.has(ent.name)) continue;
      if (ent.isSymbolicLink()) { skipped++; continue; }
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) await visitDir(full);
      else if (ent.isFile()) await readOne(full);
      else skipped++;
    }
  }
  try { await visitDir(root); } catch (e) { if (e?.code === 'ENOTDIR') await readOne(root); else throw e; }
  return {files, skipped, findings};
}

const RUNBOOKS = {
  AWS: {audit: 'Search CloudTrail for the access key id over the whole exposure period: ConsoleLogin, CreateAccessKey, AssumeRole, GetSecretValue, RunInstances.', revoke: 'Deactivate then delete the key in IAM, then create a replacement and update the application. Review IAM users and roles created in the same period.'},
  GitHub: {audit: 'Review the security log and audit log for the token owner: new deploy keys, new tokens, new OAuth apps, and pushes you do not recognise.', revoke: 'Revoke the token under Settings, Developer settings. Create a narrower replacement with an expiry.'},
  Stripe: {audit: 'Check the Stripe dashboard logs for API requests made with the key and look for new payouts, refunds, or webhook endpoints.', revoke: 'Roll the key in the dashboard (an expiry can be set on the old key). Prefer restricted keys.'},
  Slack: {audit: 'Check the workspace audit logs for the app or token: message reads, file downloads, new integrations.', revoke: 'Revoke the token in the app settings or reinstall the app to rotate it.'},
  OpenAI: {audit: 'Check the usage page for requests you did not make and the date they began.', revoke: 'Delete the key in the dashboard and issue a project-scoped replacement.'},
  Google: {audit: 'Check Cloud Audit Logs for the principal or key id, and the OAuth consent grants for the account.', revoke: 'Delete the key or reset the client secret in the console, then update every deployment.'},
  'Private key': {audit: 'Find every server and service that trusts this key (authorized_keys, deploy keys, TLS certificates) and check logins that used it.', revoke: 'Remove the public half from every system that trusts it, generate a new pair, and re-issue certificates if it was a TLS key.'}
};
const GENERIC = {audit: 'Find where this credential is accepted and review that service access logs from the day it was first exposed until it is revoked.', revoke: 'Revoke the credential at the provider, create a replacement with the narrowest scope and an expiry, and update every consumer.'};

// Read-only guidance. Nothing here is executed.
export function runbook(provider, revokeUrl) {
  const p = RUNBOOKS[provider] ?? GENERIC;
  return {provider, readOnly: true, steps: [
    {step: 1, action: 'Treat the secret as compromised', detail: 'Assume anyone who could read the file, log, report or repository has it. Do not wait to find out if it was used.'},
    {step: 2, action: 'Revoke or rotate', detail: p.revoke, link: revokeUrl ?? null},
    {step: 3, action: 'Check for misuse', detail: p.audit},
    {step: 4, action: 'Remove it from history', detail: 'Deleting the line is not enough. Rewrite history with git filter-repo or the BFG, force-push after agreeing with the team, ask the host to purge cached views, and clear forks where you can.'},
    {step: 5, action: 'Notify', detail: 'Tell your security contact and the owner of the affected service. If customer data may have been reached, follow your breach-notification policy and involve legal counsel.'}
  ], disclaimer: 'Guidance only. IncidentSutra never revokes keys or contacts providers for you.'};
}

export function runbooksFor(findings) {
  const byProvider = new Map();
  for (const f of findings) if (!byProvider.has(f.provider)) byProvider.set(f.provider, DETECTORS.find(d => d.provider === f.provider)?.revoke);
  return [...byProvider].map(([p, url]) => runbook(p, url));
}

// publish-check: exit 2 when anything that is not a documented example is found.
export function publishCheck(findings) {
  const real = findings.filter(f => f.confidence !== 'example');
  return {ok: real.length === 0, found: real.length, examplesIgnored: findings.length - real.length, findings: real, runbooks: real.length ? runbooksFor(real) : []};
}

// k-anonymity: only the first 5 hex characters of the SHA-256 leave the machine.
export function kAnonParts(secret) {
  const h = createHash('sha256').update(secret).digest('hex').toUpperCase();
  return {prefix: h.slice(0, 5), suffix: h.slice(5)};
}
export function leakMatch(rangeBody, suffix) {
  for (const line of String(rangeBody).split(/\r?\n/)) {
    const [s, count] = line.trim().split(':');
    if (s && s.toUpperCase() === suffix) return {leaked: true, count: Number(count) || 1};
  }
  return {leaked: false, count: 0};
}
