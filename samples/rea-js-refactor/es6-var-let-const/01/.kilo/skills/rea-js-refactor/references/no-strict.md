# no-strict — remove `"use strict"` directives

## Purpose

Removes `"use strict"` / `'use strict'` expression statements, top-level and nested. Keep comments, shebang and unrelated `"use strict"` strings (e.g. `foo("use strict")`).

## Precondition — eligibility gate (read before touching any file)

Strict mode is **off by default** in every script container (classic browser
`<script>`, Node.js CommonJS `require()`/`.cjs`, Rhino scripts) and **on by
default** in every ES module (`.mjs`, `"type": "module"`,
`<script type="module">`) — per ECMA-262, module code and all class bodies are
always strict regardless of any directive; a class body never makes the
surrounding script/module strict and a non-strict class-free file never becomes
strict. Eligibility therefore depends only on the *container* and on whether the
directive was *effective*, never on whether the file contains classes.

Removing a directive has exactly two possible outcomes:

- **Redundant removal** — the container already guarantees strict mode, so
  strictness before == strictness after. Allowed unconditionally (Rule A).
- **Effective removal** — the directive was the only source of strictness; the
  code degrades strict → non-strict. Allowed only after Rule B (lint gates) and
  Rule C (manual residuals) pass.

### Rule A — redundancy proof (any ONE suffices; skip B and C)

- **A1 module container**: file runs as ES module — `.mjs`, or `.js` with
  nearest `package.json` `"type": "module"`, or top-level `import`/`export`
  loaded via browser `type="module"` / Node module detection, or a
  Deno/Bun/worker ESM entry. (CommonJS `require()` of an ES module keeps ESM
  semantics: the module stays strict.)
- **A2 toolchain re-imposes strictness** (documentary proof — inspect the
  toolchain files, do not run a gate):
  - TypeScript `alwaysStrict`/`useStrict` (TypeScript 6.0 assumes strict for
    all code and unconditionally emits `"use strict"` in non-ESM output);
  - Babel `@babel/preset-env` (and equivalents) re-insert the pragma when
    compiling ESM → CommonJS;
  - a project ESLint config observed with `sourceType: "module"` or
    `ecmaFeatures.impliedStrict: true` (the `strict` rule disallows directives
    under both) — read as evidence only; the gate itself never loads the
    project's config (see Rule B).
- **A3 decorative directive**: the string is not in the Directive Prologue
  (another statement precedes it), so it is already a no-op. Removal is
  neutral; record the finding anyway.

