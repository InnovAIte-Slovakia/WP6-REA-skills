# inline-link — Full Reference

> **When to read this file**: Load when the user requests `inline-link` refactoring.
> For metrics definitions, see [`metrics.md`](./metrics.md).

## What it does

Converts reference markdown links from `[][]` syntax back to inline `[]()` syntax.

**Traditional code refactoring mapping**: [Inline Variable](https://refactoring.com/catalog/inlineVariable.html)

- Reverses the `extract-link` refactoring
- Replaces named references with inline values at point of use
- Useful when references are used only once and the indirection adds no value

---

## Before / After

**Before** (reference syntax):
```markdown
[kilo-vscode-7.2.3-win32-x64.vsix][vsix-win-x64]

<!-- At bottom of file -->
[vsix-win-x64]: ../../resources/kilo-vscode-7.2.3-win32-x64.vsix
```

**After** (inline syntax):
```markdown
[kilo-vscode-7.2.3-win32-x64.vsix](../../resources/kilo-vscode-7.2.3-win32-x64.vsix)
```

---

## When is this beneficial?

- **No duplicate URLs**: No DRY benefit from references; inline is simpler and more self-contained
- **Short URLs**: Inline syntax is readable without disrupting the prose flow
- **Portability**: Inline links are more portable when copying snippets out of context — the URL travels with the link text

Inventory links with the AST analyzer — **never** with grep. It resolves
reference definitions, skips links inside code blocks, and covers shortcut
references that regex counting misses:

```bash
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --text "<file.md>"
```

Only nodes reported as `full_reference_link`, `collapsed_reference_link`, or
`shortcut_link` are candidates for inlining. Count each label's usages from the
inventory before transforming: a definition serving exactly one link is the
primary candidate — the indirection buys nothing; a definition still shared by
other links stays untouched. The definition's URL travels **byte-exact** to the
point of use — never rename, percent-encode, or "fix" it. Also do not touch
images (`![...]`), autolinks, or links inside code blocks. Remove a definition
only when this conversion orphans it.

Verify that the URL multiset is unchanged after the transformation:

```bash
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" \
    | jq -r '.[].url' | sort
```

> **`refactor-links-metrics.sh` gives aggregate counts only.** It delegates link
> counting to `markdown-inline-links`, so its Total/Unique/Duplicate numbers match the
> analyzer and exclude links inside code blocks. For the per-link inventory (kind, line,
> URL) used above, call `markdown-inline-links --json` directly.

---

## Expected metric changes

| Metric | Expected Change |
|--------|-----------------|
| LOC | ↓ Decreases (removes reference definition lines) |
| Character Count | ↓ Decreases (removes reference definitions) |
| Average Line Length | ↑ Increases (fewer lines, longer average) |
| Max Line Length | ↑ Increases (longer inline URLs in content) |
| Link Count | — Unchanged (syntax changes, not count) |
| Unique Link Count | — Unchanged |
| Duplicate Link Count | — Unchanged |
