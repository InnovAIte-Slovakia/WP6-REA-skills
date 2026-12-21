# RÉA Samples - Replication package

<!-- Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash (earlier revisions: gti-litellm/deepseek-v4.1-flash) -->

This is index with short explanation of each sample in RÉA Replication Package.
Samples not specified here are not finished, not reviewed, not working or are just for internal use and are not meant to be published.

## [rea-code-metrics/tree-sitter-markdown-tools](rea-code-metrics/tree-sitter-markdown-tools/)

- Scope: samples/rea-code-metrics/tree-sitter-markdown-tools/
- Purpose: PoC, Internal REA Test

Profile B (deterministic tool — grammar comparison, no LLM arms; `before/` + `generate/` + `test/`, no `after_*` needed). Compares ast-grep `markdown` vs our new ast-grep `markdowntext` grammars on a problematic set of samples and verifies our modified markdowntext did not introduce bugs — with the markdown standard used to confirm the old grammar's reading was correct in the first place, so the two grammars cannot pass the comparison on a mistake they share.

## [rea-code-metrics/markdown-inline-links/01](rea-code-metrics/markdown-inline-links/01/)

- Scope: samples/rea-code-metrics/markdown-inline-links/01/
- Purpose: Replication package for the default-mode link extractor (canonical tool in **rea-code-metrics**, vendored twin in **rea-markdown-refactor**)
- Content: 01/ — [Dataset](rea-code-metrics/markdown-inline-links/01/before/) + [Generate](rea-code-metrics/markdown-inline-links/01/generate/) + [Test](rea-code-metrics/markdown-inline-links/01/test/) (15 fixtures)

Profile B (deterministic tool, no LLM arms). The problem: counting markdown links with regex is wrong — it picks up link syntax inside code blocks, misses reference-style links, definitions and images sitting in block positions, and character columns drift away from real byte positions on tabs and non-ASCII text. The case pins exact extraction over 15 fixtures with the per-fixture layout: `after/` is the user-managed golden (one file per fixture), `after_tool/` the single regenerated arm, and the structural tests are unrolled one `it()` per file comparing the two. On top sit hand-typed pins a golden regeneration cannot overwrite — code-block and definitionless-lookalike negatives, the paren/list-marker grammar regressions, image positions in every block context, and byte-slice checks that verify each reported byte range against the fixture files themselves. 25 tests green.

## [rea-code-metrics/markdown-inline-links/02](rea-code-metrics/markdown-inline-links/02/)

- Scope: samples/rea-code-metrics/markdown-inline-links/02/
- Purpose: Replication package for the `--definitions` mode — definition records with exact byte ranges
- Content: 02/ — [Dataset](rea-code-metrics/markdown-inline-links/02/before/) + [Generate](rea-code-metrics/markdown-inline-links/02/generate/) + [Test](rea-code-metrics/markdown-inline-links/02/test/)

Profile B. The problem: when a link is rewritten away, its address-book entry (`[label]: url`, usually at the bottom of the file) is left dead — and deleting it safely needs the exact byte range: one byte too short leaves a fragment, one too long eats the next line. The mode reports every `link_reference_definition` with label, url, title and its exact range (a duplicate label is reported twice — both physical lines exist). The same per-fixture golden/arm layout plus pins verify: six definitions with exact values, byte slices matching the real file, a title spanning two lines treated as one contiguous range, the default stream untouched by the flag, and `--definitions` winning over any other mode flag. 7 tests green.

## [rea-code-metrics/markdown-inline-links/03](rea-code-metrics/markdown-inline-links/03/)

- Scope: samples/rea-code-metrics/markdown-inline-links/03/
- Purpose: Replication package for the `--unresolved` mode — dangling references made visible
- Content: 03/ — [Dataset](rea-code-metrics/markdown-inline-links/03/before/) + [Generate](rea-code-metrics/markdown-inline-links/03/generate/) + [Test](rea-code-metrics/markdown-inline-links/03/test/)

Profile B. The problem: a reference whose label has no definition looks like a link but points nowhere; CommonMark says it is not a link, so the tool hides it by default — and a cleanup tool that cannot see the dangling ones can silently mishandle them. The mode shows them, each marked `resolved: false` with an empty url (the tool refuses to invent one). The same per-fixture golden/arm layout plus pins verify: one healthy + five dangling variants reported (full, collapsed, shortcut, reference image, shortcut image), the flag is add-only (the resolved record stays byte-identical), and default mode still hides every dangling occurrence. 4 tests green.

## [rea-code-metrics/bash/pipelines-complexity](rea-code-metrics/bash/pipelines-complexity/01/)

