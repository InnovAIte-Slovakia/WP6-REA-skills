---
name: rea-markdown-refactor
description: >-
  Markdown restructuring skill that maps every transformation to a classic code refactoring concept. 
  Converts links between inline and reference styles (extract-link, inline-link), 
  resolves relative links to absolute URLs (resolve-link), 
  prunes dead or broken links (remove-broken-links), 
  splits or merges documents (extract-document, inline-document), 
  and performs semantic and structural correction code-block work (code-blocks-find, code-blocks-annotate, code-blocks-shellcheck, code-blocks-fix). 
  Inventories links only as a step of a rewrite. 
  Measures impact with before-after metrics (LOC, characters, duplicates). 
  Trigger on: extract links, inline links, resolve links, remove or prune broken or dead links, 
  inline document, extract document, split document, merge document, 
  find code blocks, annotate code blocks, shellcheck code blocks, fix code blocks. 
  For pure link discovery, link counting, duplicate detection, or link metrics, see rea-code-metrics.
  Includes git-recall for prior refactorings.
---

# rea-markdown-refactor skill

Read and understand **all sections** before continuing.
Identify the requested operation, then load **only** the relevant reference file for that operation.
Do not load all reference files upfront.

## Overview

This skill provides guidance for performing refactorings on markdown files, with a focus on collecting meaningful metrics before and after the refactoring to measure its impact.

## Tool Setup

Before running code-block or link operations (`code-blocks-find`, `code-blocks-annotate`, `code-blocks-shellcheck`, `extract-link`, `inline-link`, `resolve-link`, `remove-broken-links`), ensure the markdown grammar toolkit is built. It is git-ignored, so a fresh clone needs this once:

```bash
cd skills/rea-markdown-refactor/scripts/tree-sitter-markdown-tools
npm install        # fetches the tree-sitter-markdown-text fork grammar
bash build.sh      # compiles libtree-sitter-markdown.so
```

The toolkit ships the `tree-sitter-markdown-text` fork grammar (v1.3.0), registered as the ast-grep custom language `markdowntext`. It is a fork (`gratex/tree-sitter-markdown-text`) adding explicit link kinds (inline/full/collapsed/shortcut reference) with structurally parsed labels and all image reference forms. The reference-link resolver is separate, in `skills/rea-markdown-refactor/scripts/markdown-links/`. See `skills/rea-markdown-refactor/scripts/tree-sitter-markdown-tools/README.md` for details.

Requires `npm` and a C compiler (`cc`). `ast-grep` and `shellcheck` are run via `npx`/system on demand — no install step needed.

### Link analysis toolkit

Link operations (`extract-link`, `inline-link`, `resolve-link`, `remove-broken-links`) use the AST link analyzer at `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links`. It finds every link flavor (inline, image, full/collapsed/shortcut references, autolinks), resolves reference definitions, and skips links inside code blocks — unlike regex counting. It reuses the same grammar toolkit above, so there is **no separate build**:

```bash
# Human-readable inventory
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --text "<file.md>"

# JSONL, one link per line
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links "<file.md>"
```

## Supported Operations

### extract-link

Converts inline `[]()` links to reference `[][]` syntax — like *Extract Variable* in code refactoring.
Centralizes URLs at the bottom of the file for easier maintenance.

→ **Full details, examples, edge cases**: [`references/extract-link.md`](references/extract-link.md)

---

### inline-link

Converts reference `[][]` links back to inline `[]()` syntax — like *Inline Variable* in code refactoring.
Reverses `extract-link`; useful when references are used only once.

→ **Full details, examples**: [`references/inline-link.md`](references/inline-link.md)

---

### resolve-link

Converts relative links to absolute URLs using a user-supplied or auto-detected base URL.
A portability transformation — not a code-quality refactoring.

→ **Full details, examples**: [`references/resolve-link.md`](references/resolve-link.md)

---

### remove-broken-links

Removes every link whose **relative destination does not exist on disk**: unwraps it to its
visible text (broken images vanish whole; `--drop-text` drops the label too), deletes
reference definitions left unused, and reports external/absolute links, anchors and dangling
labels as skipped — never removes them. Deterministic helper, idempotent, byte-exact edits
(`byteOffset` splices): `skills/rea-markdown-refactor/scripts/remove-broken-links`.

→ **Full details, examples, edge cases**: [`references/remove-broken-links.md`](references/remove-broken-links.md)

---

### inline-document

Inlines (includes) the content of one markdown file into another, replacing a placeholder comment with full content. Adjusts heading levels to maintain hierarchy and fixes relative links for the new location.

→ **Full details, examples, edge cases**: [`references/inline-document.md`](references/inline-document.md)

---

### extract-document

Extracts a section from a markdown file into a separate file, replacing the original section with a reference comment. Adjusts heading levels and fixes relative links for the new location.

→ **Full details, examples, edge cases**: [`references/extract-document.md`](references/extract-document.md)

---

### code-blocks-find

Finds markdown files containing code blocks (fenced and/or indented), counts them per file, and filters by language or block count. Uses **ast-grep** (structural AST search) — never glob nor grep. This operation is automatically used by `code-blocks-annotate` and `code-blocks-shellcheck` when the user provides an ad-hoc scope prompt such as *"Find all markdown files with bash code blocks"*.

