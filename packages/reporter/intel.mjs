// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Intel section for the Markdown and HTML reports. "Observed" and "Intel" are always kept apart and labelled.
import {escapeHtml as h, mdCell} from './theme.mjs';

const comp = c => `${c.name}${c.version ? ' ' + c.version : ''}`;

export function intelMarkdown(report) {
  const i = report.intel;
  if (!i) return [];
  const L = ['## Intel (external, dated)', ''];
  L.push(i.pack ? `Pack ${i.pack.version}, as of ${i.pack.asOf}, trust: ${i.pack.trust}${i.pack.synthetic ? ', SYNTHETIC EXAMPLE DATA' : ''}. Intel is not observed in your logs.` : 'No Intel pack was supplied. Advisories, end-of-life and provider incidents were not checked.', '');
  L.push('### Stack seen in your data (observed)', '', ...(i.stack.components.length ? i.stack.components.map(c => `- ${comp(c)} (${c.confidence}, ${c.count} event${c.count === 1 ? '' : 's'}; evidence ${c.evidenceIds.slice(0, 3).join(', ')})`) : ['- none detected']), '');
  if (i.advisories.length) L.push('### Possible advisory matches (Intel)', '', ...i.advisories.map(a => `- ${a.advisory} for ${a.product} ${a.version}: ${mdCell(a.summary).slice(0, 160)} Test: ${a.rangeTest}.${a.exploitedInTheWild ? ` Listed as exploited in the wild on ${a.exploitedInTheWild.dateAdded} (${a.exploitedInTheWild.cveId}).` : ''}`), '');
  if (i.endOfLife.length) L.push('### Version health (Intel)', '', ...i.endOfLife.map(e => `- ${e.name} ${e.version}: ${e.status === 'unsupported' ? `no longer receives fixes since ${e.eolDate} (${e.daysSinceEol} days before the incident end)` : e.status === 'supported' ? `supported${e.eolDate ? `, support ends ${e.eolDate}` : ''}` : 'unknown'}${e.upgradeTarget ? `; supported line: ${e.upgradeTarget.cycle}` : ''}`), '');
  const c = i.cloud;
  if (c.environment.length) L.push('### Cloud environment (observed)', '', ...c.environment.map(e => `- ${e.provider}: regions ${e.regions.map(r => r.region).join(', ') || 'none'}; accounts ${e.accounts.length}`), ...(c.multiCloud ? ['', `Warning: ${c.multiCloud.message}`] : []), '');
  if (c.audit.length) L.push('### Cloud audit indicators (observed)', '', ...c.audit.map(a => `- ${a.ruleId} ${a.title} (${a.attack}, ${a.count}); evidence ${a.evidenceIds.slice(0, 3).join(', ')}`), '');
  if (c.kubernetes.length) L.push('### Kubernetes events (observed)', '', ...c.kubernetes.map(k => `- ${k.reason}: ${k.meaning} (${k.count})`), '');
  if (c.providerIncidents.length) L.push('### Provider said (Intel)', '', ...c.providerIncidents.map(p => `- ${p.provider}${p.service ? ' ' + p.service : ''}: ${mdCell(p.title)} (${p.start} to ${p.end ?? 'ongoing'}) ${p.url}${p.synthetic ? ' [synthetic example]' : ''}`), '');
  if (i.security) {
    L.push('### Could this be a security incident?', '', i.security.fork.note, '', ...i.security.fork.preserve.map(x => `- ${x}`), '', i.security.fork.disclaimer, '');
    L.push(...(i.security.findings.length ? i.security.findings.map(f => `- ${f.ruleId} ${f.title} (${f.attack.id} ${f.attack.tactic}, ${f.count} event${f.count === 1 ? '' : 's'}): ${f.verdict} Possible innocent cause: ${f.falsePositives} Evidence: ${f.evidenceIds.slice(0, 3).join(', ')}`) : ['- no indicators matched']), '');
  }
  L.push('Not run: ' + i.notRun.join('; '), '');
  return L;
}

