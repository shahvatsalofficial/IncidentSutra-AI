// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Posts one pull request comment only when comment=true. Otherwise writes the job summary.
import {appendFileSync, readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildComment, planComment, STICKY_MARKER} from './comment.mjs';

const REPO_NAME = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function truthy(value) {
  return String(value ?? '').trim().toLowerCase() === 'true';
}

function prNumber(value) {
  return /^[1-9][0-9]{0,9}$/.test(String(value ?? '')) ? String(value) : '';
}

export async function runSticky(env, deps) {
  if (!truthy(env.INPUT_ENABLED ?? 'true')) return {mode: 'skipped', network: false};
  let raw;
  try {
    raw = deps.readFile(env.INPUT_REPORT);
  } catch {
    throw new Error('Report file is missing');
  }
  let report;
  try {
    report = JSON.parse(raw);
  } catch {
    throw new Error('Report file is not JSON');
  }
  const body = buildComment({
    report,
    artifactUrl: env.INPUT_ARTIFACT_URL,
    maxBytes: env.INPUT_MAX_BYTES
  });
  const wantComment = truthy(env.INPUT_COMMENT);
  const fork = truthy(env.INPUT_IS_FORK);
  const pr = prNumber(env.INPUT_PR_NUMBER);
  const repo = REPO_NAME.test(String(env.INPUT_REPOSITORY ?? '')) ? env.INPUT_REPOSITORY : '';
  const token = String(env.INPUT_TOKEN ?? '');
  if (!wantComment || fork || !pr || !repo || !token) {
    deps.writeSummary(body);
    return {mode: 'summary', network: false};
  }
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'User-Agent': 'incidentsutra',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json'
  };
  const list = await deps.fetch(`https://api.github.com/repos/${repo}/issues/${pr}/comments?per_page=100`, {headers});
  if (list.status === 401 || list.status === 403) {
    deps.writeSummary(body);
    return {mode: 'summary', network: true, status: list.status};
  }
  if (!list.ok) throw new Error(`Could not read pull request comments (${list.status})`);
  const comments = await list.json();
  const plan = planComment(comments, STICKY_MARKER);
  const url = plan.action === 'update'
    ? `https://api.github.com/repos/${repo}/issues/comments/${plan.id}`
    : `https://api.github.com/repos/${repo}/issues/${pr}/comments`;
  const posted = await deps.fetch(url, {method: plan.action === 'update' ? 'PATCH' : 'POST', headers, body: JSON.stringify({body})});
  if (posted.status === 401 || posted.status === 403) {
    deps.writeSummary(body);
    return {mode: 'summary', network: true, status: posted.status};
  }
  if (!posted.ok) throw new Error(`Could not write the pull request comment (${posted.status})`);
  return {mode: plan.action, network: true};
}

function writeSummary(text) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) appendFileSync(file, `${text}\n`);
  else process.stdout.write(`${text}\n`);
}

const entry = process.argv[1] ? pathToFileURL(path.resolve(process.argv[1])).href : '';
if (import.meta.url === entry) {
  runSticky(process.env, {readFile: file => readFileSync(file, 'utf8'), fetch: globalThis.fetch, writeSummary})
    .catch(error => {
      process.stderr.write(`${error.message}\n`);
      process.exitCode = 1;
    });
}
