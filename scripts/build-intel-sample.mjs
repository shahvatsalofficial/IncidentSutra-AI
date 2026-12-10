// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Builds examples/intel/sample-pack.json from live public sources (CISA KEV, endoflife.date, OSV) plus
// clearly labelled synthetic provider incidents. Needs network. Not part of npm test.
// Usage: node scripts/build-intel-sample.mjs --key-out <private.pem> [--out examples/intel]
import {promises as fs} from 'node:fs';
import path from 'node:path';
import {generateKeyPairSync} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {buildPack, packBytes, signPack, thirdPartyNotices} from '../packages/intel/pack.mjs';
import {ingestSource, mergeRecords} from '../packages/intel/sources.mjs';
import {TOOL} from '../packages/core/meta.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const out = path.resolve(root, arg('--out', 'examples/intel'));
const keyOut = arg('--key-out');
if (!keyOut) { console.error('--key-out <path for the private key> is required. Keep it outside the repository.'); process.exit(2); }

const today = new Date().toISOString().slice(0, 10);
const get = async url => { const r = await fetch(url, {headers: {'User-Agent': 'incidentsutra-intel-builder'}}); if (!r.ok) throw new Error(`${url}: ${r.status}`); return r; };

// slug on endoflife.date -> product key used by the fingerprints
const EOL = {nodejs: 'nodejs', python: 'python', go: 'go', php: 'php', ruby: 'ruby', rust: 'rust', dotnet: 'dotnet', 'eclipse-temurin': 'java', 'spring-framework': 'spring-framework', django: 'django', rails: 'rails', laravel: 'laravel', nginx: 'nginx', 'apache-http-server': 'apache-http-server', haproxy: 'haproxy', traefik: 'traefik', envoy: 'envoy', tomcat: 'tomcat', postgresql: 'postgresql', mysql: 'mysql', mariadb: 'mariadb', mssqlserver: 'mssqlserver', 'oracle-database': 'oracle-database', mongodb: 'mongodb', redis: 'redis', valkey: 'valkey', 'apache-cassandra': 'cassandra', elasticsearch: 'elasticsearch', opensearch: 'opensearch', clickhouse: 'clickhouse', 'apache-kafka': 'kafka', rabbitmq: 'rabbitmq', etcd: 'etcd', neo4j: 'neo4j', cockroachdb: 'cockroachdb', kubernetes: 'kubernetes', 'docker-engine': 'docker-engine', nomad: 'nomad', ubuntu: 'ubuntu', debian: 'debian', rhel: 'rhel', 'windows-server': 'windows-server', openssl: 'openssl', nextjs: 'nextjs', istio: 'istio', sqlite: 'sqlite'};
const OSV = [['express', 'npm'], ['next', 'npm'], ['django', 'PyPI'], ['flask', 'PyPI'], ['org.apache.logging.log4j:log4j-core', 'Maven'], ['org.springframework:spring-core', 'Maven'], ['laravel/framework', 'Packagist']];

const PROVIDER_SYNTHETIC = [
  ['aws', 'Amazon EC2', ['us-east-1'], '2026-11-10T19:40:00Z', '2026-11-10T21:05:00Z', 'Example: increased API error rates in us-east-1'],
  ['aws', 'Amazon RDS', ['eu-west-1'], '2026-11-11T08:00:00Z', '2026-11-11T09:30:00Z', 'Example: elevated database connection failures in eu-west-1'],
  ['azure', 'Azure SQL', ['westeurope'], '2026-11-12T10:15:00Z', '2026-11-12T12:00:00Z', 'Example: degraded connectivity in West Europe'],
  ['azure', 'Azure Front Door', ['eastus'], '2026-11-13T03:00:00Z', '2026-11-13T04:10:00Z', 'Example: intermittent 502 errors via Front Door'],
  ['gcp', 'Cloud Storage', ['us-central1'], '2026-11-14T16:20:00Z', '2026-11-14T17:45:00Z', 'Example: elevated latency in us-central1'],
  ['gcp', 'Google Kubernetes Engine', ['europe-west4'], '2026-11-15T07:00:00Z', '2026-11-15T08:30:00Z', 'Example: node pool creation failures'],
  ['cloudflare', 'Cloudflare CDN', [], '2026-11-16T12:00:00Z', '2026-11-16T12:50:00Z', 'Example: elevated 5xx from the edge network'],
  ['github', 'GitHub Actions', [], '2026-11-17T14:00:00Z', '2026-11-17T15:30:00Z', 'Example: delayed workflow starts'],
  ['stripe', 'Stripe API', [], '2026-11-18T09:10:00Z', '2026-11-18T09:55:00Z', 'Example: increased API latency'],
  ['okta', 'Okta Sign-in', [], '2026-11-19T18:00:00Z', '2026-11-19T19:00:00Z', 'Example: delays in MFA push delivery']
].map(([provider, service, regions, start, end, title], i) => ({id: `synthetic:${provider}:${i + 1}`, provider, service, regions, start, end, title, url: 'https://github.com/shahvatsalofficial/IncidentSutra-AI/tree/main/examples/intel', synthetic: true, source: 'synthetic-provider'}));

