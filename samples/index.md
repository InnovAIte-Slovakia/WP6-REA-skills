# RÉA Samples - Replication package

<!-- Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash (earlier revisions: gti-litellm/deepseek-v4.1-flash) -->

This is index with short explanation of each sample in RÉA Replication Package.
Samples not specified here are not finished, not reviewed, not working or are just for internal use and are not meant to be published.

## rea-code-metrics/tree-sitter-markdown-tools

- Scope: samples/rea-code-metrics/tree-sitter-markdown-tools/
- Purpose: PoC, Internal REA Test

Compares ast-grep `markdown` vs our new ast-grep `markdowntext` grammars on a problematic set of samples and verifies our modified markdowntext did not introduce bugs — with the markdown standard used to confirm the old grammar's reading was correct in the first place, so the two grammars cannot pass the comparison on a mistake they share.

## rea-code-metrics/markdown-inline-links/01

- Scope: samples/rea-code-metrics/markdown-inline-links/01/
- Purpose: Replication package for the default-mode link extractor (canonical tool in **rea-code-metrics**, vendored twin in **rea-markdown-refactor**)
- Content: 01/ — Dataset + Generate + Test (15 fixtures)

Profile B (deterministic tool, no LLM arms). The problem: counting markdown links with regex is wrong — it picks up link syntax inside code blocks, misses reference-style links, definitions and images sitting in block positions, and character columns drift away from real byte positions on tabs and non-ASCII text. The case pins exact extraction over 15 fixtures with the per-fixture layout: `after/` is the user-managed golden (one file per fixture), `after_tool/` the single regenerated arm, and the structural tests are unrolled one `it()` per file comparing the two. On top sit hand-typed pins a golden regeneration cannot overwrite — code-block and definitionless-lookalike negatives, the paren/list-marker grammar regressions, image positions in every block context, and byte-slice checks that verify each reported byte range against the fixture files themselves. 25 tests green.

## rea-code-metrics/markdown-inline-links/02

- Scope: samples/rea-code-metrics/markdown-inline-links/02/
- Purpose: Replication package for the `--definitions` mode — definition records with exact byte ranges
- Content: 02/ — Dataset + Generate + Test

Profile B. The problem: when a link is rewritten away, its address-book entry (`[label]: url`, usually at the bottom of the file) is left dead — and deleting it safely needs the exact byte range: one byte too short leaves a fragment, one too long eats the next line. The mode reports every `link_reference_definition` with label, url, title and its exact range (a duplicate label is reported twice — both physical lines exist). The same per-fixture golden/arm layout plus pins verify: six definitions with exact values, byte slices matching the real file, a title spanning two lines treated as one contiguous range, the default stream untouched by the flag, and `--definitions` winning over any other mode flag. 7 tests green.

## rea-code-metrics/markdown-inline-links/03

- Scope: samples/rea-code-metrics/markdown-inline-links/03/
- Purpose: Replication package for the `--unresolved` mode — dangling references made visible
- Content: 03/ — Dataset + Generate + Test

Profile B. The problem: a reference whose label has no definition looks like a link but points nowhere; CommonMark says it is not a link, so the tool hides it by default — and a cleanup tool that cannot see the dangling ones can silently mishandle them. The mode shows them, each marked `resolved: false` with an empty url (the tool refuses to invent one). The same per-fixture golden/arm layout plus pins verify: one healthy + five dangling variants reported (full, collapsed, shortcut, reference image, shortcut image), the flag is add-only (the resolved record stays byte-identical), and default mode still hides every dangling occurrence. 4 tests green.

## rea-js-refactor/drop-byline

- Scope: samples/rea-js-refactor/drop-byline/01/
- Purpose: Real-world before/after pairs of the byline → node:readline codemod
- Content: 01/ — Dataset only (no Generate, no Test, no Report)

Collects 16 real-world before/after file pairs found via git-recall (tagged `[drop-byline]` commits), covering three buckets: standard swaps (12 files, with empty-line guards and `.on("close")`), keepEmptyLines variants (2 files, no empty-line guard added), and composite swaps (2 files bundled with test files). Used as the ground-truth corpus for evaluating how well agents replicate this production-proven refactoring pattern.

## rea-bash-refactor/extract-command

- Scope: samples/rea-bash-refactor/extract-command/
- Purpose: Replication of the bash extract-command refactoring across agent arms and real-world cases
- Content: 01/ — Dataset + Generate + Test; 02/ — Dataset only (real-world before/after pairs)

Case 01 evaluates the extract-command operation on a curated fixture set with multiple agent arms (skills on/off, different models), verified by `test/spec.js` for file completeness, bash syntax validity, and proof that the extraction was actually applied. Case 02 collects 4 real-world before/after pairs from 2 source repos (3 human-performed, 1 AI-assisted) as a grounded reference for how the operation behaves on authentic codebases.

## rea-bash-refactor/extract-function

- Scope: samples/rea-bash-refactor/extract-function/01/
- Purpose: Replication of the bash extract-function refactoring against real-world before/after pairs
- Content: 01/ — Dataset only (real-world before/after pairs)

Case 01 is a fixed archive of 7 real extractions found by git-recall (label net, message net, pickaxe net, per-patch verification); it demonstrates how RÉA’s git-recall reconstructs the intent behind each extraction and maps it to a corresponding Fowler-style refactoring via an internal skill. Filenames are anonymised and comments stripped; each README row states why the fragment was lifted — readability, DRY, xargs fan-out, testability.


## rea-js-refactor/es6-var-let-const

- Scope: samples/rea-js-refactor/es6-var-let-const/01/
- Purpose: Replication of the ES6 var→let/const refactoring operation across tool baselines and AI agent arms
- Content: 01/ — Dataset + Generate + Test + Report

Compares a curated golden output (based on lebab codemod) against a 5to6-codemod/OpenRewrite baseline and multiple AI agent arms (skills on vs off, reordered vs unreordered prompts) on three JS fixtures that stress hoisting traps and TDZ-sensitive patterns. The test suite validates both structural fidelity (exact acorn AST match against the curated tree) and behavioural preservation (stdout equivalence), revealing where naive `var→let` substitutions break programs that relied on hoisting — and where skill-guided agents succeed by respecting declaration order and TDZ constraints.


