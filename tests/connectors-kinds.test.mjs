// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQuery} from '../packages/connectors/queries.mjs';

const KINDS = [
  {kind: 'cloudwatch', env: 'CLOUDWATCH_TOKEN', pathname: '/logs', param: 'query'},
  {kind: 'elasticsearch', env: 'ELASTICSEARCH_TOKEN', pathname: '/_search', param: 'q'},
  {kind: 'opensearch', env: 'OPENSEARCH_TOKEN', pathname: '/_search', param: 'q'},
  {kind: 'grafana', env: 'GRAFANA_TOKEN', pathname: '/api/ds/query', param: 'q'}
];

test('new connector kinds build dry-run URLs and refuse oversized or embedded credentials', () => {
  const query = 'service="api" AND status>=500';
  for (const spec of KINDS) {
    const built = buildQuery(spec.kind, {baseUrl: 'https://obs.example', query});
    const url = new URL(built.url);
    assert.equal(built.credentialEnv, spec.env);
    assert.equal(url.protocol, 'https:');
    assert.equal(url.pathname, spec.pathname);
    assert.equal(url.search, `?${spec.param}=${encodeURIComponent(query)}`);
    assert.equal(url.searchParams.get(spec.param), query);
    assert.throws(() => buildQuery(spec.kind, {baseUrl: 'https://obs.example', query: 'a'.repeat(2001)}));
    assert.throws(() => buildQuery(spec.kind, {baseUrl: 'https://user:pass@obs.example', query}));
  }
});

test('unknown connector kind still names prometheus and the new kinds', () => {
  assert.throws(() => buildQuery('nope', {baseUrl: 'https://example.com'}), /prometheus/);
  assert.throws(() => buildQuery('nope', {baseUrl: 'https://example.com'}), /cloudwatch/);
  assert.throws(() => buildQuery('nope', {baseUrl: 'https://example.com'}), /elasticsearch/);
  assert.throws(() => buildQuery('nope', {baseUrl: 'https://example.com'}), /opensearch/);
  assert.throws(() => buildQuery('nope', {baseUrl: 'https://example.com'}), /grafana/);
});

test('query builders reject a missing or non-http base URL', () => {
  assert.throws(() => buildQuery('grafana', {query: 'up'}), /base URL required/);
  assert.throws(() => buildQuery('cloudwatch', {baseUrl: 'ftp://files.example', query: 'up'}), /http or https/);
});
