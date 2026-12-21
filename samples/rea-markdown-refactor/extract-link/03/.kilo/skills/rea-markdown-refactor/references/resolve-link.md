# resolve-link — Full Reference

<!-- Generated/modified by AI RooCode 3.54.0, used model google/claude-sonnet-4-6 -->

> **When to read this file**: Load when the user requests `resolve-link` transformation.
> For metrics definitions, see [`metrics.md`](./metrics.md).

## What it does

Converts relative markdown links (both inline `[]()` and reference `[][]` definitions) to absolute URLs by resolving them against a user-supplied base URL, or auto-detected Git/GitLab repository URL.

**Traditional code refactoring mapping**: None — this is a structural/portability transformation, not a code-quality refactoring.

---

## Why use it

Addresses document portability concerns:

- **Portability** — Document moved or copied to another location breaks relative links
- **Sharing** — Sending a document outside the repository renders relative paths useless
- **Publishing** — Migrating from local storage to web hosting requires absolute URLs
- **Context Independence** — Reader can click links without knowing the document's physical location

---

## Base URL resolution (priority order)

1. **User-supplied base URL** (e.g., `https://github.com/org/repo/blob/main/path`)
2. **Auto-detected** from `git remote get-url origin` (converted to web URL format)
3. **Already-absolute URLs** (`https://`, `http://`) — no change needed

---

## Before / After

**Before** (relative paths):
```markdown
[Documentation][docs]
[Review File][review]

[docs]: ./docs/guide.md
[review]: ../reviews/iter01.md
```

**After** (absolute URLs, base: `https://github.com/org/repo/blob/main/project`):
```markdown
[Documentation][docs]
[Review File][review]

[docs]: <https://github.com/org/repo/blob/main/project/docs/guide.md>
[review]: <https://github.com/org/repo/blob/main/project/reviews/iter01.md>
```

> **Note:** Angle brackets `<>` are required in reference definitions when the resulting URL contains special characters (e.g., `?`, `&`, spaces).

---

## Inventory and verification

List every link whose URL is not already absolute (relative paths and
in-page anchors excluded from the candidates):

```bash
skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json "<file.md>" \
    | jq -r '.[] | select(.url | test("^[A-Za-z][A-Za-z0-9+.-]*:") | not) | select(.url | startswith("#") | not) | select(.url | startswith("//") | not) | "\(.line): \(.url)"'
```

The analyzer reports inline links, images, all reference-link flavors, and
autolinks, and skips links inside code blocks — so the list is complete without
grep. After resolving, the same command should print nothing. Resolved reference
definitions must use angle brackets when the URL contains spaces or other
characters that break bare destinations.

---

## Expected metric changes

Collect metrics for `resolve-link` **only when explicitly requested**.

| Metric | Expected Change |
|--------|-----------------|
| LOC | — Unchanged (same number of lines) |
| Character Count | ↑ Increases (absolute URLs are longer than relative paths) |
| Average Line Length | ↑ Increases (more characters, same lines) |
| Max Line Length | ↑ Increases (longer URL strings) |
| Relative References Count | ↓ Decreases (to 0, if all resolved) |
| Absolute References Count | ↑ Increases |

---

*Generated/modified by AI RooCode 3.54.0, used model google/claude-sonnet-4-6*
