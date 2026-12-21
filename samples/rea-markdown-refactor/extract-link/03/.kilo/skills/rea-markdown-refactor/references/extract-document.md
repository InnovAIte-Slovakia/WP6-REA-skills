# extract-document — Full Reference

<!-- Generated/modified by AI RooCode 3.54.0, used model google/claude-sonnet-4-6 -->

> **When to read this file**: Load when the user requests `extract-document` refactoring — extracting a section from one markdown file into a separate file.
> For metrics definitions, see [`metrics.md`](./metrics.md).

## What it does

Extracts a section from a markdown file into a separate file, replacing the original section with a reference link.

**Traditional code refactoring mapping**: Similar to *Extract Method* — pulls out a coherent chunk into its own abstraction. (Note: This is a documentation concept, not a Fowler catalog refactoring.)

- Identifies a section to extract (by heading, comment markers, or line range)
- Creates a new file with the extracted content
- Adjusts heading levels to maintain hierarchy in both files
- Replaces original content with a reference comment or link

---

## Before / After

**Before** (single file with embedded section):
```markdown
## D6.4 Tools for software system maintenance

### D6.4a: RÉA — AI-assisted Maintenance of Large Software Systems

#### Software Maintenance

In our software practice, we have observed that the literature...

[more content...]

### Tools for AI-based deployed system monitoring.
```

**After** (content extracted to separate file):
```markdown
## D6.4 Tools for software system maintenance

<!-- START D6.4a Tools for software system maintenance - RÉA Toolbox
AI: see D6.4A/REA/00-introduction.md -->
<!-- END D6.4a -->

### Tools for AI-based deployed system monitoring.
```

**New file** (`D6.4A/REA/00-introduction.md`):
```markdown
# D6.4a: RÉA — AI-assisted Maintenance of Large Software Systems

## Software Maintenance

In our software practice, we have observed that the literature...

[extracted content...]
```

---

## Parameters

The user must specify:

| Parameter | Description | Example |
|-----------|-------------|---------|
| `source-section` | What to extract (heading, lines, comment markers) | `## D6.4a` section |
| `output-file` | Path for the new file | `D6.4A/REA/00-introduction.md` |
| `heading-shift` | How to adjust headings in extracted content | `-2` (H3→H1, H4→H2) |
| `link-fix` | How to fix relative links | See Link Fixing section |

---

## Extraction Methods

### By Heading

Extract everything from one heading to the next heading at the same or higher level.

```markdown
## Source Heading

Content to extract.

### Subsection

More content.

## Next Section

This stays in the original.
```

### By Comment Markers

Use explicit markers to define extraction boundaries:

```markdown
## Section Title

<!-- START extraction-block
AI: extract this section to new file -->

Content to extract.

<!-- END extraction-block -->

## Next Section
```

### By Line Range

Specify exact line numbers:

```markdown
Extract lines 100-250 to new file.
```

---

## Heading Shift

When extracting content, you may need to shift headings to maintain proper hierarchy in the new file.

**Shift levels:**
- `0` — no shift, keep original headings
- `-1` — H1→H0 (become plain text), H2→H1, H3→H2
- `-2` — H3→H1, H4→H2, H5→H3
- `-3` — H4→H1, H5→H2, H6→H3

**Implementation:**
```python
def shift_heading(level, shift):
    """Shift heading level (can be negative)."""
    new_level = level + shift
    if new_level < 1:
        return None  # Below H1 - convert to plain text or skip
    if new_level > 6:
        return 6
    return new_level
```

---

## Link Fixing

When extracting content to a new location, relative links may need adjustment.

### Path Analysis

| Original Location | New Location | Adjustment |
|------------------|--------------|------------|
| `D6/ecosystem/report.md` | `D6.4A/REA/intro.md` | `../../D6.4A/doc/` → `../doc/` |
| `D6/report.md` | `D6.4A/doc.md` | `../` → `../../` |

### Link Categories

1. **Relative file links** — `../doc/file.md`, `./section.md`
   - Adjust based on new relative path
2. **Anchor links** — `#section`
   - Keep as-is (will work in new file)
3. **External links** — `https://...`
   - Keep as-is
4. **Cross-references** — links to other extracted sections
   - May need updating if those sections also moved

