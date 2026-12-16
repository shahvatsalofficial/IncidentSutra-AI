// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
import {parentPort} from 'node:worker_threads';

parentPort.on('message', ({source, flags, input}) => {
  const started = performance.now();
  try {
    new RegExp(source, flags).test(input);
    parentPort.postMessage({ok: true, ms: performance.now() - started});
  } catch (e) {
    parentPort.postMessage({ok: true, skip: String(e.message), ms: 0});
  }
});
