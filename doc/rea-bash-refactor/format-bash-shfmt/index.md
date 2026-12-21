# format-bash-shfmt

## What is it

It is the **Bash** formatting subskill of **rea-bash-refactor**, a code-change skill in the **Software Changes** domain.

## What it does

Currently it formats **bash** files with **shfmt** across three modes: (a) the repo has no formatting in place — applies the formatter's defaults; (b) the repo has a predefined house style — follows the existing formatting; (c) the repo has no formatting but a consistent existing style — detects the conventions from the source code and generates the formatter settings from them. Performs layout only changes, any autofixing by tool is disabled.

## How it Works

Built around the existing command-line **shfmt** tool. Expects the tool to be present; the skill does not install it nor verify its existence.

**Instruction-based** prompt type. The reference lists the three scenarios, prescribes the commands per scenario, and records the pitfalls that flip a correct run into a wrong one.

**Scenario A — no config, defaults only.** The agent reads `shfmt -h` for the operand forms, runs `shfmt -l` for a dry run, then `shfmt -w` if the user approves.

**Scenario B — existing house style.** The repo ships an **.editorconfig** with shfmt keys. The agent runs `shfmt -w` with no printer flags.

**Scenario C — detect and create.** The agent counts signals across the existing shell files — indent unit (tabs versus spaces, width), case indentation, binary-next-line, space-redirects, function-next-line, then-do join, dialect census — the mechanism is the agent's decision. Majority wins; mixed signals are reported with both counts. Then it validates every proposed key against the installed shfmt version before writing, emits an annotated **.editorconfig** (each key commented with the measured counts), gets user approval, commits it on its own, then proceeds as Scenario B.

Performs Layout only changes. The `shfmt -s` simplify flag is not part of this subskill — it modifies code and is not pure formatting. 

## Roles

**Tools:** **shfmt** performs the formatting.

**AI:** Detects the scenario (A, B, or C). In Scenario C, the agent decides how to detect the signals, presents the counts to the user, and generates the **.editorconfig**.

**User:** Approves the AI-presented scenario (A, B, or C). Reviews the signals detected in Scenario C. Approves the final suggested config for formatting, based on the AI analysis.

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** The formatting run edits files — the diff carries the reindented code. The commit message carries the metrics table (SLOC, SLOD, Shellcheck counts) plus the style applied, so the reviewer sees both the churn and the reason.

**Guardrails.** Measures only, never fixes quoting or logic. External-repo gate before touching foreign code. Memory written only after approval.

## Real Usage

The **init** repo (GTI shell CLI toolbox, 287 commits as of 2026-12) is a live sample of the full lifecycle: born in **Scenario C**, now operating in **Scenario B**. It maintains **506 shell files** organized into typed modules (commands, functions, libraries). Initially it had no formatting config — the skill ran Scenario C (detected conventions across the 506 files, presented counts, generated the **.editorconfig**), and now the repo operates in Scenario B (follow the existing house style).

The **.editorconfig** (added 2026-10-30) was derived from a full-repo conventions audit performed by this skill. It encodes tabs, case-indent, and space-redirects ON; disables binary-next-line and function-next-line; forbids any printer flags because they disable the **.editorconfig** entirely.

The repo treats formatting as a pre-condition: every bash edit must be preceded by `shfmt -l` (empty output means clean) and followed by `shfmt -w` before commit. A normalization triggered before a functional edit is committed **as a standalone commit** with equivalence proof (byte-identical tree-sitter AST before/after, green test suite). Simplify/minify flags are explicitly banned — they rewrite code, not layout.

This is the practical shape of the C→B transition: the skill detected conventions, generated the config, and now runs as a maintenance tool enforcing the house style it created.

We suggest applying this codemod gradually, as part of the normal work, instead of formatting the whole repository in one blast. In practice, a file gets formatted when it is touched anyway — by a refactor, a fix, or new tests — and that formatting lands as its own small commit, separate from the functional change. When a larger cleanup does happen, it stays in batches of files that already have green tests — in init, 79 of the 125 shfmt commits touch a single file, and the biggest batches were only 10–28 fully-green tested files. Whole-tree runs serve as a check rather than a rewrite, so the house style grows step by step with the code.

## Related

- **suspicious-quoting** — sibling subskill; owns quote-style detection and fix

### Existing Tools

- **shfmt (mvdan/sh)** — chosen: pure layout formatter, respects .editorconfig, no simplification by default, aligns with the skill's "layout only" contract.
- **bashrs** — ships a formatter, not evaluated yet