- Scope: samples/rea-code-metrics/bash/pipelines-complexity/01/
- Purpose: Replication package for the bash pipelines-complexity metric (components, loc, shape, symmetry, cv) with its two counting modes
- Content: 01/ — [Dataset](rea-code-metrics/bash/pipelines-complexity/01/before/) + [Generate](rea-code-metrics/bash/pipelines-complexity/01/generate/) + [Test](rea-code-metrics/bash/pipelines-complexity/01/test/) (5 fixtures × 2 modes)

Profile B (deterministic tool, no LLM arms). The package runs the metric's two counting modes (`--outer`, `--nested`) over one shared dataset in `before/`. Expected results live in the user-managed golden tree `after/` — one file per (mode × fixture); `after_tool/` is the regenerated arm holding one result stream per mode (`generate` pipes the tool through `jq` into it, one run per mode, never touching the golden). The structural tests are universal: arms discovered by glob, goldens by tree walk; each arm stream is grouped per fixture and compared against every golden file, plus a set-equality check — new fixtures, modes or arms are covered without editing the spec. On top, feature tests assert the expected behaviour with hand-typed values against the golden tree: the nested fixture reporting fewer records under `--outer` than under `--nested`, with the nested ones carrying `is_nested` flags; spot statistics (components, shape, symmetry, cv) on a simple fixture; per-fixture record counts in both modes; and `--outer` never emitting a nested record.

## [rea-js-refactor/drop-byline](rea-js-refactor/drop-byline/01/)

- Scope: samples/rea-js-refactor/drop-byline/01/
- Purpose: Real-world before/after pairs of the byline → node:readline codemod
- Content: 01/ — [Dataset](rea-js-refactor/drop-byline/01/before/) (no Generate, no Test, no Report)

Profile D (fixed archive — real-world before/after pairs; no Generate, no Test, no Report, samples/README.md A.4). Collects 16 real-world before/after file pairs found via git-recall (tagged `[drop-byline]` commits), covering three buckets: standard swaps (12 files, with empty-line guards and `.on("close")`), keepEmptyLines variants (2 files, no empty-line guard added), and composite swaps (2 files bundled with test files). Used as the ground-truth corpus for evaluating how well agents replicate this production-proven refactoring pattern.

## [rea-bash-refactor/extract-command](rea-bash-refactor/extract-command/)

- Scope: samples/rea-bash-refactor/extract-command/
- Purpose: Replication of the bash extract-command refactoring across agent arms and real-world cases
- Content: 01/ — [Dataset](rea-bash-refactor/extract-command/01/before/) + [Generate](rea-bash-refactor/extract-command/01/generate/) + [Test](rea-bash-refactor/extract-command/01/test/); 02/ — [Dataset](rea-bash-refactor/extract-command/02/before/) (real-world before/after pairs)

Profile A (LLM arms) for case 01 — skills on/off over multiple models; case 02 is a fixed archive (profile D — real-world before/after pairs, no Generate/Test/Report, samples/README.md A.4). Case 01 evaluates the extract-command operation on a curated fixture set with multiple agent arms (skills on/off, different models), verified by `test/spec.js` for file completeness, bash syntax validity, and proof that the extraction was actually applied. Case 02 collects 4 real-world before/after pairs from 2 source repos (3 human-performed, 1 AI-assisted) as a grounded reference for how the operation behaves on authentic codebases. The arms of the retired `minimax-m2.5` model id are archived in `01/legacy/` (convention §8 rule 2, A.6) and sit outside the tested matrix.

## [rea-bash-refactor/extract-function](rea-bash-refactor/extract-function/01/)

- Scope: samples/rea-bash-refactor/extract-function/01/
- Purpose: Replication of the bash extract-function refactoring against real-world before/after pairs
- Content: 01/ — [Dataset](rea-bash-refactor/extract-function/01/before/) (real-world before/after pairs)

Profile D (fixed archive, samples/README.md A.4). Case 01 is a fixed archive of 7 real extractions found by git-recall (label net, message net, pickaxe net, per-patch verification); it demonstrates how RÉA’s git-recall reconstructs the intent behind each extraction and maps it to a corresponding Fowler-style refactoring via an internal skill. Filenames are anonymised and comments stripped; each README row states why the fragment was lifted — readability, DRY, xargs fan-out, testability.


## [rea-js-refactor/es6-var-let-const](rea-js-refactor/es6-var-let-const/01/test/report/run-2026-12-08.md)

