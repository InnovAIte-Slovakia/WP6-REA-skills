# code-blocks-fix — Full Reference

> **When to read this file**: Read when the user requests `code-blocks-fix`.

Fixes bash code blocks in markdown that are **unparsable** (invalid bash — pseudo-code placeholders, pseudo brackets, blockquote prefixes, syntax errors). This is a **pure refactor step**: it receives the blocks to fix, it does not discover, scan, or audit them. The blocks to fix come with the request scope.

> For metrics definitions, see [`metrics.md`](./metrics.md).

## Scope of the Operation, Applicability

User can specify: exact file, folder or provide multiple files, or ask you to find applicable files.

When user asks you to **find** applicable files (ad-hoc scope, e.g. *"Find all markdown files with bash code blocks"*), first use [`find.md`](./find.md) to discover markdown files with bash code blocks using ast-grep.

## Mechanics of the Operation

**1. Take the given unparsable blocks**

The caller supplies the unparsable bash blocks to fix (exact block, file + block, snippet, or the scope produced by a find). This operation does **not** audit or validate the scope — it only fixes the blocks it was given.

**2. Analyse each block in its markdown context (MANDATORY — never skip)**

Read the surrounding markdown before touching anything. For each unparsable block determine:

- **What the snippet demonstrates** — a runnable recipe, a template to adapt, or an intentionally-bad example. Keep intentional bad examples / console output as-is (the md may describe errors or anti-patterns).
- **The document's placeholder idiom** — how the surrounding prose names the slots it expects the reader to fill:
  - `<...>` (e.g. prose says *"The `<scope_url>` is the exact line from `scopes.md`"*)
  - `{...}` (e.g. *"`{host}` is the GitLab hostname"*)
  - real shell variables (`$GITLAB_*`, `${env:VAR}`)
  - or concrete literal examples
  The fix must stay **consistent with the prose**: the code block and the text around it must name the same slot the same way. A code block that contradicts the paragraph above it is a failed refactor even if it parses.
- **Why each token is unparsable**, per token:
  - unquoted `<...>` (e.g. `GITLAB_SEARCH_URI=<api_base>`, `<arg1>`) — `<` is a redirect operator
  - pseudo-option brackets `[--flag …]` — `[` starts a `test` command
  - pseudo-list `[a, b, c]` — not real bash
  - blockquote `> ` prefixes on every content line
  - a real syntax error (broken quoting, bad heredoc, unterminated substitution, …)

**3. Propose refactoring options (agent suggests, user selects)**

For each unparsable block present a short table: `token → why invalid → suggested move → reasoning`. Offer the **best-fit move for this context** first, plus any defensible alternative, and let the user pick. There is no single "correct" replacement — the right move depends on the surrounding markdown.

Every move must satisfy all three, in order:

1. **Valid bash** — the block parses (`bash -n`, `ast-tools-validate bash`).
2. **Readable** — for a human *and* for an LLM agent (SKILL.md and other agentic markdown are consumed by agents; a cryptic `${P_2}` is worse than a clear placeholder).
3. **Consistent with the surrounding text** — same placeholder idiom as the prose; same meaning; minimal churn.

Available moves (choose per context):

- **M1 — quote the placeholder**: keep the author's `<...>` notation but make it parse by quoting it as a string literal.
  - `GITLAB_SEARCH_URI=<api_base>` → `GITLAB_SEARCH_URI="<api_base>"`
  - `<arg1>` → `"<arg1>"`
  Use when `<...>` is the document's established placeholder idiom (prose already references `<scope_url>`, `<workspace>`, …). Minimal churn, preserves author voice)Skip.
- **M2 — parameter expansion `${VAR_NAME}`**: use when the prose names a real shell variable (e.g. `$GITLAB_MCP_PAT_ASHLIN_READ`) or the value is genuinely a runtime shell variable. If the `<...>` token is not a valid identifier (`<path/to/folder>`, `<UC list CSV>`), propose a normalized name (`${PATH_TO_FOLDER}`, `${UC_LIST_CSV}`) and confirm the mapping with the user — never guess semantics.
- **M3 — dummy sample value (`foo_bar`)**: use when the block is meant to be concrete/runnable and no symbolic slot is needed. Values must be **obviously dummy** — never realistic-looking data (no real hostnames, URLs, tokens, keys, user names, PAT-like strings). `foo_bar`, `path/to/folder`, `iteration-1`.
- **M4 — drop pseudo `[ ]` markers** → real flags: `[--filter "extension:py"]` → `--filter "extension:py"`. If optionality matters, keep the default visible (`--concurrency 8`) or note it in a comment.
- **M5 — pseudo lists `[a, b, c]`** → real bash array `("a" "b" "c")`.
- **M6 — blockquote `> ` prefixes** → strip the `> ` so the block is plain bash (fix the fence itself, not each line's content).
- **M7 — add a comment** to clarify a placeholder that must stay abstract, e.g. `# <api_base> = your GitLab instance, e.g. https://gitlab.example.com/api/v4`. Comment only when it adds clarity the surrounding prose lacks.

Selection rules:

- Prefer the **smallest change that makes the block parse** — do not rewrite meaning or "improve" the snippet beyond validity.
- **Consistency beats uniformity**: if the same placeholder recurs across blocks/prose of one file, fix it the same way everywhere (usually M1 when the doc's idiom is `<...>`).
- **Never invent semantics**: if a slot's meaning is unclear, ask instead of guessing a name.
- **Never introduce real sample values** (M3 only with obvious dummies); prefer M1/M2 when the doc already has a placeholder idiom.

**4. Fix**

Apply the user-selected changes in place.

**5. Verify**

Re-check only the touched blocks: re-extract each and run `ast-tools-validate bash`. **Acceptance rule — tree-sitter OK wins:** a block is valid iff `ast-tools-validate` reports `OK`; `bash -n` does NOT have to pass (the two parsers disagree on edge cases — e.g. `bash -n` rejects `find-bash <dir> #comment` that tree-sitter accepts — and tree-sitter is the authority for markdown code blocks). Confirm the fences stay balanced and the markdown still renders.

**6. Metrics + report**

Collect before/after metrics (see [`metrics.md`](./metrics.md)): unparsable blocks fixed vs kept-as-is, churn on touched lines. Report a table of changes (block/file:line → move → before/after) with the decision rationale per block so the user can review what was changed and why.
