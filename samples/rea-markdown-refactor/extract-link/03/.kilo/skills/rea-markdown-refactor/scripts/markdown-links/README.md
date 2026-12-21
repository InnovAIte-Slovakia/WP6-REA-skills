# markdown-links — AST-driven link analyzer

Tool-local link analysis layer for `rea-markdown-refactor`. It finds **all**
markdown link flavors in one tree-sitter pass and resolves reference-style
links against their definitions:

- `inline_link`, `image`, `full_reference_link`, `collapsed_reference_link`,
  `shortcut_link`, URI/email `autolink`
- standalone images (a paragraph made of a single image — `paragraph > inline >
  image`, incl. list items and blockquotes) are reported as `image` in every position
- every occurrence record carries `byteOffset` (UTF-8 byte range) for
  byte-exact editing — column arithmetic drifts on tabs and multibyte text
- `--unresolved` appends dangling reference occurrences (`resolved: false`,
  empty url) that the default stream hides
- `--definitions` reports `link_reference_definition` records (label,
  normalizedLabel, url, title, exact byte range) instead of link occurrences
- links inside fenced/indented code blocks and inline code spans are skipped
- link URLs from reference definitions (including titles) are resolved

This is a **vendored copy** of the analyzer from
`rea-code-metrics/scripts/markdown-metrics/` (upstream version 1.4), adapted to
reuse this skill's existing grammar toolkit. It exists so `rea-markdown-refactor`
does not depend on the install location of another skill. It is deliberately a
copy, not a redesign; see `check-drift.sh` for keeping it in sync.

## Layout

- `markdown-inline-links` — the CLI (JSONL by default, `--json`, `--text`)
- `resolver.mjs` — reference-label normalization + definition resolution
- `render-text.mjs` — human-readable `--text` renderer
- `rules/` — analyzer rules (one per link flavor)
- `rules-resolver/` — definition/reference rules used by `resolver.mjs`
- `sgconfig.yml` — config for `markdown-inline-links` (points at `rules/`)
- `sgconfig.markdowntext.yml` — config for `resolver.mjs` (points at `rules-resolver/`)
- `fixtures/links.md` — link-flavor fixture used by the drift check

## Grammar dependency

No separate grammar copy and no separate build: both configs point at the
skill's existing `../tree-sitter-markdown-tools/libtree-sitter-markdown.so`.
If that toolkit has not been built yet, follow
`../tree-sitter-markdown-tools/README.md` (`npm install` in that folder, then
`bash build.sh`). `ast-grep` must be on `PATH`.

## Usage

```bash
# Human-readable inventory
./scripts/markdown-links/markdown-inline-links --text "doc.md"

# JSONL, one link per line
./scripts/markdown-links/markdown-inline-links "doc.md"

# JSON array
./scripts/markdown-links/markdown-inline-links --json "doc.md"

# Count links
./scripts/markdown-links/markdown-inline-links --json "doc.md" | jq 'length'

# Definition byte ranges only (for deleting unused definitions)
./scripts/markdown-links/markdown-inline-links --definitions --json "doc.md"

# Include dangling reference labels in the stream
./scripts/markdown-links/markdown-inline-links --unresolved "doc.md"
```

Run it from the skill directory (paths above are relative to the skill root).

## Drift check

`check-drift.sh` verifies that the rule files and `render-text.mjs` are
byte-identical to the upstream copy, then runs both analyzers over the same
files and diffs their JSONL output:

```bash
./scripts/markdown-links/check-drift.sh
./scripts/markdown-links/check-drift.sh "doc.md" "other.md"
```

If the upstream skill is not installed next to this one, the check prints a
skip notice and exits successfully. Any real difference is reported as a
non-zero exit.

## Scope

This tool **finds and reports** links. It does not rewrite the document — the
`extract-link`, `inline-link`, and `resolve-link` transformations are still
applied by the agent, with this tool used for inventory and verification.