### Link Fix Algorithm

```python
def fix_relative_link(link, original_path, new_path):
    """Fix relative links when extracting content to new location."""
    
    # Skip non-relative links
    if link.startswith('#') or link.startswith('http'):
        return link
    
    # Calculate path depth difference
    original_depth = original_path.count('/')
    new_depth = new_path.count('/')
    depth_diff = original_depth - new_depth
    
    # Adjust relative path
    if depth_diff > 0:
        # Going deeper: remove ../ prefixes
        link = link.replace('../' * depth_diff, '', 1)
    elif depth_diff < 0:
        # Going shallower: add ../ prefixes
        prefix = '../' * (-depth_diff)
        link = prefix + link
    
    return link
```

---

## Edge Cases

### Nested extractions

If extracting a section that itself contains references to other extracted sections, handle recursively.

### Partial headings

If extraction starts mid-section, ensure the first heading is promoted to maintain structure.

### Empty extraction

If the extraction region is empty, warn the user and don't create the file.

### File already exists

If the output file already exists:
- Create backup: `file.md.bak`
- Or ask user: overwrite / rename / cancel

### Links to content being extracted

If other parts of the document link to the section being extracted, update those links to point to the new file.

---

## When is this beneficial?

- **Large documents** — breaking into smaller, focused files
- **Reusable sections** — content used in multiple deliverables
- **Version control** — easier to track changes in focused files
- **Parallel editing** — multiple people can work on different sections

**When NOT to use:**
- Tightly coupled content that references itself
- Very small sections (overhead not worth it)
- When you need to keep everything in one file for context

---

## Expected metric changes

| Metric | Expected Change |
|--------|-----------------|
| LOC (original) | ↓ Decreases (content removed) |
| LOC (new file) | ↑ Increases (new file with content) |
| Character Count | — Net unchanged (moved, not added) |
| Heading Count | — Unchanged (shifted, not added) |
| Link Count | — May change if links are fixed |

---

## Workflow

1. **Identify extraction region** — by heading, markers, or lines
2. **Read source content** — load the content to extract
3. **Shift headings** — adjust levels for new file
4. **Fix links** — update relative links for new location
5. **Create new file** — write extracted content
6. **Replace original** — add reference comment or link
7. **Update cross-references** — fix links from other sections
8. **Verify** — check both files render correctly

---

## Example: Full transformation

**Original** (`D6/ecosystem/report.md`):
```markdown
## D6.4 Tools

### D6.4a: RÉA — AI-assisted Maintenance

#### Software Maintenance

In our software practice, we have observed...

See [this document](../doc/refactoring.md) for details.

#### RÉA — Ecosystem

RÉA structures maintenance around four domains...

### Tools for AI-based deployed system monitoring.
```

**Extraction command**: Extract `### D6.4a` section to `D6.4A/REA/00-introduction.md`, shift -2

**Result - New file** (`D6.4A/REA/00-introduction.md`):
```markdown
# D6.4a: RÉA — AI-assisted Maintenance of Large Software Systems

## Software Maintenance

In our software practice, we have observed...

See [this document](../../D6.4A/doc/refactoring.md) for details.

## RÉA — Ecosystem

RÉA structures maintenance around four domains...
```

**Result - Original** (`D6/ecosystem/report.md`):
```markdown
## D6.4 Tools

<!-- D6.4a: RÉA — AI-assisted Maintenance - see D6.4A/REA/00-introduction.md -->

### Tools for AI-based deployed system monitoring.
```

---

## Reporting

After completing the extract-document refactoring, report:

```markdown
| Metric | Original File | New File | Change |
|--------|---------------|----------|--------|
| LOC | 500 | 300 | -200 (-40%) |
| Characters | 20,000 | 12,000 | -8,000 (-40%) |
| Headings Shifted | — | 8 | +8 |
| Links Fixed | — | 4 | +4 |

Extracted section: ### D6.4a: RÉA → D6.4A/REA/00-introduction.md
```

**Verification checklist:**
- [ ] All headings correctly shifted in new file
- [ ] All relative links fixed and valid
- [ ] Reference in original file points to correct location
- [ ] Both files render correctly
- [ ] Cross-references updated if needed