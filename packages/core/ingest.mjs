import {createHash} from 'node:crypto';
import {constants, promises as fs} from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {EVENT_SCHEMA} from './meta.mjs';
import {redact, redactString, newRedactionStats, REDACTION_KINDS} from './redact.mjs';

export {redact, redactString, newRedactionStats, REDACTION_KINDS};

export const MAX_FILE_BYTES = 2_000_000;
export const MAX_EVENTS = 5000;
export const MAX_FILES = 100;
const allowedExtensions = new Set(['.json', '.jsonl', '.ndjson', '.csv', '.log', '.txt', '.gz']);
export const sha256 = value => createHash('sha256').update(value).digest('hex');
const clamp = (value, n = 1000) => String(value ?? '').slice(0, n);

// ---------------------------------------------------------------- time
const ISO = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})?$/i;
const APACHE = /^(\d{2})\/([A-Za-z]{3})\/(\d{4}):(\d{2}):(\d{2}):(\d{2}) ([+-]\d{4})$/;
const SYSLOG = /^([A-Za-z]{3})\s+(\d{1,2})\s+(\d{2}):(\d{2}):(\d{2})$/;
const MONTHS = {jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12};
const isLeap = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const dim = (y, m) => [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
const TZ_MSG = 'Timestamp must be RFC3339 with explicit Z or +/-HH:MM timezone';

function suggestTime(raw) {
  const s = String(raw ?? '').trim();
  if (/^\d{10}$/.test(s)) return 'Timestamp looks like epoch seconds. Retry with --time-format epoch-s';
  if (/^\d{13}$/.test(s)) return 'Timestamp looks like epoch milliseconds. Retry with --time-format epoch-ms';
  if (/^\d{16,21}$/.test(s)) return 'Timestamp looks like epoch nanoseconds. Retry with --time-format epoch-ns';
  if (APACHE.test(s)) return 'Timestamp looks like Apache. Retry with --time-format apache';
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/.test(s)) return 'Timestamp uses a space separator. Retry with --allow-space-time';
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(s)) return 'Timestamp has no offset. Retry with --assume-offset ±HH:MM';
  if (SYSLOG.test(s)) return 'Timestamp looks like syslog. Retry with --time-format syslog --assume-year YYYY';
  return TZ_MSG;
}

function fromParts(y, mo, d, h, mi, s, frac, offset, assumption) {
  if (mo < 1 || mo > 12 || d < 1 || d > dim(y, mo)) throw new Error('Invalid calendar date');
  if (h > 23 || mi > 59) throw new Error('Invalid time of day');
  if (s > 59) throw new Error('Leap seconds / second 60 are not supported; supply a normalized time');
  let offsetMin = 0, offsetLabel = 'Z';
  if (offset && offset.toUpperCase() !== 'Z') {
    const sign = offset[0] === '-' ? -1 : 1;
    const oh = Number(offset.slice(1, 3)), om = Number(offset.slice(4, 6));
    if (oh > 23 || om > 59) throw new Error('Invalid UTC offset');
    offsetMin = sign * (oh * 60 + om);
    offsetLabel = offset;
  }
  const fraction = String(frac ?? '').padEnd(9, '0');
  const epochMs = Date.UTC(y, mo - 1, d, h, mi, s) - offsetMin * 60_000;
  if (!Number.isFinite(epochMs)) throw new Error('Timestamp out of range');
  const len = String(frac ?? '').length;
  return {
    iso: new Date(epochMs + Number(fraction.slice(0, 3))).toISOString(),
    ns: (BigInt(epochMs) * 1_000_000n + BigInt(fraction || '0')).toString(),
    precision: len === 0 ? 's' : len <= 3 ? 'ms' : len <= 6 ? 'us' : 'ns',
    offset: offsetLabel,
    assumption: assumption ?? null
  };
}

