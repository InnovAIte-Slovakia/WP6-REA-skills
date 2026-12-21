# upgrade-dependency

## What is it

It is the **Library/API Updates** procedure of **rea-js-refactor** for JavaScript projects, addressing **Software CHANGES** through **replacement**, **version shifts**, and **removal** of installed npm dependencies.

## What it does

It identifies where a dependency is used, classifies its consumers, and decides whether it can be replaced, bumped or removed. It separates real usage from manifest echoes and dead imports.

It drives the change with tests and metrics: it ensures coverage exists, establishes a baseline on the old code, and measures the result with **npm audit** and **npm outdated** before and after. The procedure leaves the codebase with fewer dependencies and fewer vulnerabilities — or proves the opposite.

## How it Works

The **human** invokes the skill with an intent: replace a deprecated library, bump a version, or remove an unused dependency. The procedure is the same for all three; the flavor only changes which phases get the emphasis.

| Stage | What it does | Key tool |
|---|---|---|
| Agree | the agent confirms the intent and the defaults: freeze quirks, one consumer per commit | none |
| Discover | map every consumer of the dependency through the dual pipeline | **rea-audit/package-json-dependencies** *(ours)* |
| Prove | ensure tests exist, record the old-code baseline, clean the tests of vendor leaks | **npm test** *(off the shelf)* |
| Refactor | swap the old dependency one consumer at a time, remove the manifest entry, record the before/after metrics | **npm audit**, **npm outdated** *(off the shelf)* |

**Basic flow.** The agent confirms the intent with the user, runs the **rea-audit/package-json-dependencies** pipeline to classify every consumer, ensures tests exist, records the baseline on the old code, then refactors one consumer at a time — each swap verified by the suite and a live smoke test of the error paths. After the last consumer, it removes the manifest entry, reruns **npm audit** and **npm outdated**, and puts the before/after numbers into the commit message.

## Roles

| Human | AI | Tools |
|---|---|---|
| **Invokes** the skill with an intent: replace, bump or remove. | **Executes** the procedure when another task hands it a dependency task. **Initiates (launches)** it from within its own task — e.g. before a refactor, to measure the dependency footprint. | **rea-audit/package-json-dependencies** maps every consumer through the dual pipeline. |
| Sets the scope: which dependency, which repository, which branches. | Confirms the intent and the defaults with the human. | **npm audit** and **npm outdated** report the vulnerability and staleness counts. |
| Decides when to diverge from the defaults — fix quirks instead of freezing, batch instead of per-consumer. | Runs the procedure phase by phase; never improvises a shortcut. | **npm test** verifies the suite on both old and new code. |
| Reviews the before/after numbers and the commit message. | **Interprets** the audit results: classifies consumers, spots manifest echoes, recommends the next step. | **git grep** confirms zero remaining `require("old-dep")` hits after cleanup. |
| **Approves** the final commit. | Writes the commit message with the metrics table. | |

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** The before/after metrics table — **npm audit**, **npm outdated**, suite pass/fail, old-`require` grep hits — lands in the commit message body. The diff carries only the refactored code; the numbers never ship inside the diff.

**Guardrails.** Measures and refactors only, never silently. Claims stay inside what was measured. External-repo gate before touching foreign code. Memory written only after approval.

## Replication Package - Samples

There is **no replication package yet** for this subskill.

## Real Usage

**Replacing request with native fetch.** Migrating three consumers of the deprecated `request` library to the built-in `fetch` in the `init` repository: the `rea-audit/package-json-dependencies` pipeline found 3 code sites; after test-first preparation and old-code baselines (12/12, 6+6, 11/11 green on both sides), each consumer was swapped one by one — `sonar-search`, `_sonar_rules/cli`, `http-decode` — with the full suite never red on a refactor commit. Manifest cleanup removed the direct `request` and `when` declarations; `npm audit` stayed at 90 (transitive copies), `npm outdated` stayed at 34 (both packages were already at their latest).

**Same-lib version bump of acorn.** Upgrading `acorn` from 8.12.1 to 8.19.0: the dual pipeline returned zero code users — `USED-config` only — but two hidden consumer chains were discovered by tracing the dynamic `require(options.parser[0])` call. Two new test suites were written first (6 tests total), the old-code baseline recorded 1485 pass, and after the bump the full suite remained 1485/10/64 unchanged. `npm outdated` dropped 29→28; `npm audit` stayed at 61 (zero acorn advisories at either version).

**Decide-keep after investigation.** During a systematic walk-through of `package.json` dependencies in the same repository, the user asked about `printf`. The investigation found one consumer — the `clmns` command in `bash/` — using it for POSIX-style positional templates that `util.format` cannot replicate. Verdict: **keep** — one tiny leaf dependency bought a real feature. Later history confirmed a ReDoS fix landed in 0.6.1.

## Related

**rea-js-refactor/drop-byline** is the specialized, finalized implementation of this generic procedure — the replace-with-native flavor, where a third-party module is swapped for a built-in platform interface. It carries the full mechanic and trap table for the byline → node:readline swap, executed under the same upgrade-dependency phases.

**rea-audit/package-json-dependencies** is the mandatory dual-pipeline that discovers every consumer of a dependency (static scan + AST pipeline) and produces the USED/CONFIG/ECHO verdicts used as the foundation of the upgrade.

**rea-audit/npm-audit** measures the vulnerability count before and after the change; its tree view reconstructs the missing `package.json`-level importers that npm's own output hides.

**rea-audit/npm-outdated** measures the staleness count before and after the change.

**rea-js-refactor/git-recall** recalls how a similar dependency change was done previously in this repository — useful when the current task is unclear.

### Existing Tools

The procedure depends on three off-the-shelf commands that are part of every Node.js project: `npm test` for the suite, `npm audit` and `npm outdated` for the metrics. The two metrics (`npm audit`, `npm outdated`) are wrapped by rea-audit subskills so the audit side is consistent and auditable.

Discovery of consumers is handled entirely by our own `rea-audit/package-json-dependencies` pipeline — no other linters or scanners are involved.