# es6-var-let-const

## What is it

It is the ES6 variable-declaration modernization subskill of **rea-js-refactor** — a **JavaScript**-focused **Language Evolution** operation in the **CHANGES** domain. Currently it converts **var** declarations into **let** and **const** bindings.

## What it does

It finds every **var** declaration in a JavaScript file and replaces it with the correct ES6 keyword — **let** when the binding is reassigned, **const** when it is not. Variables that cannot safely be replaced are left as **var**. The replacement preserves hoisting behaviour and scoping; nothing else in the file is touched.

## How it Works

**Zero-shot prompt.** The agent reads the skill reference and runs the tool.

It calls **npx lebab@3.2.9** on each file — the version is pinned, the install/run is on demand, the tool run is under user permissions (or auto-approval guard/decision). The agent never modifies the output of **lebab** — it trusts the tool's transformation. If the agent detects something suspicious in a converted file, it may revert that file and report it as skipped. Nothing is written back — the flow ends with numbers.

## Roles

| Role | Responsibility |
|---|---|
| **AI** | Runs the tool on each file. |
| **Harness** | Manages permissions for the tool run. |
| **User** | Approves the tool run. |
| **AI** | Vet suspicious results; revert and report if needed. |

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** The before/after counts of **var**, **let** and **const** land in the commit message of the refactoring that launched this skill. The measuring run itself edits no files — the numbers live in the commit message, the diff carries only the transformation.

**Guardrails.** Never modify the output of the tool. Has veto rights to revert the tool's output when suspicious.

## Replication Package - Samples

The replication package exists under `samples/rea-js-refactor/es6-var-let-const`: it tests two static tools and six AI models. **lebab** passes all simple cases cleanly. The **5to6 codemod** fails on `case-b.js`. **openrewrite** misses the extensionless `case-a` file. **Claude Sonnet** and **Qwen3-Coder-Next** (skills off) pass simple files but miss the hoisting trap. **Qwen3-32b** models (both skills on and off) miss the extensionless `case-a` entirely — proving that models struggle to define what a JavaScript file is and that the skill's `find-javascript` is needed. No model makes the skill redundant; the skill is always needed.

## Real Usage

Applied on one repository, twenty files were converted across twenty-eight commits — eleven tagged, seventeen untagged — and the repository's own test suite passed after every conversion.

## Related

**rea-js-refactor/no-strict** is the closest sibling: another ES6 modernization subskill that removes `"use strict"` directives. Both share the same parent workflow and measurement discipline.

**Custom Workflows.** Thanks to the skill loading mechanism and AI governance, this skill may be triggered as part of other workflows.

### Existing Tools

- **lebab** — the winner; passes all test cases cleanly. Used as the production tool for this skill.
- **5to6 codemod** — fails on `case-b.js`; left out. Its `let` transform only ever emits `let` (never `const`), and jscodeshift's `*.js` extension filter skips the extensionless `case-a` shebang script entirely: `case-a` stays `var`, and all three hoisting-sensitive `var`s in `case-b.js` become `let`, which throws at runtime.
- **openrewrite** — misses the extensionless `case-a` file; left out. The `org.openrewrite.codemods.ecmascript.5to6.varToLet` recipe is only a wrapper around the same 5to6 `let.js` transform, so it inherits the identical behaviour — extensionless files skipped, hoisting-blind `var`→`let` — with Maven/plugin overhead on top: the same ugly tool, not a second opinion.