export function parseTimestampDetailed(raw, opts = {}) {
  const formats = new Set(opts.formats ?? ['rfc3339']);
  const s = typeof raw === 'string' ? raw.trim() : (typeof raw === 'number' && Number.isFinite(raw) ? String(raw) : '');
  if (!s) throw new Error(suggestTime(raw));
  if (formats.has('epoch-s') && /^\d{10}$/.test(s)) return epochResult(BigInt(s) * 1000n, 's');
  if (formats.has('epoch-ms') && /^\d{13}$/.test(s)) return epochResult(BigInt(s), 'ms');
  if (formats.has('epoch-ns') && /^\d{16,21}$/.test(s)) return otelNanosDetailed(s);
  if (formats.has('apache')) {
    const a = APACHE.exec(s);
    if (a) {
      const mo = MONTHS[a[2].toLowerCase()];
      if (!mo) throw new Error('Invalid Apache month');
      const off = `${a[7].slice(0, 3)}:${a[7].slice(3)}`;
      return fromParts(Number(a[3]), mo, Number(a[1]), Number(a[4]), Number(a[5]), Number(a[6]), '', off, null);
    }
  }
  if (formats.has('syslog')) {
    const g = SYSLOG.exec(s);
    if (g) {
      const year = Number(opts.assumeYear);
      if (!Number.isInteger(year) || year < 1970 || year > 9999) throw new Error('syslog has no year. Retry with --assume-year YYYY');
      const mo = MONTHS[g[1].toLowerCase()];
      if (!mo) throw new Error('Invalid syslog month');
      return fromParts(year, mo, Number(g[2]), Number(g[3]), Number(g[4]), Number(g[5]), '', 'Z', `syslog year ${year} was assumed`);
    }
  }
  const m = ISO.exec(s);
  if (m) {
    const space = s.includes(' ') && !s.includes('T');
    if (space && !opts.allowSpace) throw new Error(suggestTime(s));
    let offset = m[8];
    let assumption = space ? 'space separator accepted; source was not strict RFC3339' : null;
    if (!offset) {
      if (!opts.assumeOffset) throw new Error(suggestTime(s));
      if (!/^[+-]\d{2}:\d{2}$/.test(opts.assumeOffset)) throw new Error('--assume-offset must be ±HH:MM');
      offset = opts.assumeOffset;
      assumption = `offset ${opts.assumeOffset} was assumed and was not in the source`;
    }
    return fromParts(Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]), m[7] ?? '', offset, assumption);
  }
  throw new Error(suggestTime(s));
}

function epochResult(ms, precision) {
  const n = Number(ms);
  if (!Number.isSafeInteger(n) || !Number.isFinite(new Date(n).getTime())) throw new Error('Timestamp out of range');
  return {iso: new Date(n).toISOString(), ns: (ms * 1_000_000n).toString(), precision, offset: 'Z', assumption: null};
}
export const parseTimestamp = raw => parseTimestampDetailed(raw).iso;

export function otelNanosDetailed(value) {
  if (typeof value === 'number' && !Number.isSafeInteger(value)) throw new Error('OpenTelemetry timestamp must be a string of digits (JSON numbers lose nanosecond precision)');
  const s = String(value ?? '');
  if (!/^\d{1,21}$/.test(s)) throw new Error('Invalid OpenTelemetry timestamp nanoseconds');
  const ms = Number(BigInt(s) / 1_000_000n);
  if (!Number.isSafeInteger(ms) || !Number.isFinite(new Date(ms).getTime())) throw new Error('OpenTelemetry timestamp out of range');
  return {iso: new Date(ms).toISOString(), ns: BigInt(s).toString(), precision: 'ns', offset: 'Z'};
}
export const otelNanosecondsToISO = value => otelNanosDetailed(value).iso;

// ---------------------------------------------------------------- normalization
const KNOWN = new Set(['timestamp', 'time', 'timeISO', 'observedTimestamp', 'timeUnixNano', 'observedTimeUnixNano', 'type', 'eventType', 'eventName', 'service', 'serviceName', 'resource', 'severity', 'severityText', 'severityNumber', 'message', 'body', 'traceId', 'trace_id', 'spanId', 'span_id', 'deploymentId', 'releaseId', 'environment', 'env', 'metricValue', 'value', 'attributes', 'dimensions']);

