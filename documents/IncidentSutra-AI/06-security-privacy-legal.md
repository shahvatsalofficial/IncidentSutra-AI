# Security, privacy and legal

> This page describes how the software behaves. It is not legal advice and not a compliance certification. Have your own counsel and security team review any use with regulated data.

## 1. Security posture

| Area | Behaviour | Verification |
|---|---|---|
| Network | Product code opens no outbound connection | audit A09 static scan |
| Process execution | None | audit A09 |
| Dynamic code | No `eval` or `new Function` | audit A09 |
| Dependencies | 0 runtime and dev | audit A18 |
| Input handling | size, count, depth caps; symlinks never followed | audit A12, A13, ingest tests |
| Output safety | HTML escaped; no scripts; CSP; Markdown cells sanitised | audit A07 |
| Prompt injection | Log text is data; decision fixed; verifier blocks "confirmed" | audit A08 |
| Local API | loopback, token, GET only, Host check | audit A11 |
| Supply chain | npm provenance through OIDC trusted publishing; no stored npm token | `release.yml` |

Repository automation: CodeQL, secret scan, dependency review, workflow lint, OpenSSF Scorecard, a coverage gate (95% lines, 80% branches, 90% functions) and a nightly run. Actions are pinned to full commits. These checks do not prove the software is free of defects.

Full list of threats and residual risks: `docs/THREAT_MODEL.md`.

<!-- svg:trust -->

## 2. Privacy

- **Data flow**: input files are read locally; outputs are written only to the directory you choose. The CLI has no telemetry, analytics or remote calls on the default path.
- **Docs site analytics:** the GitHub Pages site may load Google Tag Manager (`GTM-5Q3XHSL2`) and Google Analytics 4 (`G-VZMW397WRF`, stream IncidentSutra AI, stream ID `16573833540`) only after Accept on the cookie banner. Decline keeps both off. Footer **Cookie settings** changes the choice. Ads and ad personalization stay denied. Prefer a single GA4 tag path in the GTM container for `G-VZMW397WRF` so page views do not double-count. The offline CLI does not include these tags.

<a id="docs-site-analytics"></a>

- **Redaction (best effort)** masks: private keys, JWTs, URL userinfo (the host stays readable when a password contains `@`), connection-string `Password=`, quoted and JSON values, bearer tokens, the provider patterns in `packages/core/rules/secrets.json`, a high-entropy token next to a secret keyword, emails, IPv4, IPv6, MAC addresses, issuer-valid Luhn card numbers, US SSNs, US-style and `+` phone numbers. Hidden characters are replaced with `<U+XXXX>` or `<ESC>`.
- **Not masked**: personal names, street addresses, secrets without a recognisable prefix, keyword, or high entropy, non-US phone and national IDs, secrets split across fields, provider tokens that are not in the rules file. These are listed in every audit report.
- **Cards:** a long digit run is masked only when the issuer range matches (Visa, Mastercard, Amex, Discover, UnionPay, RuPay) and the Luhn check passes. A 13-digit order id such as `1731268320123` stays, and the spaces around it stay.
- **Before:** `postgres://admin:p@ssw0rd!tail@db.example/app` **After:** `postgres://[REDACTED]@db.example/app`
- **Before:** `a<U+202E raw>b` with a real U+202E in the log **After:** the raw code point is gone and the report shows `<U+202E>`.
- **Report integrity:** `verify` says `intact-but-unsigned` when the digest matches. Anyone can recompute that digest. `sign` writes a detached Ed25519 signature over the exact file bytes and an in-toto-style statement. `verify --require-signature` fails when that signature is missing or wrong. `verify --identity` fails closed. This is not Sigstore and not a chain of custody.
- **Opt-in connectors:** `connect` without `--execute` only prints the query. With `--execute` it refuses private, link-local, and metadata addresses, does not follow redirects, and takes the credential from an environment variable. The credential is not copied into the report. Default policy still sets network to false.
- **Share-safe copy:** a policy file can add patterns, deny fields, and replace emails with an HMAC pseudonym. The coverage note says this is not a complete secret scan.
- **Output permissions:** on Linux and macOS the output directory is mode `0700` and each file is mode `0600`. A non-empty directory is refused unless `--force`. A symlinked output path is refused. Windows does not rewrite ACLs; set the directory ACL yourself if the machine is shared.
- **Retention**: the tool keeps nothing between runs. Reports contain redacted text and source file hashes, not raw files.
- **Personal data**: you remain the controller or processor of anything you feed in. Sanitize at the source. If you suspect a real credential reached a report, rotate it.
- **GDPR, HIPAA, PCI**: the software makes no compliance claim. Local-only processing can simplify data-transfer analysis, but that conclusion is yours to reach.

<!-- chart:redaction -->

## 3. Licence

Apache License 2.0 (`LICENSE`, verified by audit A15). You may use, modify and distribute it commercially, keep the licence and NOTICE, and mark changes. It includes a patent grant. Sections 7 and 8 disclaim warranty and limit liability: the software is provided **as is**.

## 4. Third-party content and trademarks

No third-party code is bundled (`THIRD_PARTY_NOTICES.md`). OpenTelemetry, Prometheus, Grafana, Loki, Sentry, Claude, Cursor, Codex, Gemini, GitHub Copilot and other names are trademarks of their owners and appear only as references. No affiliation, sponsorship or endorsement is claimed.

## 5. Name

"IncidentSutra" and `incidentsutra` were chosen by the author. No trademark search or registration has been performed. Do not read the name as a claim of exclusivity. Check availability before commercial rebranding.

## 6. Liability and reliance

Output is advisory evidence. It can be wrong, incomplete or misleading, especially when inputs are partial. Do not rely on it as the sole basis for production, safety, financial, legal or compliance decisions. The authors accept no responsibility for actions taken from its output beyond what the licence requires by law.

## 7. Responsible disclosure

Report vulnerabilities privately through GitHub security advisories (`SECURITY.md`). Do not send real logs.

## 8. Claims policy

The repository avoids unqualified superlatives about security, accuracy and compliance. Audit check A16 scans documentation for such wording.
