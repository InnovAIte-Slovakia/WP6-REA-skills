# extract-function — real before/after examples (case 01)

The `before/` dataset holds **7 samples**, each preserved as a self-contained
`before/sampleNN/<module>/script` + `after/sampleNN/<module>/script` pair of the
`extract-function` refactoring: an existing bash file gains a **new local
function**, the selected fragment moves into its body, and the old site is
replaced by a call to it. No file is created — a new standalone command would be
`extract-command`, not `extract-function`.

## Dataset profile

Fixed archive of real refactorings (layout `before/sampleNN/` + `after/sampleNN/`),
so `generate/` and `test/` are by design not part of this case.

Two documented transformations were applied on top of the original snapshots:

- **anonymised filenames** — the leaf file is renamed to `script`; the module
  directory is kept only to emulate the original location. Where a sample still
  identified its origin or mechanism (`sample07`: product dotfile, env var,
  auth transport), both sides were genericised identically so neither the
  product nor the auth scheme is recognisable, and the diff still shows only
  the refactoring.
- **bash comments removed** — full-line and trailing comments stripped, blank
  runs collapsed; the shebang and all code are untouched. Both sides of a pair
  are stripped identically, so the diff shows only the refactoring.

Every pair re-passes `bash -n`.

## Why each extraction was done

| Sample | Extracted function | Reason |
|--------|--------------------|--------|
| `sample01` | `concat_files_with_new_line` | **readability** — a cryptic `sed` one-liner (`-s '$G'`) was buried inside the caller under a trailing comment; naming it states the intent and isolates the odd command |
| `sample02` | `_sh_doc_build_css_path` | **readability** — CSS/template path resolution (incl. OS-specific forms) was interleaved with the render step; lifting it leaves the render function linear |
| `sample03` | `base_list` | **DRY** — the same `env \| grep …` pipeline was written three times, once per option branch |
| `sample04` | `isCurrent` | **DRY** — the "look up the file, print it, clean up" block existed twice (the second copy even carried a *DRY me* note) |
| `sample05` | `_curl` | **xargs** — the shared curl flags had to live in an `export -f`-able function so the `xargs … bash -c` children could call them; it also collapses three call sites |
| `sample06` | `fetch_stats` | **xargs + tests** — the per-package loop body became one self-contained function that `xargs` fans out per argument and a test can drive in isolation |
| `sample07` | `creds`, `is_b64_creds` | **tests** — inline credential handling was lifted into small pure functions so fixtures can exercise file/base64/plain/env cases directly |

## Mapping to classical refactorings

Each observed reason above is a classical smell or a classical guideline, and
each maps to one classical refactoring. Extracting a function is the single
answer to all four — the *reason* decides which smell you were actually curing.

| # | Reason in this dataset | Classical smell | Classical refactoring | Samples |
|---|------------------------|-----------------|-----------------------|---------|
| 1 | code only readable via a comment | **Long Function**, **Comments** | Extract Function | 01, 02 |
| 2 | unnamed cryptic block given a semantic name | **Mysterious Name** (no name at all) | Extract Function (creates the name); Rename Function when a bad name already exists | 01, 03, 05, 06 |
| 3 | same logic written more than once | **Duplicated Code** | Extract Function | 03, 04, 05 |
| 4 | fragment must become a callable / independently invocable unit | *no smell* — reuse guideline, down-ranked | Extract Function, then lift to sibling/top-level scope | 05, 06, 07 |

### 1. Long Function / Comments

- "Whenever we feel the need to comment something, write a function instead" —
  the function is named after the *intention* of the code rather than the way it
  works.
- The measure is not length but the **semantic distance** between what a
  function does and how it does it; a single line worth explaining is worth
  extracting.
- "If you need a comment to explain what a block of code does, try Extract
  Function." Comments are often the *deodorant* over a smell — refactoring
  first usually makes them superfluous.
- A comment sitting on a fragment is also the best hint for the new function's
  name.

`sample01` carries a trailing comment on the fragment; `sample02` buries the
path-resolution logic inside the render step.

### 2. Mysterious Name

