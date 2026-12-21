# inline-document — Full Reference

<!-- Generated/modified by AI RooCode 3.54.0, used model google/claude-sonnet-4-6 -->

> **When to read this file**: Load when the user requests `inline-document` refactoring — including one markdown file's content into another.
> For metrics definitions, see [`metrics.md`](./metrics.md).

## What it does

Inlines (includes) the content of one markdown file into another, replacing a placeholder comment or reference with the full content.

**Traditional code refactoring mapping**: Similar to *Inline Method* in concept — reverses the extraction operation, bringing content directly into the target file. (Note: This is a documentation concept, not a Fowler catalog refactoring.)

- Replaces placeholder comments like `<!-- include path/to/file.md -->` with actual content
- Adjusts heading levels to maintain document hierarchy
- Fixes relative links to work correctly from the new location

---

## Before / After

**Before** (target file with placeholder):
```markdown
## D6.4 Tools for software system maintenance

<!-- rea-markdown-inline-document: D6.4A/REA/00-introduction.md -->

### Tools for AI-based deployed system monitoring.
```

**After** (content inlined, headings shifted, with markers):
```markdown
## D6.4 Tools for software system maintenance

<!-- rea-markdown-inline-document: D6.4A/REA/00-introduction.md -->
### D6.4a: RÉA — AI-assisted Maintenance of Large Software Systems

#### Software Maintenance

In our software practice, we have observed...

[content from D6.4A/REA/00-introduction.md with H1→H3, H2→H4, etc.]
<!-- rea-markdown-inline-document-end -->

### Tools for AI-based deployed system monitoring.
```

---

## Parameters

The user must specify:

| Parameter | Description | Example |
|-----------|-------------|---------|
| `source` | Path to the file to inline | `D6.4A/REA/00-introduction.md` |
| `target` | Target file and location | `D6/ecosystem/report.md` at lines 100-110 |
| `heading-shift` | How many levels to shift headings | `2` (H1→H3, H2→H4) |
| `link-fix` | How to fix relative links | See Link Fixing section |

---

## Heading Shift

When inlining content into a file with existing headings, shift the source headings to maintain proper hierarchy.

**Shift levels:**
- `0` — no shift, keep original headings
- `1` — H1→H2, H2→H3, H3→H4, H4→H5
- `2` — H1→H3, H2→H4, H3→H5, H4→H6
- `3` — H1→H4, H2→H5, H3→H6, H4→H7

**Implementation:**
```python
def shift_heading(level, shift):
    """Shift heading level by shift amount."""
    new_level = level + shift
    if new_level > 6:
        return 6  # Markdown supports H1-H6
    return new_level
```

---

## Link Fixing

Relative links in the source file must be adjusted to work from the target file's location.

### Path Analysis

| Source Location | Target Location | Adjustment |
|-----------------|-----------------|------------|
| `D6.4A/REA/a.md` | `D6/ecosystem/report.md` | `../doc/` → `../../D6.4A/doc/` |
| `a.md` | `D6/ecosystem/report.md` | `../` → `../../` |

### Link Categories

1. **Relative file links** — `../doc/file.md`, `./section.md`
   - Must be adjusted based on relative path difference
2. **Anchor links** — `#section`, `## heading`
   - Keep as-is (work within the same document)
3. **External links** — `https://...`
   - Keep as-is (absolute URLs)
4. **Wiki-style links** — `[[page]]`
   - Keep as-is (different system)

### Link Fix Algorithm

```python
def fix_relative_link(source_link, source_path, target_path):
    """Fix relative links when inlining content."""
    
    # Skip non-relative links
    if source_link.startswith('#') or source_link.startswith('http'):
        return source_link
    
    # Calculate path depth difference
    source_depth = source_path.count('/')
    target_depth = target_path.count('/')
    depth_diff = target_depth - source_depth
    
    # Adjust relative path
    prefix = '../' * depth_diff if depth_diff > 0 else ''
    adjusted_link = prefix + source_link
    
    return adjusted_link
```

---

## Edge Cases

### Circular includes

If file A includes file B which includes file A, detect and prevent infinite loops.

```python
def detect_cycle(source, target, visited=None):
    """Detect circular include cycles."""
    if visited is None:
        visited = set()
    if target in visited:
        raise ValueError(f"Circular include detected: {source} → {target}")
    return visited | {source}
```

### Placeholder formats

The standard placeholder format uses RÉA markers:

```markdown
<!-- rea-markdown-inline-document: path/to/file.md -->
<!-- rea-markdown-inline-document-end -->
```

The opening marker includes the source file path. The closing marker marks the end of inlined content.

**Legacy formats** (still supported for backward compatibility):

```markdown
<!-- include: path/to/file.md -->
<!-- INLINE path/to/file.md -->
{{include(path/to/file.md)}}
```

When re-inlining, the skill should:
1. Find the `<!-- rea-markdown-inline-document: ... -->` marker
2. Read the source file path from the marker
3. Replace content between the markers (not the markers themselves)
4. Preserve the markers around the new content

### Empty files

If the source file is empty or doesn't exist, log a warning and keep the placeholder.

### Already inlined content

Check if content is already inlined (compare content hash) to avoid duplicate inlining.

---

## When is this beneficial?

- **Modular documents** — content referenced in multiple places
- **Large files** — breaking into smaller, maintainable chunks
- **Shared content** — same content used in multiple deliverables
- **Version control** — easier to track changes in smaller files

**When NOT to use:**
- One-time documents that won't be reused
- Very small files (overhead not worth it)
- When you need the include to always reflect latest (use actual includes instead)

---

## Expected metric changes

| Metric | Expected Change |
|--------|-----------------|
| LOC | ↑ Increases (content added) |
| Character Count | ↑ Increases (content added) |
| Average Line Length | — Depends on source content |
| Max Line Length | — Depends on source content |
| Heading Count | — Unchanged (shifted, not added) |
| Link Count | — May change if links are fixed |

---

## Workflow

1. **Read source file** — load the content to be inlined
2. **Analyze placeholders** — find the target location in destination file
3. **Shift headings** — adjust heading levels as specified
4. **Fix links** — update relative links for new location
5. **Replace placeholder** — swap comment with actual content
6. **Verify** — check that links work and headings are correct

---

## Example: Full transformation

**Source** (`D6.4A/REA/intro.md`):
```markdown
# Main Title

See [this document](../doc/refactoring.md) for details.

## Section One

Content here.
```

**Target** (`D6/ecosystem/report.md`):
```markdown
## D6.4 Tools

<!-- include D6.4A/REA/intro.md, shift 2, fix links -->

### Next Section
```

**Result**:
```markdown
## D6.4 Tools

### Main Title

See [this document](../../D6.4A/doc/refactoring.md) for details.

#### Section One

Content here.

### Next Section
```

---

## Reporting

After completing the inline-document refactoring, report:

```markdown
| Metric | Before | After | Change |
|--------|--------|-------|--------|
| LOC | 100 | 250 | +150 (+150%) |
| Characters | 3,500 | 12,000 | +8,500 (+243%) |
| Headings Shifted | — | 5 | +5 |
| Links Fixed | — | 3 | +3 |
```

**Verification checklist:**
- [ ] All headings correctly shifted
- [ ] All relative links fixed and valid
- [ ] Content renders correctly
- [ ] No duplicate content after inlining