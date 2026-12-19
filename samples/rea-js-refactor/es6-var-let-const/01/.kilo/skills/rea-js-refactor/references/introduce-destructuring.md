# introduce-destructuring — Full Reference

Generic operation: unpack members of an existing value (an object or an array)
into local bindings, so every later read uses a short plain name instead of a
repeat accessor chain. Official names:

- **MDN / spec**: "Destructuring" — `Web/JavaScript/Reference/Operators/Destructuring`
  (grammar: `sec-destructuring-assignment`; "unpack values from … into distinct variables")
- **ESLint codemod name**: core rule **`prefer-destructuring`** (its fix performs exactly this rewrite)
- **Fowler** (*Refactoring* 2e): the object flavor is **Extract Variable**
  (1e: *Introduce Explaining Variable*) applied to member expressions

Two suboperations ship here — the shared rules below bind both; each
suboperation section is self-contained:

1. **`destruct-node-process-argv`** — positional CLI args destructured straight
   from `process.argv` (no `slice`, elisions skip node+script)
2. **`destructure-this`** — drain `this.` off the *reads* of a small transform
   block, writes stay on `this.`

Both are **refactorings only when behavior is proven preserved**. If the
rewrite changes output for any input, it is a bug fix wearing a costume —
split it, prove it, and commit it under its own issue.

## Shared rules (apply to BOTH suboperations)

- **One codemode per commit.** Never bundle with reformat, dead-code removal,
  or a second destructuring flavor. The commit subject carries the suboperation
  name: `[rea-js-refactor/<suboperation>] <file>: <what>` (see `commit.md`
  checklist: skipped files, warnings, command, metrics table).
- **Never touch `var`.** Run after `es6-var-let-const`, or leave the site and
  record it — mixing declaration-kind changes into this operation violates the
  one-step rule.
- **Comments are never dropped; association may be improved.** Every comment
  of a collapsed line must survive in the same statement region. Preferred
  shape: keep it trailing on the binding it documents, named so the referent
  is unmistakable — `// numOfColumns: -1 for unlimited (don't join rest into
  last column)` (accepted on the first application, init `13d65666` +
  sample fix `d0c6eff`). Verbatim-only preservation is NOT the rule: when a
  comment demonstrably documents a *different* binding than the line it sat
  on (the `-1 for unlimiter` note parked on `template`), re-associate and
  lightly reword it, and disclose that in the commit body. Never leave an
  orphaned floating comment hovering over the statement. A comment vanishing
  in the same commit remains forbidden — dead-code removal is its own
  decision, usually forbidden outright.
- **Verification floor**: `node --check` + the repo's frozen suite green,
  test file untouched. Destructuring changes tokens ⇒ AST differs ⇒ this is
  always **Tier B**: add a before/after behavior proof for the command
  (byte-identical output / md5 smoke on the same data, like the
  `gko2-tasks-project` 77-row md5 check).
- **Fidelity bar**: the rewrite must be equivalent on the value's *whole real
  domain*, not on observed data alone. See the nullish matrix pitfall in the
  `destructure-this` section — the day we shipped `= []` (undefined-only) where
  the original `|| []` also caught `null`, a 500-row sample that happened to
  lack `null` was hiding the regression.
- **Discovery** (candidates in this repo):

```bash
grep -rln "process.argv.slice(2)" --exclude-dir=node_modules .
grep -rln "= this;" --exclude-dir=node_modules . --include='*.js'
```

---

## Suboperation A: destruct-node-process-argv

Collapse a run of positional-argument index reads into ONE array destructuring
of `process.argv`, skipping `node` + `script` with elisions — the usual modern
idiom (Zakas, *Human Who Codes* 2018; MDN; Stack Overflow canon):
`const [, , ...args] = process.argv`.

### Before / after (`bash/clmns`, issue #18 case 4)

Before:

```js
const progArgs = process.argv.slice(2); // returns only program specific args

const delimiter = progArgs[0];
const numOfColumns = progArgs[1];
const template = progArgs[2]; //-1 for unlimiter
```

After:

```js
// returns only program specific args
const [, , delimiter, numOfColumns, template] = process.argv;
// numOfColumns: -1 for unlimited (don't join rest into last column)
```

The intermediate array and its `slice()` copy disappear; the arity guard above
already reads `process.argv.length`, so nothing else depended on the binding.

### Slot mapping

| source read | pattern slot |
|---|---|
| `args[i]` where `args = process.argv.slice(2)` | slot `i + 2` (two leading elisions `, ,`) |
| `arr[i]` (any other array) | slot `i` |
| index with no read between two reads | hole `, ,` (empty slot) |

`const [a, , c] = arr;` is legal and behavior-identical to `a = arr[0]` +
`c = arr[2]` — holes are allowed; `undefined` for a short array matches plain
indexing.

### Guards — apply only if ALL hold

1. The source is `process.argv` directly, **or** a binding that is
   (a) assigned *only* from `process.argv.slice(2)` and (b) used *only* by
   these index reads. Case (b) fails on any other use — `.length`, iteration,
   `args[0] === '-h'` in a condition — then either destructure *the binding*
   (keep the `slice`) or skip the site entirely.
2. Reads are consecutive single-declarator `const name = src[N];` statements
   in one scope (blank lines and comments between them are fine; any other
   statement in between disqualifies — the source may be mutated).
3. Indices are unique (two names for one slot cannot be expressed).
4. ≥ 2 reads (one read + `slice` removal alone is not worth the churn — though
   a single `const [, , file] = process.argv;` is the accepted *replacement*
   for `const file = process.argv[2];`, it belongs to a rewrite of that line,
   not to this collapse).
