// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Vatsal Shah
// Builds fake credentials at run time so no literal key ever sits in the repository.
import {tokenChecksum} from '../packages/intel/secrets.mjs';

let seed = 12345;
const next = () => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return seed >>> 8; };
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const HEX = '0123456789abcdef';
const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
export const rnd = (n, alphabet = A) => Array.from({length: n}, () => alphabet[next() % alphabet.length]).join('');
const b64 = n => rnd(n, A + '+/');

const ghBody = () => { const first = rnd(30); return first + tokenChecksum(first); };

// id -> fake credential. Every detector id in the scanner has an entry here.
export const FAKE = {
  aws_access_key: () => 'AK' + 'IA' + rnd(16, UP),
  github_token: () => 'gh' + 'p_' + ghBody(),
  github_fine_grained: () => 'github' + '_pat_' + rnd(40),
  gitlab_pat: () => 'gl' + 'pat-' + rnd(24),
  slack_token: () => 'xo' + 'xb-' + rnd(24, '0123456789'),
  slack_webhook: () => 'https://hooks.' + 'slack.com/services/T' + rnd(8, UP) + '/B' + rnd(8, UP) + '/' + rnd(24),
  stripe_restricted: () => 'rk' + '_live_' + rnd(24),
  stripe_secret: () => 'sk' + '_live_' + rnd(24),
  sendgrid: () => 'SG' + '.' + rnd(22) + '.' + rnd(43),
  anthropic: () => 'sk' + '-ant-' + rnd(40),
  openai: () => 'sk' + '-' + rnd(40),
  huggingface: () => 'hf' + '_' + rnd(34),
  google_api: () => 'AI' + 'za' + rnd(35),
  npm_token: () => 'npm' + '_' + ghBody(),
  pypi_token: () => 'pyp' + 'i-' + rnd(40),
  shopify: () => 'shp' + 'at_' + rnd(32, HEX),
  digitalocean: () => 'dop' + '_v1_' + rnd(64, HEX),
  twilio: () => 'S' + 'K' + rnd(32, HEX),
  sentry_dsn: () => 'https://' + rnd(32, HEX) + '@o123.ingest' + '.sentry.io/456',
  azure_sas: () => 'https://acct.blob.core.windows.net/c?sv=2022&s' + 'ig=' + rnd(30),
  razorpay: () => 'rzp' + '_live_' + rnd(16),
  planetscale: () => 'pscale' + '_tkn_' + rnd(32),
  google_oauth_secret: () => 'GOC' + 'SPX-' + rnd(28),
  google_oauth_token: () => 'ya' + '29.' + rnd(60),
  gcp_service_account_key: () => '"private_key' + '_id": "' + rnd(40, HEX) + '"',
  mailgun: () => 'ke' + 'y-' + rnd(32, HEX),
  square_access: () => 'sq0' + 'atp-' + rnd(22),
  telegram_bot: () => '1234567890:' + 'A' + 'A' + rnd(33),
  discord_bot: () => 'M' + rnd(23) + '.' + rnd(6) + '.' + rnd(30),
  discord_webhook: () => 'https://discord' + '.com/api/webhooks/' + rnd(18, '0123456789') + '/' + rnd(68),
  cloudflare_origin_ca: () => 'v1' + '.0-' + rnd(24, HEX) + '-' + rnd(146, HEX),
  newrelic_user: () => 'NR' + 'AK-' + rnd(27, UP),
  newrelic_ingest: () => 'NR' + 'II-' + rnd(32),
  linear: () => 'lin' + '_api_' + rnd(40),
  doppler: () => 'dp' + '.pt.' + rnd(42),
  atlassian: () => 'ATA' + 'TT3' + rnd(120),
  databricks: () => 'dap' + 'i' + rnd(32, HEX),
  vault: () => 'hv' + 's.' + rnd(30),
  terraform_cloud: () => rnd(14) + '.atlas' + 'v1.' + rnd(70),
  grafana_service: () => 'gls' + 'a_' + rnd(32) + '_' + rnd(8, HEX),
  postman: () => 'PM' + 'AK-' + rnd(24, HEX) + '-' + rnd(34, HEX),
  docker_hub: () => 'dckr' + '_pat_' + rnd(27),
  mapbox_secret: () => 'sk' + '.eyJ' + rnd(40) + '.' + rnd(24),
  jwt: () => 'ey' + 'J' + rnd(20) + '.eyJ' + rnd(20) + '.' + rnd(24),
  private_key_block: () => '-----BEGIN ' + 'RSA PRIVATE KEY-----',
  notion: () => 'nt' + 'n_' + rnd(44),
  brevo: () => 'xkeys' + 'ib-' + rnd(64, HEX) + '-' + rnd(16),
  mailchimp: () => rnd(32, HEX) + '-' + 'us' + '12',
  azure_storage_key: () => 'Account' + 'Key=' + b64(86) + '==',
  rubygems: () => 'rubygems' + '_' + rnd(48, HEX),
  crates_io: () => 'ci' + 'o' + rnd(32),
  age_secret_key: () => 'AGE-SECRET' + '-KEY-1' + rnd(58, 'QPZRY9X8GF2TVDW0S3JN54KHCE6MUA7L'),
  stripe_webhook: () => 'whs' + 'ec_' + rnd(36),
  openai_project: () => 'sk' + '-proj-' + rnd(48),
  supabase: () => 'sb' + 'p_' + rnd(40, HEX),
  replicate: () => 'r' + '8_' + rnd(37),
  groq: () => 'gs' + 'k_' + rnd(52),
  pinecone: () => 'pc' + 'sk_' + rnd(48),
  sentry_auth: () => 'sntr' + 'ys_' + rnd(70)
};
