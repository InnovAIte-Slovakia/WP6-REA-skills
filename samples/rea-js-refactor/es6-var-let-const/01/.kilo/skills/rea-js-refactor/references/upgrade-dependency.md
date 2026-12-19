# upgrade-dependency — Full Reference

Generic procedure for **replacing, upgrading or removing an installed
`package.json` dependency**. Three flavors share ONE procedure:

- **version shift** — old lib → replacement (deprecated lib → platform/built-in
  equivalent)
- **drop to built-in** — lib → platform API (concrete case with its own trap
  table: [`drop-byline/index.md`](drop-byline/index.md))
- **pure removal** — dep has zero users (candidates come from `rea-audit` →
  `package-json-dependencies` UNUSED verdicts)

The procedure is deliberately identical for all flavors: **investigate users →
ensure tests → prove baseline → spec-ify tests → hide implementation details →
refactor one consumer at a time → clean the manifest.** Concrete worked
examples, repo names and recorded numbers live in **skill memory** (below,
Precedent), not here — this file stays technology- and repo-agnostic.

## When to use

- a dependency is deprecated, vulnerable, or being replaced by the platform
- an audit says "unused" and you want to act on it
- an upgrade is blocked by behavioral coupling scattered through tests

## Flavors and their strategies

The procedure below is flavor-independent; the flavor decides the *emphasis*
of Phases 4–6:

