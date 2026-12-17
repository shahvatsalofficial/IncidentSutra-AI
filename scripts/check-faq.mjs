#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Fails when the FAQ copies drift or a short answer is too long.
import {readFileSync} from 'node:fs';

export function faqMarkdown(faq) {
  const groups = [];
  for (const item of faq.items) {
    let group = groups.find(row => row.name === item.group);
    if (!group) groups.push(group = {name: item.group, items: []});
    group.items.push(item);
  }
  let md = '# FAQ\n\n> One source: `docs/faq.json`. A non-engineer review has not been run.\n\n';
  for (const group of groups) {
    md += `## ${group.name}\n\n`;
    for (const item of group.items) md += `**${item.question}** ${item.answer}\n\n`;
  }
  return md;
}

const faq = JSON.parse(readFileSync('docs/faq.json', 'utf8'));
const rendered = faqMarkdown(faq);
if (process.argv.includes('--write')) {
  const {writeFileSync} = await import('node:fs');
  writeFileSync('documents/IncidentSutra-AI/09-faq.md', rendered);
}
const page = process.argv.includes('--write') ? rendered : readFileSync('documents/IncidentSutra-AI/09-faq.md', 'utf8');
const readme = readFileSync('README.md', 'utf8');
const errors = [];
if (page !== rendered) errors.push('09-faq.md does not match docs/faq.json');
if (!Array.isArray(faq.items) || faq.items.length !== 48) errors.push(`expected 48 questions, got ${faq.items?.length}`);
if (faq.nonEngineerReview !== 'not-run') errors.push('nonEngineerReview must stay not-run until a real reader review is recorded');
const sentences = text => String(text).split(/(?<=[.!?。])\s+/).map(s => s.trim()).filter(Boolean);
for (const item of faq.items ?? []) {
  if (!page.includes(item.question)) errors.push(`09-faq.md missing: ${item.question}`);
  const parts = sentences(item.answer);
  if (parts.length > 2) errors.push(`more than 2 sentences: ${item.id}`);
  for (const part of parts) {
    const words = part.split(/\s+/).filter(Boolean);
    if (words.length > 25) errors.push(`${item.id} has ${words.length} words in one sentence`);
  }
}
for (const item of (faq.items ?? []).slice(0, 10)) {
  if (!readme.includes(item.question)) errors.push(`README missing top question: ${item.question}`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`faq ok: ${faq.items.length} questions, top 10 in README, reader review ${faq.nonEngineerReview}`);
