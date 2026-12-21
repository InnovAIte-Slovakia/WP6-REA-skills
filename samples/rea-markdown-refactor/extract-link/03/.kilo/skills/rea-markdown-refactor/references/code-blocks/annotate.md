# code-blocks-annotate — Full Reference

> **When to read this file**: Read when the user requests `code-blocks-annotate`.
Adds language to code blocks that are missing this information, detecting the language automatically based on block content. Technically, adds the `info_string` to `fenced_code_block` nodes that miss it, or converts `indented_code_block` to `fenced_code_block` with an info string.

> For metrics definitions, see [`metrics.md`](./metrics.md).

## Scope of the Operation, Applicability

User can specify: exact file, folder or provide multipe files, or ask you to find applicable files.

When user asks you to **find** applicable files (ad-hoc scope), first use [`find.md`](./find.md) to discover markdown files with code blocks using ast-grep.

**File or directory scope**
When user specifies exact file or directory, do not read the file, do mot search the directory, do not verify their existence. 

**Ad-hoc scope specified as prompt**
User may also use lax definition of scope, using prompt such as 
```text
Find all markdown files with bash code blocks
```
You shall **use ast-grep** (not glob nor grep). For the full workflow, see [`find.md`](./find.md).

The core command is:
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

For bash-specific discovery, use `scripts/rules/find-bash-blocks.yml` instead. See [`find.md`](./find.md) for filtering examples.

## Mechanics of the Operation

**0. Collect metrics**

**1. Search** for indented_code_block or fenced_code_block without info_string in given scope.

Use following bash command:
do not investigate if command exists, do not investigate how it is implemented.
Just run it !!! Only if it fails you may study more to adjust to specific workflow or task.

```bash
# $D is workspace RELATIVE path to the skill's references/ directory
# $SCOPE is user-provided scope (file, directory, etc.)
# DO NOT USE ABSOLUTE PATHS WHEN BUILDING THE COMMAND!!!
ast-grep scan \
    --json \
    --config "${D}/../scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml" \
    --rule "${D}/../scripts/rules/find-unnamed-and-indented.yml" "${SCOPE}" \
    | jq -r '
    [.[] | {
        file: (.file | sub(".*samples/"; "samples/")),
        sl: .range.start.line,
        el: .range.end.line,
        sc: .range.start.column,
        ec: .range.end.column,
        type: (if (.text | test("^    ")) then "indented" else "unnamed-fenced" end),
        code: (if (.text | test("^    ")) then
                (.text | sub("^    "; ""))
            else
                (.text | split("\n")[1:-1] | join("\n"))
            end)
    }] | .[] |
    "# source: \(.file) | lines \(.sl)-\(.el) | cols \(.sc)-\(.ec) | type: \(.type)\n" +
    .code + "\n"
'
```

This command returns LLm readable output with extracted snippets of code blocks, 
Tool output example (snippets):

```text
# source: <filepath> | lines <n>-<n> | cols <n>-<n> | type: <unnamed-fenced|indented>
<block content>
```


**2. Detect the language** from code block content. Default to `text` if unsure. Do not read the file !!! Use only ouytput of the tool.

Important:You cannot delegate language detection to hardcoded python or any other script. If the result is large use per file, per files batch subagents.

Important: You can however write script to applly changes once agent detects language to optimize tool calling.

Important: For large files over thousands lines and many block changes, you may make exception, read the whole file and write the whole file, but in standalone subagent delegeted subtask.

3. Genarate annotated code blocks, with detected language.

Important:You cannot delegate language detection to hardcoded python or any other script. If the result is large use per file, per files batch subagents.

4. Plan the patch process, to perform edit of the file/files the most effective way. If needed delegate to subagents, if needed replace whole file, if desirable perform individual edits. Always inform user about chosen strategy chosen for the most effectiove scenario.

Important: Do NOT modify files outside those mentioned in snippets, and returned by tool.

## Before/After Examples

### Example 1: Indented Python code block → fenced with `python`

Before (indented):
````
Here is a Python function definition:

    def greet():
        print("hello")

End of code.
````

After (fenced with `python`):
````
Here is a Python function definition:

```python
def greet():
    print("hello")
```

End of code.
````

### Example 2: Unnamed bash fenced block (no language info string) → add `bash` info string

Before (unnamed fenced, no language):
````
Here is a shell script snippet:

```
echo hello
cat cat.txt
```

End of snippet.
````

After (fenced with `bash`):
````
Here is a shell script snippet:

```bash
echo hello
cat cat.txt
```

End of snippet.
````
## Metrics

Collect metrics before and after annotation to measure the impact.

### Code Blocks Count

| Metric | Definition | Collection |
|--------|------------|------------|
| Total Code Blocks | All `fenced_code_block` and `indented_code_block` nodes | `ast-grep scan --json --config "${D}/../scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml" --rule "${D}/../scripts/rules/find-all-code-blocks.yml" "${SCOPE}" \| jq '[.[] \| length'` |
| Indented Blocks | `indented_code_block` nodes (should be 0 after) | Per-file or aggregate stats below |
| Unnamed Fenced | `fenced_code_block` without `info_string` (should be 0 after) | Per-file or aggregate stats below |
| Named Fenced | `fenced_code_block` with `info_string` (should increase) | Per-file or aggregate stats below |

### Collection Commands

See [`metrics.md`](../metrics.md) §14 Collection Commands for per-file and aggregate stats commands.

### Expected Metric Changes

| Metric | Change |
|--------|--------|
| SLOC | ↑ (info strings add characters) |
| Characters | ↑ (e.g., +`text`, +`bash`, +`python`) |
| Indented Blocks | ↓ to 0 |
| Unnamed Fenced Blocks | ↓ to 0 |
| Named Fenced Blocks | ↑ |
| Total Code Blocks | — (same count, just annotated) |

### Metrics Table Format

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| SLOC | 65 | 67 | +2 |
| Characters | 714 | 730 | +16 |
| Total Code Blocks | 8 | 8 | 0 |
| Indented Blocks | 1 | 0 | -1 |
| Unnamed Fenced | 2 | 0 | -2 |
| Named Fenced | 5 | 8 | +3 |

## Verificiation

- [ ] only files from scope were modified, no other files
- [ ] all files fro scope has been modified
- [ ] review all diffs for sanity, specially when delegating to subagents 