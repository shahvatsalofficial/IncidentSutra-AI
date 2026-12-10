// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Query text only. This file does not open a socket.

const MAX_QUERY = 2000;
const searchPath = q => `/_search?q=${encodeURIComponent(q)}`;

const KINDS = {
  prometheus: {env: 'PROMETHEUS_TOKEN', path: q => `/api/v1/query?query=${encodeURIComponent(q)}`},
  loki: {env: 'LOKI_TOKEN', path: q => `/loki/api/v1/query_range?query=${encodeURIComponent(q)}`},
  sentry: {env: 'SENTRY_TOKEN', path: q => `/api/0/projects/${encodeURIComponent(q.org)}/${encodeURIComponent(q.project)}/issues/`},
  cloudwatch: {env: 'CLOUDWATCH_TOKEN', path: q => `/logs?query=${encodeURIComponent(q)}`},
  elasticsearch: {env: 'ELASTICSEARCH_TOKEN', path: searchPath},
  opensearch: {env: 'OPENSEARCH_TOKEN', path: searchPath},
  grafana: {env: 'GRAFANA_TOKEN', path: q => `/api/ds/query?q=${encodeURIComponent(q)}`}
};

function httpBase(raw) {
  if (typeof raw !== 'string' || raw.length === 0) throw new Error('base URL required');
  let base;
  try {
    base = new URL(raw);
  } catch {
    throw new Error('base URL must be http or https');
  }
  if (base.protocol !== 'http:' && base.protocol !== 'https:') throw new Error('base URL must be http or https');
  if (base.username || base.password) throw new Error('credentials in URL denied');
  return base;
}

function readQuery(opts) {
  const query = opts.query ?? 'up';
  if (typeof query !== 'string') throw new Error('query must be text');
  if (query.length > MAX_QUERY) throw new Error('query exceeds 2000 characters');
  return query;
}

export function buildQuery(kind, opts) {
  const spec = KINDS[kind];
  if (!spec) throw new Error('Choose prometheus, loki, sentry, cloudwatch, elasticsearch, opensearch or grafana');
  const base = httpBase(opts && opts.baseUrl);
  const queryText = kind === 'sentry' ? `${opts.org}/${opts.project}` : readQuery(opts);
  const path = kind === 'sentry' ? spec.path(opts) : spec.path(queryText);
  const url = new URL(path, base).toString();
  return {kind, url, credentialEnv: spec.env, headerName: 'Authorization', query: queryText};
}