const sources = [], parts = [];
const add = (descriptor, bytes) => { const r = ingestSource(descriptor, bytes); sources.push(r.source); parts.push(r.records); };

const kev = await (await get('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json')).json();
kev.vulnerabilities = kev.vulnerabilities.sort((a, b) => b.dateAdded.localeCompare(a.dateAdded)).slice(0, 300);
add({id: 'cisa-kev', name: 'CISA Known Exploited Vulnerabilities Catalog (latest 300 entries)', url: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog', licence: 'CC0-1.0', licenceUrl: 'https://github.com/cisagov/kev-data/blob/develop/LICENSE', attribution: 'CISA, Known Exploited Vulnerabilities Catalog', retrieved: today, format: 'cisa-kev'}, Buffer.from(JSON.stringify(kev)));

const eol = {}, missing = [];
for (const [slug, key] of Object.entries(EOL)) {
  try { eol[key] = await (await get(`https://endoflife.date/api/${slug}.json`)).json(); } catch { missing.push(slug); }
}
add({id: 'endoflife-date', name: `endoflife.date (${Object.keys(eol).length} products)`, url: 'https://endoflife.date', licence: 'MIT', licenceUrl: 'https://github.com/endoflife-date/endoflife.date/blob/master/LICENSE', attribution: 'endoflife.date contributors', retrieved: today, format: 'eol-bundle'}, Buffer.from(JSON.stringify(eol)));

const vulns = [];
for (const [name, ecosystem] of OSV) {
  const res = await fetch('https://api.osv.dev/v1/query', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({package: {name, ecosystem}})});
  if (!res.ok) { missing.push(`osv:${name}`); continue; }
  const body = await res.json();
  vulns.push(...(body.vulns ?? []).sort((a, b) => String(b.modified).localeCompare(String(a.modified))).slice(0, 25));
}
add({id: 'osv-dev', name: 'OSV.dev advisories (25 most recently modified per package)', url: 'https://osv.dev', licence: 'CC-BY-4.0', licenceUrl: 'https://github.com/google/osv.dev/blob/master/LICENSE', attribution: 'OSV.dev and the advisory publishers (GitHub Advisory Database, CC-BY-4.0)', retrieved: today, format: 'osv-bundle'}, Buffer.from(JSON.stringify(vulns)));

add({id: 'synthetic-provider', name: 'Synthetic provider incidents (examples written for this project)', url: 'https://github.com/shahvatsalofficial/IncidentSutra-AI/tree/main/examples/intel', licence: 'LicenseRef-Author-Synthetic', attribution: 'Vatsal Shah. Fictional examples, not real provider history.', retrieved: today, format: 'native'}, Buffer.from(JSON.stringify({providerIncidents: PROVIDER_SYNTHETIC})));

const pack = buildPack({version: today.replace(/-/g, '.'), asOf: today, builtAt: today, synthetic: true, sources, records: mergeRecords(parts), builder: {name: TOOL.cli, version: TOOL.version}});
const {privateKey, publicKey} = generateKeyPairSync('ed25519');
const bytes = packBytes(pack);
await fs.mkdir(out, {recursive: true});
await fs.writeFile(path.join(out, 'sample-pack.json'), bytes);
await fs.writeFile(path.join(out, 'sample-pack.json.sig'), signPack(bytes, privateKey.export({type: 'pkcs8', format: 'pem'})) + '\n');
await fs.writeFile(path.join(out, 'sample-pack.pub.pem'), publicKey.export({type: 'spki', format: 'pem'}));
await fs.writeFile(path.join(out, 'THIRD_PARTY_NOTICES.md'), thirdPartyNotices(pack));
await fs.writeFile(path.resolve(keyOut), privateKey.export({type: 'pkcs8', format: 'pem'}), {mode: 0o600});
console.log(JSON.stringify({pack: path.join(out, 'sample-pack.json'), records: Object.fromEntries(Object.entries(pack.records).map(([k, v]) => [k, v.length])), eolProducts: Object.keys(eol).length, missing}, null, 2));
