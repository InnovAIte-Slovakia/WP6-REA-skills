# inline-link

## What is it

It is the **link inlining** refactoring of **rea-markdown-refactor**: it converts reference-style markdown links from `[][]` syntax back to inline `[]()` syntax, URL included at the point of use. Its traditional mapping is [Inline Variable](https://refactoring.com/catalog/inlineVariable.html) — its motivation is **to remove unnecessary indirection**: when a reference is used only once or its name is less clear than the URL itself, inlining the link makes the source more direct and easier to understand, removing a layer of abstraction that no longer provides value. It is the inverse of **extract-link**: where extract-link converts inline `[]()` links to reference `[][]` syntax, inline-link converts them back — the skill (so far) provides these two opposing refactorings, each with its own motivation. The parent skill embodies the "Refactoring Beyond Code" principle, a cornerstone of the **InnovaAIte** and **RÉA Ecosystem** missions: it extends proven software engineering practices to documentation by providing a framework for applying structured transformations to Markdown files, whose core is the mapping of these transformations to established code **Refactorings**, **Smells** and **Metrics**.

## What it does

It inventories every link in the target file with the tree-sitter analyzer — never grep — and selects the `full_reference_link`, `collapsed_reference_link` and `shortcut_link` nodes as inlining candidates. Each candidate is rewritten under hard rules: the link text stays unchanged, the definition's URL travels byte-exact to the point of use (`[text][label]`, `[text][]` and `[text]` all become `[text](url)`), and definitions orphaned by the conversion are removed. Images, autolinks, links inside code blocks, and definitions still used by another link stay untouched. It decides before it transforms — a reference used only once carries no DRY benefit, a short URL reads fine inline, and an inline link stays portable when the snippet is copied out of context — and verifies after: link count and URL multiset must be unchanged, because only the syntax changes.

A key innovation of this skill is its emphasis on metrics: by collecting data on **LOC**, **character count** and — crucially — the number of **Duplicate Links** (mapping to Code Duplication metrics), the impact of each refactoring on maintainability is measured objectively and documentation quality becomes a data-driven decision. The expected direction for inline-link: LOC ↓ and character count ↓ (reference definition lines disappear), average and max line length ↑ (longer inline lines), link counts unchanged.

## How it Works

> **This operation is fully AI-driven: the LLM performs the refactoring manually. The tooling exists to give the LLM feedback on that manual work.** After the edit, the analyzer re-collects the links, jq compares the result against the before-inventory, and the metrics script counts — together they tell the LLM objectively whether the manual transformation was lossless (identical link count and URL multiset) and what it cost (the metrics table for the commit). No tool edits and no tool decides. This is intentional, purely research: the transformation is highly automatable with AST tools, yet the goal is to study how an LLM performs a classic refactoring that stays mechanically verifiable — verifiable precisely because the tools feed the verdict back.

Top-down: the **rea-markdown-refactor** skill holds this operation; its **SKILL.md** *(ours)* gives the short procedure and points to the full reference **references/inline-link.md** *(ours)*, which carries the benefit criteria, candidate node kinds and verification steps. Measuring is delegated: **markdown-inline-links** *(provided by rea-code-metrics)* resolves every reference against its definition, names the single-use candidates and re-runs after the transformation to verify; **refactor-links-metrics.sh** *(ours)* aggregates the before/after table; **jq** *(off the shelf)* diffs the sorted URL multisets for the losslessness proof. They all parse markdown through **libtree-sitter-markdown.so** *(ours)* and **our custom** tree-sitter-markdown-text, registered to **ast-grep** *(off the shelf; extended with our grammar)* as language **markdowntext**. Every tool carries its provenance at first mention — *off the shelf*, *extended*, *ours*.

**Basic flow.** The agent reads the reference, inventories the file's links, and counts each label's usages — only `full_reference_link`, `collapsed_reference_link` and `shortcut_link` nodes are candidates, and a definition that serves a single link keeps an indirection that buys nothing, so it becomes a candidate too. It transforms each candidate — URL copied byte-exact from the definition to the point of use — drops the definitions the conversion orphans, then re-runs the analyzer and diffs the URL multisets: identical multisets prove the transformation lossless. The metrics table lands in the commit message; the diff carries only the refactoring.

## Roles

- **User** — asks for the inlining and sets the scope (which files, which reference blocks, whether external URLs stay as references); judges whether removing the indirection outweighs the portability an inline URL loses; reviews the diff (one inline link per original reference, URLs byte-exact, orphaned definitions gone); approves memory writes; starts subsequent tasks from the result.
- **AI** — executes the refactoring: inventories the links, counts each label's usages, decides which references are single-use and which links (external, high-reuse) deliberately stay as references, and performs the edit manually under the hard rules — never touch images, autolinks, code blocks, or definitions still used by another link. It then reads the tooling feedback and reports it. Edits only the scoped links; never touches unrelated content.
- **Tools** — the feedback loop on the AI's manual edit: markdown-inline-links resolves every reference against its definition to build the inventory the decision was based on and re-collects the links after the edit; jq diffs the two inventories (empty diff = lossless); refactor-links-metrics.sh counts before/after for the commit's metrics table. Out of skill scope: issue tracker tools, git commits, spawning new (sub)agents.

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** No inline-link commit has been recorded yet — the operation has run only as read-only candidate analysis (see Real Usage). The evidence contract is the one extract-link already demonstrates: the markdown-relevant metrics from **markdown-metrics** — link counts before and after, line lengths, character counts — as the metrics table in the commit message, expected direction LOC ↓, Characters ↓, Avg/Max Line Length ↑, Unique/Duplicate Links unchanged (SKILL.md quick reference); the numbers live in the commit message, where the reviewer reads them, and the diff carries only the refactoring.

**Guardrails.** Inventory and verification run through the analyzer — an ad-hoc grep is a skill violation. Link count and URL multiset must stay unchanged: one inline link per original reference, URLs copied byte-exact from their definitions, definitions this run orphaned removed, definitions other links still use left in place. Images, autolinks, links inside code blocks and definitions the run did not orphan stay untouched. Measures the transformation; never rewrites unrelated content. Memory written only after approval.

## Replication Package - Samples

There is **no replication package for inline-link yet**: samples/rea-markdown-refactor/ carries only the extract-link cases **01** and **02**; an inline-link case can be cut from the samples/_template layout (before/, generate/, test/ reports per run) once the first executed run exists.

## Real Usage

**ai-init link audit (read-only, 2026-10-01).** The `markdown-links-audit` applied the inline-link criteria across all 175 tracked markdown files and found the corrective batch: the `docs/01-installation` files carry almost exclusively single-use relative references — `01-roo-code.md` 18/18, `04-vsix-installation.md` 13/13, `09-kilo-code-new.md` 12/12, `02-kilo-code.md` 11/15 single-use — while `00-overview.md` (45/51 single-use but external) and `06-intellij-idea-setup.md` (4/23) were deliberately **kept reference-style** for URL reuse. The recommendation — inline the single-use relative refs, keep references for external/high-reuse URLs — was queued as Batch 2 of the execution order; as of this writing no inline-link commit exists in ai-init. The candidates, keep-decisions and reasoning are recorded in doc/rea-audit/markdown-links-audit/2026-10-01-markdown-links-audit-ai-init.md.

**Why the candidates exist.** The same installation files were converted inline → reference by earlier extract-link commits (ai-init `ff94cd0`, `2f2a8dc`, `8fcb9d6`, `f2c73ab`, 2026-05-03); five months later most of those references served exactly one link — indirection with no DRY benefit. inline-link is the inverse correction: the two operations are a reversible pair, each one's output the other's input.

## Related

Skills, subskills and custom workflows that meet this refactoring — the tools get launched from all of them.

- **extract-link** — the inverse operation: inline → reference, the conversion that produced the single-use candidates this operation reclaims.
- **markdown-inline-links** (rea-code-metrics, provided here under scripts/markdown-links) — the analyzer this operation is built on: it resolves references against their definitions, names the candidates, and provides the losslessness check; the MUST rules trust its output, never grep.
- **rea-code-metrics/markdown-metrics** — the measurement this refactoring is verified with; its documentation lives at doc/rea-code-metrics/markdown-metrics.
- **rea-markdown-refactor/metrics.md** — metric definitions and the expected per-refactoring metric directions used in the decide step.
- **rea-audit/markdown-links-audit** — the audit workflow that applies these criteria over a whole repository; the ai-init report under Real Usage is its inline-link section.

### Existing Tools

What is used: the tree-sitter **markdown-inline-links** analyzer (documented under doc/rea-code-metrics/markdown-metrics) as inventory, single-use classifier and verifier, and **refactor-links-metrics.sh** for the aggregate table. What was considered and left out: regex/sed one-liners — they cannot join a reference to its definition or count a label's usages, they match links inside code, they miss the collapsed and shortcut flavors, and they cannot prove the URL multiset unchanged. The full survey of existing tools lives in doc/20-existing-tools.
