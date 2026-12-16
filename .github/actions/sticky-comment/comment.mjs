// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Plain-language sticky comment. No network calls live in this file.

export const STICKY_MARKER = '<!-- incidentsutra-sticky -->';
export const DEFAULT_MAX_BYTES = 8000;

export function clampMaxBytes(value) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 500 || n > 60000) return DEFAULT_MAX_BYTES;
  return n;
}

export function maskSecrets(text) {
  return String(text)
    .replace(/Bearer\s+[A-Za-z0-9._~+/-]+=*/g, 'Bearer [REDACTED]')
    .replace(/\b(?:ghp_|gho_|ghu_|ghs_|ghr_|github_pat_|glpat-|xox[baprs]-|AKIA)[A-Za-z0-9_\-]*/g, '[REDACTED]')
    .replace(/\b(password|token|secret|api_key)\s*[:=]\s*\S+/gi, '$1=[REDACTED]');
}

export function safeUrl(url) {
  const s = String(url ?? '').trim();
  if (s.length > 500 || !/^https?:\/\/[^\s<>]+$/.test(s)) return '';
  return s;
}

function cell(value) {
  return String(value ?? '').replace(/[\r\n|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
}

export function summarizeReport(report) {
  if (report && report.schema === 'incidentsutra.audit.v1' && report.counts) {
    const findings = (Array.isArray(report.checks) ? report.checks : [])
      .filter(check => check && check.status && check.status !== 'pass')
      .slice(0, 5)
      .map(check => `${cell(check.id)}: ${cell(check.title)}`);
    return {
      rows: [
        ['Result', cell(report.verdict || 'unknown')],
        ['Passed', cell(report.counts.pass)],
        ['Failed', cell(report.counts.fail)],
        ['Skipped', cell(report.counts.skipped)]
      ],
      findings: findings.length ? findings : ['No failed check in this file.']
    };
  }
  if (report && Array.isArray(report.hypotheses)) {
    const findings = report.hypotheses.slice(0, 5).map(item => `${cell(item.title || item.id)}: ${cell(item.status || 'unconfirmed')}`);
    return {
      rows: [
        ['Events', cell(report.summary?.count ?? report.events?.length ?? 'unknown')],
        ['Decision', cell(report.decision?.status || 'unknown')],
        ['Confirmed by this tool', 'none']
      ],
      findings: findings.length ? findings : ['No open cause was listed.']
    };
  }
  return {
    rows: [['Result', 'unreadable']],
    findings: ['The file was not an IncidentSutra report.']
  };
}

export function planComment(comments, marker = STICKY_MARKER) {
  const list = Array.isArray(comments) ? comments : [];
  const hit = list.find(comment => comment && Number.isInteger(comment.id) && typeof comment.body === 'string' && comment.body.includes(marker));
  if (hit) return {action: 'update', id: hit.id};
  return {action: 'create'};
}

export function buildComment({report, artifactUrl = '', maxBytes = DEFAULT_MAX_BYTES} = {}) {
  const summary = summarizeReport(report);
  const cap = clampMaxBytes(maxBytes);
  const link = safeUrl(artifactUrl);
  const head = [
    STICKY_MARKER,
    '',
    'IncidentSutra wrote this note from the report file. It does not confirm a cause.',
    '',
    '| Item | Value |',
    '| --- | --- |',
    ...summary.rows.map(([name, value]) => `| ${name} | ${value} |`),
    '',
    'Top notes:'
  ].join('\n');
  const foot = [
    '',
    link ? `Full report: ${link}` : 'Full report: not linked. Upload the report file and set artifact-url.',
    '',
    'The same comment is edited on the next run. Masking is best effort.'
  ].join('\n');
  const notes = summary.findings.slice();
  const render = list => maskSecrets(`${head}\n${list.map(line => `- ${line}`).join('\n')}${foot}`);
  let body = render(notes);
  while (Buffer.byteLength(body, 'utf8') > cap && notes.length) {
    notes.pop();
    const trimmed = notes.length ? [...notes, 'Truncated. Open the full report.'] : ['Truncated. Open the full report.'];
    body = render(trimmed);
  }
  if (Buffer.byteLength(body, 'utf8') > cap) {
    const hard = Buffer.from(body, 'utf8').subarray(0, Math.max(0, cap - 40)).toString('utf8');
    body = maskSecrets(`${hard}\nTruncated. Open the full report.\n`);
  }
  return body;
}