5. Declarations are `const`/`let` (see shared rule: never `var`).

### Verification

`node --check`, frozen suite green (pin the arity/help branches first if the
command has none), and a byte-comparison of `-h` output when the help idiom is
touched. No test is written *by* this operation — the contract test must
already exist (repo rule: test before refactor).

### Candidates (init repo, 2026-10-17)

9 files with `progArgs[0]`-style reads: `bash/clmns` (done), `bash/_date_transform/cli`,
`json/_ldif2json/cli.js`, `json/_json_readable/cli.js`, `json/_json_diff_patch/cli.js`,
`http/_http-decode/http-decode.js`, `sonar/_sonar_search/cli.js`,
`xml/_xml-extract/xml-extract.js`, `xml/_xml-extract2/xml-extract2.js` — each needs
its guards checked individually (several also keep `.length` uses → those become
"skeleton + keep binding" cases or skips).

---

## Suboperation B: destructure-this

Destructure the receiver once at the top of a small transform block and throw
`this.` away from every **read**. Writes stay on `this.` — by necessity.

### Before / after (precedent: `gko/gko2-tasks-project`, init #21, commit `d24db6e7`)

Before (excerpt — the real site continues into a pipeline):

```bash
jsontool -a -e "
	this.name.length>50&&(this.name=this.name.substring(0,50)+'...');
	this._priority_name=this.ranking?this.priority_name+' '+this.ranking:this.priority_name;
	this.ids=(this.relatedTasks||[]).concat(this.docId).sort().join('/')"
```

After:

```bash
jsontool -a -e "
	const {name, ranking, priority_name, relatedTasks, docId} = this;
	this.name=name.length>50?name.substring(0,50)+'...':name;
	this._priority_name=ranking?priority_name+' '+ranking:priority_name;
	this.ids=[...(relatedTasks ?? []), docId].sort().join('/')"
```

Scorecard of the real case: `this.` occurrences 11 → 3 (only write targets
remain), one >80 line eliminated, 77-row live output md5-identical.

### Rules

- **Reads vs writes is the whole game.** `const {name} = this` snapshots
  values; a later `name = …` would mutate the *local*, not the record — so
  every assignment target keeps `this.` forever. The codemod purges `this.`
  from right-hand sides only. If a block is write-heavy, ROI is modest —
  apply only when reads dominate (long transforms, config plumbing).
- **Semantic-equality matrix for fallbacks** (the trap that bit us):

| value | `x \|\| []` (original idiom) | `x ?? []` | `= []` default in pattern |
|---|---|---|---|
| array | kept | kept | kept |
| missing key (`undefined`) | `[]` | `[]` | `[]` |
| explicit `null` | `[]` | `[]` | **TypeError** |
| other falsy (`'' 0 false NaN`) | `[]` | **kept** | kept |

  `|| ⊃ ?? ⊃ =default`. Restore *original* semantics unless you can justify
  narrowing: keep `?? []` only when the field's real domain is
  {array, missing, null} (probe it — 500-row probe showed null = 0), otherwise
  keep `|| []` verbatim. A destructuring default moves the fallback to the
  birth of the variable, but it silently drops the `null` arm — never do that
  for compatibility, only with evidence the arm is dead.
- **Engine compatibility is empirical.** `const`/destructuring/`??`/spread run
  inside whatever evaluates the payload (jsontool 9.x vs 11.x here). Probe the
  engine with a one-liner before adopting newer syntax; record the probe
  result in the commit body.
- **Classification for commit messages**: the destructuring line itself =
  Extract Variable / `prefer-destructuring`; conditional cleanup that rides
  along (ternary symmetry) = *Decompose Conditional* and is **a second
  codemod → second commit** (real case: three moves, proven, kept separable).

### Verification (Tier B, mandatory)

1. `bash -n` + shellcheck (no new findings) for shell carriers.
2. Live before/after on the SAME data: run HEAD version and working-tree
   version, compare row count + md5; empty-input and error paths too.
3. Direct semantics probes for every fallback arm (null / missing / present).

### Naming history (why the file is called this)

Born as a one-off on 2026-10-16 (`d24db6e7`) with an unresolved naming debate —
`destructure-this` vs `destructure-this-into-variables` vs
`introduce-destructuring-from-this` vs `destructure-receiver-into-variables` —
and lost when the session's memory went to a different codemod. The generic
operation `introduce-destructuring` (Fowler `introduce-*` prefix) now owns both
flavors; the short name **`destructure-this`** is the codemod label for the
object flavor, `destruct-node-process-argv` for the argv flavor.

## Pitfalls — consolidated

- **Nullish matrix** (`|| ⊃ ?? ⊃ =default`): choose by the field's *domain*,
  not by prettiness; a sample that never contained `null` is not proof.
- **Snapshot semantics**: destructuring creates value copies — write-backs are
  impossible; never promise "no more `this.`" for assignment targets.
- **Slot arithmetic off-by-two** on `process.argv`: `slice(2)[i]` is
  `process.argv[i + 2]`; forgetting the two elisions shifts every name one
  position (silent wrong-argument bugs).
- **Binding with other uses** (`.length`, conditions): collapsing destroys the
  binding others read — destructure the binding instead, or skip.
- **Comments** die in collapses if nobody moves them — move them, always.
- **Lost-at-birth operations**: applying a new codemod once and never writing
  the reference/memory is how this operation itself was almost lost; every
  first-ever application ends with the memory + reference step.