export function intelHtml(report) {
  const i = report.intel;
  if (!i) return '';
  const li = items => items.length ? `<ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>` : '<p class="mut">none</p>';
  const c = i.cloud;
  return `<section id="intel"><h2>Intel <span class="chip">external, dated</span></h2><p>${i.pack ? `Pack ${h(i.pack.version)}, as of ${h(i.pack.asOf)}, trust ${h(i.pack.trust)}${i.pack.synthetic ? ' <span class="chip unknown">synthetic example data</span>' : ''}. Intel is not observed in your logs.` : 'No Intel pack was supplied. Advisories, end-of-life and provider incidents were not checked.'}</p>
<h3>Stack seen in your data <span class="chip observed">observed</span></h3>${li(i.stack.components.map(x => `${h(comp(x))} <span class="mut">(${h(x.confidence)}, ${x.count} event${x.count === 1 ? '' : 's'})</span>`))}
${i.advisories.length ? `<h3>Possible advisory matches <span class="chip inferred">Intel</span></h3>${li(i.advisories.map(a => `<b>${h(a.advisory)}</b> ${h(a.product)} ${h(a.version)}: ${h(a.summary.slice(0, 160))} <span class="mut">${h(a.rangeTest)}</span>${a.exploitedInTheWild ? ` <span class="chip unknown">exploited in the wild per CISA ${h(a.exploitedInTheWild.dateAdded)}</span>` : ''}`))}` : ''}
${i.endOfLife.length ? `<h3>Version health <span class="chip inferred">Intel</span></h3>${li(i.endOfLife.map(e => `${h(comp(e))}: ${e.status === 'unsupported' ? `no longer receives fixes since ${h(e.eolDate)}` : e.status === 'supported' ? `supported${e.eolDate ? `, support ends ${h(e.eolDate)}` : ''}` : 'unknown'}${e.upgradeTarget ? ` <span class="mut">supported line ${h(e.upgradeTarget.cycle)}</span>` : ''}`))}` : ''}
${c.environment.length ? `<h3>Cloud environment <span class="chip observed">observed</span></h3>${li(c.environment.map(e => `${h(e.provider)}: ${h(e.regions.map(r => r.region).join(', ') || 'no region')}`))}${c.multiCloud ? `<p class="banner" role="note">${h(c.multiCloud.message)}</p>` : ''}` : ''}
${c.audit.length ? `<h3>Cloud audit indicators <span class="chip observed">observed</span></h3>${li(c.audit.map(a => `<code>${h(a.ruleId)}</code> ${h(a.title)} <span class="mut">${h(a.attack)}, ${a.count}</span>`))}` : ''}
${c.kubernetes.length ? `<h3>Kubernetes events <span class="chip observed">observed</span></h3>${li(c.kubernetes.map(k => `${h(k.reason)}: ${h(k.meaning)} (${k.count})`))}` : ''}
${c.providerIncidents.length ? `<h3>Provider said <span class="chip inferred">Intel</span></h3>${li(c.providerIncidents.map(p => `${h(p.provider)}: ${h(p.title)} <span class="mut">${h(p.start)} to ${h(p.end ?? 'ongoing')}</span>${p.synthetic ? ' <span class="chip unknown">synthetic example</span>' : ''}`))}` : ''}
${i.security ? `<h3>Could this be a security incident?</h3><p>${h(i.security.fork.note)}</p>${li(i.security.fork.preserve.map(h))}<p class="mut">${h(i.security.fork.disclaimer)}</p>${li(i.security.findings.map(f => `<code>${h(f.ruleId)}</code> ${h(f.title)} <span class="mut">${h(f.attack.id)} ${h(f.attack.tactic)}, ${f.count} event${f.count === 1 ? '' : 's'}. ${h(f.verdict)} Possible innocent cause: ${h(f.falsePositives)}</span>`))}` : ''}
<p class="mut">Not run: ${h(i.notRun.join('; '))}</p></section>`;
}
