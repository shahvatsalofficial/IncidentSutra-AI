// Prepares a release: version files, changelog date, evidence, website, checks. Never commits, tags or publishes.
import fs from 'node:fs';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = 'documents/IncidentSutra-AI';

// Each entry: file and the pattern whose captured prefix is followed by the version.
export const VERSION_SPOTS = [
  ['package.json', /("version": ")\d+\.\d+\.\d+/],
  ['.claude-plugin/plugin.json', /("version": ")\d+\.\d+\.\d+/],
  ['CITATION.cff', /^(version: )\d+\.\d+\.\d+/m],
  ['docs/STATUS.md', /(\(v)\d+\.\d+\.\d+/],
  ['docs/THREAT_MODEL.md', /(\(v)\d+\.\d+\.\d+/],
  ['docs/EVIDENCE_MODEL.md', /(\(v)\d+\.\d+\.\d+/],
  [`${DOCS}/README.md`, /(IncidentSutra AI v)\d+\.\d+\.\d+/],
  ['editors/vscode/package.json', /("version": ")\d+\.\d+\.\d+/],
];

export function newer(next, current) {
  if (!/^\d+\.\d+\.\d+$/.test(next)) return false;
  const a = next.split('.').map(Number), b = current.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}

function main() {
  const version = process.argv[2] ?? '';
  const read = f => fs.readFileSync(path.join(root, f), 'utf8');
  const save = (f, s) => fs.writeFileSync(path.join(root, f), s);
  const current = JSON.parse(read('package.json')).version;
  if (!newer(version, current)) throw new Error(`Give a version newer than ${current}, for example: npm run release:prepare -- ${current.replace(/\d+$/, n => Number(n) + 1)}`);
  const today = new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, local
  const log = read('CHANGELOG.md');
  if (!/^## Unreleased.*$/m.test(log)) throw new Error('CHANGELOG.md needs an "## Unreleased" section');

  for (const [file, re] of VERSION_SPOTS) {
    const text = read(file);
    const found = re.exec(text);
    if (!found) throw new Error(`No version found in ${file}`);
    save(file, text.replace(re, found[0].replace(/\d+\.\d+\.\d+$/, version)));
  }
  save('CITATION.cff', read('CITATION.cff').replace(/^date-released: .*/m, `date-released: ${today}`));
  save('CHANGELOG.md', log.replace(/^## Unreleased(?: — )?(.*)$/m, (_, title) => `## ${version} — ${today}${title ? ` — ${title}` : ''}`));

  const run = (...args) => {
    console.log('> node ' + args.join(' '));
    const r = spawnSync(process.execPath, args, {cwd: root, stdio: 'inherit'});
    if (r.status !== 0) throw new Error(`Step failed: node ${args.join(' ')}`);
  };
  fs.rmSync(path.join(root, 'examples/reports/demo'), {recursive: true, force: true});
  run('scripts/demo.mjs');
  for (const f of ['incident-report.html', 'incident-report.json', 'incident-report.md', 'postmortem-draft.md']) fs.copyFileSync(path.join(root, 'examples/reports/demo', f), path.join(root, DOCS, 'evidence/samples', f));
  run('packages/cli/index.mjs', 'benchmark', '--out', `${DOCS}/evidence`, '--force');
  run('packages/cli/index.mjs', 'audit', '--out', `${DOCS}/evidence/audit`, '--force');
  run('scripts/sbom.mjs');
  run('scripts/build-docs.mjs');
  run('scripts/report-tests.mjs');
  const pass = JSON.parse(read(`${DOCS}/evidence/test-results.json`)).pass;
  save('README.md', read('README.md').replace(/\d+ pass, 0 fail on Node/, `${pass} pass, 0 fail on Node`));
  run('scripts/build-docs.mjs');
  run('--test');
  run('scripts/build-skills.mjs', '--check');
  run('scripts/build-docs.mjs', '--check');
  console.log(`\nPrepared ${version}. Nothing was committed or published. Next: docs/RELEASE.md, step 2.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error('release:prepare error:', e.message); process.exitCode = 1; }
}
