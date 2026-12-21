# drop-byline

## What is it

It is a JavaScript codemod in the **rea-js-refactor** skill that replaces the third-party **byline** line-splitting module with the built-in **node:readline** interface — no behavioural change. It is a finalized, specialised version of the **upgrade-dependency** procedure, a replace-with-native pattern in the Library/API Updates change type for the JavaScript language.

## What it does

It replaces the third-party **byline** module with the built-in **node:readline** interface in a single Node.js file, producing code with no behavioural change. The swap carries a trap table for empty-line behaviour — **readline** delivers empty lines where **byline** drops them — and for counting semantics, where the old code receives a **Buffer** and the new code receives a **String**. Both traps are resolved before the first line is written.

It reads the test file. Analyses border case coverage. Modifies the test if needed. The result is one fewer external dependency, byte-identical output on every input, and the same CommonJS **require** style the rest of the project uses.

## How it Works

The reference file **drop-byline.md** is a **zero-shot instruction-based** prompt: numbered imperative steps, pitfall warnings, and a constraint table. The two code blocks are reference patterns showing the before and after transformation shape, not input-output pairs.

**Basic flow.** The agent reads **drop-byline.md**, receives the target file from the user or another AI process, replaces it with the **readline** interface, guards empty lines, preserves counting units, and verifies in the repo's own test suite. It reads the test file. Analyses border case coverage. Modifies the test if needed. It runs **node --check** and puts the before/after numbers into the commit message. 

## Roles

| Human | AI | Tools |
|---|---|---|
| Supplies the file to edit — directly, or via another AI process. | **Executes** this skill when handed a drop-byline operation. **Initiates (launches)** the operation from within its own task — e.g. a cleanup sweep where it notices unmaintained dependencies. | |
| **Decides** when to diverge from the defaults — fix quirks instead of freezing, batch instead of per-file. | Performs sourcecode **file edit**. Decides tool. | No tools pinned by skill. |
| **Reviews** the before/after numbers and the commit message. | Reads the test file. Analyses border case coverage. Modifies the test if needed. | **node --check** validates syntax. |
| **Approves** the final commit. | **Interprets** the result — the swap is lossless when edge cases pass — writes the commit message with the metrics table, and commits. | **git commit** records the change. |

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** The before/after numbers appear as the metrics table in the commit message. The diff carries only the refactoring. The numbers live in the commit message.

**Guardrails.** Only edits what the reference specifies. Never modifies files outside the target. Memory written only after approval.

## Replication Package - Samples

A replication package exists at `samples/rea-js-refactor/drop-byline/01`. It contains only a before/after dataset — 16 pairs, no tests, no report, no generate scripts. Full details: [samples/rea-js-refactor/drop-byline/01/README.md](../../../samples/rea-js-refactor/drop-byline/01/README.md).

## Real Usage

The drop-byline codemod was applied on one repository: ~/workspaces/init. 16 files were swapped across 16 commits. 12 files belonged to standard swap (byline default → empty-line guard needed), 2 files belonged to the keepEmptyLines variant (no guard), 2 files were swapped together in a composite commit. 5 of 16 files carried incidental non-codemod deltas (version bumps, stale-TODO removal). All 16 swaps were verified by the target repository's own test suite — no external test harness was used. The skill was invoked as a standalone operation via the `/document-skill` slash command, not as part of a larger workflow. The selection of real usage samples has been converted to a replication package and is provided as a dataset at `samples/rea-js-refactor/drop-byline/01`.

## Related

- **rea-js-refactor/upgrade-dependency** — the generic parent procedure. Drop-byline is its replace-with-native specialization: a third-party module swapped for a built-in platform interface, executed under the same upgrade-dependency phases.

### Existing Tools

None known.