| Flavor | Typical trigger | Emphasis |
|---|---|---|
| **replace-with-native/platform** | lib unmaintained/deprecated; platform now ships the feature | Phases 4–6 in full: behavior traps of BOTH APIs must be characterized before the swap (the old lib's quirks become explicit specs); see `drop-byline/index.md` for one concrete recipe |
| **same-lib version shift (bump)** | new major/minor, security fix, engine requirement | decide by **suite strength** (below), then Phase 1 = *API-change* impact: changelog/release-notes + every client's call sites |
| **pure removal** | UNUSED verdict | Phases 1 + 2 + 7 mostly; skip 4–6 (no code swaps) |

**Version-shift decision rule:**

- **Strong suite exists** (covers the clients, runs offline/quick):
  *quick replace → run the suite → analyse the failures* — the tests are the
  impact detector; each red is a discovered API change (fix code or re-spec,
  per Phase 4/6 rules). Still skim the changelog so surprises are expected,
  not discovered.
- **Weak or missing suite**: do NOT bump first — Phase 2 (build the tests)
  then changelog/API-change review, then enumerate clients and impact each
  call site against the changed API before editing.

**Relation to flavor recipes:** files like `drop-byline/index.md` are *recipes*
(one swap, its trap tables) executed **under** this procedure — the phases
govern order and evidence, the recipe governs the mechanics of the swap.
Library-specific worked examples and remembered outcomes live in **skill
memory**, not in this file.

## Phase 0 — policy preflight (decide BEFORE touching code)

| Question | Options | Default |
|---|---|---|
| Behavior stance | freeze legacy bytes (quirks stay, documented) vs fix quirks deliberately (red-first contract change) | **freeze** for a *technical rewrite*; quirks get a code comment, and an issue **only if the user asks** |
| Scope | per-consumer commits or one shot | per-consumer: one dep user at a time |
| Engine floor | does the replacement need a newer runtime? | declare it in `engines` in the same manifest commit |

Record the answers; they arbitrate every "should I fix this?" impulse later.

## Phase 1 — investigate users (mandatory, evidence first)

Use `rea-audit` → **`package-json-dependencies`** (dual pipeline), even for a
single dependency — a hand-written grep is a skill violation there. Phase 0
inventory + bin map; Phase A textual + Phase B AST as **independent subagent
tasks**; Phase C merge → per-dep verdict (`USED-code` / `USED-bin` /
`manifest-echo-only` / `UNUSED`).

- **Bin ≠ package name** — read the bin map, not the dep name.
- **English-word deps** (`when`, `request`, `open`, `printf`) flood Phase A
  with mentions/comments — recall first, adjudicate later.
- If a pipeline returns empty/silent: **retry once, then compensate**
  (literal grep incl. vendored trees + audit every dynamic
  `require(path/var)`) and **declare the gap in the report**. Do not pretend
  the merge was clean.
- Cross-check the human story: which commit added the last user? (Confirms
  the verdict and bounds the work.)

Deliverable: list of consumers (file:line), their usage kind, and the
transitive picture (`npm ls <dep>` — see Phase 7 caveat).

## Phase 2 — tests must exist (no test, no refactor)

- Every consumer chain needs coverage **first** (repo rule: repo-owned
  dependencies are tested bottom-up; an untested wrapper must gain its test
  *before* its shared engine moves).
- Write the missing tests against the **current** code, get them green, and
  commit them **standalone** — the refactor diff must not contain test files
  it depends on. (Proof pattern: `git show <refactor-commit> --stat` shows
  code only.)
- Dry-run first (`--dry-run` / `DRY_RUN=1`), then real run.

## Phase 3 — old-code-first baseline

Run the **final** test set against the current implementation and record the
counts *before* any refactor line changes. Technique: stash the WIP rewrite
(`git stash push -m wip -- <file>`), run, restore (`git stash pop`), run again.

- Same tests, both implementations, both green → equivalence claim has teeth.
- A test that **fails on OLD code** is a *bad spec*, not a regression — fix
  the test instead of bending the implementation to it.

## Phase 4 — spec-ify the tests (purge implementation-detail leaks)

Characterization pins leak code into tests; rewrite them as the desired
contract. Leak catalog and replacement:

| Leak (symptom) | Spec instead |
|---|---|
| vendor error strings (`socket hang up`, `Parse Error`, `Invalid URI "..."`) | one app-owned line (Phase 5) + `cause:` line, wording-free |
| library log lines (promise-library "unhandled rejection" chatter) | drop — or assert the *desired* behavior (e.g. non-zero exit) |
| exit code pinning a known bug (silent success on failure) | desired contract (non-zero), red-first |
| header casing/order, fabricated status lines | header *values* case/order-insensitive; or, if behavior must freeze, a **labelled CHARACTERIZATION** pin |
| stack frames / file paths in output | the domain line, message-agnostic |
| `stdout + stderr` concatenation | separate assertions per stream (never concat) |

Rules:
- **Red-first** (repo test rule): spec change → run red against current code →
  then change code → green. Record the red counts.
- Loosening rewrites that current code already satisfies need no red phase —
  but say so.
- Freezing a quirk instead of fixing it: label the pin `CHARACTERIZATION …
  frozen` and put the explanation in the **code** comment.

## Phase 5 — hide implementation details in the code (when the spec demands it)

If stderr/exit/stream contracts must become app-owned, funnel every failure
through one boundary. Plain error with manual `cause` — **no error classes**
(engine floors often predate `{ cause }` options):

```javascript
async function main() {
  try {
    printResults(await fetchPages());
  } catch (err) {
    const e = new Error('my-command failed: cannot fetch data');
    e.cause = err;
    throw e; // an error MUST throw - never swallow into console.error + exit
  }
}
```

- Contract shape: `OWNED domain line` + `cause: <vendor detail>` (detail is
  printed, **never pinned**), non-zero exit, stdout clean, help/URL lines keep
  their contracted stream.
- **Throw must throw**: verify the process boundary actually renders domain +
  cause and exits non-zero — uncaught-exception and unhandled-rejection
  renderers differ; smoke every error path.
- Trap: a synchronous `throw` inside an async-library callback unwinds through
  that library's frames (its double-callback guard fires and the domain error
  is masked). Defer the throw one tick (`process.nextTick(() => { throw e; })`)
  so it escapes *your* chain — the contract is unchanged.

## Phase 6 — the real refactoring (one consumer at a time)

1. **Mechanical first.** Default instruction is *"no changes, no
   improvements"*: preserve expressions, comments, guards; only the transport
   (or API) swaps. Improvements are separate, spec-first decisions.
2. Swap, syntax-check, run the consumer's suite → if red: **fix the CODE,
   never the test** (tests were proven on both sides in Phases 3–4 — the one
   exception is the "fails on old too" bad-spec case).
3. Full suite + live smokes of every error path (exit code, stdout bytes,
   domain/cause lines) — numbers, not feelings.
4. Differences forced by the new transport (e.g. WHATWG header casing) go in
   the commit message as the *only* declared delta.
5. Known caveat: after removal from the manifest, a **hoisted transitive**
   copy may still resolve `require()` — suite green is necessary but is NOT a
   usage proof; the Phase 1 pipeline evidence is.
6. Move to the next consumer; repeat. Do not batch consumers in one commit.

## Phase 7 — manifest cleanup

- Remove the direct declaration + lockfile entries (only when Phase 1 says
  zero users — transitive parents keep installing their own copies).
- Measure **`npm audit` and `npm outdated` before and after** and put both
  numbers in the commit message — including "unchanged" with the *why*
  (deduped transitive copies carry the advisories; deprecation ≠ staleness).
