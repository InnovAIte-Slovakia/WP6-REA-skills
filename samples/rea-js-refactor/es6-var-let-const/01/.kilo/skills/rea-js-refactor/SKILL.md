---
name: rea-js-refactor
description: >-
  refactor javascript. Operations: es6-var-let-const, drop-byline (byline module ->
  node:readline), introduce-destructuring (suboperations: destruct-node-process-argv,
  destructure-this), upgrade-dependency (generic procedure for
  replacing/upgrading/removing an installed dependency: investigate users -> tests
  first -> old-code baseline -> spec-ify tests (kill impl-detail leaks) -> hide impl
  details -> refactor one consumer at a time -> manifest cleanup; covers
  replace-with-native, same-lib version bump (strong suite: quick replace + test +
  analyse; weak suite: changelog/API-impact per client first) and pure removal;
  concrete examples in skill memory), git-recall (when stuck, recall prior
  refactorings from git history), no-strict (remove "use strict" directives
  via pinned ast-grep or jscodeshift codemod).
---

# rea-js-refactor skill

Read and understand **all sections** before continuing.
Identify the requested operation, then load **only** the relevant reference file for that operation.
Do not load all reference files upfront.

## Overview

This skill provides guidance for performing refactorings on JavaScript files and projects, with a focus on collecting meaningful metrics before and after the refactoring to measure its impact.

## Supported Operations

### es6-var-let-const

Converts "old" variable declarations ```var x``` to new ES6+ declarations ```let``` and ```const```.

→ **Full details, examples**: [`./references/es6-var-let-const/index.md`](./references/es6-var-let-const/index.md)

### no-strict

Removes `"use strict"` / `'use strict'` directives (top-level and nested).
Run only after the reference's **eligibility gate** passes (redundancy proof,
or lint gates + manual residuals for a real strict → non-strict move).

→ **Full details**: [`references/no-strict.md`](references/no-strict.md)

### drop-byline

Replaces the third-party `byline` line-splitting module with the built-in `node:readline`
interface in a Node stdin helper, preserving behavior. Watch the one trap: `readline`
**keeps** empty lines where `byline` **drops** them (filter with `if (line.length === 0)
return;`); also mind `crlfDelay: Infinity` and Buffer-vs-String counting. Often the
companion step of a `rea-bash-refactor` `convert-to-node`.

→ **Full details**: [`references/drop-byline/index.md`](references/drop-byline/index.md)

### introduce-destructuring

Unpacks array/object members into local bindings (MDN "Destructuring" /
ESLint `prefer-destructuring` / Fowler *Extract Variable*). One generic
operation, **two suboperations**:

- **`destruct-node-process-argv`** — collapse positional-argument index reads
  into one `const [, , a, b] = process.argv;` (no `slice`, elisions skip
  node+script; guard the intermediate binding's other uses like `.length`)
- **`destructure-this`** — drain `this.` off the READS of a transform block;
  write targets keep `this.` (snapshot semantics), fallback arms must keep the
  original `||` nullish matrix, Tier-B before/after behavior proof mandatory

→ **Full details, shared rules, guards, pitfalls**: [`references/introduce-destructuring.md`](references/introduce-destructuring.md)

### upgrade-dependency

Generic, repo- and technology-agnostic procedure for **replacing, upgrading
or removing an installed dependency** (deprecated lib → platform API, version
shift, or drop). Fixed phases: policy preflight → investigate users
(mandatory `rea-audit` dual pipeline) → tests must exist (standalone test
commit) → old-code-first baseline → spec-ify tests (kill implementation-detail
leaks, red-first) → hide impl details behind an OWNED domain error line +
cause → refactor one consumer at a time, mechanical only → manifest cleanup
(audit/outdated before+after, engines, transitive caveats). Use whenever the
task is "swap/upgrade/remove dependency X" — concrete worked examples live in
skill memory, NOT in the reference.

→ **Full procedure, leak catalog, pitfalls**: [`references/upgrade-dependency.md`](references/upgrade-dependency.md)

### string-concat-to-string-template

Converts JavaScript string `+` concatenation into template literals. Candidates
are found with an ast-grep query over the `find-javascript` inventory (e.g.
`'$A + $B + $C'` with `A`/`C` constrained to `kind: string`), then judged **one
by one**: convert only where a template literal improves readability (visible
element/attribute wrappers, dropped `\"` escaping); leave neutral sites untouched
and record why. Coercion check first — interpolations must already be strings or
ToString-equivalent. Manual LLM edit, no codemod; pin behavior with the file's
test suite before/after. Worked examples: skill memory.

---

## find-javascript — identifying JavaScript files

→ [`references/find-javascript.md`](references/find-javascript.md)

---

## check-syntax — verifying JavaScript scripts

→ [`references/check-syntax.md`](references/check-syntax.md)

## format-js

Must read before editing or writing any new code:
→ [`references/format-js.md`](references/format-js.md)
---


## Skill Memory
**MUST load before starting any operation**: [`references/memory.md`](references/memory.md)

## Metrics

**MUST report a Before/After metrics table in the session** after every
source-code change, and include it in the commit's Metrics section (format
per [`references/commit.md`](references/commit.md)).

- `upgrade-dependency` — definitions, collection commands and the
  flavor-based expected-direction matrix live **inline** in
  [`references/upgrade-dependency.md`](references/upgrade-dependency.md)
  → *Expected metrics*: `npm audit` + `npm outdated` are the headline
  metrics, plus suite pass/fail and old-`require` grep hits.
- Other operations: collect only metrics the operation directly affects
  (code metrics via the `rea-code-metrics` skill); a shared
  `references/metrics.md` will take over once completed — until then the
  per-operation reference is the source of truth.

> Only metrics actually collected may appear in the table.

## Commits
**MUST read and follow**: [`references/commit.md`](references/commit.md)
**You MUST complete the CHECKLIST in commit.md before committing.** Failing to follow the format is a skill violation. 

## git-recall
If you are stuck, recall how this refactoring was actually done here before (RÉA or human) instead of guessing: [`references/git-recall.md`](references/git-recall.md)

## Who Am I
 Load and use insttructions in [`references/whoami.md`](references/whoami.md) file when the user asks any of: 
- *"who are you"*, *"what can you do"*, *"what can you really do"*
- *"tell me about yourself"*, *"what is your experience"*, *"what have you done before"*