- Scope: samples/rea-js-refactor/es6-var-let-const/01/
- Purpose: Replication of the ES6 var→let/const refactoring operation across tool baselines and AI agent arms
- Content: 01/ — [Dataset](rea-js-refactor/es6-var-let-const/01/before/) + [Generate](rea-js-refactor/es6-var-let-const/01/generate/) + [Test](rea-js-refactor/es6-var-let-const/01/test/) + [Report](rea-js-refactor/es6-var-let-const/01/test/report/run-2026-12-08.md)

Profile A on B (LLM arms over deterministic tool baselines — curated golden and codemod baselines vs the agent arms). Compares a curated golden output (based on lebab codemod) against a 5to6-codemod/OpenRewrite baseline and multiple AI agent arms (skills on vs off, reordered vs unreordered prompts) on three JS fixtures that stress hoisting traps and TDZ-sensitive patterns. The test suite validates both structural fidelity (exact acorn AST match against the curated tree) and behavioural preservation (stdout equivalence), revealing where naive `var→let` substitutions break programs that relied on hoisting — and where skill-guided agents succeed by respecting declaration order and TDZ constraints.

Run record: [test/report/run-2026-12-08.md](rea-js-refactor/es6-var-let-const/01/test/report/run-2026-12-08.md).

![es6-var-let-const/01 result matrix](rea-js-refactor/es6-var-let-const/01/test/report/run-2026-12-08.snapshot.svg)

## [rea-markdown-refactor/extract-link](rea-markdown-refactor/extract-link/03/test/report/run-2026-12-20T18-22-02Z.md)

- Scope: samples/rea-markdown-refactor/extract-link/
- Purpose: Replication package for the AI-driven extract-link refactoring — inline `[]()` links converted to reference-style `[][]` with one shared definition per URL
- Content: 01/ — [Dataset](rea-markdown-refactor/extract-link/01/before/) + [Generate](rea-markdown-refactor/extract-link/01/generate/) + [Test](rea-markdown-refactor/extract-link/01/test/) (simple document); 02/ — [Dataset](rea-markdown-refactor/extract-link/02/before/) + [Generate](rea-markdown-refactor/extract-link/02/generate/) + [Test](rea-markdown-refactor/extract-link/02/test/) + [`after_manual/`](rea-markdown-refactor/extract-link/02/after_manual/) (complex document); 03/ — [Dataset](rea-markdown-refactor/extract-link/03/before/) + [Generate](rea-markdown-refactor/extract-link/03/generate/) + [Test](rea-markdown-refactor/extract-link/03/test/) + [Report](rea-markdown-refactor/extract-link/03/test/report/run-2026-12-20T18-22-02Z.md) (both fixtures, standalone case-local scaffold, 6 arms)

Profile A (LLM arms; the operation is fully AI-driven — the analyzer, jq diff and metrics script only feed the verdict back). Case 01 runs the conversion over a simple document with the minimal no-skill agent (Gemma4-31b, Mistral-Small-3.2-24B-Instruct). Case 02 is the hard input scenario — full/collapsed/shortcut references, images, autolinks and link-shaped decoys inside code blocks and inline code — with skills on/off and memory on/off arms over deepseek-v4.1-flash plus the hand-made `after_manual/` reference. Both cases verify against the skill's production analyzer (convention §7): every arm must keep the full `before/` file set, leave zero convertible inline links, keep non-convertible kinds and the URL multiset unchanged, and pass the definition-integrity pins; per-arm analysis lives under `test/report/`. Result in one line: on the simple document almost every model is correct with or without the skill, on the complex document the skill decides — failing models pass with it, except one arm that still lost URLs while the skill was loaded, so the skill improves correctness on hard inputs but does not remove the need for the automatic check. The arms of the retired `minimax-m2.5` and `qwen3-coder-next` model ids are archived in each case's `legacy/` folder (convention §8 rule 2, A.6) and sit outside the tested matrix. Operation description: `doc/rea-markdown-refactor/extract-link/index.md`.

Case 03 reruns both fixtures as one six-arm matrix under the case-local standalone scaffold: `mini` Gemma4-31b and `mini` Mistral-Small with skills off vs skills on (agent `rea`), plus deepseek-v4.1-flash as `code`-off and `rea`-on. Result: **50 pass · 12 fail — 62 tests** — the skill flips Gemma (8/10 → 10/10 once the copied analyzer runs), deepseek is 10/10 either way, and Mistral fails both ways with different mechanisms (destructive rewrite without the skill, near no-op with it); run record in [test/report/run-2026-12-20T18-22-02Z.md](rea-markdown-refactor/extract-link/03/test/report/run-2026-12-20T18-22-02Z.md).

![extract-link/03 result matrix](rea-markdown-refactor/extract-link/03/test/report/run-2026-12-20T18-22-02Z.snapshot.svg)


