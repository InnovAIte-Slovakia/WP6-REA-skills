---
description: drop-byline — byline → node:readline swap samples
---

# drop-byline samples — repl package

A collection of real-world examples and AI and human refactorings of the
**drop-byline** codemod (byline → `node:readline`). The package contains only
the **before/after dataset** — no tests, intentionally (so far).

16 real-world before/after pairs collected via git-recall. Each `before/`
file contains byline code, each `after/` file contains readline code. Flat
files, no nested directories.

## Naming

Files are named `sample01`…`sample16`, paired 1:1 by name across `before/`
and `after/` — the same sample number is the same file on both sides, no
lookup table needed. Original extensions are kept as-is: `.js` files stay
`.js` (`sample05.js`, `sample16.js`), everything else stays extensionless.

## Buckets

The dataset keeps its three buckets, identified **A / B / C** in the flat list
below:

- **A — Standard swap (12).** byline default (`keepEmptyLines` commented out →
  empty lines dropped). Each handler gains `if (line.length === 0) return;`,
  `crlfDelay: Infinity` added, `.on("end")` → `.on("close")`.
- **B — keepEmptyLines variant (2).** byline was called with
  `keepEmptyLines:true`; readline delivers empty lines the same way — **no**
  empty-line guard added.
- **C — Composite swap (2).** Both swapped together in a single change,
  alongside test files.

5 of 16 pairs contain incidental non-codemod deltas (version bumps, one
stale-TODO removal) — flag those diffs as impure.

## Flat list

| Sample | Bucket |
|--------|--------|
| `sample01`  | A |
| `sample02`  | C |
| `sample03`  | C |
| `sample04`  | A |
| `sample05.js` | A |
| `sample06`  | B |
| `sample07`  | B |
| `sample08`  | A |
| `sample09`  | A |
| `sample10`  | A |
| `sample11`  | A |
| `sample12`  | A |
| `sample13`  | A |
| `sample14`  | A |
| `sample15`  | A |
| `sample16.js` | A |

## How they were found

1. `git log -i -E --grep='\[[^]]*drop-byline\]'` — found 16 commits
2. Inspected each commit's diff — filtered to 16 pure swaps (10 single-file, 2 composite with test bundles)
3. Excluded sort-dot (already had readline from prior swap)
4. Verified: all before files contain byline code, all after files contain readline code

<!-- Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash -->

*Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash*