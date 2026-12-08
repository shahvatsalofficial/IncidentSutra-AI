// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Best-effort masking. Not data-loss prevention. Patterns are linear on purpose.
import {readFileSync} from 'node:fs';

const RULES = JSON.parse(readFileSync(new URL('./rules/secrets.json', import.meta.url), 'utf8'));
const HINTS = {
  aws_access_key: ['AKIA', 'ASIA'], github_token: ['ghp_', 'gho_', 'ghu_', 'ghs_', 'ghr_'], github_fine_grained: ['github_pat_'],
  gitlab_pat: ['glpat-'], slack_token: ['xoxb-', 'xoxa-', 'xoxp-', 'xoxr-', 'xoxs-'], slack_webhook: ['hooks.slack.com/services/'],
  stripe_restricted: ['rk_live_', 'rk_test_'], stripe_secret: ['sk_live_', 'sk_test_'], sendgrid: ['SG.'], anthropic: ['sk-ant-'],
  openai: ['sk-'], huggingface: ['hf_'], google_api: ['AIza'], npm_token: ['npm_'], pypi_token: ['pypi-'], shopify: ['shpat_', 'shpca_', 'shpss_'],
  digitalocean: ['dop_v1_'], twilio: ['SK'], sentry_dsn: ['ingest.sentry.io'], azure_sas: ['sig='], razorpay: ['rzp_live_', 'rzp_test_'], planetscale: ['pscale_tkn_']
};
export const SECRET_DETECTORS = RULES.detectors.map(d => ({...d, re: new RegExp(d.regex, 'g'), hints: HINTS[d.id] ?? []}));

export const ENV_KEY_NAMES = [
  'AWS_SECRET_ACCESS_KEY', 'STRIPE_SECRET_KEY', 'DB_PASSWORD', 'DD_API_KEY', 'OPENAI_API_KEY',
  'GITHUB_TOKEN', 'SLACK_BOT_TOKEN', 'TWILIO_AUTH_TOKEN', 'MAILGUN_API_KEY', 'SENDGRID_API_KEY',
  'HEROKU_API_KEY', 'NETLIFY_AUTH_TOKEN', 'CLOUDFLARE_API_TOKEN', 'SHOPIFY_API_SECRET', 'NPM_TOKEN',
  'PYPI_API_TOKEN', 'SENTRY_AUTH_TOKEN', 'AZURE_CLIENT_SECRET', 'GOOGLE_API_KEY', 'FIREBASE_TOKEN',
  'SUPABASE_SERVICE_KEY', 'PLANETSCALE_SERVICE_TOKEN', 'DATABASE_PASSWORD', 'REDIS_PASSWORD',
  'MYSQL_PWD', 'PGPASSWORD', 'SECRET_KEY_BASE', 'SESSION_SECRET', 'JWT_SECRET', 'API_KEY',
  'ACCESS_KEY', 'PRIVATE_KEY', 'CLIENT_SECRET', 'WEBHOOK_SECRET', 'SIGNING_SECRET',
  'RAZORPAY_KEY_SECRET', 'PAYU_MERCHANT_KEY', 'PHONEPE_SALT_KEY', 'NEW_RELIC_LICENSE_KEY',
  'DATABRICKS_TOKEN', 'SNOWFLAKE_PASSWORD', 'OKTA_API_TOKEN', 'AUTH0_CLIENT_SECRET'
];

const KEY_SCAN = 'secret|passw(?:or)?d|passwd|pwd|token|api[_-]?key|apikey|access[_-]?key|private[_-]?key|authorization|cookie|credential|session[_-]?id|accountkey';
const KEY_BODY = `${KEY_SCAN}|_key(?![A-Za-z0-9])|(?<![A-Za-z0-9_])key(?![A-Za-z0-9])`;
const SENSITIVE_KEY = new RegExp(KEY_BODY, 'i');
const KEYWORD = new RegExp(KEY_SCAN, 'gi');
const KEY_EDGE = /_key(?![A-Za-z0-9])|(?<![A-Za-z0-9_])key(?![A-Za-z0-9])/gi;
const KW_HINT = /secret|pass|pwd|token|key|auth|cookie|cred|session|account/i;
const hintEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const HINT_RE = new RegExp(Object.values(HINTS).flat().map(hintEsc).join('|'));
const HIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF\uFE00-\uFE0F]|\u001B\[[0-9;?]*[ -/]*[@-~]|[\u{E0000}-\u{E007F}]/gu;

const luhn = digits => {
  let sum = 0, alt = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = digits.charCodeAt(i) - 48;
    if (n < 0 || n > 9) return false;
    if (alt) { n *= 2; if (n > 9) n -= 9; }
    sum += n; alt = !alt;
  }
  return sum % 10 === 0;
};

