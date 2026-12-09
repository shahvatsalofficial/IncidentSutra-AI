// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import {TOOL} from '../core/meta.mjs';

export function openApiSpec() {
  const json = {'application/json': {schema: {type: 'object'}}};
  const op = (summary) => ({summary, responses: {'200': {description: 'JSON', content: json}, '401': {description: 'Missing or wrong bearer token'}, '403': {description: 'Host is not loopback'}}});
  return {
    openapi: '3.1.0',
    info: {title: 'IncidentSutra local API', version: TOOL.version, description: 'Loopback GET-only reader. Not an Internet service.'},
    servers: [{url: 'http://127.0.0.1'}],
    paths: {
      '/health': {get: op('Process is up')},
      '/v1/report': {get: op('Full report')},
      '/v1/summary': {get: op('Summary and decision')},
      '/v1/timeline': {get: op('Timeline')},
      '/v1/events': {get: {...op('Events, optionally paged with offset and limit'), parameters: [{name: 'offset', in: 'query', schema: {type: 'integer'}}, {name: 'limit', in: 'query', schema: {type: 'integer', maximum: 100}}]}},
      '/v1/hypotheses': {get: op('Hypotheses')},
      '/v1/gaps': {get: op('Gaps')},
      '/openapi.json': {get: op('This document')}
    },
    components: {securitySchemes: {bearer: {type: 'http', scheme: 'bearer'}}},
    security: [{bearer: []}]
  };
}
