# remove-broken-links — Full Reference

<!-- Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash -->

> **When to read this file**: Load when the user requests the `remove-broken-links`
> transformation. For metrics definitions, see [`metrics.md`](./metrics.md).

## What it does

Removes every markdown link whose destination is **relative and does not exist on
disk**, keeping the visible text by default (`unwrap`), or dropping the whole
construct with `--drop-text`. Reference definitions that become unused are removed;
definitions still used by a surviving link are kept. The operation is idempotent and
never touches absolute/external links, pure anchors, or code blocks.

**Traditional code refactoring mapping**: Delete Dead Code / Remove Unused Element —
dead relative links are pruned from the document instead of being repaired.

---

## Why use it

- **Good for Publishing** — docs copied out of the repo (portal, wiki, PDF, hand-off package)
  carry relative links that 404 silently; removing them is better than shipping dead links
- **Performs Cleanup** — dangling definitions left behind by edits are dropped with the links
  that used them  
- **Comparison with similar operations** — 
  - `remove-broken-links` is the only operation,
  that removes hyperlink that is invalid, 
  - `resolve-link` will convert correct and incorrect links to absolute urls (scheme protocol)
  - `rea-audit`'s *markdown out-of-repo links* audit only reports it;
  - `remove-broken-links` is the only one that deletes it
---

## Detection contract

A link is broken iff **all** hold:

1. it is reported by `scripts/markdown-links/markdown-inline-links --json --unresolved`
   (AST only, never regex — code blocks are excluded by the analyzer);
2. the URL has no URI scheme (`^[A-Za-z][A-Za-z0-9+.-]*:`) and is not
   protocol-relative (`//`);
3. it is not a pure in-page anchor (`#...`);
4. the destination, after stripping `?query` and `#fragment`, percent-decoding, and
   resolving against the **document's directory**, does not exist on disk.

Absolute filesystem paths are out of scope (relative only). An existing directory
counts as not broken. Symlinks are followed. Existence is case-sensitive. Occurrence
ranges come from `byteOffset` (UTF-8 bytes) — never from column arithmetic.

---

## Removal semantics

- Default: **unwrap** — drop the link syntax, keep the visible text:
  `[guide](docs/guide.md)` → `guide`
- Broken **images** are removed whole (alt text is not visible in rendered output),
  including a paragraph-leading image followed by text — the grammar reports it as
  `image` with the leading `!` inside the range
  (`gratex/tree-sitter-markdown-text@v1.3.0`), so no stray `!` survives
- `--drop-text` removes the whole construct including the label
- A construct removed with an empty replacement that **fills its line** (modulo
  indentation and a list/quote marker: `- `, `> `, `1. `) takes the whole line —
  prefix and line ending (`\n` or CRLF `\r\n`) included: no `- ` husk, no line
  merge, no empty husk line behind. Otherwise surrounding punctuation and
  whitespace are preserved and paragraphs are not reflowed
- Reference definitions — removed only when we own the mess:
  - the definition had usages and **this run removed them all** (orphaned by
    the run), or
  - the definition's own **relative** target is broken
  - **kept**: definitions still used by a surviving link (including usages that
    are skipped — external/anchor/absolute targets survive!), and
    pre-existing orphans whose own target is healthy or non-relative
    (external/anchor) — cleaning those up belongs to `rea-audit`, not to this operation
- CRLF files behave identically: line constructs vanish with their `\r\n`,
  unwraps keep `\r\n` untouched
- Idempotent: a second run removes nothing

---

## Skipped (reported, never removed)

| Case | URL example | reason |
|------|-------------|--------|
| external / scheme | `https://…`, `mailto:…`, `file:///…` | `external-scheme` |
| protocol-relative | `//host/x` | `protocol-relative` |
| pure anchor | `#section` | `anchor` |
| absolute path | `/etc/hosts` | `absolute-path` |
| dangling reference label | `[t][undefined]` | `unresolved` |
| undecodable percent escapes | `./x%zz.md` | `undecodable` |

Links inside code blocks and inline code never reach the report — the analyzer
excludes them.

---

## CLI

```bash
# Preview what would change (writes nothing)
skills/rea-markdown-refactor/scripts/remove-broken-links --dry-run "doc.md"

# Apply in place
skills/rea-markdown-refactor/scripts/remove-broken-links "doc.md"

# Structured report: per-file removals + skips
skills/rea-markdown-refactor/scripts/remove-broken-links --dry-run --json "doc.md"

# Drop the label too, not only the destination syntax
skills/rea-markdown-refactor/scripts/remove-broken-links --drop-text "doc.md"
```

Exit codes: `0` — success (even when nothing was removed); `1` — at least one input
file could not be read (message on stderr, other files still processed).

`--json` report shape (array, one object per input file):

```json
[
  {
    "file": "doc.md",
    "removals": [
      {"line": 3, "col": 1, "kind": "link_reference_definition",
       "raw": "[l]: missing.md", "replacement": "",
       "byteOffset": {"start": 41, "end": 60}}
    ],
    "skipped": [
      {"line": 9, "col": 14, "kind": "inline_link", "raw": "[a](#s)",
       "url": "#s", "reason": "anchor"}
    ]
  }
]
```

---

## Before / After

**Before**:

```markdown
See [the guide](docs/guide.md) and ![logo](missing.png) below.

[dead][nope] stays untouched.

[guide]: ./gone.md
[used]: exists.md

Use [this][used] instead.
```

**After** (default unwrap; `docs/guide.md` and `missing.png` missing, `[dead][nope]`
unresolved, `exists.md` present):

```markdown
See the guide and  below.

[dead][nope] stays untouched.

[used]: exists.md

Use [this][used] instead.
```

`[guide]: ./gone.md` became unused (its only usage was removed) and was deleted;
`[used]: exists.md` survived because a link still uses it.

---

## Inventory and verification

```bash
# 1. dry run == apply set, second run is a no-op
skills/rea-markdown-refactor/scripts/remove-broken-links --dry-run --json "doc.md"
skills/rea-markdown-refactor/scripts/remove-broken-links "doc.md"
skills/rea-markdown-refactor/scripts/remove-broken-links --dry-run --json "doc.md"   # removals: []

# 2. no broken relative link survives (prints nothing)
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "doc.md" \
  | jq -r '.[] | select(.resolved != false)
    | select(.url | test("^[A-Za-z][A-Za-z0-9+.-]*:") | not)
    | select(.url | startswith("#") | not)
    | select(.url | startswith("//") | not)
    | "\(.line): \(.url)"'
```

The `select(.resolved != false)` predicate matters: the analyzer reports unresolved
labels, but this operation deliberately leaves them in the document.

Acceptance habits: absolute-link URL multiset and fenced code blocks must be
byte-identical before/after; edits are spliced by `byteOffset`, verified on a
tab/multibyte fixture.

---

## Out of scope

- HTTP liveness of external URLs
- fixing or redirecting targets (separate repair operation, not implemented yet)
- heading-anchor validation (a broken fragment on an existing file stays)
- HTML `<a href>` / `<img src>`
- bare/GFM literal autolinks
- multi-line link syntax, links inside HTML comments and tables
- directory traversal (the agent loops over files; the per-file contract is what gets tested)