export function cardNetwork(d) {
  const n = d.length;
  if (n < 13 || n > 19 || !/^\d+$/.test(d)) return null;
  const p2 = Number(d.slice(0, 2)), p3 = Number(d.slice(0, 3)), p4 = Number(d.slice(0, 4)), p6 = Number(d.slice(0, 6));
  if (d[0] === '4' && (n === 13 || n === 16 || n === 19)) return 'visa';
  if (n === 16 && ((p2 >= 51 && p2 <= 55) || (p6 >= 222100 && p6 <= 272099))) return 'mastercard';
  if (n === 15 && (p2 === 34 || p2 === 37)) return 'amex';
  if (n === 16 && (d.startsWith('6011') || d.startsWith('65') || (p3 >= 644 && p3 <= 649))) return 'discover';
  if (d.startsWith('62') && n >= 16 && n <= 19) return 'unionpay';
  if (n === 16 && (d.startsWith('508') || d.startsWith('60') || d.startsWith('81') || d.startsWith('82'))) return 'rupay';
  return null;
}

export function newRedactionStats() { return {count: 0, byKind: {}}; }
const bump = (stats, kind) => { if (!stats) return; stats.count++; stats.byKind[kind] = (stats.byKind[kind] ?? 0) + 1; };

function stripHidden(text, stats) {
  HIDDEN.lastIndex = 0;
  if (!HIDDEN.test(text)) return text;
  HIDDEN.lastIndex = 0;
  return text.replace(HIDDEN, m => {
    bump(stats, 'hidden_characters_removed');
    if (m.charCodeAt(0) === 0x1b) return '<ESC>';
    return `<U+${m.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}>`;
  });
}

