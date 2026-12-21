# code-blocks-shellcheck — Full Reference

> **When to read this file**: Read when the user requests `code-blocks-shellcheck`.
Checks bash code samples embedded in markdown files as fenced_code_block with `bash` language. Extracts relevant code samples, transforms to readable `bash`, and runs shellcheck.

> For metrics definitions, see [`metrics.md`](./metrics.md).

## Scope of the Operation, Applicability

User can specify: exact file, folder or provide multiple files, or ask you to find applicable files.

When user asks you to **find** applicable files (ad-hoc scope, e.g. *"Find all markdown files with bash code blocks"*), first use [`find.md`](./find.md) to discover markdown files with bash code blocks using ast-grep.

This operation is useful when:
- User wants to find shellcheck warnings/errors in bash code blocks within markdown files
- User wants to identify which specific code blocks have issues and their exact locations
- User wants to fix the bash blocks and verify the fixes with shellcheck

## Mechanics of the Operation

**1. Scan for bash blocks and run shellcheck**

Use the following command pipeline:

1. **Exract bash blocks** from given file/files using and shell check
```bash
./scripts/extract-bash-blocks | shellcheck -
```

This will exract bash blocks as standalone bash wiith same line numbers as in original md file. Any Errors reported shall have correct line numbers for original md file.

2. **Analyse finding** 
Read original md file around each problematic line.
Analyse MD file to understand what the code block demonsrates in the md file. 
It may be correct bash example, console sample, or just incomplete bash snipped. Some samples in md may even represent intentional "bad examles" if the MD file describes errors and pad practices or antisamples.

3. **Make suggestions**
Present clear table of findings, explanation and suggested actions. Present user with options to select, user shall pick what she wants to fix or keep as-is.

4. **Fix**: 
Implement chosen user fixes: If no question tools as available to interact with user, implement all fixes automatically.

## Before/After Examples

### Example: Finding and fixing unquoted variables

**Before (markdown with unquoted variable):**
````markdown
```bash
echo $1
```
````

**Shellcheck output:**
````text
# source: doc.md | lines 10-12 | cols 0-0
In - line 1:
echo $1
^------^ SC2086 (warning): Quote the parameter to prevent word splitting.
````

**After (fixed markdown):**
````markdown
```bash
echo "$1"
```
````

## Metrics

### Code Blocks Metrics

| Metric | Definition | Collection |
|--------|------------|------------|
| Total Bash Blocks | All `fenced_code_block` nodes with `bash` language | `ast-grep scan --json --config "${D}/../scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml" --rule "${D}/../scripts/rules/find-bash-blocks.yml" "$SCOPE" \| jq '[.[] \| length']` |
| Blocks with Issues | Blocks that trigger shellcheck warnings/errors | Count from pipeline output |

### Shellcheck Codes Found

| Code | Description | Count |
|------|-------------|-------|
| SC2086 | Unquoted variables | Per-file or aggregate |
| SC2045 | Iterating over ls output | Per-file or aggregate |
| SC2006 | Using backticks | Per-file or aggregate |
| SC2154 | Undefined variables | Per-file or aggregate |

### Collection Commands


## Verification

- [ ] Shellcheck runs successfully on extracted bash blocks
- [ ] Source attribution correctly identifies file and line ranges
- [ ] Fixed blocks no longer trigger the same shellcheck warnings
- [ ] No false positives (non-bash blocks are skipped)



