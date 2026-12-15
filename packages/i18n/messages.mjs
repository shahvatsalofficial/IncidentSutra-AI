// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Display chrome only. Evidence text and UTC timestamps are never translated here.

export const LOCALES = Object.freeze(['en', 'hi', 'es', 'pt', 'ja', 'de']);

const DRAFT = 'needs-review';

export const CATALOG = Object.freeze({
  en: Object.freeze({
    review: 'source',
    banner: 'Observe precisely. Reason cautiously. Recover responsibly.',
    offline: 'Offline and read-only unless you pass connect --execute.',
    unconfirmed: 'No cause is confirmed.',
    localClock: 'Evidence time stays UTC. Local time is a second clock.'
  }),
  hi: Object.freeze({
    review: DRAFT,
    banner: 'Dekho sahi. Socho sambhal kar. Theek karo zimmedari se.',
    offline: 'Yah offline hai. Network tabhi jab aap connect --execute do.',
    unconfirmed: 'Koi karan pushti nahi hai.',
    localClock: 'Saboot ka samay UTC rehta hai. Sthaniya samay doosri ghadi hai.'
  }),
  es: Object.freeze({
    review: DRAFT,
    banner: 'Observa con precision. Razona con cuidado. Recupera con responsabilidad.',
    offline: 'Sin red, salvo que pases connect --execute.',
    unconfirmed: 'Ninguna causa esta confirmada.',
    localClock: 'La hora de la evidencia sigue en UTC. La hora local es un segundo reloj.'
  }),
  pt: Object.freeze({
    review: DRAFT,
    banner: 'Observe com precisao. Raciocine com cuidado. Recupere com responsabilidade.',
    offline: 'Fica offline, salvo se voce passar connect --execute.',
    unconfirmed: 'Nenhuma causa esta confirmada.',
    localClock: 'A hora da evidencia continua em UTC. A hora local e um segundo relogio.'
  }),
  ja: Object.freeze({
    review: DRAFT,
    banner: '正確に観察する。慎重に考える。責任を持って戻す。',
    offline: '通常はオフラインです。connect --execute のときだけ通信します。',
    unconfirmed: '原因は確定していません。',
    localClock: '証拠の時刻は UTC のままです。現地時刻は別の表示です。'
  }),
  de: Object.freeze({
    review: DRAFT,
    banner: 'Genau beobachten. Vorsichtig urteilen. Verantwortungsvoll erholen.',
    offline: 'Offline, ausser Sie setzen connect --execute.',
    unconfirmed: 'Keine Ursache ist bestaetigt.',
    localClock: 'Die Nachweiszeit bleibt UTC. Die Ortszeit ist eine zweite Uhr.'
  })
});

export function localeOf(code) {
  const raw = String(code ?? 'en').toLowerCase().replace('_', '-').slice(0, 2);
  return LOCALES.includes(raw) ? raw : 'en';
}

export function message(locale, key) {
  const loc = localeOf(locale);
  const value = CATALOG[loc][key];
  if (value) return value;
  return CATALOG.en[key] || key;
}

export function reviewState(locale) {
  return CATALOG[localeOf(locale)].review;
}

export function displayClock(iso, timeZone) {
  const utc = String(iso ?? '');
  if (!timeZone) return {utc, local: utc, zone: 'UTC'};
  const date = new Date(utc);
  if (Number.isNaN(date.getTime())) return {utc, local: utc, zone: 'UTC'};
  try {
    const local = new Intl.DateTimeFormat('en-GB', {
      timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', timeZoneName: 'shortOffset'
    }).format(date);
    return {utc, local, zone: timeZone};
  } catch {
    return {utc, local: utc, zone: 'UTC'};
  }
}