function redactUrls(text, stats) {
  return text.replace(/(?<![A-Za-z0-9+.-])([a-z][a-z0-9+.-]{0,40}:\/\/)([^\s]+)/gi, (full, scheme, rest) => {
    const cut = rest.search(/[/?#]/);
    const authority = cut === -1 ? rest : rest.slice(0, cut);
    const tail = cut === -1 ? '' : rest.slice(cut);
    const rawAt = authority.lastIndexOf('@');
    const encAt = authority.toLowerCase().lastIndexOf('%40');
    if (rawAt < 0 && encAt < 0) return full;
    const useEnc = encAt > rawAt;
    const host = authority.slice((useEnc ? encAt : rawAt) + (useEnc ? 3 : 1));
    if (!host) return full;
    bump(stats, 'url_credentials');
    return `${scheme}[REDACTED]@${host}${tail}`;
  });
}

function maskKv(text, stats, re) {
  let out = '', last = 0;
  for (const m of text.matchAll(re)) {
    let start = m.index;
    while (start > 0 && /[A-Za-z0-9_.-]/.test(text[start - 1])) start--;
    if (start < last) continue;
    let i = m.index + m[0].length;
    while (i < text.length && /[A-Za-z0-9_.-]/.test(text[i])) i++;
    if (text[i] === '"' || text[i] === "'") i++;
    let j = i;
    while (j < text.length && /\s/.test(text[j])) j++;
    if (text[j] !== ':' && text[j] !== '=') continue;
    j++;
    while (j < text.length && /\s/.test(text[j])) j++;
    const valStart = j;
    const q = text[j];
    if (q === '"' || q === "'" || q === '`') {
      j++;
      while (j < text.length && text[j] !== q) { if (text[j] === '\\') j++; j++; }
      if (text[j] === q) j++;
    } else {
      const wordStart = j;
      while (j < text.length && !/[\s,;&]/.test(text[j])) j++;
      if (/^(?:bearer|basic)$/i.test(text.slice(wordStart, j))) {
        let k = j;
        while (k < text.length && /\s/.test(text[k])) k++;
        if (k > j && k < text.length && !/[\s,;&]/.test(text[k])) {
          j = k;
          while (j < text.length && !/[\s,;&]/.test(text[j])) j++;
        }
      }
    }
    if (j === valStart) continue;
    out += text.slice(last, valStart) + '[REDACTED]';
    last = j;
    bump(stats, 'key_value');
  }
  return out + text.slice(last);
}

function redactKv(text, stats) {
  if (!KW_HINT.test(text)) return text;
  let out = maskKv(text, stats, KEYWORD);
  if (/key/i.test(out)) out = maskKv(out, stats, KEY_EDGE);
  return out;
}

function redactFlags(text, stats) {
  return text.replace(/(^|[\s])(-p|--(?:password|passwd|secret|token|api-key|apikey))(\s+)("[^"]*"|'[^']*'|\S+)/gi, (full, lead, flag, sp) => {
    bump(stats, 'key_value');
    return `${lead}${flag}${sp}[REDACTED]`;
  });
}

function redactCards(text, stats) {
  return text.replace(/(?<!\d)(\d(?:[ -]?\d){12,18})(?!\d)/g, (m, _g, offset, str) => {
    const before = str.slice(Math.max(0, offset - 24), offset);
    if (/(?:orderId|traceId|spanId|requestId)\s*[:=]\s*$/i.test(before)) return m;
    const d = m.replace(/\D/g, '');
    if (d.length === 13) {
      const n = Number(d);
      if (n >= 1_000_000_000_000 && n <= 2_000_000_000_000) return m;
    }
    if (!cardNetwork(d) || !luhn(d)) return m;
    bump(stats, 'card');
    return '[REDACTED_CARD]';
  });
}

function isIPv6(s) {
  if (!s.includes(':') || s.split('::').length > 2) return false;
  const halves = s.split('::');
  const groups = halves.flatMap(h => h === '' ? [] : h.split(':'));
  if (!groups.length || groups.some(g => !/^[0-9A-Fa-f]{1,4}$/.test(g))) return false;
  return halves.length === 1 ? groups.length === 8 : groups.length < 8;
}

function shannon(s) {
  const f = new Map();
  for (const c of s) f.set(c, (f.get(c) ?? 0) + 1);
  let h = 0;
  for (const n of f.values()) { const p = n / s.length; h -= p * Math.log2(p); }
  return h;
}

function maskEntropy(text, stats, re) {
  let out = '', last = 0;
  for (const m of text.matchAll(re)) {
    const from = m.index + m[0].length;
    const tok = /[A-Za-z0-9+/=_-]{20,128}/.exec(text.slice(from, from + 96));
    if (!tok || tok[0].includes('REDACTED') || shannon(tok[0]) < 3.5) continue;
    const at = from + tok.index;
    if (at < last) continue;
    out += text.slice(last, at) + '[REDACTED_ENTROPY]';
    last = at + tok[0].length;
    bump(stats, 'entropy');
  }
  return out + text.slice(last);
}

function redactEntropy(text, stats) {
  if (!KW_HINT.test(text)) return text;
  let out = maskEntropy(text, stats, KEYWORD);
  if (/key/i.test(out)) out = maskEntropy(out, stats, KEY_EDGE);
  return out;
}

const PLAIN_CHAR = /[^a-z0-9 =]/;
const PLAIN_KV = /(?<![a-z0-9])(secret|password|passwd|pwd|token|apikey|authorization|cookie|credential|accountkey|key)(?![a-z0-9])([ \t]*=[ \t]*)\S+/g;
const PLAIN_ENT = /(?<![a-z0-9])(secret|password|token|key)(?![a-z0-9])([ \t]+)([a-z0-9]{20,128})/g;
const PHONE_RE = /(?<![\w.])(?:\+\d{1,3}[ -]?)?\(?\d{3}\)?[ -]\d{3}[ -]\d{4}(?![\w])|\+\d{8,15}\b/g;

function redactPlain(text, stats) {
  let out = text.replace(PLAIN_KV, (_, key, sep) => { bump(stats, 'key_value'); return `${key}${sep}[REDACTED]`; });
  out = out.replace(PLAIN_ENT, (full, key, sep, tok) => {
    if (shannon(tok) < 3.5) return full;
    bump(stats, 'entropy');
    return `${key}${sep}[REDACTED_ENTROPY]`;
  });
  if (/\d{13}/.test(out)) out = redactCards(out, stats);
  if (/\d/.test(out)) out = out.replace(PHONE_RE, () => { bump(stats, 'phone'); return '[REDACTED_PHONE]'; });
  return out;
}

const BUILTIN_KINDS = ['private_key', 'jwt', 'url_credentials', 'key_value', 'bearer', 'card', 'ssn', 'ipv4', 'ipv6', 'mac', 'email', 'phone', 'entropy', 'hidden_characters_removed', 'sensitive_key'];
export const REDACTION_KINDS = [...BUILTIN_KINDS, ...SECRET_DETECTORS.map(d => d.id)];

export function redactString(text, stats, opts = {}) {
  text = String(text);
  if (text.length >= 4096 && !PLAIN_CHAR.test(text)) return redactPlain(text, stats);
  let out = stripHidden(text, stats);
  if (out.includes('-----BEGIN')) out = out.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, () => { bump(stats, 'private_key'); return '[REDACTED_PRIVATE_KEY]'; });
  if (out.includes('eyJ')) out = out.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}/g, () => { bump(stats, 'jwt'); return '[REDACTED_JWT]'; });
  if (out.includes('://')) out = redactUrls(out, stats);
  if (/password|\bpwd\b/i.test(out)) out = out.replace(/\b(?:Password|PWD)\s*=\s*[^;\s]*/gi, m => { bump(stats, 'key_value'); return m.replace(/=.*/, '=[REDACTED]'); });
  out = redactKv(out, stats);
  if (out.includes('-')) out = redactFlags(out, stats);
  if (/bearer/i.test(out)) out = out.replace(/\bBearer\s+[A-Za-z0-9_.~+/=-]{8,}/gi, () => { bump(stats, 'bearer'); return 'Bearer [REDACTED]'; });
  if (HINT_RE.test(out)) {
    for (const d of SECRET_DETECTORS) {
      if (d.hints.length && !d.hints.some(h => out.includes(h))) continue;
      d.re.lastIndex = 0;
      out = out.replace(d.re, () => { bump(stats, d.id); return '[REDACTED_TOKEN]'; });
    }
  }
  if (out.includes('@')) out = out.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, () => { bump(stats, 'email'); return '[REDACTED_EMAIL]'; });
  if (/\d/.test(out)) {
    out = redactCards(out, stats);
    out = out.replace(/\b\d{3}-\d{2}-\d{4}\b/g, () => { bump(stats, 'ssn'); return '[REDACTED_SSN]'; });
  }
  if (!opts.keepNetworkIds) {
    if (out.includes('.')) out = out.replace(/\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g, () => { bump(stats, 'ipv4'); return '[REDACTED_IP]'; });
    if (out.includes(':')) out = out.replace(/(?<![A-Za-z0-9:])[0-9A-Fa-f:]{2,}(?![A-Za-z0-9:])/g, m => isIPv6(m) ? (bump(stats, 'ipv6'), '[REDACTED_IP]') : m);
    if (out.includes(':') || out.includes('-')) out = out.replace(/(?<![A-Za-z0-9])(?:[0-9A-Fa-f]{2}[:-]){5}[0-9A-Fa-f]{2}(?![A-Za-z0-9])/g, () => { bump(stats, 'mac'); return '[REDACTED_MAC]'; });
  }
  if (/\d/.test(out)) out = out.replace(PHONE_RE, () => { bump(stats, 'phone'); return '[REDACTED_PHONE]'; });
  out = redactEntropy(out, stats);
  return out;
}

export function redact(value, stats, depth = 0, opts = {}) {
  if (value === null || value === undefined) return value;
  if (depth > 8) return '[TRUNCATED_DEPTH]';
  if (Array.isArray(value)) return value.slice(0, 100).map(v => redact(v, stats, depth + 1, opts));
  if (typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).slice(0, 80).map(([k, v]) => {
      if (SENSITIVE_KEY.test(k)) { bump(stats, 'sensitive_key'); return [k, '[REDACTED]']; }
      return [k, redact(v, stats, depth + 1, opts)];
    }));
  }
  if (typeof value !== 'string') return value;
  return redactString(value, stats, opts);
}
