// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Turns a local report into problem-panel rows. No network. The secret value is never copied.
export function problemsFromReport(report) {
  const items = [];
  for (const gap of Array.isArray(report?.gaps) ? report.gaps : []) {
    const code = String(gap?.code || gap?.kind || 'gap');
    const detail = String(gap?.detail || gap?.message || 'This report has a gap.');
    items.push({file: 'incident-report.json', line: 1, severity: 'warning', message: `${code}: ${detail}`.slice(0, 300)});
  }
  const timeline = Array.isArray(report?.timeline) ? report.timeline.slice(0, 20) : [];
  timeline.forEach((row, index) => {
    const text = String(row?.message || row?.summary || row?.eventId || 'Timeline row');
    items.push({file: 'incident-report.json', line: index + 1, severity: 'information', message: text.slice(0, 300)});
  });
  for (const finding of Array.isArray(report?.findings) ? report.findings : []) {
    const line = Number.isInteger(finding?.line) && finding.line > 0 ? finding.line : 1;
    const file = String(finding?.file || 'finding.txt').replaceAll('\\', '/').slice(0, 300);
    items.push({file, line, severity: 'error', message: `${finding?.provider || 'Secret'} token shape. The value is not included.`});
  }
  return items;
}
