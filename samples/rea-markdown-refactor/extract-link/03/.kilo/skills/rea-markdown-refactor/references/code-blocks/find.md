# code-blocks-find — Full Reference

> **When to read this file**: Read when the user requests `code-blocks-find` or when the user specifies an ad-hoc scope prompt such as *"Find all markdown files with bash code blocks"*, *"find markdown files with code blocks"*, *"find small documents with few bash blocks"*.
>
> **Used by**: `code-blocks-annotate` and `code-blocks-shellcheck` both call this operation when the user provides ad-hoc scope instead of specifying exact files.

## Scope of the Operation, Applicability

User can specify: exact file, folder, or provide multiple files, or ask you to find applicable files.

**File or directory scope**
When user specifies exact file or directory, do not read the file, do not search the directory, do not verify their existence.

**Ad-hoc scope specified as prompt**
User may also use lax definition of scope, using prompt such as:
```text
Find all markdown files with bash code blocks
```
You shall **use ast-grep** (not glob nor grep):

```bash
# $D is workspace RELATIVE path to the skill's references/ directory
# $SCOPE is user-provided scope (file, directory, etc.)
# DO NOT USE ABSOLUTE PATHS WHEN BUILDING THE COMMAND!!!
ast-grep scan --json \
    --config "${D}/../scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml" \
    --rule "${D}/../scripts/rules/find-all-code-blocks.yml" "${SCOPE}" | \
jq -c '[.[] | {file, text}] | group_by(.file) | .[] | {file: .[0].file, stats: {indented: ([.[] | select(.text | test("^\\s"))] | length), _fenced: ([.[] | select(.text | test("^\\S"))] | length), fenced: (reduce ([.[] | select(.text | test("^\\S")) | .text | split("\n")[0] | sub("^```"; "") | gsub("^\\s+|\\s*$"; "") | if . == "" then "_unnamed" else . end])[] as $l ({}; .[$l] += 1))}}'
```

and pipe it to appropriate filtering commands, preferably using `jq` to get desired result.

## The Core Command

```bash
# $D is workspace RELATIVE path to the skill's references/ directory
# $SCOPE is user-provided scope (file, directory, etc.)
# DO NOT USE ABSOLUTE PATHS WHEN BUILDING THE COMMAND!!!
ast-grep scan --json \
    --config "${D}/../scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml" \
    --rule "${D}/../scripts/rules/find-all-code-blocks.yml" "${SCOPE}" | \
jq -c '[.[] | {file, text}] | group_by(.file) | .[] | {file: .[0].file, stats: {indented: ([.[] | select(.text | test("^\\s"))] | length), _fenced: ([.[] | select(.text | test("^\\S"))] | length), fenced: (reduce ([.[] | select(.text | test("^\\S")) | .text | split("\n")[0] | sub("^```"; "") | gsub("^\\s+|\\s*$"; "") | if . == "" then "_unnamed" else . end])[] as $l ({}; .[$l] += 1))}}'
```

### What this produces

One JSON line per file, e.g.:
```json
{"file":"skills/rea-markdown-refactor/SKILL.md","stats":{"indented":0,"_fenced":1,"fenced":{"markdown":1}}}
```

The `stats` object contains:
- **`indented`**: number of indented code blocks (4-space indentation)
- **`_fenced`**: total number of fenced code blocks (`` ``` `` delimited)
- **`fenced`**: object mapping language identifier → count (e.g. `{"bash":3,"markdown":1,"_unnamed":2}`)

## Bash-Specific Discovery

If the user specifically wants **bash code blocks**, use the dedicated rule instead:

```bash
ast-grep scan --json \
    --config "${D}/../scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml" \
    --rule "${D}/../scripts/rules/find-bash-blocks.yml" "${SCOPE}" | \
jq -c '[.[] | {file, text}] | group_by(.file) | .[] | {file: .[0].file, bash_blocks: length}'
```

This produces a simpler per-file output:
```json
{"file":"rules/ai-generated-content.md","bash_blocks":2}
```

## Filtering

Pipe the find-all output to additional `jq` filters.

### Find files with bash blocks only
```bash
... | jq -c 'select(.stats.fenced.bash // 0 > 0)'
```

### Find files with few total blocks (small documents)
```bash
... | jq -c 'select(.stats.indented + .stats._fenced <= 5)'
```

### Find files with NO bash blocks
```bash
... | jq -c 'select(.stats.fenced.bash // 0 == 0)'
```

### Find files with unnamed fenced blocks (no language)
```bash
... | jq -c 'select(.stats.fenced._unnamed // 0 > 0)'
```

### Combine: small documents with bash blocks
```bash
... | jq -c 'select(.stats.fenced.bash // 0 > 0 and .stats.indented + .stats._fenced <= 5)'
```

## Integration with `code-blocks-annotate`

When the user gives an ad-hoc scope prompt (e.g. *"Find all markdown files with bash code blocks"*), the `code-blocks-annotate` operation should:

1. **First** use this `find.md` operation to discover applicable files
2. **Then** use `scripts/rules/find-unnamed-and-indented.yml` to locate blocks needing annotation within those files
3. **Then** perform language detection and annotation

## Integration with `code-blocks-shellcheck`

When the user gives an ad-hoc scope prompt (e.g. *"Check bash code blocks in small markdown files"*), the `code-blocks-shellcheck` operation should:

1. **First** use this `find.md` operation (bash-specific rule) to identify files with bash blocks
2. **Then** use `extract-bash-blocks` script to extract and shellcheck those blocks
3. **Then** report findings per file

## Important Rules

1. **ALWAYS use ast-grep** — never glob, never grep, never find. Code blocks are structural elements; only AST parsing can reliably count them.
2. **DO NOT use absolute paths** — `${D}` must be workspace-relative.
3. **DO NOT read files beforehand** — ast-grep scans the files directly.
4. **DO NOT verify file existence** — just run the command.
5. If ast-grep returns no results on files without standard extensions, create a `.sgconfig.yaml` based on the ast-grep skill's `sgconfig-example.yml`.

## Verification

- [ ] Results obtained via ast-grep (not glob/grep)
- [ ] Counts verified by spot-checking at least one file
- [ ] Filters correctly applied
- [ ] File paths are workspace-relative