function anyValue(v) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.slice(0, 20).map(anyValue).join(',');
  if ('stringValue' in v) return v.stringValue;
  if ('intValue' in v) return v.intValue;
  if ('doubleValue' in v) return v.doubleValue;
  if ('boolValue' in v) return v.boolValue;
  if ('bytesValue' in v) return v.bytesValue;
  if (Array.isArray(v.arrayValue?.values)) return v.arrayValue.values.slice(0, 20).map(anyValue).join(',');
  if (Array.isArray(v.kvlistValue?.values)) return Object.fromEntries(v.kvlistValue.values.slice(0, 20).filter(x => x && typeof x.key === 'string').map(x => [x.key, anyValue(x.value)]));
  return '';
}
function otelAttrs(list) {
  if (!Array.isArray(list)) return list && typeof list === 'object' ? list : {};
  return Object.fromEntries(list.filter(a => a && typeof a.key === 'string').slice(0, 80).map(a => [a.key, anyValue(a.value ?? {})]));
}
function bodyText(body) {
  if (typeof body === 'string') return body;
  if (body?.stringValue !== undefined) return body.stringValue;
  if (typeof body?.value === 'string') return body.value;
  return body === undefined ? '' : JSON.stringify(body).slice(0, 1500);
}
const nonEmpty = v => v !== undefined && v !== null && v !== '';

export function normalizeRecord(item, source, index, ctx = {}) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('Incident event must be a JSON object');
  const stats = ctx.stats;
  const timeOpts = ctx.time ?? {};
  const redOpts = {keepNetworkIds: Boolean(ctx.keepNetworkIds)};
  const warnings = [];
  let t, original, basis = 'event';
  const eventRaw = item.timestamp ?? item.time ?? item.timeISO;
  if (nonEmpty(eventRaw)) { t = parseTimestampDetailed(eventRaw, timeOpts); original = String(eventRaw); }
  else if (nonEmpty(item.timeUnixNano) && String(item.timeUnixNano) !== '0') { t = otelNanosDetailed(item.timeUnixNano); original = String(item.timeUnixNano); }
  else if (nonEmpty(item.observedTimestamp)) { t = parseTimestampDetailed(item.observedTimestamp, timeOpts); original = String(item.observedTimestamp); basis = 'observed'; }
  else if (nonEmpty(item.observedTimeUnixNano) && String(item.observedTimeUnixNano) !== '0') { t = otelNanosDetailed(item.observedTimeUnixNano); original = String(item.observedTimeUnixNano); basis = 'observed'; }
  else throw new Error('Missing timestamp');
  if (t.assumption) warnings.push(t.assumption);
  if (basis === 'observed') warnings.push('event time absent; collector observed time used (event may have occurred earlier)');
  if (t.precision === 'ns' || t.precision === 'us') warnings.push(`${t.precision} precision retained in timestampNs; ISO output is millisecond precision`);
  let observedTimestamp;
  if (basis === 'event' && nonEmpty(item.observedTimestamp)) { try { observedTimestamp = parseTimestampDetailed(item.observedTimestamp).iso; } catch { warnings.push('observedTimestamp invalid and ignored'); } }

  const rawAttrs = otelAttrs(item.attributes);
  const resAttrs = otelAttrs(item.resource?.attributes);
  const attrs = redact(rawAttrs, stats, 0, redOpts);
  const dimensions = {};
  for (const [k, v] of Object.entries(item)) {
    if (KNOWN.has(k) || Object.keys(dimensions).length >= 20) continue;
    if (['string', 'number', 'boolean'].includes(typeof v)) dimensions[clamp(k, 60)] = redact(typeof v === 'string' ? clamp(v, 200) : v, stats, 0, redOpts);
  }
  if (item.dimensions && typeof item.dimensions === 'object') Object.assign(dimensions, redact(item.dimensions, stats, 0, redOpts));
  const type = redactString(clamp(item.type ?? item.eventType ?? item.eventName ?? (item.severityNumber >= 17 ? 'error' : 'log'), 60), stats, redOpts).toLowerCase();
  const service = redactString(clamp(item.service ?? item.serviceName ?? item.resource?.service?.name ?? resAttrs['service.name'] ?? rawAttrs['service.name'] ?? 'unknown', 80), stats, redOpts);
  const hiddenBefore = stats?.byKind?.hidden_characters_removed ?? 0;
  const message = redactString(clamp(item.message ?? bodyText(item.body) ?? '', 1200), stats, redOpts);
  if ((stats?.byKind?.hidden_characters_removed ?? 0) > hiddenBefore) warnings.push('hidden_characters_removed');
  const rawValue = item.metricValue ?? (typeof item.value === 'number' ? item.value : undefined) ?? (typeof item.value === 'string' && item.value.trim() !== '' && Number.isFinite(Number(item.value)) ? Number(item.value) : undefined);
  const id = 'evt_' + sha256(`${source.sha256}:${source.file}:${index}:${t.iso}`).slice(0, 20);
  const ev = {
    id, schema: EVENT_SCHEMA, timestamp: t.iso, timestampNs: t.ns, timePrecision: t.precision, timeBasis: basis,
    originalTimestamp: redactString(clamp(original, 64), stats, redOpts), originalOffset: t.offset,
    type, eventType: type, service,
    environment: redactString(clamp(item.environment ?? item.env ?? resAttrs['deployment.environment'] ?? rawAttrs['deployment.environment'] ?? '', 40), stats, redOpts),
    severity: clamp(item.severity ?? item.severityText ?? 'info', 24).toLowerCase(),
    message,
    traceId: redactString(clamp(item.traceId ?? item.trace_id ?? '', 80), stats, redOpts),
    spanId: redactString(clamp(item.spanId ?? item.span_id ?? '', 40), stats, redOpts),
    deployment: redactString(clamp(item.deploymentId ?? item.releaseId ?? attrs?.deploymentId ?? '', 100), stats, redOpts),
    releaseId: redactString(clamp(item.releaseId ?? '', 100), stats, redOpts),
    attributes: attrs, dimensions,
    confidenceClass: 'observed',
    sensitivityClass: 'best-effort-redacted',
    ingestionWarnings: warnings,
    source: {...source, record: index}
  };
  if (observedTimestamp) ev.observedTimestamp = observedTimestamp;
  if (rawValue !== undefined && Number.isFinite(rawValue)) ev.metricValue = rawValue;
  return ev;
}

