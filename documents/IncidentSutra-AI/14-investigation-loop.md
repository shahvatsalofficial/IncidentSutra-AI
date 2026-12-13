# Run an investigation

Five steps. None of them confirms a cause.

1. `triage --input <dir> --out <dir>` prints a short plain summary: time range, services, up to three hypotheses, what would disconfirm each, the gaps, and the HTML path.
2. Read the hypotheses. Each one has a stable rule id such as `R-DEP-001`. `explain R-DEP-001 --report <json>` prints the rule, the matched evidence ids, the other families, the correlation window, and what would make that hypothesis go away.
3. `check record --hypothesis <id> --check <name> --result supports|contradicts|inconclusive --ledger ledger.json` appends a hash-chained line. A later `analyze --ledger ledger.json` shows the checks that came back `contradicts` under "What we ruled out". A `supports` result does not confirm the hypothesis.
4. `export --report <json> --to github-issue|jira|confluence|notion|plain` writes a draft. Owner and due stay `TODO`. The tool does not invent a person or a date.
5. `compare --baseline <a> --candidate <b> --format html` prints a diff of the two verified reports.

`benchmark --corpus real` scores 30 synthetic reconstructions of public incidents. `reviewerSignOff` records github.com/vatsalshah-ai on 2026-12-11 for the synthetic labels. The links are public summaries. The postmortem text is not copied. This is not a usability study and not a certification.

Shell completion: `incidentsutra completion bash|zsh|fish|powershell`. Unknown commands suggest a near match and still say `Unknown command`.
