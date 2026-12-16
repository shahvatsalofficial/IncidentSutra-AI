// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import test from 'node:test';
import fc from 'fast-check';
import {newRedactionStats, redactString} from '../../packages/core/redact.mjs';

const alphabet = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');

test('bearer tokens are replaced', () => {
  fc.assert(fc.property(
    fc.array(fc.constantFrom(...alphabet), {minLength: 8, maxLength: 32}).map(chars => chars.join('')),
    token => redactString('Bearer ' + token, newRedactionStats()) === 'Bearer [REDACTED]'
  ), {numRuns: 100});
});

test('redactString returns a string for short arbitrary text', () => {
  fc.assert(fc.property(
    fc.string({maxLength: 64}),
    text => typeof redactString(text, newRedactionStats()) === 'string'
  ), {numRuns: 40});
});