// ---------------------------------------------------------------- parsing
// One open handle. Bytes past the cap are counted and not read.
async function readCapped(file, maxBytes) {
  const handle = await fs.open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const size = (await handle.stat()).size;
    const n = Math.min(size, maxBytes);
    const buf = Buffer.alloc(n);
    let off = 0;
    while (off < n) {
      const r = await handle.read(buf, off, n - off, off);
      if (!r.bytesRead) break;
      off += r.bytesRead;
    }
    return {bytes: buf.subarray(0, off), size, truncated: size > maxBytes};
  } finally { await handle.close(); }
}
function sniffDelim(text) {
  const line = (text.split(/\r?\n/, 1)[0] ?? '').replace(/^\uFEFF/, '');
  const counts = {',': 0, ';': 0, '\t': 0, '|': 0};
  let quoted = false;
  for (const c of line) {
    if (c === '"') quoted = !quoted;
    else if (!quoted && counts[c] !== undefined) counts[c]++;
  }
  const best = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return best[1] > 0 ? best[0] : ',';
}
function parseCSV(text, delim = ',') {
  const records = []; let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (c === delim && !quoted) { row.push(cell); cell = ''; }
    else if ((c === '\n' || c === '\r') && !quoted) { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.length)) records.push(row); row = []; }
    else cell += c;
  }
  if (quoted) throw new Error('Unclosed CSV quoted value');
  row.push(cell); if (row.some(x => x.length)) records.push(row);
  if (!records.length) return [];
  const columns = records.shift().map(c => c.replace(/^\uFEFF/, '').trim());
  return records.map(r => Object.fromEntries(columns.map((name, i) => [name, r[i] ?? ''])));
}
function metricPoint(name, point, service, resource) {
  const value = point.asDouble ?? point.asInt ?? point.sum ?? point.count;
  return {
    timeUnixNano: point.timeUnixNano, type: 'metric', message: name, service,
    metricValue: value === undefined ? undefined : Number(value),
    attributes: point.attributes, resource
  };
}
function unwrapJson(data) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== 'object') return [data];
  const out = [];
  if (Array.isArray(data.events)) out.push(...data.events);
  if (Array.isArray(data.records)) out.push(...data.records);
  if (Array.isArray(data.resourceLogs)) {
    for (const r of data.resourceLogs) {
      const resourceAttrs = otelAttrs(r.resource?.attributes);
      for (const sl of r.scopeLogs ?? []) for (const log of sl.logRecords ?? []) out.push({...log, service: resourceAttrs['service.name'] ?? 'unknown', resource: {attributes: r.resource?.attributes}});
    }
  }
  if (Array.isArray(data.resourceMetrics)) {
    for (const rm of data.resourceMetrics) {
      const resourceAttrs = otelAttrs(rm.resource?.attributes);
      const service = resourceAttrs['service.name'] ?? 'unknown';
      for (const sm of rm.scopeMetrics ?? []) for (const metric of sm.metrics ?? []) {
        const name = metric.name ?? 'metric';
        for (const p of metric.gauge?.dataPoints ?? []) out.push(metricPoint(name, p, service, rm.resource));
        for (const p of metric.sum?.dataPoints ?? []) out.push(metricPoint(name, p, service, rm.resource));
        for (const p of metric.histogram?.dataPoints ?? []) out.push(metricPoint(name, p, service, rm.resource));
      }
    }
  }
  if (Array.isArray(data.resourceSpans)) {
    for (const rs of data.resourceSpans) {
      const resourceAttrs = otelAttrs(rs.resource?.attributes);
      const service = resourceAttrs['service.name'] ?? 'unknown';
      for (const ss of rs.scopeSpans ?? []) for (const sp of ss.spans ?? []) {
        out.push({
          timeUnixNano: sp.startTimeUnixNano, type: 'span', message: sp.name ?? 'span', service,
          traceId: sp.traceId, spanId: sp.spanId, severity: sp.status?.code === 2 ? 'error' : 'info',
          attributes: [...(sp.attributes ?? []), ...(sp.parentSpanId ? [{key: 'parentSpanId', value: {stringValue: sp.parentSpanId}}] : [])],
          resource: rs.resource
        });
        for (const ev of sp.events ?? []) out.push({timeUnixNano: ev.timeUnixNano, type: 'span-event', message: ev.name ?? 'span event', service, traceId: sp.traceId, spanId: sp.spanId, attributes: ev.attributes, resource: rs.resource});
      }
    }
  }
  if (out.length) return out;
  if (data.timestamp || data.time || data.timeISO || data.timeUnixNano || data.observedTimestamp || data.observedTimeUnixNano) return [data];
  const keys = Object.keys(data).slice(0, 12).join(', ') || '(empty)';
  throw new Error(`Unrecognized JSON shape (saw keys: ${keys}). Try JSONL, {events:[]}, resourceLogs, resourceMetrics, or resourceSpans.`);
}
export function parseRecords(content, ext) {
  if (ext === '.jsonl' || ext === '.ndjson') return content.split(/\r?\n/).filter(x => x.trim()).map((s, i) => { try { return JSON.parse(s); } catch { throw new Error(`Invalid JSON line ${i + 1}`); } });
  if (ext === '.csv') return parseCSV(content, sniffDelim(content));
  return unwrapJson(JSON.parse(content));
}

