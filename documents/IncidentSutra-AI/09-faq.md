# FAQ

> One source: `docs/faq.json`. A non-engineer review has not been run.

## Start here

**What is IncidentSutra AI?** An offline tool that reads exported incident files. It writes a timeline, open causes, and a draft write-up.

**Who is it for?** On-call engineers, security responders, and people who use an AI coding tool. A manager can read the same report.

**Do I need an account?** No. The default path needs no account, no API key, and no sign-in.

**Does it find the root cause?** No. It lists possible causes and the facts against them, and a person still decides.

**Does the default path use the internet?** No. Analyze, triage, and the local API stay on your machine.

**Can it change production?** No. It does not restart, roll back, page, or edit live systems.

**Do I need Node.js?** Yes. You need Node 20, 22, or 24, with no added packages.

**What should I run first?** Run triage on a folder of exported files. The terminal says no cause is confirmed.

## Trust and privacy

**Does it send my logs to a server?** No on the default path. Only connect --execute sends the query you named.

**Is masking complete?** No. It hides common secrets and some personal data, but names and street addresses can remain.

**Is the report hash a signature?** No. The hash shows an accidental edit and is not a signature or a chain of custody.

**Is the audit a certification?** No. It is a self-check you can rerun, and no outside firm has certified it.

**Is there a usability study?** Not yet. The protocol is published and the sample size is 0.

**Can I trust a percentage score?** No. The tool never prints a confidence percent, because that number would be made up.

## Using it

**Which files can I give it?** JSON, JSONL, CSV, gzip, nginx logs, Docker JSON, and OpenTelemetry logs, metrics, and spans.

**What clock does the report use?** UTC, and a local-time flag can print a second clock. The stored evidence time stays UTC.

**How do I get an HTML file?** Pass --out to analyze or triage. The file is incident-report.html.

**Can I print or save a PDF?** Yes. Use the browser print dialog, which prints in one colour.

**Can I search inside the HTML file?** Not yet in the default file. Pass --interactive for a local text filter with no network.

**What does unconfirmed mean?** The cause is still open. The tool will not close it for you.

**What does unknown mean?** A needed fact was not in the files. The tool records the gap instead of guessing.

**What does not run mean?** A check was suggested and deliberately not executed.

**Can a pull request show one comment?** Only if you set comment to true. The same comment is then edited, and the default writes the job summary only.

**Can another workflow call it?** Yes. One reusable workflow runs the offline command, and a weekly issue is a separate example you turn on.

**Can Code Scanning read the result?** Yes, if you pass --format sarif and upload that file. The scan itself stays on the runner.

**Is there a GitHub Action?** Yes. It builds a timeline in the job, and artifact true is the only upload.

**Can a commit hook run it?** Yes. The hook reads only the files in the commit, stays offline, and a normal run stays under 3 seconds.

**Can I ask if a CVE is exploited without the network?** Yes. intel ask reads the signed snapshot on disk and tells you the age in days.

**How do I install it on each system?** Use npm install -g incidentsutra on Windows, macOS, and Linux. Release archives are launchers and still need Node 20.

**Can the editor show a report?** Yes. The VS Code extension reads a report file you pick and does not use the network.

## Security

**Does a matched key mean I was breached?** Not yet. The tool can flag a token shape, and a person decides if it is a real leak.

**Does the key scan call the vendor?** No. It does not check with GitHub, AWS, or any other provider.

**Will it page my team?** No. It never pages, posts a status, or opens a ticket by itself.

**What if a log tells the AI to run commands?** Log text is data. It does not change this tool's decisions.

## AI assistants

**Does it work inside Cursor and Claude?** The skill files copy into the project. Whether the app loads them by itself is not tested.

**Is this a chatbot?** No. It is a local command, and the skills are instructions for a coding tool you already run.

**Do agent skills call a model from this package?** No. This package does not call an AI API.

## Intel

**What is Intel?** An offline pack of outside facts, such as end-of-life dates. It is not your incident log.

**Is there a live Intel download I should trust?** Not yet. There is no official hosted signed pack.

**Are the newer connectors the real vendor APIs?** Not yet for CloudWatch, Elasticsearch, OpenSearch, and Grafana. Those four build a simple GET URL.

**Is Datadog supported?** Not yet. Export a file and analyze it offline.

## Troubleshooting

**Why was my value masked?** It matched a secret pattern, a card number, or a long token beside a keyword.

**Why was my record rejected?** The usual cause is a time with no offset. Open ingestion-errors.json.

**Why is there no cause for my outage?** The rules are keyword based. Check the gaps and the unknown-cause line.

**What does --synthetic do?** It adds a banner so a demo is not mistaken for a real incident.

## Contributing

**How do I report a vulnerability?** Use the private advisory path in SECURITY.md. Do not paste a live secret in a public issue.

**Who maintains it?** Vatsal Shah. The licence is Apache-2.0.

**What is still unfinished?** A reviewed translation, a five-person study, and native IDE checks. See ROADMAP.md.

