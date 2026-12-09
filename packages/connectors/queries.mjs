// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Query text only. This file does not open a socket.

const KINDS = {
  prometheus: {env: 'PROMETHEUS_TOKEN', path: q => `/api/v1/query?query=${encodeURIComponent(q)}`},
  loki: {env: 'LOKI_TOKEN', path: q => `/loki/api/v1/query_range?query=${encodeURIComponent(q)}`},
  sentry: {env: 'SENTRY_TOKEN', path: q => `/api/0/projects/${encodeURIComponent(q.org)}/${encodeURIComponent(q.project)}/issues/`}
};

export function buildQuery(kind, opts) {
  const spec = KINDS[kind];
  if (!spec) throw new Error('Choose prometheus, loki or sentry');
  const base = new URL(opts.baseUrl);
  if (base.username || base.password) throw new Error('credentials in URL denied');
  const path = kind === 'sentry' ? spec.path(opts) : spec.path(opts.query ?? 'up');
  const url = new URL(path, base).toString();
  return {kind, url, credentialEnv: spec.env, headerName: 'Authorization', query: kind === 'sentry' ? `${opts.org}/${opts.project}` : (opts.query ?? 'up')};
}