- Bump `engines` if the replacement's runtime requires it; decide the
  `version` field deliberately (published artifact → semver; git-sourced
  internal toolbox → say why you skip it).
- Final: full suite, `git grep` for the old `require(...)` = zero matches.

## Phase 8 — commits and history

- Pair per consumer: **test commit first, then refactor commit** (both under
  the tracking issue); deps/engines last.
- Commit messages MUST follow [`commit.md`](commit.md) (its checklist is
  binding: scope prefix, skipped files, warnings, command) — and for this
  operation the **Metrics section is mandatory**: include the Before/After
  metrics table below (an empty table is not acceptable; if a metric truly
  does not apply, write `None` with the reason, per commit.md).
- Bodies still state the evidence narrative (old/new suite counts, red-first
  numbers); metrics table carries the numbers. Repo AI-marking line; no
  `Signed-off-by` unless the repo wants it; push only on explicit request.
- Too much churn on one file while it is still unpushed? **Reset it away**
  (`git reset --hard <pre-churn>` after verifying the tail commits touch only
  that file; keep a `backup/` branch) rather than stacking compensating
  commits — then redo the step cleanly.

## Expected metrics (the commit's Metrics table)

For an upgrade/removal of an npm dependency these are the relevant columns —
collected **before** Phase 1 and **after** Phase 7, then emitted both **in the
session report to the user** (mandatory: metrics are reported after every
source-code change, table format below) and as the `commit.md` metrics table:

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| `npm audit` total (+ severity split low/mod/high/crit) | … | … | … |
| `npm outdated` row count | … | … | … |
| suite: pass / fail / skipped | … | … | 0 fail |
| `git grep` hits for the old `require("<dep>")` | n | 0 | −n |

**Collection (run the same commands for the baseline and the final state):**

```bash
npm audit 2>&1 | grep -E '^[0-9]+ vulnerabilities'
npm outdated --parseable | wc -l
npm test 2>&1 | grep -E '^ℹ (tests|pass|fail|skipped)'
git grep -n "require('<dep>')" | wc -l
```

Expected direction **by flavor** (deviations are findings, not errors):

| Flavor | audit | outdated | suite fail | old-require grep | diff churn |
|---|---|---|---|---|---|
| replace-with-native | may drop OR stay (transitive copies) | ~ | 0 after | → 0 | ↑ slight per consumer |
| same-lib version bump | often ↓ (the point of a security bump) | row for that dep → gone | 0 after | unchanged (name stays) | ↑ slight |
| pure removal | stays if transitive parents keep it | row for that dep → gone | 0 after | → 0 | ↑ slight (manifest only) |

Rules:

- **audit and outdated are THE headline metrics for this operation** — even
  when they come out unchanged: record them anyway and explain *why* in the
  Change cell or the body (deduped transitive copies; deprecation ≠
  staleness). Silence looks like you did not measure.
- Capture BEFORE before touching Phase 2 (baseline state), AFTER only once
  the suite is green on the final state.
- Secondary evidence (old/new pass counts, red-first counts) goes in the
  narrative; the table stays the four rows above unless another metric is
  genuinely central to the flavor (e.g. a code metric for a large rewrite —
  collect those via `rea-code-metrics`).

## Pitfalls (process-level)

- trusting one pipeline silently — compensate and declare, never assume
- "green proves absence" — hoisting hides removed deps
- spec written against observed bugs instead of the desired contract
- a draft assertion failing on OLD code → it was the wrong spec
- `console.error`-and-exit swallowing errors the spec said must throw
- throwing across an async-lib callback boundary → double-callback mask
- capturing the wrong side of a piped/loopback transfer and echoing it
- letting tests pin accidentally-fabricated output bytes — either spec the
  source of truth or label it CHARACTERIZATION-frozen; never drift into
  either by accident

## Precedent

Concrete worked examples are **kept in skill memory**, not here — the set is
grown with every executed run (e.g. one full migration run, one
investigate-then-keep-or-bump decision, …):

```bash
find -L ".memory/rea-skills/rea-js-refactor/" -type f -name '*.md' -exec grep -Hn "^prompt:" {} + | sort -r
```

Read the matched files (they carry repo paths, exact counts, red/green
numbers, per-library traps and the pitfalls hit on the real runs). Recipes
for individual swaps: [`drop-byline/index.md`](drop-byline/index.md). When stuck,
`git-recall` the target repo's history for a prior upgrade/drop commit and
reuse its shape instead of improvising.