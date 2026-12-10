// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// The only Intel code that may touch the network, and only through the connector client's pinned fetch.
// Pull only: nothing about your logs is sent. Both commands require an explicit --allow-network.
import {fetchAllowed} from '../connectors/client.mjs';
import {importPack, MAX_PACK_BYTES} from './pack.mjs';
import {kAnonParts, leakMatch} from './secrets.mjs';

export const INTEL_HOSTS = Object.freeze(['shahvatsalofficial.github.io']);

// Download a pack and its detached signature. The signature is mandatory: a pack that is not signed by your key is refused.
export async function updateIntel({url, publicPem, store, allowNetwork, allowHosts = INTEL_HOSTS, allowLoopback = false, lookupFn, force = false}) {
  if (!allowNetwork) throw new Error('intel update needs --allow-network. Use intel import for air-gapped installs.');
  if (!publicPem) throw new Error('intel update needs --key <public.pem>. Unsigned packs are refused.');
  const net = {allowHosts, allowLoopback, lookupFn, maxBytes: MAX_PACK_BYTES};
  const pack = await fetchAllowed(url, net);
  const sig = await fetchAllowed(`${url}.sig`, {...net, maxBytes: 4096});
  return importPack(store, Buffer.from(pack.body, 'utf8'), {signature: sig.body, publicPem, requireSignature: true, force});
}

// Leak watch. Sends only the first 5 hex characters of a SHA-1 and reads back a list of suffixes (HIBP range style).
// The endpoint is yours to choose; it must be public HTTPS and is not on a default list.
export async function leakWatch(secrets, {endpoint, allowNetwork, allowLoopback = false, lookupFn}) {
  if (!allowNetwork) throw new Error('leak watch needs --allow-network');
  if (!endpoint) throw new Error('leak watch needs --endpoint <https url>');
  const base = new URL(endpoint);
  const results = [];
  for (const s of secrets) {
    const {prefix, suffix} = kAnonParts(s.secret);
    const res = await fetchAllowed(`${base.origin}${base.pathname.replace(/\/$/, '')}/range/${prefix}`, {allowHosts: [base.hostname], allowLoopback, lookupFn, maxBytes: 2_000_000});
    results.push({id: s.id, ...leakMatch(res.body, suffix), sent: `first 5 hex characters (${prefix}) of a SHA-1`});
  }
  return results;
}