Rhino footnote: function-level `"use strict"` is honored only at language level
ES6+ (fixed in Rhino 1.7.8, issue #351) and Rhino also exposes a non-spec
`Context` strict-feature switch unrelated to the directive; below that level a
found directive was inert, which makes removal neutral but must be reported.

### Rule B — gate implementation: two parallel steps + merge (run it yourself)

For a genuine strict → non-strict move **zero Rule B violations** are required,
otherwise refuse the codemod. Execute this gate in your own session — it is
self-contained: no harness is required and none is implied.
The checks MUST run **ad hoc**: a pinned `npx eslint` (never `npm install`
into the target project), always loaded with the skill-owned **independent
config**
[`scripts/no-strict/gate.eslint.config.cjs`](../scripts/no-strict/gate.eslint.config.cjs)
via `--no-config-lookup`, so the target project's own `eslint.config.js` is
never consulted — it may not carry these rules or may disagree with them.
If the target project has no ESLint installed (the usual case), nothing
changes: `npx --yes -p eslint@9.17.0` fetches the pinned version into the
npx cache and runs it; installing into the project is never part of the gate.

The independent config carries exactly these six rules. All are container- and
strictness-insensitive (that is why they can share one config), and the
`strict` rule is deliberately **not** part of the semantic gate: every
candidate still contains its directive — that is the input — and
post-removal emptiness is the recipe's ast-grep directive count instead:

| ESLint rule | Guarantee it buys |
|---|---|
| `no-undef` | no read/write of undeclared identifiers → no new implicit global after removal |
| `no-eval`, `no-new-func`, `no-implied-eval` | no direct `eval`/`Function`/string-timer code → no change in whether eval-created bindings leak into the enclosing scope |
| `no-invalid-this` | no `this` in positions where strict mode yields `undefined` → `this` cannot silently become `globalThis` |
| `prefer-rest-params` | proxy for zero `arguments` usage → no strict/non-strict difference in arguments↔parameter aliasing, no `arguments.callee` reliance |

`prefer-rest-params` is deliberately conservative: any `arguments` usage is
escalated, not proven safe.

File-kind coverage is derived, never assumed: the config's `files` list is
**built from the analysed candidates themselves** — the gate passes the exact
newline-separated paths in `GATE_CANDIDATES` and the config turns that into
an exact-path `files` array, so ESLint lints precisely the files under
review and nothing else. Exact-path patterns cover **extension-less** node
scripts (`bin/…`, no suffix) and hashbang-shebanged files (with `.js` or with
no extension) as verified on `eslint@9.17.0`.

Container evidence is applied by the gate, because ESLint does not read
`package.json`: `.mjs` is a module, `.cjs` is a script, and a declared
`"type"` decides other files. Everything else is **ambiguous** (extension-less
files and `.js` in packages without a `"type"`), and Node resolves those by
`sourceType` detection — parse as CommonJS first, retry as an ES module when
that parse fails. Step 2 mirrors that with two passes:

1. **pass 1 (`GATE_EXTENSIONLESS_MODE=cjs`)** — every candidate; ambiguous
   files are parsed as CommonJS.
2. **pass 2 (`esm`)** — only the files whose pass-1 parse failed; a file that
   now parses is an ES module, so its structural row is promoted to
   `container=module` and A1 dominates the verdict.
3. **banned** — a file that fails both parses keeps its directive and is
   reported `DENY — B:unlintable`; it is never treated as safe.

Coverage gaps are still hard failures: a missing/empty `GATE_CANDIDATES`
throws inside the config, and any `ruleId: null` that is **not** a parse
error (`File ignored …`, outside base path) aborts — `errorCount 0` alone is
never trusted.

**One input list, built once, shared by both steps** — use this skill's own
finder, which covers `*.js/*.mjs/*.cjs/*.ajs` plus first-line node shebangs
on extension-less files, and keep only the files that actually contain a
directive line.

Never substitute editor `Grep`/`Glob` results for the finder: those tools are
filtered (by default they can skip extension-less shebang files and `.mjs`) and
an empty finder result must abort — it is never evidence that the tree has no
candidates. What follows is **bash with ideas of ready tools**: command
shapes that work, wired to example variable names. Where each intermediate
lives (a temp file, a git-ignored scratch, a pipe, a shell variable), what it
is called, and how the streams of the two parallel steps are joined is
**the running agent's decision** — choose names that fit the session; never
assume fixed filenames, because several agents (or several runs) may gate
trees side by side in the same world and must not collide:

```bash
# SKILL points at this skill's directory; SEARCH_DIR at the target tree.
# SEARCH_DIR MUST be the candidates' common root — NEVER "." and never a
# repo root: the finder then enumerates EVERY JS file in the workspace
# (node_modules, other projects) and blows the gate's scope wide open.
# ALWAYS pass --filesystem. The gate runs on the working tree; the default
# --git mode silently omits untracked/new files, producing a truncated
# candidate list that still looks like a clean pass. Run the scans from the
# candidates' common root.
SKILL="/path/to/rea-skills/skills/rea-js-refactor"
SEARCH_DIR="target/tree"
if [ "$SEARCH_DIR" = "." ] || [ "$SEARCH_DIR" = ".." ]; then
    echo "SEARCH_DIR must name the target tree itself, not the current directory" >&2
    exit 1
fi
# $ALL_JS / $CANDIDATES are YOUR files — mktemp is only an example choice;
# any location and name works as long as both parallel steps read the SAME
# candidate list.
ALL_JS="$(mktemp)"
CANDIDATES="$(mktemp)"
"$SKILL/scripts/find-javascript" --filesystem "$SEARCH_DIR" > "$ALL_JS"
test -s "$ALL_JS" || {
    echo "discovery returned no files — abort, never treat it as an empty tree" >&2
    exit 1
}
: > "$CANDIDATES"
while IFS= read -r f; do
    grep -Eq "^[[:space:]]*['\"]use strict['\"];?[[:space:]]*$" "$f" &&
        printf '%s\n' "$f" >> "$CANDIDATES"
done < "$ALL_JS"
test -s "$CANDIDATES" || { echo "no directive candidates — nothing to gate"; exit 0; }
```

#### Step 1 (parallel) — structural scan

Produces rows `file`, `container`, `prologue`, `c_hits` with plain filesystem
+ grep — no linter involvement; where the rows go ($STRUCTURAL file, or
straight into a pipe) is your call:

```bash
# rows: file  container  prologue  c_hits   (into $STRUCTURAL, your choice)
: > "$STRUCTURAL"
while IFS= read -r f; do
    # container: .mjs/.cjs are declared; otherwise the nearest
    # package.json "type" decides. Without a declared type the file is
    # AMBIGUOUS, never CommonJS by default — extension-less and plain .js
    # files are resolved by parsing (Node syntax detection), and the gate's
    # ESM pass promotes the ones that only parse as modules.
    case "$f" in
        *.mjs) container=module ;;
        *.cjs) container=commonjs ;;
        *)     container=ambiguous ;;
    esac
    if [ "$container" = ambiguous ]; then
        d=$(dirname "$f")
        while :; do
            if [ -f "$d/package.json" ]; then
                if grep -q '"type"[[:space:]]*:[[:space:]]*"module"' "$d/package.json"; then
                    container=module
                elif grep -q '"type"[[:space:]]*:[[:space:]]*"commonjs"' "$d/package.json"; then
                    container=commonjs
                fi
                break
            fi
            if [ "$d" = "." ] || [ "$d" = "/" ]; then break; fi
            d=$(dirname "$d")
        done
    fi
    # prologue: first statement (skipping hashbang/comments) is the directive
    first_stmt=$(grep -Ev '^[[:space:]]*(#|//|/\*|\*)' "$f" |
        grep -Ev '^[[:space:]]*$' | head -1)
    if printf '%s\n' "$first_stmt" |
        grep -Eq "^[[:space:]]*['\"]use strict['\"];?[[:space:]]*$"; then
        prologue=prologue
    else
        prologue=decorative
    fi
    # Rule C structural screen — conservative: any hit escalates to manual
    # Rule C review (freeze/seal initialiser, detached member assignment)
    c_hits=$(grep -Ec "= *(Object\.)?(freeze|seal|preventExtensions) *\(|= *[A-Za-z_\$][A-Za-z0-9_\$]*\.[A-Za-z_\$][A-Za-z0-9_\$]* *;" "$f")
    printf '%s\t%s\t%s\t%s\n' "$f" "$container" "$prologue" "$c_hits" >> "$STRUCTURAL"
done < "$CANDIDATES"
```

An `ambiguous` row is not a verdict. Resolve it with the two-pass gate:
CommonJS if it parses as CommonJS, module if it parses only as an ES module —
then promote the row to `module`. Defaulting those files to CommonJS is how a
clean extension-less CJS script and an extension-less ESM script both end up
misclassified.

#### Step 2 (parallel) — semantic scan, ad-hoc ESLint

```bash
# ESLint 9 refuses paths outside its base path, so run this from the
# directory that contains the candidates (their common root).
# GATE_CANDIDATES hands the config the exact list to lint — it derives its
# `files` array from it (no blanket pattern), and throws if it is empty.
SKILL="/path/to/rea-skills/skills/rea-js-refactor"
GATE_CONFIG="$SKILL/scripts/no-strict/gate.eslint.config.cjs"
CANDIDATES="target/tree/directive-files.txt"
LINT_CJS="target/tree/lint.cjs.json"
LINT_ESM="target/tree/lint.esm.json"
FAILED_CJS="target/tree/parse-failed-cjs.txt"
BANNED="target/tree/banned.txt"

lint_pass() { # <extensionless mode: cjs|esm> <file list> <json output>
  local mode="$1" list="$2" out="$3"
  local files=()
  while IFS= read -r f; do files+=("$f"); done < "$list"
  GATE_CANDIDATES="$(cat "$list")" GATE_EXTENSIONLESS_MODE="$mode" \
  npx --yes -p eslint@9.17.0 eslint \
    --no-config-lookup --config "$GATE_CONFIG" \
    --format json -- "${files[@]}" > "$out" || true
  test -s "$out" || { echo "step 2 ($mode pass) died — config throw?"; exit 1; }
}

parse_failures() { # <json> -> relative paths whose parse failed
  jq -r --arg cwd "$(pwd -P)" '
    .[]
    | select(any(.messages[]?;
                 .ruleId == null and (.message | startswith("Parsing error"))))
    | .filePath | ltrimstr($cwd + "/")' "$1" | sort -u
}

require_coverage() { # <json> <pass label>
  if jq -e '[ .[] | .messages[]?
              | select(.ruleId == null
                       and (.message | startswith("Parsing error") | not)) ]
            | length > 0' "$1" >/dev/null; then
    echo "step 2 ($2): a candidate was not linted — fix coverage, rerun"
    exit 1
  fi
}

lint_pass cjs "$CANDIDATES" "$LINT_CJS"
require_coverage "$LINT_CJS" "cjs pass"
parse_failures "$LINT_CJS" > "$FAILED_CJS"

if [ -s "$FAILED_CJS" ]; then
  lint_pass esm "$FAILED_CJS" "$LINT_ESM"
  require_coverage "$LINT_ESM" "esm pass"
  parse_failures "$LINT_ESM" > "$BANNED"
  # pass 2 overrides pass 1 per file
  jq -s 'add | group_by(.filePath) | map(last)' \
    "$LINT_CJS" "$LINT_ESM" > "target/tree/lint.json"
else
  cp "$LINT_CJS" "target/tree/lint.json"
fi
```

A non-zero exit code with lint findings is expected and swallowed (`|| true`);
an **empty** pass output means the step itself died — abort, never treat it
as clean. Files that parsed only on the ESM pass must also be promoted to
`container=module` in the structural scan (step 1's table) before the merge,
or Rule B's `no-undef` hit would beat A1; files listed in `banned.txt` are
forced to `DENY — B:unlintable` and never enter the ALLOW set.

#### Step 3 (after steps 1+2) — merge and discard

| structural scan state | semantic scan (Rule B hits) | `c_hits` | verdict |
|---|---|---|---|
| A1 (module container) | any | any | **ALLOW — A1 dominates** |
| A3 (decorative directive) | any | any | **ALLOW — A3 dominates** |
| CommonJS | ≥ 1 hit | any | **DENY — B:`<rules>`** |
| CommonJS | none | ≥ 1 hit | **DENY — C:`<hits>`** |
| CommonJS | none | none | **ALLOW — B+C** |

No row may remain `ambiguous` at merge time: step 2 resolves each one to
`module` (parsed only as ESM) or CommonJS (parsed as CommonJS). A file that
parses neither way is banned and never reaches this table.

Discard set = (files the semantic scan hit ≥ 1 rule on) ∪ (files with
`c_hits`); discarding applies to the removal candidate list, never to the
input set. A1/A3 acceptance dominates both finding lists. Merge idea
(FILENAME test, so an empty hit list cannot poison the join; verdicts go to
stdout — consume them however the session needs):

```bash
# normalize ESLint's absolute filePaths to the structural rows' form, keep
# hit files only. pwd -P, not $PWD: ESLint resolves symlinked prefixes
# (macOS /var -> /private/var), and a literal $PWD would never match it.
jq -r --arg cwd "$(pwd -P)" \
    '.[] | select(any(.messages[]?; .ruleId != null)) |
     .filePath | ltrimstr($cwd + "/")' "$LINT_JSON" | sort -u > "$HITS"
awk -F'\t' '
    FILENAME == ARGV[1] { hit[$1] = 1; next }
    {
        if ($2 == "module" || $3 == "decorative") print $1 "\tALLOW"
        else if ($4 + 0 > 0)                      print $1 "\tDENY\tC"
        else if (hit[$1])                         print $1 "\tDENY\tB"
        else                                      print $1 "\tALLOW\tB+C"
    }' "$HITS" "$STRUCTURAL"
```

JSHint mirror:

- before removal lint with `{"strict": true}` and require 0× `E007`
  (missing directive), 0× `W097` (wrong directive form), 0× `E065`
  (illegal directive placement);
- after removal lint with `{"strict": false, "undef": true}` and require
  0 errors — `undef: true` is JSHint's equivalent of `no-undef` and is the
  non-negotiable JSHint gate;
- `W040` hits flag code leaning on strict-mode `this === undefined` → Rule C.4.

No JSLint gate is defined.

### Rule C — manual residuals (linters cannot prove these)

Each must be answered "safe" or the codemod is refused even if Rule B passed:

1. no reliance on the `TypeError` strict mode throws when assigning to a
   non-writable / getter-only / non-extensible property (non-strict: silent no-op);
2. no reliance on the `TypeError` from deleting a non-configurable property
   (non-strict: silent no-op);
3. no property writes on primitive values (`(1).x = 2`) (non-strict: silent no-op);
4. no detached method calls (`const m = obj.m; m()`): strict gave
   `this === undefined`, non-strict gives `this === globalThis`;
   `no-invalid-this` does not cover method definitions;
5. any tests **belonging to the target tree itself** pass against the
   rebuilt, no-longer-strict output — never chase a suite that lives
   outside the files you were given.

### Rule D — directive-validity diagnostics (report, do not block)

Findings mean the directive was never effective, so removal is neutral —
record them: parse/rule hits on `no-with`, `no-octal`, `no-octal-escape`,
`no-dupe-args`, `no-delete-var`, or identifiers named `eval`/`arguments` or
future-reserved words (`implements`, `interface`, `let`, `package`, `private`,
`protected`, `public`, `static`, `yield`). Codes: JSHint E010,
E068, W115; ESLint `no-with`, `no-octal`.

## The recipe

Audit step (skip only if explicitly asked by user):

This code mod requires usage of 2 audit steps using ast-grep and jscodeshift.
Do not use grep to find candidates.

To use both snippets (run in parralel) only for audit, 
use no fix in ast-grep and --dry in jscodeshift.

Perform both scans, compare results, 
then combine with git grep (grep) and verify.

Once verified run **chosen correct** and **faster** of the two approaches
with replace and no dry run to perform codemod.

**ast-grep**

```bash
./scripts/find-javascript --filesystem . \
  | jq -Rc '{file: ., language: "javascript"}' \
  | ../ast-grep/scripts/ast-grep scan \
      --inline-rules '
id: no-strict
language: javascript
rule:
  kind: expression_statement
  regex: "^[\\x27\"]use strict[\\x27\"];?$"
fix: ""
' \
      --update-all \
      .
```

**jscodeshift**

```bash
npx --yes -p jscodeshift@17.4.0 -p 5to6-codemod@1.8.0 -c 'PREFIX=$(dirname "$(dirname "$(command -v jscodeshift)")"); jscodeshift -t "$PREFIX/5to6-codemod/transforms/no-strict.js" .'
```

## Verification 

After codemod is performed, 
analyse diff, and any suspicious unwanted changes or missed non replaced occurances.

## Expected metrics

Directive removal is a pure line drop — one line disappears per removed
directive and nothing else may move. **SLOC is the only metric expected to
change**; any other delta (functions, branches, comments, tests) means the
codemod touched code it was not asked to touch and must be rejected.


Codemode implementation: *ast-grep or jscodeshift* (specify which was used)

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| `"use strict"` directive count | n | 0 | −n |
| SLOC (physical lines) | n | n−k | −k (`k` = directives removed) |
| ELOC (empty lines) | n | n | 0 |
| CLOC / SLOD | n | n | 0 — directives are code, not comments or docs |
| Functions / branches / CCN | n | n | 0 |
| `node --check` | clean | clean | 0 |
| tests pass / fail | n / 0 | n / 0 | 0 |



Rules:

- **Do not leave a blank line behind.** `fix: ""` in the ast-grep recipe
  replaces the directive with an empty string; strip that blank line in the
  same pass. Otherwise SLOC stays flat and ELOC rises by one — that is a
  failed line-drop, not an accepted variant.
- **Character/byte count** falls by the deleted line's text as a direct
  consequence of the line drop; it is not an independent metric.
- **Scope**: collect only on the files actually rewritten. Vendored/minified
  build artifacts (e.g. `//>>built` bundles) are excluded from the rewrite
  and from the metric baseline.
- Collect directive count, SLOC, ELOC, CLOC and SLOD with
  `rea-code-metrics`; run `node --check` on every changed file before and
  after, plus the target tree's own tests if — and only if — they live
  inside that tree.

Directive count with the same tooling as the recipe — pass the in-scope
subtree as the first argument (default `.`, which includes vendored files) and
run the same command before and after:

```bash
SEARCH_DIR="${1:-.}"
./scripts/find-javascript --filesystem "$SEARCH_DIR" \
  | jq -Rc '{file: ., language: "javascript"}' \
  | ../ast-grep/scripts/ast-grep scan \
      --inline-rules '
id: no-strict
language: javascript
rule:
  kind: expression_statement
  regex: "^[\\x27\"]use strict[\\x27\"];?$"
' \
      --json "$SEARCH_DIR" \
  | jq 'length'
```




 