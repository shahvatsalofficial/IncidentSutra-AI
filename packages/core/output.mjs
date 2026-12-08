// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Output directories are created 0700 and files 0600 on POSIX. Windows ACLs are not rewritten.
import {constants, promises as fs} from 'node:fs';
import path from 'node:path';
import {sha256} from './ingest.mjs';

const posix = process.platform !== 'win32';

export async function prepareOut(dir, {force = false} = {}) {
  let st = null;
  try { st = await fs.lstat(dir); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (st?.isSymbolicLink()) throw new Error('Refusing symlinked output path');
  if (st && !st.isDirectory()) throw new Error('Output path is not a directory');
  if (st) {
    const names = await fs.readdir(dir);
    if (names.length && !force) throw new Error('Output directory is not empty. Pass --force or choose a new directory');
  }
  await fs.mkdir(dir, {recursive: true, mode: 0o700});
  if (posix) await fs.chmod(dir, 0o700);
  return dir;
}

export async function writePrivate(dir, name, content, {umaskOk = false} = {}) {
  const dest = path.join(dir, name);
  let destSt = null;
  try { destSt = await fs.lstat(dest); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  if (destSt?.isSymbolicLink()) throw new Error(`Refusing symlinked output file: ${name}`);
  const tmp = path.join(dir, `.${name}.${process.pid}.tmp`);
  const fh = await fs.open(tmp, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, 0o600);
  try { await fh.writeFile(content); }
  finally { await fh.close(); }
  if (posix && !umaskOk) await fs.chmod(tmp, 0o600);
  try { await fs.rename(tmp, dest); }
  catch (e) {
    if (destSt && (e.code === 'EEXIST' || e.code === 'EPERM')) {
      await fs.rm(dest, {force: true});
      await fs.rename(tmp, dest);
    } else { await fs.rm(tmp, {force: true}); throw e; }
  }
  return {file: name, sha256: sha256(content), bytes: Buffer.byteLength(content)};
}