async function enumerate(input, skipped, base) {
  const st = await fs.lstat(input);
  if (st.isSymbolicLink()) throw new Error('Symlink input is not permitted');
  if (st.isFile()) return allowedExtensions.has(path.extname(input).toLowerCase()) ? [input] : [];
  if (!st.isDirectory()) throw new Error('Unsupported input type');
  const out = [];
  for (const ent of (await fs.readdir(input, {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(input, ent.name), rel = path.relative(base, full).replaceAll('\\', '/');
    if (ent.isSymbolicLink()) { skipped.push({file: redactString(rel), reason: 'symlink'}); continue; }
    if (ent.isDirectory()) out.push(...await enumerate(full, skipped, base));
    else if (ent.isFile() && allowedExtensions.has(path.extname(ent.name).toLowerCase())) out.push(full);
    else if (ent.isFile()) skipped.push({file: redactString(rel), reason: 'unsupported extension'});
    if (out.length > MAX_FILES) throw new Error(`Too many telemetry files (max ${MAX_FILES})`);
  }
  return out;
}

const cmpBig = (a, b) => { const x = BigInt(a), y = BigInt(b); return x < y ? -1 : x > y ? 1 : 0; };
export const compareEvents = (a, b) => a.timestamp.localeCompare(b.timestamp) || cmpBig(a.timestampNs, b.timestampNs) || a.source.file.localeCompare(b.source.file) || a.source.record - b.source.record || a.id.localeCompare(b.id);

async function streamLines(file, maxBytes, onLine) {
  const handle = await fs.open(file, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const size = (await handle.stat()).size;
    const limit = Math.min(size, maxBytes);
    const chunk = Buffer.alloc(65536);
    const hash = createHash('sha256');
    let pos = 0, leftover = '', lines = 0;
    while (pos < limit) {
      const r = await handle.read(chunk, 0, Math.min(chunk.length, limit - pos), pos);
      if (!r.bytesRead) break;
      pos += r.bytesRead;
      hash.update(chunk.subarray(0, r.bytesRead));
      const parts = (leftover + chunk.subarray(0, r.bytesRead).toString('utf8')).split('\n');
      leftover = parts.pop() ?? '';
      for (const line of parts) {
        const clean = line.replace(/\r$/, '').replace(/^\uFEFF/, '');
        if (!clean.trim()) continue;
        lines++;
        await onLine(clean, lines);
      }
    }
    if (pos >= size && leftover.trim()) {
      lines++;
      await onLine(leftover.replace(/\r$/, '').replace(/^\uFEFF/, ''), lines);
    }
    return {size, read: pos, truncated: size > maxBytes, lines, sha256: hash.digest('hex')};
  } finally { await handle.close(); }
}
function classify(file) {
  const lower = file.toLowerCase();
  if (lower.endsWith('.gz')) return {gz: true, ext: path.extname(lower.slice(0, -3)) || '.log'};
  return {gz: false, ext: path.extname(lower)};
}
function parseLooseLine(line, time) {
  const s = line.replace(/^\uFEFF/, '').trim();
  if (!s) return null;
  if (s.startsWith('{')) {
    try {
      const o = JSON.parse(s);
      if (o && typeof o === 'object' && !Array.isArray(o)) {
        if (typeof o.log === 'string' && o.time) return {timestamp: o.time, message: String(o.log), type: 'log', service: 'container'};
        if (o.timestamp || o.time || o.timeUnixNano || o.observedTimestamp) return o;
      }
    } catch { /* not json */ }
  }
  const nginx = /^(\S+) \S+ \S+ \[([^\]]+)\] "([^"]*)" (\d{3})\b/.exec(s);
  if (nginx) {
    const stamp = parseTimestampDetailed(nginx[2], {formats: ['apache']});
    return {timestamp: stamp.iso, message: s, service: 'nginx', type: Number(nginx[4]) >= 500 ? 'error' : 'log', severity: Number(nginx[4]) >= 500 ? 'error' : 'info'};
  }
  if ((time.formats ?? []).includes('syslog')) {
    const g = /^([A-Za-z]{3}\s+\d{1,2}\s+\d{2}:\d{2}:\d{2})\s+\S+\s+([^:]+):\s*(.*)$/.exec(s);
    if (g) {
      const stamp = parseTimestampDetailed(g[1], {formats: ['syslog'], assumeYear: time.assumeYear});
      return {timestamp: stamp.iso, message: g[3], service: g[2], type: 'log', _assumption: stamp.assumption};
    }
  }
  return undefined;
}

