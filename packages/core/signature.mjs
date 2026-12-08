// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Detached Ed25519 over the exact report bytes. Not Sigstore. Not a chain of custody.
import {createPrivateKey, createPublicKey, sign, verify} from 'node:crypto';

export function signDetached(bytes, privatePem) {
  return sign(null, bytes, createPrivateKey(privatePem)).toString('base64');
}

export function verifyDetached(bytes, signatureB64, publicPem) {
  try { return verify(null, bytes, createPublicKey(publicPem), Buffer.from(String(signatureB64).trim(), 'base64')); }
  catch { return false; }
}
