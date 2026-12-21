# legacy — arms from the retired `minimax-m2.5` id

This folder archives the three `minimax-m2.5` arms of this case: the id is no
longer offered (`kilo models`), so `generate/generate` no longer targets them
and its `rm -rf` (§8 rule 1) can never destroy the archive, while `test/run.sh`
globs only `after_*` at the case root, so nothing under `legacy/` is checked.
The folders keep their original names, which state the model the arm was
produced with (§4.1), so the archive stays distinguishable from the live
`deepseek-v4.1-flash` twins and those stay reproducible under their own names
(§8 rule 2, A.6).

| Archived arm | How it differs from its live deepseek-v4.1-flash twin |
|---|---|
| `after_agent_code_model_minimax_skills_off` | collapses the converted inline link to the bare shortcut `[Team Chat];`, reusing the existing `[Team Chat]` definition, where the live `code` twin writes the explicit `[Team Chat][Team Chat];`; all definitions are otherwise identical |
| `after_agent_rea_model_minimax_skills_on` | byte-identical to the live `rea` `skills_on` twin — same refactored file, same definitions |
| `after_agent_rea_model_minimax_skills_on_memory_on` | writes `[Deploy Checklist][deploy-checklist]` although only `[deploy checklist]` (with the space) is defined, so the analyzer drops the unresolved reference and the URL multiset shrinks (REPORT-02.md §Limitations); the live twin writes the resolvable `[Deploy Checklist][deploy checklist]`. The file also ends with one extra blank line |

This memory-on defect was the sample's only `test/expected-fail.txt` entry; the
entry was removed together with the move, because `legacy/` is outside the
tested matrix — the failing contract now lives only in the archived folder and
its analysis in [`../test/report/`](../test/report/).

<!-- AI Marking: Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash -->

*Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash*
