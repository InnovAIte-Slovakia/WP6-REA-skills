# Metrics Reference

> **When to read this file**: Load when you need metric definitions or manual collection commands.
> For refactoring-specific metric impact, see the individual refactoring reference files.

Only collect metrics that are **directly affected** by the refactoring being performed.

## Table of Contents

1. [SLOC](#1-sloc)
2. [Character Count](#2-character-count)
3. [Average Line Length](#3-average-line-length)
4. [Max Line Length](#4-max-line-length)
5. [Link Count](#5-link-count)
6. [Unique Link Count](#6-unique-link-count)
7. [Duplicate Link Count](#7-duplicate-link-count)
8. [Relative References Count](#8-relative-references-count)
9. [Absolute References Count](#9-absolute-references-count)
10. [Total Code Blocks](#10-total-code-blocks)
11. [Indented Blocks](#11-indented-blocks)
12. [Unnamed Fenced Blocks](#12-unnamed-fenced-blocks)
13. [Named Fenced Blocks](#13-named-fenced-blocks)
14. [Headings](#14-headings)
15. [Collection Commands](#15-collection-commands)
16. [Broken Relative Links Removed](#16-broken-relative-links-removed)

---

## 1. SLOC

- **Definition**: Total number of lines in the markdown file
- **Classical metric mapping**: SLOC
- **Collection**: `wc -l <file>`
- **Affected by**: `extract-link` (↑), `inline-link` (↓)

---

## 2. Character Count

- **Definition**: Total number of characters in the file
- **Classical metric mapping**: File size
- **Collection**: `wc -c <file>`
- **Affected by**: `extract-link` (↑), `inline-link` (↓)

---

## 3. Average Line Length

- **Definition**: Average number of characters per line in the file
- **Classical metric mapping**: Average statements per function (in code)
- **Collection**: Character count ÷ Line count
- **Affected by**: `extract-link` (↓), `inline-link` (↑)

---

## 4. Max Line Length

- **Definition**: Length of the longest line in the file (in characters)
- **Classical metric mapping**: Maximum function length (in code)
- **Collection**: `awk '{print length}' <file> | sort -n | tail -1`
- **Affected by**: Both refactorings — shorter link syntax in content area, but new definition lines at bottom

---

## 5. Link Count

- **Definition**: Total number of links in the markdown file
- **Classical metric mapping**: Function count (in code)
- **Collection**: AST-based, all link flavors, code blocks excluded:
  `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" | jq 'length'`
- **Affected by**: Neither — link count stays the same, only syntax changes

---

## 6. Unique Link Count

- **Definition**: Number of unique URLs used in links
- **Classical metric mapping**: Unique identifier count
- **Collection**: `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" | jq '[.[].url] | unique | length'`
- **Affected by**: Neither — unique count stays the same

---

## 7. Duplicate Link Count

- **Definition**: Number of URLs that appear more than once
- **Classical metric mapping**: Code duplication metrics
- **Collection**: `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" | jq '[.[].url] | group_by(.) | map(select(length > 1)) | length'`
- **Affected by**: Neither — this metric helps **determine if refactoring is beneficial** (high duplicates → `extract-link` is valuable)

---

## 8. Relative References Count

- **Definition**: Number of references (links, paths) that use relative addressing (e.g., `./path`, `../path`, `path/to/file`)
- **Classical metric mapping**: Coupling to local context / implicit dependency count
- **Collection**: `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" | jq '[.[] | select(.url | test("^[A-Za-z][A-Za-z0-9+.-]*:") | not) | select(.url | startswith("#") | not) | select(.url | startswith("//") | not)] | length'`
- **Affected by**: `resolve-link` (↓, ideally to 0)

---

## 9. Absolute References Count

- **Definition**: Number of references that use absolute addressing (e.g., `https://...`, `http://...`, or absolute filesystem paths)
- **Classical metric mapping**: Explicit dependency count
- **Collection**: `skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" | jq '[.[] | select(.url | test("^[A-Za-z][A-Za-z0-9+.-]*:"))] | length'`
- **Affected by**: `resolve-link` (↑)

---

## 10. Total Code Blocks

- **Definition**: All `fenced_code_block` and `indented_code_block` nodes in the markdown file
- **Classical metric mapping**: Code block count (analogous to function/element count)
- **Collection**: `ast-grep scan --json --rule "${D}/../scripts/rules/find-all-code-blocks.yml" "${SCOPE}" | jq '[.[] | length]'`
- **Affected by**: `code-blocks-annotate` (—, same count; blocks are annotated, not added or removed)

---

## 11. Indented Blocks

- **Definition**: `indented_code_block` nodes — code blocks using leading-whitespace indentation instead of triple-backtick fences
- **Classical metric mapping**: Unstructured code block count (analogous to code without documentation/tests)
- **Collection**: Per-file or aggregate stats (see [Collection Commands](#15-collection-commands))
- **Affected by**: `code-blocks-annotate` (↓ to 0, converted to fenced blocks)

---

## 12. Unnamed Fenced Blocks

- **Definition**: `fenced_code_block` nodes without an `info_string` (no language specified in the opening fence `` ``` ``)
- **Classical metric mapping**: Undocumented code block count (analogous to undocumented functions)
- **Collection**: Per-file or aggregate stats (see [Collection Commands](#15-collection-commands))
- **Affected by**: `code-blocks-annotate` (↓ to 0, language info strings added)

---

## 13. Named Fenced Blocks

- **Definition**: `fenced_code_block` nodes with an `info_string` (language specified in the opening fence)
- **Classical metric mapping**: Documented code block count (analogous to documented functions)
- **Collection**: Per-file or aggregate stats (see [Collection Commands](#15-collection-commands))
- **Affected by**: `code-blocks-annotate` (↑, more blocks become named as they are annotated)

---

## 14. Headings

- **Definition**: Heading structure metrics — heading count, lines under each heading (section size), average/median section sizes, heading density, and max heading depth
- **Classical metric mapping**: Function count (headings) + section size distribution (lines per function)
- **Collection**: Use the pre-made script:
  - `skills/rea-code-metrics/scripts/markdown-metrics/markdown-headings <file-or-dir>`
  - `--aggregate` for combined stats, `--no-detail` for summary-only per file
- **Sub-metrics**: `heading_size`, `headings_per_file`, `headings_per_100_lines`, `max_depth`, `percentiles`
- **Affected by**: `extract-document` (↓ heading count if section extracted), `inline-document` (↑ heading count if document inlined)

---

## 15. Collection Commands

**Per-file stats:**

`````bash
# $D is workspace RELATIVE path to the skill's references/ directory
# $SCOPE is user-provided scope (file, directory, etc.)
# NOTE: Fix per-file jq bug from rule file — added missing ')' after 'length'
ast-grep scan --json \
    --rule "${D}/../scripts/rules/find-all-code-blocks.yml" "${SCOPE}" | \
jq -c '[.[] | {file, text}] | group_by(.file) | .[] | {file: .[0].file, stats: {indented: ([.[] | select(.text | test("^\\s"))] | length), _fenced: ([.[] | select(.text | test("^\\S"))] | length), fenced: (reduce ([.[] | select(.text | test("^\\S")) | .text | split("\n")[0] | sub("^```"; "") | gsub("^\\s+|\\s*$"; "") | if . == "" then "_unnamed" else . end])[] as $l ({}; .[$l] += 1))}}'
`````

**Aggregate stats (single line):**

`````bash
ast-grep scan --json \
    --rule "${D}/../scripts/rules/find-all-code-blocks.yml" "${SCOPE}" | \
jq -c '{stats: {indented: ([.[] | select(.text | test("^\\s"))] | length), _fenced: ([.[] | select(.text | test("^\\S"))] | length), fenced: (reduce ([.[] | select(.text | test("^\\S")) | .text | split("\n")[0] | sub("^```"; "") | gsub("^\\s+|\\s*$"; "") | if . == "" then "_unnamed" else . end])[] as $l ({}; .[$l] += 1))}}'
`````

---

## 16. Broken Relative Links Removed

- **Definition**: number of constructs (links, images and reference definitions)
  the `remove-broken-links` operation deletes from the document — definitions
  count only when this run orphaned them (their usages were removed) or their
  own relative target is broken; a pre-existing orphan with a healthy or
  external target is not ours to delete
- **Classical metric mapping**: dead code removed / deletions
- **Collection**: dry run before the operation —
  `skills/rea-markdown-refactor/scripts/remove-broken-links --dry-run --json "<file.md>" | jq '.[0].removals | length'`
- **Affected by**: `remove-broken-links` (reported before the operation, 0 after it —
  a second dry run confirming 0 doubles as the idempotence check)

---

## Metrics Script

Use the pre-made script when available — it collects all key metrics in one command:

```bash
# Collect before metrics
skills/rea-markdown-refactor/scripts/refactor-links-metrics.sh "<file.md>"

# After refactoring, collect again and compare
skills/rea-markdown-refactor/scripts/refactor-links-metrics.sh "<file.md>"
```

Only perform manual collection (using the commands above) when the script is not available.

> **One source of truth for links.** The script delegates link counting to this skill's
> own analyzer `scripts/markdown-links/markdown-inline-links` (tree-sitter) and derives
> Total / Unique / Duplicate Link Count with the `jq` formulas from sections 5–7 above,
> so its numbers always match manual collection: shortcut/full/collapsed reference links
> are resolved and counted, while links inside fenced and indented code blocks are
> **excluded**. Characters and line lengths count UTF-8 **bytes**, not characters — on
> non-ASCII text they exceed the character count (awk is pinned to `LC_ALL=C`, so every
> awk implementation reports the same numbers). Base metrics are computed locally and are
> printed even when the analyzer or `jq` is unavailable — in that case the script reports
> the reason on stderr and exits non-zero. Relative/Absolute References (sections 8–9)
> are not part of the script — collect them manually when needed. The analyzer needs the
> grammar toolkit from [`SKILL.md`](../SKILL.md) → *Tool Setup*.

---

## Expected Changes by Refactoring

| Refactoring | SLOC | Characters | Avg Line Length | Max Line Length | Heading Count |
|-------------|-------|------------|-----------------|-----------------|---------------|
| `extract-link` | ↑ | ↑ | ↓ | ↓ | — |
| `inline-link` | ↓ | ↓ | ↑ | ↑ | — |
| `resolve-link` | — | ↑ | ↑ | ↑ | — |
| `extract-document` | ↓ | ↓ | — | — | ↓ (if section with heading extracted) |
| `inline-document` | ↑ | ↑ | — | — | ↑ (if inlined content has headings) |
| `remove-broken-links` | ↓ | ↓ | — | — | — |

