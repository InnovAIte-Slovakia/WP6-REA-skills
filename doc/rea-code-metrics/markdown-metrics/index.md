# markdown-metrics

## What is it

<!-- Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash -->

It is the markdown measurement layer of **rea-code-metrics**. Currently it measures markdown **hyperlinks** and **headings**.

## What it does

It counts the **hyperlinks** in a document and tells their written forms apart — inline, reference-style, images, autolinks. Every link is placed by file, line and the heading it sits under. It spots URLs that repeat, inside one document or across a whole repository.

It counts the **headings**, shows how deep the outline goes and how large each section is — lines of text under each heading. Headings crammed closely together stand out, so documents chopped into tiny sections are easy to spot.

## How it Works

Top-down: the **rea-code-metrics** skill holds this subskill; its **SKILL.md** *(ours)* tells the agent when a question is about links, headings or document structure and which tool to run; the tools live in scripts/markdown-metrics; one basic flow turns markdown files into facts. Every tool carries its provenance at first mention — *off the shelf*, *extended*, *ours*.

| Part | Tool | Role |
|---|---|---|
| Stack | scripts/markdown-metrics/ inside **rea-code-metrics** | home of the subskill |
| Skill file | **SKILL.md** of **rea-code-metrics** | entry point: describes the metrics, names the tools, warns about pitfalls |
| Grammar | **libtree-sitter-markdown.so** *(ours)*, **our custom** tree-sitter-markdown-text | parses markdown into a syntax tree; registered to **ast-grep** *(off the shelf; extended with our grammar)* as language **markdowntext** |
| Rules | 13 ast-grep YAML rules (rules/01–12, 14) *(ours)* | matchers for markdown structure: every written form of links, plus headings |
| Link CLI | **markdown-inline-links** *(ours)* | scans a file list in one pass, resolves reference links, streams one JSON object per link |
| Heading CLI | **markdown-headings** *(ours)* | reports heading structure per file; --aggregate rolls up percentiles over a tree |
| Resolver | **resolver.mjs** *(ours)* | joins a reference link to its definition, per CommonMark 0.30 §6.2 |

**Basic flow.** The agent reads SKILL.md, picks a CLI and feeds it markdown files. The grammar parses each file, the rules match link or heading nodes, the resolver completes reference links, and the CLI prints JSONL on stdout. A **jq** *(off the shelf)* or Python pass then folds the rows into the answer: counts, groups, duplicates, percentiles. Nothing is written back — the flow ends with numbers.

## Roles

| Human | AI | Tools |
|---|---|---|
| **Asks the question** and sets scope: which files, which repository, which thresholds. | **Executes** this skill when another task hands it a measurement. **Initiates (launches)** the whole measurement itself from within its own task — e.g. a refactor needing before-and-after numbers. | **ast-grep parses markdown** with the grammar into a syntax tree. |
| Names the deliverable: counts, lists, tables, a written report. | Reads SKILL.md, **picks** the CLI and runs the tools; never counts or matches anything by hand. | **markdown-inline-links and markdown-headings collect links and heading structure** from the files into JSONL. |
| Judges the result, corrects scope and claims. | Designs the derived passes the tool does not do: **target classification, anchor slugs, heading context, duplicates**. | resolver.mjs resolves reference links against their definitions. |
| Approves memory writes; declines or accepts the external-repo gate. | **Interprets** outliers — a dense table of contents is not a defect — and keeps every claim inside what was measured. | jq folds the rows into counts, groups and percentiles. |
| **Ends the task** — with or without a written report — and **starts subsequent tasks** from the results. | Takes the results as a **gate** or as **evidence** — the numbers land in the commit report. Measures only — never fixes. | *Out of skill scope:* usually involves issue tracker tools, git tools, or starting new (sub)agents. |

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** This skill itself is read-only: it commits nothing and carries no evidence of its own. It serves as guardrail and as evidence data for other skills — the refactorings and audits that launch it put the markdown-metrics tables into their own commit messages (see Related). A measuring run edits no files at all, so the diff stays clean; the numbers live in the commit message, where the reviewer reads them.

**Guardrails.** Measures only, never fixes. Claims stay inside what was measured — target classification stays out of *what it does*. External-repo gate before touching foreign code. Memory written only after approval.

## Replication Package - Samples

