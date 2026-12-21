# extract-link — Full Reference

> **When to read this file**: Load when the user requests `extract-link` refactoring.
> For metrics definitions, see [`metrics.md`](./metrics.md).

## What it does

Converts inline markdown links from `[]()` syntax to reference `[][]` syntax.

**Traditional code refactoring mapping**: [Extract Variable](https://refactoring.com/catalog/extractVariable.html)

- Inline URLs are "magic literals" — hardcoded string values embedded at point of use
- This refactoring extracts them into named references (like extracting to named variables)
- Centralizes URL management: change a URL in one place, all references update

---

## Before / After

**Before** (inline syntax):
```markdown
[kilo-vscode-7.2.3-win32-x64.vsix](../../resources/kilo-vscode-7.2.3-win32-x64.vsix)
```

**After** (reference syntax):
```markdown
[kilo-vscode-7.2.3-win32-x64.vsix][vsix-win-x64]

<!-- At bottom of file -->
[vsix-win-x64]: ../../resources/kilo-vscode-7.2.3-win32-x64.vsix
```

---

## Procedure (AST-driven)

Inventory links with the tree-sitter analyzer — **never** with grep. The analyzer
finds inline links, images, full/collapsed/shortcut references, and autolinks,
resolves reference definitions, and skips links inside code blocks and inline
code:

```bash
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --text "<file.md>"
```

1. **Inventory** — run the command above. Only nodes reported as `inline_link`
   are candidates for conversion.
2. **Decide** — compare unique vs duplicate URLs (see
   [metrics.md](./metrics.md) sections 5–7). High duplicates or long URLs make
   the refactoring worthwhile.
3. **Transform** — for each `inline_link`. Hard rules (MUST):
   - keep the link text unchanged, replace `(url)` with `[label]`;
   - **reuse an existing label**: if the URL already has a definition, the new
     reference MUST use that exact label and MUST NOT create a second
     definition for the same URL — a different link text is never a reason
     for a new label. Example:
     ```markdown
     [HR Portal][onboarding]                <!-- existing link + definition -->
     [Project Overview][onboarding]         <!-- same URL → reuse the label -->
     ```
   - **never rename, percent-encode, or "fix" a URL**: copy the URL byte-exact
     into the definition. Angle brackets stay angle brackets, `%20` stays
     `%20`, paths are not rewritten;
   - otherwise create a stable, descriptive label from the link text or URL
     basename; if the label is taken by a different URL, add a numeric suffix;
   - preserve an inline title (`"title"`, `'title'`, or `(title)`) in the new
     definition;
   - add new definitions to the existing definition block, or at the bottom of
     the file when there is none.
4. **Preserve every link occurrence** — one converted reference per original
   `inline_link`. A URL may appear as several references (e.g. an inline link
   and a shortcut) — they MUST all survive the transformation; never merge,
   drop or deduplicate occurrences.
5. **Do not touch**:
   - links inside fenced or indented code blocks, and inline code spans (the
     analyzer never reports them — if grep "found" them, that was a false
     positive). This includes never creating a definition for a link seen only
     inside code;
   - images (`![...]`), autolinks (`<https://...>`), and existing reference
     links — they are already in the target or a non-convertible form. Not
     even to a reference form (an inline image stays an inline image);
   - definition labels you did not create.
6. **Verify** — see below.

---

## Verification

Link count and URL multiset must stay the same (only the syntax changes):

```bash
# Before
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" \
    | jq -r '.[].url' | sort > /tmp/links-before.txt

# ... perform the transformation ...

# After
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" \
    | jq -r '.[].url' | sort > /tmp/links-after.txt

diff -u /tmp/links-before.txt /tmp/links-after.txt
```

A broken reference is silently dropped by the analyzer, so a missing URL in the
`after` list also means a missing or misspelled definition.

> **`refactor-links-metrics.sh` gives aggregate counts only.** It delegates link
> counting to `markdown-inline-links`, so its Total/Unique/Duplicate numbers match the
> analyzer and exclude links inside code blocks. For the per-link inventory (kind, line,
> URL) used above, call `markdown-inline-links --json` directly.

---

## Edge case: URLs with spaces — angle brackets required

When the original inline URL contains spaces (literal or URL-encoded `%20`),
the reference definition URL **must** be wrapped in angle brackets `<>` for correct
markdown rendering. Without brackets, markdown parsers may fail to parse the URL
correctly, causing the reference link to render as raw text.

```markdown
[From Human to Machine Refactoring-2601.13139v1.pdf][midolo-pdf]

<!-- At bottom of file — angle brackets required for URLs with spaces -->
[midolo-pdf]: <./From%20Human%20to%20Machine%20Refactoring-2601.13139v1.pdf>
```

---

## When is this beneficial?

- **High duplicate URLs**: DRY benefit is significant — one URL change updates all references
- **Long URLs**: Improves readability of prose by removing long inline URLs from the text flow
- **Low/no duplicate URLs**: Benefit is mainly readability; file size increases with no DRY gain

Use the analyzer to check duplicate count before deciding (see
[metrics.md](./metrics.md) section 7).

---

## Expected metric changes

| Metric | Expected Change |
|--------|-----------------|
| LOC | ↑ Increases (adds reference definition lines) |
| Character Count | ↑ Increases (adds reference definitions) |
| Average Line Length | ↓ Decreases (more lines, shorter average) |
| Max Line Length | ↓ Decreases (shorter link syntax in content) |
| Link Count | — Unchanged (syntax changes, not count) |
| Unique Link Count | — Unchanged |
| Duplicate Link Count | — Unchanged |