→ **Full details, examples, edge cases**: [`references/code-blocks/find.md`](references/code-blocks/find.md)

---

### code-blocks-annotate
Finds markdown files with code blocks (using `code-blocks-find` when the user provides an ad-hoc scope), then adds language to code blocks that are missing this information, detecting the language automatically based on block content. Technically, adds the `info_string` to `fenced_code_block` nodes that miss it, or converts `indented_code_block` to `fenced_code_block` with an info string.

When the user provides an ad-hoc scope (e.g. *"find markdown files with bash code blocks"*), first use [`code-blocks-find`](references/code-blocks/find.md) to discover applicable files, then use `scripts/rules/find-unnamed-and-indented.yml` to locate blocks needing annotation.

→ **Full details, examples, edge cases**: [`references/code-blocks/annotate.md`](references/code-blocks/annotate.md)

### code-blocks-shellcheck

Checks bash code samples embedded in markdown files as fenced_code_block with bash language.

When the user provides an ad-hoc scope (e.g. *"find markdown files with bash code blocks"*), first use [`code-blocks-find`](references/code-blocks/find.md) to discover applicable files, then use `extract-bash-blocks` to extract and shellcheck those blocks.

→ **Full details, examples, edge cases**: [`references/code-blocks/shellcheck.md`](references/code-blocks/shellcheck.md)

---

### code-blocks-fix

Fixes **unparsable** bash code blocks in markdown (invalid bash: pseudo-code `<VAR_NAME>` placeholders, pseudo `[flag]`/`[a, b]` brackets, blockquote `> ` prefixes, syntax errors). Pure refactor step — it fixes the blocks given in the scope, it does not discover/audit them.

→ **Full details, examples, edge cases**: [`references/code-blocks/fix.md`](references/code-blocks/fix.md)

---

## Workflow

Follow these steps for every refactoring:

1. **Identify the operation** — determine which of the supported operations the user wants
2. **Load the reference file** — read only the relevant `references/<operation>.md`
3. **Analyze first** — inventory links with `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links` and count unique vs duplicate URLs to determine if refactoring is beneficial
4. **Collect before metrics** — see [`references/metrics.md`](references/metrics.md)
5. **Perform refactoring** — apply the transformation per the reference file instructions.
   Exception: `remove-broken-links` is executed by its deterministic helper
   `scripts/remove-broken-links` (preview with `--dry-run` first; the report IS the spec of
   what changes) — do not hand-edit links for that operation.
6. **Collect after metrics** — see [`references/metrics.md`](references/metrics.md)
7. **Verify** — re-run `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links` and compare the URL set; see [`references/metrics.md`](references/metrics.md)
8. **Report** — see [`references/metrics.md`](references/metrics.md)

---

## Verification checklist
This must be checked for every refactoring + refactoring specific checklist: 

- [ ] Diff reviewed — all links correctly transformed
- [ ] Metrics match expected changes for the refactoring type
- [ ] Markdown renders correctly


---

## Metrics

Before collecting metrics manually, check for the pre-made script:

```bash
# Run before and after refactoring
skills/rea-markdown-refactor/scripts/refactor-links-metrics.sh "<file.md>"
```

→ **Full metric definitions and manual collection commands**: [`references/metrics.md`](references/metrics.md)

### Quick Reference: Expected Metric Changes

| Refactoring | LOC | Characters | Avg Line Length | Max Line Length |
|-------------|-----|------------|-----------------|-----------------|
| `extract-link` | ↑ | ↑ | ↓ | ↓ |
| `inline-link` | ↓ | ↓ | ↑ | ↑ |
| `resolve-link` | — | ↑ | ↑ | ↑ |
| `remove-broken-links` | ↓ | ↓ | — | — |
| `inline-document` | ↑ | ↑ | — | — |
| `extract-document` | ↓ | — | — | — |

### Reporting Format

> **Note:** The metrics table below is an example. Include only the metrics that were actually collected for the specific refactoring performed.

#### Metrics table (example)

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| LOC | 172 | 184 | +12 (+7.0%) |
| Characters | 6,310 | 6,580 | +270 (+4.3%) |
| Avg Line Length | 36.7 | 35.8 | -0.9 (-2.4%) |
| Max Line Length | 260 | 232 | -28 (-10.8%) |
| Unique Links | 10 | 10 | 0 |
| Duplicate Links | 1 | 1 | 0 |

#### Verification checklist

- [ ] Diff reviewed — all links correctly transformed
- [ ] Metrics match expected changes for the refactoring type
- [ ] Markdown renders correctly

---

## Skill Memory
**MUST load before starting any operation**: [`references/memory.md`](references/memory.md)

---

## Commits
**MUST follow when committing**: [`references/commit.md`](references/commit.md)

## git-recall
If you are stuck, recall how this refactoring was actually done here before (RÉA or human) instead of guessing: [`references/git-recall.md`](references/git-recall.md)

---

## Who Am I
  Load and use instructions in [`references/whoami.md`](references/whoami.md) file when the user asks any of: 
- *"who are you"*, *"what can you do"*, *"what can you really do"*
- *"tell me about yourself"*, *"what is your experience"*, *"what have you done before"*
---