There is **no replication package for the subskill itself** — no sample exercises the whole skill path (question → measure → interpret → report). The packages, however, cover the underlying scripts and tools thoroughly: **samples/rea-code-metrics/markdown-inline-links** holds three cases in the per-fixture golden/arm layout — `01` the consolidated default-mode baseline (every link flavour, code-block/undefined-label negatives, grammar-adjacency regressions, image positions, byte offsets), `02` the `--definitions` mode (definition records with exact byte ranges), `03` the `--unresolved` mode (dangling references, add-only flag) — with hand-typed `[FEATURE]`/`[FIX #134]` pins on top of the unrolled per-file golden comparisons; **samples/rea-code-metrics/tree-sitter-markdown-tools** is the grammar-comparison PoC (ast-grep `markdown` vs `markdowntext`). **samples/code-metrics/markdown** keeps the **markdown-headings** case (heading edge cases as a grammar comparison against the built-in markdown grammar) and the emphasis-regression case for emphasis inside link labels. The resolver additionally carries its own unit tests inside the toolkit. All packages are green under the samples test suite (rea-code-metrics folder: 42 passing).

## Real Usage

**Per-file link census.** Counting the markdown hyperlinks per file across the InnovAIte deliverable repository gave 4,807 links in 157 of 453 tracked files; the busiest file held 417, 296 files had none.

**Links with heading context.** Grepping links with context put 729 links of 20 files under the chapter each belongs to, with targets classified: 521 anchors of which 100 dead, 112 broken relative links (83 unique), 71 external, 25 ok.

**Chapters citing GitHub.** Which chapters cite GitHub repos was answered by filtering that same run — counts per file and per chapter, distinct repos cited; no re-extraction needed.

**Repo-wide link inventory.** One repository-wide pass counted 783 markdown links in 128 files and separated 368 unique URLs from the duplicates.

**Broken links with author blame.** Auditing relative links and blaming each broken line produced per-file, per-line tables and per-author totals — three authors with 103, 101 and 51 broken links (names withheld).

**Over-heading and micro-section outliers.** Scanning 438 documents for over-heading and micro-sections found 44 over-headed files, 40 with more than a fifth of their sections one line long, and 35 nested deeper than four; the dense structures traced back to templates and PDF extraction.

**Before/after proof for a link refactoring.** Converting inline links to reference definitions was proven lossless: 11 links in, 11 links out — inline 11→0, reference 0→11.

**Type-and-correctness audit of a single document.** Typing the 13 links of the RÉA introduction chapter showed 4 targets that existed only on the author’s machine, 2 external URLs returning 404 for anonymous readers, and 1 URL sitting as plain text.

## Related

Skills, subskills and custom workflows that meet these metrics — the tools get launched from all of them.

- **rea-audit** — the most important related skill: consumes extraction for markdown audits — broken relative links with git blame per author, type-and-correctness audits of single documents; the same link facts power its report tables.
- **rea-markdown-refactor** — the whole skill: changes what these tools measure and uses them as its before/after proof. Ships a vendored, drift-checked copy of the analyzer (check-drift.sh), so both skills count the same way. Its subskills:
  - **extract-link** — the refactoring with worked commit evidence (ai-init `0a513dd`, Total Links 9 → 9) and its own chapter skeleton at doc/rea-markdown-refactor/extract-link.
  - **inline-link, resolve-link, code-block operations** — also verified with these counts (an inline→reference conversion reported as 11 links in, 11 links out).
- **rea-code-metrics** (parent skill) — owns this subskill; the link and heading measurements sit beside the other documentation metrics (SLOD, line length, javadoc, dojodoc).
- **Custom Workflows.** Thanks to the skill loading mechanism and AI governance, this skill may be triggered as part of other workflows — some of them are shown in the Real Usage chapter.

### Existing Tools

What is used: **ast-grep** *(off the shelf; extended with our grammar)* as the scan engine and **our custom** tree-sitter-markdown-text grammar *(ours)* — compiled once, registered to ast-grep as markdowntext. What was considered and left out: *off the shelf* tools from the wild (markdownlint and friends) lint style and check fragments, they do not deliver the link-flavour and heading facts this subskill reports. The full survey of existing tools — used, extended, considered — lives in doc/20-existing-tools.
