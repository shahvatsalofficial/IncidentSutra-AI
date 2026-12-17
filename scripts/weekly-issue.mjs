// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Opens or updates one tracking issue only when OPEN_ISSUE=true.
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const MARKER = '<!-- incidentsutra-weekly -->';
const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

export async function runWeekly(env, deps) {
  if (String(env.OPEN_ISSUE ?? '').trim().toLowerCase() !== 'true') return {network: false, mode: 'skipped'};
  const repo = REPO_NAME.test(String(env.GITHUB_REPOSITORY ?? '')) ? env.GITHUB_REPOSITORY : '';
  const token = String(env.GITHUB_TOKEN ?? '');
  if (!repo || !token) throw new Error('OPEN_ISSUE requires GITHUB_REPOSITORY and GITHUB_TOKEN');
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'incidentsutra',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };
  const body = `${MARKER}\n\nWeekly reminder. Run the offline IncidentSutra check on files you exported. This note does not read incidents and does not upload them.`;
  const found = await deps.fetch(`https://api.github.com/search/issues?q=${encodeURIComponent(`repo:${repo} incidentsutra-weekly in:body`)}&per_page=1`, {headers});
  if (!found.ok) throw new Error(`Could not search issues (${found.status})`);
  const existing = (await found.json())?.items?.find(item => Number.isInteger(item?.number));
  if (existing) {
    const patched = await deps.fetch(`https://api.github.com/repos/${repo}/issues/${existing.number}`, {method: 'PATCH', headers, body: JSON.stringify({body})});
    if (!patched.ok) throw new Error(`Could not update the tracking issue (${patched.status})`);
    return {network: true, mode: 'update', number: existing.number};
  }
  const created = await deps.fetch(`https://api.github.com/repos/${repo}/issues`, {method: 'POST', headers, body: JSON.stringify({title: 'IncidentSutra weekly note', body})});
  if (!created.ok) throw new Error(`Could not open the tracking issue (${created.status})`);
  const number = (await created.json())?.number;
  return {network: true, mode: 'create', number};
}

const entry = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (import.meta.url === entry) {
  runWeekly(process.env, {fetch: globalThis.fetch}).then(result => {
    process.stdout.write(`${result.mode}\n`);
  }).catch(error => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
}
