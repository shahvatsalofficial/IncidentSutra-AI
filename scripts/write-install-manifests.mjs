// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Writes Homebrew, Scoop, and winget manifests from SHA256SUMS. Does not publish them.
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const version = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version;
const sums = Object.fromEntries(readFileSync(process.argv[2], 'utf8').trim().split(/\r?\n/).map(line => {
  const [hash, name] = line.split(/\s+/);
  return [name, hash];
}));
const asset = name => `https://github.com/shahvatsalofficial/IncidentSutra-AI/releases/download/v${version}/${name}`;
const dir = path.join(root, 'packaging');
mkdirSync(path.join(dir, 'homebrew'), {recursive: true});
mkdirSync(path.join(dir, 'scoop'), {recursive: true});
mkdirSync(path.join(dir, 'winget'), {recursive: true});

writeFileSync(path.join(dir, 'homebrew/incidentsutra.rb'), `class Incidentsutra < Formula
  desc "Offline incident timeline and advisory snapshot"
  homepage "https://github.com/shahvatsalofficial/IncidentSutra-AI"
  url "${asset('incidentsutra-macos-x64.zip')}"
  sha256 "${sums['incidentsutra-macos-x64.zip']}"
  license "Apache-2.0"
  depends_on "node"

  def install
    libexec.install Dir["*"]
    bin.install_symlink libexec/"incidentsutra"
  end
end
`);

writeFileSync(path.join(dir, 'scoop/incidentsutra.json'), JSON.stringify({
  version,
  description: 'Offline incident timeline and advisory snapshot. Requires Node 20 or newer. This is a launcher, not a native executable.',
  homepage: 'https://github.com/shahvatsalofficial/IncidentSutra-AI',
  license: 'Apache-2.0',
  depends: 'nodejs',
  architecture: {'64bit': {url: asset('incidentsutra-windows-x64.zip'), hash: sums['incidentsutra-windows-x64.zip']}},
  bin: 'incidentsutra.cmd'
}, null, 2) + '\n');

writeFileSync(path.join(dir, 'winget/Incidentsutra.Incidentsutra.yaml'), `PackageIdentifier: Incidentsutra.Incidentsutra
PackageVersion: ${version}
PackageName: IncidentSutra
Publisher: Vatsal Shah
License: Apache-2.0
ShortDescription: Offline incident timeline and advisory snapshot. Requires Node 20 or newer.
Installers:
  - Architecture: x64
    InstallerType: zip
    InstallerUrl: ${asset('incidentsutra-windows-x64.zip')}
    InstallerSha256: ${sums['incidentsutra-windows-x64.zip']}
    NestedInstallerType: portable
    NestedInstallerFiles:
      - RelativeFilePath: incidentsutra.cmd
ManifestType: installer
ManifestVersion: 1.6.0
`);

process.stdout.write('wrote packaging manifests\n');
