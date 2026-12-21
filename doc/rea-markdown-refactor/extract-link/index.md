# extract-link

## What is it

It is the **link extraction** refactoring of **rea-markdown-refactor**: it converts inline markdown links from `[]()` syntax to reference-style `[][]` syntax, with one shared definition per URL at the bottom of the file. Its traditional mapping is [Extract Variable](https://refactoring.com/catalog/extractVariable.html) — inline URLs are magic literals, and the refactoring extracts them into named references, centralizing URL definitions — enforcing **DRY (Don't Repeat Yourself)** and curing the "Duplicated Code" smell: change a URL in one place, every reference follows.

## What it does

It inventories every link in the target file with the tree-sitter analyzer — never grep — and selects the `inline_link` nodes as conversion candidates. Each candidate is rewritten under hard rules: the link text stays unchanged, `(url)` becomes `[label]`, the URL lands byte-exact in the definition block, existing labels are reused for duplicated URLs, inline titles are preserved, and URLs with spaces get angle brackets. It decides before it transforms — high duplicate counts or long URLs make the refactoring worthwhile — and verifies after: link count and URL multiset must be unchanged, because only the syntax changes. The payoff is measurable: extracting duplicated long URLs can net-reduce the total character count — the characters saved by replacing repeated URLs outweigh the characters the definition block adds — while short single-use URLs gain little, which is exactly what the decide step weighs.

## How it Works

> **This operation is fully AI-driven: the LLM performs the refactoring manually. The tooling exists to give the LLM feedback on that manual work.** After the edit, the analyzer re-collects the links, jq compares the result against the before-inventory, and the metrics script counts — together they tell the LLM objectively whether the manual transformation was lossless (identical link count and URL multiset) and what it cost (the metrics table for the commit). No tool edits and no tool decides. This is intentional, purely research: the transformation is highly automatable with AST tools, yet the goal is to study how an LLM performs a classic refactoring that stays mechanically verifiable — verifiable precisely because the tools feed the verdict back.

Top-down: the **rea-markdown-refactor** skill holds this operation; its **SKILL.md** *(ours)* gives the short procedure and points to the full reference **references/extract-link.md** *(ours)*, which carries the hard rules, edge cases and verification steps. Measuring is delegated: **markdown-inline-links** *(provided by rea-code-metrics)* inventories every link flavor, resolves reference definitions and re-runs after the transformation to verify; **refactor-links-metrics.sh** *(ours)* aggregates the before/after table; **jq** *(off the shelf)* diffs the sorted URL multisets for the losslessness proof. They all parse markdown through **libtree-sitter-markdown.so** *(ours)* and **our custom** tree-sitter-markdown-text, registered to **ast-grep** *(off the shelf; extended with our grammar)* as language **markdowntext**. Every tool carries its provenance at first mention — *off the shelf*, *extended*, *ours*.

**Basic flow.** The agent reads the reference, inventories the file's links, and decides whether the conversion pays off. It transforms each `inline_link` — reuse a label where the URL already has one, otherwise mint a stable descriptive label — appends the new definitions to the definition block (or file bottom), then re-runs the analyzer and diffs the URL multisets: identical multisets prove the transformation lossless. The metrics table lands in the commit message; the diff carries only the refactoring.

## Roles

- **User** — asks for the conversion and sets the scope (which files, whether lines wrap afterwards); judges whether the DRY and readability gain is worth larger files; reviews the diff (one reference per original occurrence, URLs byte-exact); approves memory writes; starts subsequent tasks from the result.
- **AI** — executes the refactoring: inventories the links, decides whether the conversion pays off and which links become references, picks labels (reuse an existing one first, otherwise derive from text or URL basename, numeric suffix on collision), and performs the edit manually under the hard rules — preserve titles, angle-bracket URLs with spaces, never touch code blocks, images, autolinks or labels it did not create. It then reads the tooling feedback and reports it. Edits only the scoped links; never touches unrelated content.
- **Tools** — the feedback loop on the AI's manual edit: markdown-inline-links builds the inventory the decision was based on and re-collects the links after the edit; jq diffs the two inventories (empty diff = lossless); refactor-links-metrics.sh counts before/after for the commit's metrics table. Out of skill scope: issue tracker tools, git commits, spawning new (sub)agents.

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** extract-link commits with the markdown-relevant metrics from **markdown-metrics** — link counts before and after, line lengths, character counts — as the metrics table in the commit message. Sample — ai-init commit `0a513dd` (author withheld). The full commit message, verbatim:

```text
[rea-markdown-refactor/extract-link] #29 refactor MCP servers readme — extract links + wrap lines

Skipped files (none):
None

Warnings:
None

Command: Custom LLM transformation using reference-style link syntax (extract-link:
inline []() -> reference [][]), then line-wrap to <=120 chars per AGENTS.md policy

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| LOC | 39 | 82 | +43 (+110.3%) |
| Characters | 6,491 | 6,528 | +37 (+0.6%) |
| Avg Line Length | 166.4 | 79.6 | -86.8 (-52.2%) |
| Max Line Length | 1,327 | 235 | -1,092 (-82.3%) |
| Total Links | 9 (inline: 9, ref: 0) | 9 (inline: 3, ref: 3, shortcut: 3) | 0 |

Notes (decision):
- 3 short single-use relative in-repo links intentionally kept inline:
  [Gratex MCP Server](../02-litellm-proxy/04-mcp-server.md),
  [aux/list-litellm-mcp-tools.sh](aux/list-litellm-mcp-tools.sh),
  [prehľadovom dokumente](../00-overview/00-overview.md#mcp-servery).
  extract-link only pays off for duplicated or long URLs; extracting single-use
  short relative links would add noise with no DRY or readability gain.
```

The commit's file list — the entire diff:

```text
docs/12-mcp-servers/readme.md | 60 ++++++++++++++++++++++++++++++++++++-------
 1 file changed, 51 insertions(+), 9 deletions(-)
```

The numbers live in the commit message, where the reviewer reads them; the diff carries only the refactoring — one file, no measurement artifacts.

**Guardrails.** Inventory and verification run through the analyzer — an ad-hoc grep is a skill violation. Link count and URL multiset must stay unchanged: one reference per original occurrence, URLs copied byte-exact, existing labels reused. Code blocks, inline code, images, autolinks and definitions this run did not create stay untouched. Measures the transformation; never rewrites unrelated content. Memory written only after approval.

## Replication Package - Samples

Two packages live under **[samples/rea-markdown-refactor/extract-link][extract-link-samples]**. On the simple document almost every model produces a correct result with or without the skill — the task is easy enough that the skill is not what decides the outcome. On the complex document the skill makes the difference: models that fail without it pass with it, with one exception — one model still lost URLs while the skill was loaded — so the skill improves correctness on hard inputs but does not remove the need for the automatic check.

**Finding.** Read against the AI-driven research disclaimer, these numbers measure the architecture itself: correctness still depends on which model performs the edit, and one run corrupted URLs even with the skill loaded — an unreliability a deterministic tool cannot produce. Full AST tooling, as this skill's own deterministic operations show, is therefore the better option for real use; the experiment exists to study the LLM behaviour, not to recommend it.

## Real Usage

**MCP servers readme (ai-init `0a513dd`).** 9 inline links, 3 kept inline by decision (single-use short relative URLs), 6 converted; paired with line-wrap to ≤120 chars — the full metrics table is quoted under Evidence and Guardrails.

**rea-skills README (`3149736`).** All 39 inline links converted — external, relative and same-document anchors — to 34 labels (4 duplicated URLs), with the definition block grouped Absolute (24) → Relative incl. anchor (8) → Local anchors (2) and section comments. Verified: URL multiset byte-identical before/after (39 URLs), 34 used labels = 34 definitions, relative targets exist.

**Experiments — flexible and targeted application.** The conversion is not all-or-nothing: experiments applied it selectively — converting only external `https://` URLs while leaving local relative links inline — and tailoring the strategy this way kept the readability gain without breaking relative paths. The companion finding is the character direction: duplicated long URLs shrink the total character count net, whereas short single-use URLs can add a few characters (the ai-init sample above: +37, +0.6%), so the decide step reads duplicate counts and URL length before transforming.

## Related

Skills, subskills and custom workflows that meet this refactoring — the tools get launched from all of them.

- **markdown-inline-links** (rea-code-metrics, provided here under scripts/markdown-links) — the analyzer this operation is built on: it inventories the candidates and provides the losslessness check; the MUST rules trust its output, never grep.
- **inline-link** — the inverse operation: reference → inline, reversing this refactoring when a reference is used only once.
- **rea-code-metrics/markdown-metrics** — the measurement this refactoring is verified with: markdown-inline-links counts the links before and after (worked sample ai-init `0a513dd`). Its documentation lives at doc/rea-code-metrics/markdown-metrics.
- **rea-markdown-refactor/metrics.md** — metric definitions and the duplicate-vs-unique decision rule (sections 5–7) used in the decide step.

### Existing Tools

What is used: the tree-sitter **markdown-inline-links** analyzer (documented under doc/rea-code-metrics/markdown-metrics) as inventory and verifier, and **refactor-links-metrics.sh** for the aggregate table. What was considered and left out: regex/sed one-liners — they match links inside code, miss titles and reference flavors, and cannot prove the URL multiset unchanged. The full survey of existing tools lives in doc/20-existing-tools.

[extract-link-samples]: ../../../samples/rea-markdown-refactor/extract-link
