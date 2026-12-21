# package-json-dependencies

## What is it

It is the **dependency usage discovery** procedure of **rea-audit** for Node.js projects, addressing **Software EVALUATION** as the discovery foundation for **Library/API Updates** under **Software CHANGES**. It maps every consumer through a dual-pipeline that catches not only **require** and **import** calls but also the provisioned **binaries** and **config references** that simpler tools miss. Currently it classifies each installed dependency as **USED-code**, **USED-bin**, **USED-config**, **REVIEW** or **UNUSED**.

## What it does

It discovers every way a declared dependency is **used** or **referenced** in the codebase: **require** and **import** calls in JavaScript, **binary invocations** in shell scripts and CI files, and **config references** in tooling declarations. It builds the bin map from each package's declared executables, so it finds tools by their real command names rather than their package names.

It classifies each dependency into a verdict ladder from **USED-code** down to **UNUSED**, separating real consumption from manifest echoes, commented-out lines, and prose mentions. The result is a reliable basis for deciding which dependencies can be removed, upgraded or replaced — and for tracing the upstream parents of a vulnerability in npm-audit.

When the repository is shared across other projects — for example the **init** repository consumed by dozens of downstream repos — the procedure can extend across the linked codebases to discover where its **provisioned binaries** are invoked. Those binary usages are invisible to a simple require/import scan in the home repo alone; the cross-repository links are discovered from the **AI scaffold** — **AGENTS.md**, skills, rules, plugins and other configuration files.

## How it Works

The procedure runs as **four sequential phases**, each with a defined role: Phase 0 gathers shared inputs, Phases A and B run independently in parallel, and Phase C merges and adjudicates their results.

| Stage | Tool | Role |
|---|---|---|
| Phase 0 — Inventory | **inventory.js** *(ours)* | collects all **package.json** files, builds the bin map from each dep's declared executables, lists tracked files |
| Phase A — Textual | git-grep *(off the shelf)* | broad recall scan for require/import patterns, bin names and config strings across all tracked files |
| Phase B — AST | **ast-grep** *(extended)* | precise structural parsing of require/import calls and shell command nodes; validates against the inventory |
| Phase C — Merge | **merge.js** *(ours)* | joins the two pipelines on file/line/dep, applies the adjudication matrix, emits the verdict ladder per dependency |

**Basic flow.** The agent confirms the target dependency with the user, then runs Phase 0 to build the shared inventory. It dispatches Phase A and Phase B as two independent subagent tasks running in parallel. When both report back, it runs Phase C to merge their JSONL outputs, adjudicating disagreements through the evidence lines. The final verdict table is presented to the user — nothing is written back to the codebase.

## Roles

| Human | AI | Tools |
|---|---|---|
| **Asks** the question: "who uses dependency X", "which dependencies are unused". | **Executes** the procedure when another task hands it a discovery request. **Initiates (launches)** it from within its own task — e.g. before a refactor, to measure the dependency footprint. | **inventory.js** collects all **package.json** files and builds the bin map from declared executables. |
| Sets the scope: which dependency, which repository, which branches. | **Coordinates** the dual-pipeline strategy: runs Phase 0, then **launches** Phase A and Phase B as two independent subagent tasks in parallel, each with its own output directory and tool-call budget. | git-grep *(Phase A)* scans for require/import patterns, bin invocations and config strings — high recall. |
| Decides when to trust the verdict or request deeper review. | **Consolidates** the results in Phase C: **merges** the two pipelines on file/line/dep, **adjudicates** disagreements through the evidence lines, applies the verdict ladder. | **ast-grep** *(Phase B)* parses require/import structurally; detects shell command nodes for binaries — high precision. |
| Uses the verdict table to decide the next step: keep, upgrade, replace or remove. | **Interprets** the verdicts for the human: distinguishes real usage from manifest echoes, commented-out lines and prose mentions; flags any REVIEW candidates needing a closer look. | **merge.js** joins the JSONL outputs, emits the final verdict table per dependency.

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits.** The procedure itself is read-only — it edits no files. When it is invoked as part of a larger refactor (for example **upgrade-dependency**), its verdict table is included in the commit message as part of the justification for the change.

**In memory.** Notable findings — unexpected usage patterns, surprising bin mappings, or unusual verdicts — are optionally stored as memory files for future recall.

**Guardrails.** The dual-pipeline is mandatory: running a single ad-hoc grep is a skill violation. The procedure measures only, never fixes. Cross-repository scans require explicit user approval. Memory written only after approval.

## Replication Package - Samples

There is **no replication package yet** for this subskill.

## Real Usage

**Baseline of the init repository.** Scanning the **init** repository's 68 installed dependencies: the dual pipeline returned 1,791 rows from Phase A and 103 from Phase B; after merge, 24 dependencies were **USED-code**, 19 **USED-bin** (many discovered only through their declared executables like `json2yaml`, `jwt`, `cheerio` — not their package names), ~25 fell into **REVIEW** or **UNUSED** — mostly manifest-echo or comment-only. The run exposed that a pure require/import scan would have missed roughly half the real consumers.

**Foundation for upgrade-dependency.** Every **upgrade-dependency** run begins with the package-json-dependencies pipeline to classify the target dependency's consumers before touching code. In the request→fetch migration, it identified exactly three code-site consumers; in the acorn bump, it returned zero code users and triggered a deeper dynamic-require investigation.

## Related

**rea-js-refactor/upgrade-dependency** is the primary consumer: it invokes package-json-dependencies as its mandatory discovery phase before any replacement, bump or removal.

**rea-audit/npm-audit** uses it for its upstream traversal: once a vulnerability is identified, the pipeline traces which declared dependency pulls it in, then where that parent's consumers live.

**rea-audit/npm-outdated** shares the same discovery foundation — knowing where a dependency is used is prerequisite to deciding whether a newer version is viable.

**ast-grep** is the Phase B engine: the pipeline runs through its custom structural rules (require/import parsing, shell command nodes), providing the high-precision half of the mandatory dual pipeline.

### Existing Tools

Many tools map JavaScript dependencies: **npm ls**, **codebase memory**, **Cinderella** and others. Almost none search for provisioned **binaries** — the executables declared in each package's bin field — which is where the real cross-project consumption lives. Our approach with custom **ast-grep** rules, combined with a dual-pipeline merge, covers both code and binary usage reliably. The methodology is designed to extend to other dependency types beyond npm — Python, Maven, Go — wherever a declared artifact is consumed in ways a simple require/import scan cannot see. The full survey of considered tools is in **doc/20-existing-tools**.