export async function loadEvents(input, opts = {}) {
  const maxEvents = Number.isInteger(opts.maxEvents) && opts.maxEvents > 0 ? opts.maxEvents : MAX_EVENTS;
  const maxBytes = Number.isInteger(opts.maxBytes) && opts.maxBytes > 0 ? opts.maxBytes : MAX_FILE_BYTES;
  const time = opts.time ?? {};
  const ctxBase = {time, keepNetworkIds: Boolean(opts.keepNetworkIds)};
  const base = path.resolve(input), skipped = [];
  const paths = await enumerate(base, skipped, base);
  if (!paths.length) throw new Error('No supported .json/.jsonl/.ndjson/.csv/.log/.txt/.gz telemetry input');
  const out = [], files = [], errors = [], duplicates = [], seen = new Map(), stats = newRedactionStats();
  let eventsDropped = 0, bytesDropped = 0, partial = false;
  const assumptions = [];
  const pushRecord = (rec, source, index) => {
    if (out.length >= maxEvents) { eventsDropped++; partial = true; return; }
    let ev;
    try { ev = normalizeRecord(rec, source, index, {...ctxBase, stats}); }
    catch (e) { errors.push({file: source.file, record: index, error: String(e.message).slice(0, 200)}); return; }
    if (ev.ingestionWarnings.some(w => /assumed/.test(w))) assumptions.push(`${source.file}#${index}: ${ev.ingestionWarnings.find(w => /assumed/.test(w))}`);
    const key = [ev.timestampNs, ev.service, ev.type, ev.severity, ev.message, ev.traceId, ev.deployment].join('\u0001');
    const prior = seen.get(key);
    if (prior) { duplicates.push({id: ev.id, duplicateOf: prior.id, file: ev.source.file, record: index}); return; }
    seen.set(key, ev); out.push(ev);
  };
  for (const file of paths) {
    const kind = classify(file);
    const rel = paths.length === 1 ? path.basename(file) : path.relative(base, file).replaceAll('\\', '/');
    if (!kind.gz && (kind.ext === '.jsonl' || kind.ext === '.ndjson' || kind.ext === '.log' || kind.ext === '.txt')) {
      let recognized = 0;
      const beforeErrors = errors.length;
      const sourceFile = redactString(rel);
      const streamed = await streamLines(file, maxBytes, async (line, index) => {
        if (out.length >= maxEvents) { eventsDropped++; partial = true; return; }
        const source = {file: sourceFile, sha256: 'pending'};
        if (kind.ext === '.jsonl' || kind.ext === '.ndjson') {
          let rec;
          try { rec = JSON.parse(line); } catch { errors.push({file: source.file, record: index, error: `Invalid JSON line ${index}`}); return; }
          recognized++;
          pushRecord(rec, source, index);
          return;
        }
        let rec;
        try { rec = parseLooseLine(line, time); }
        catch (e) { errors.push({file: source.file, record: index, error: String(e.message).slice(0, 200)}); return; }
        if (!rec) { errors.push({file: source.file, record: index, error: `Unrecognized text. Saw "${line.slice(0, 80)}". Try JSONL, nginx combined, Docker JSON, or --time-format syslog.`}); return; }
        recognized++;
        pushRecord(rec, source, index);
      });
      if (streamed.truncated) { partial = true; bytesDropped += streamed.size - streamed.read; }
      if ((kind.ext === '.log' || kind.ext === '.txt') && streamed.lines && recognized === 0) {
        errors.splice(beforeErrors);
        skipped.push({file: sourceFile, reason: 'unrecognized text'});
        files.push({file: sourceFile, sha256: streamed.sha256, records: 0, parsed: false});
        continue;
      }
      const idMap = new Map();
      for (const ev of out) {
        if (ev.source.sha256 !== 'pending' || ev.source.file !== sourceFile) continue;
        const next = 'evt_' + sha256(`${streamed.sha256}:${ev.source.file}:${ev.source.record}:${ev.timestamp}`).slice(0, 20);
        idMap.set(ev.id, next);
        ev.id = next;
        ev.source.sha256 = streamed.sha256;
      }
      for (const d of duplicates) {
        if (idMap.has(d.id)) d.id = idMap.get(d.id);
        if (idMap.has(d.duplicateOf)) d.duplicateOf = idMap.get(d.duplicateOf);
      }
      files.push({file: sourceFile, sha256: streamed.sha256, records: recognized, parsed: true});
      continue;
    }
    const capped = await readCapped(file, maxBytes);
    if (capped.truncated) { partial = true; bytesDropped += capped.size - capped.bytes.length; }
    let payload = capped.bytes;
    if (kind.gz) {
      try { payload = gunzipSync(payload); }
      catch { errors.push({file: redactString(path.basename(file)), record: 0, error: 'gzip could not be read. Raise --max-bytes if the archive is larger than the cap, or pass an uncompressed file.'}); files.push({file: redactString(path.basename(file)), sha256: sha256(capped.bytes), records: 0, parsed: false}); continue; }
    }
    if (capped.truncated && (kind.ext === '.jsonl' || kind.ext === '.ndjson' || kind.ext === '.log' || kind.ext === '.txt')) {
      const cut = payload.lastIndexOf(0x0a);
      if (cut > 0) payload = payload.subarray(0, cut);
    }
    const source = {file: redactString(rel), sha256: sha256(payload)};
    const text = payload.toString('utf8').replace(/^\uFEFF/, '');
    if (kind.ext === '.jsonl' || kind.ext === '.ndjson' || kind.ext === '.log' || kind.ext === '.txt') {
      const lines = text.split(/\r?\n/).filter(x => x.trim());
      let recognized = 0;
      const beforeErrors = errors.length;
      lines.forEach((line, i) => {
        if (out.length >= maxEvents) { eventsDropped++; partial = true; return; }
        if (kind.ext === '.jsonl' || kind.ext === '.ndjson') {
          let rec;
          try { rec = JSON.parse(line); } catch { errors.push({file: source.file, record: i + 1, error: `Invalid JSON line ${i + 1}`}); return; }
          recognized++;
          pushRecord(rec, source, i + 1);
          return;
        }
        let rec;
        try { rec = parseLooseLine(line, time); }
        catch (e) { errors.push({file: source.file, record: i + 1, error: String(e.message).slice(0, 200)}); return; }
        if (!rec) { errors.push({file: source.file, record: i + 1, error: `Unrecognized text. Saw "${line.slice(0, 80)}". Try JSONL, nginx combined, Docker JSON, or --time-format syslog.`}); return; }
        recognized++;
        pushRecord(rec, source, i + 1);
      });
      if ((kind.ext === '.log' || kind.ext === '.txt') && lines.length && recognized === 0) {
        errors.splice(beforeErrors);
        skipped.push({file: source.file, reason: 'unrecognized text'});
        files.push({file: source.file, sha256: source.sha256, records: 0, parsed: false});
        continue;
      }
      files.push({file: source.file, sha256: source.sha256, records: recognized, parsed: true});
      continue;
    }
    let records;
    try { records = parseRecords(text, kind.ext); }
    catch (e) {
      const hint = capped.truncated ? ' Kept prefix is inside --max-bytes and is not valid on its own. Raise --max-bytes or split the export.' : '';
      errors.push({file: source.file, record: 0, error: `File could not be parsed: ${String(e.message).slice(0, 160)}.${hint}`});
      files.push({file: source.file, sha256: source.sha256, records: 0, parsed: false});
      continue;
    }
    files.push({file: source.file, sha256: source.sha256, records: records.length, parsed: true});
    for (let i = 0; i < records.length; i++) pushRecord(records[i], source, i + 1);
  }
  if (!out.length) throw new Error('No valid timestamped incident events in input');
  out.sort(compareEvents);
  const offsets = {}, precisions = {}, bases = {};
  for (const e of out) { offsets[e.originalOffset] = (offsets[e.originalOffset] ?? 0) + 1; precisions[e.timePrecision] = (precisions[e.timePrecision] ?? 0) + 1; bases[e.timeBasis] = (bases[e.timeBasis] ?? 0) + 1; }
  const quality = {
    utcOffsets: offsets, timePrecisions: precisions, timeBasis: bases,
    mixedOffsets: Object.keys(offsets).length > 1,
    clockSkew: 'unassessed',
    partial, dropped: {events: eventsDropped, bytes: bytesDropped}, assumptions: [...new Set(assumptions)].slice(0, 20),
    note: 'Wall-clock ordering across hosts and regions is not proof of causal order; clock skew between sources was not measured.'
  };
  return {events: out, files, ingestionErrors: errors, skipped, duplicates, quality, partial, dropped: quality.dropped, redaction: {...stats, policy: 'best-effort, not DLP'}};
}