- "Puzzling over some text to understand what's going on is a great thing if
  you're reading a detective novel, but not when you're reading code." Renames
  are among the most common refactorings of all; a good name saves hours of
  puzzled incomprehension.
- An **unnamed** block has no declaration to rename, so the extraction itself
  manufactures the name: the cryptic body moves under a new, purpose-named
  function, and the old site becomes a one-line call.
- The name is the **acceptance test** of the extraction: if no more meaningful
  name can be invented, the code should not be extracted at all.
- The reverse trick also holds: write a comment describing the purpose, then
  turn the comment into the name.
- Weak-name warning: `sample04`'s `isCurrent` restates placement, not purpose
  (`find_topo_file` would be the better name).

### 3. Duplicated Code

- "If you see the same code structure in more than one place, your program will
  be better if you find a way to unify them" — duplication forces every reader
  to compare copies and every change to chase them all.
- The simple case — the same expression in two places in one file — is exactly
  Extract Function, invoked from both sites.
- Variants, for discrimination when the duplicate is not exact:
  - similar but not identical → **Slide Statements** first to align the common
    items, then extract;
  - duplicate fragments in sibling subclasses → **Pull Up Method** instead of
    calling one from the other.

`sample03` (the same core pipeline at three sites), `sample04`
(near-duplicate block, so Slide Statements applies first), `sample05` (shared
flag set at three call sites).

### 4. No smell — reuse and callability

There is no classical smell for "this fragment cannot be invoked on its own".
Two things in the classical treatment stand behind these samples anyway:

- The **reuse guideline** — *code used more than once belongs in its own
  function* — exists, but is explicitly ranked **below** intention vs.
  implementation as a motive. It is a supporting reason, never the primary one.
- **Scope**: when a fragment must be reachable from outside its file, extract it
  first as a sibling, then lift it to top-level scope so the outer caller can
  name it directly. That is precisely what `export -f` + `xargs … bash -c`
  needs in `sample05`/`sample06`.
- **Tests** are the *precondition* for refactoring, not a smell to cure: every
  extraction here ends with "…replace the fragment with a call, **test**."
  `sample06`/`sample07` were driven by testability, which the classical
  treatment states as the safety requirement for doing any refactoring at all.

### Companion refactorings visible in the diffs

Some samples ride an extra classical refactoring alongside the extraction:

| Companion | Where it applies here |
|-----------|-----------------------|
| **Rename Function** (change declaration) | the classical fix once a name exists but is wrong — `sample04`'s `isCurrent` is the candidate; the other samples were named correctly at birth |
| **Slide Statements** | classical precondition for extracting a *near*-duplicate: align the common lines first, then extract — the missing step before `sample04` |
| **Inline Function** | the inverse move: if the new name turns out not to help, put the body back — none of these samples needed it |

## Provenance buckets

- **human (4)** — `sample01`–`sample04`
- **AI-assisted, operation tag missing (3)** — `sample05`–`sample07`: the commit
  message carries only a broad skill tag, never the operation's own
  `[<skill>/extract-function]` label, even though the diff is a real extraction.
- **AI-assisted, operation tag present (0)** — no bash history in the mined range
  carried `[<skill>/extract-function]`; the only tagged commits were JavaScript
  files and therefore out of scope for this package.

## Purity

Every sample is a genuine extraction (new definition absent in `before`,
moved fragment reappears as the body, call at the old site). Several carry
ride-along changes made in the same commit — a version bump, a control-flow
modernisation (`if/elif` → `case`), a parallelism change, a main-guard. Those
diffs are **impure** as a ground truth for the operation alone; the pure core of
each is the function introduction plus its call site.

## How they were found

1. `git log -i -E --grep='\[[^]]*extract-function\]'` — label net
2. `git log --grep='extract-function'` — message net
3. pickaxe nets — `git log -G '…name(args) {'`, `-G '…name() {'`, `-S'() {'`
   over the repo's bash source files
4. every candidate's patch read against the operation contract (same existing
   file, new definition, moved fragment, call at the old site, no intent change)
   — messages lie, the diff decides

<!-- Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash -->
