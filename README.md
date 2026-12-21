# About This Repository

This repository contains the implementation of the RÉA Skills, developed as part of [InnovAIte project][innovaite].

## Installation

To install RÉA Skills in your kilocode enabled project, run:

```bash
npx github:InnovAIte-Slovakia/WP6-REA-skills
```

Full details — all install sources, default layout (skills, agents, actions, rules, commands, and `.memory/`), legacy memory migration, and configuration notes — are documented in [doc/install/index.md][doc-install].

## Quick Start: Introducing RÉA

Open Kilo Code and ask RÉA to introduce herself:

**PROMPT:**
```text
/rea-skills/whoami
```

The assistant responds with a description of its capabilities. From there, you can ask follow-up questions in the same session.

For example:

**PROMPT:**
```text
Ok which audit operations can you perform, which are highly relevant to my project?
```
The answer will be a complete list of RÉA specific skills and subskills, something similar to [doc/whoami](./doc/whoami/readme.md)

## RÉA — SKILLs for AI-Assisted Software Maintenance

The official scope of InnovAIte deliverable D6.4 was framed around AI-assisted refactoring of source code in non-typed languages and deployed system monitoring. In practice, we found that maintenance cannot be confined to refactoring alone, nor to typed versus untyped distinctions. 

The work evolved into a broader set of **SKILLs** — reusable, human-guided AI capabilities that address the full spectrum of changes, related to software maintenance across the four domains of 

- Software **STRUCTURE/ORGANISATION** (how the system is organised)
- Software **CHANGES** (how the system evolves)
- Software **PROBLEMS** (what can go wrong)
- Software **EVALUATION** (how we assess the system)

For the scope of this work we are proposing following categorization of changes during software management:

- Software **CHANGES** (how the system evolves)
    - Business-Driven Changes (new features, requirement shifts, deprecations)
    - Corrective Changes (REAL business bugs found by operation or tests — incorrect data, calculations, process flows, etc. — plus regression repair and hotfixes; NOT static-analysis / code-quality findings, those are "Fixing CQT findings")
    - Language Evolution (ECMAScript, Python, Rust editions)
    - **Library/API Updates** (library upgrades, breaking API changes, license compliance)
    - Platform / Framework Migrations (Java EE → Jakarta, .NET Framework → .NET Core, Oracle → PostgreSQL)
    - Paradigm Shifts (OO → functional, callbacks → async/await, monolith → microservices)
    - Documenting Code & Updating Comments
    - **Refactorings to Patterns** (introducing patterns via refactoring)
    - **Code Refactorings** (behaviour-preserving structural improvements)
    - **Fixing CQT findings**  (fixing simple findings discovered by CQT-code quality tools.

As implemented, RÉA delivers a collection of SKILLs targeting software maintenance for following languages:

- **Bash**
- **JavaScript/TypeScript**
- **Python** 
- **Groovy**
- data formats (**XML**, **JSON**)
- schema files (**XSD**, **JSON Schema**)
- **Markdown** 
- some others

See the [Language × Feature Overview][language-feature-overview] appendix for the per-language matrix of operations, tools, skills, and collected metrics.



### RÉA - AI orchestrated codemods+

In essence, RÉA Skills can be described more as **codemods** than traditional refactorings. A codemod (short for "code modification") is an automated script that transforms source code via AST manipulation — Martin Fowler defines it as ["a tool to automate large-scale code changes that would be tedious and error-prone if done manually"][fowler-codemods]. The term was coined at Facebook (Meta) in 2008 for JavaScript modifications (see their [codemod repository][facebook-codemod]) and was later adopted by the broader software engineering community. In the RÉA ecosystem, these codemods are executed through various means: pure LLM prompting, specialized third-party tooling, bespoke RÉA scripts, or AI-generated ad-hoc transformations — all orchestrated by the AI assistant (harness). 

RÉA extends the traditional codemod concept beyond source code: it also transforms configuration files (JSON, YAML), schema definitions (XSD, JSON Schema), Markdown documents, and data formats (XML), making it a comprehensive toolset for automated file transformations. 

Codemods are the heart of RÉA, complemented by two cross-cutting skills: `rea-code-metrics` measures and verifies the impact of every change (the metrics used for refactoring verification), while `rea-audit` evaluates codebase and dependency health — surfacing the problems that *trigger* refactoring and codemod work in the first place. RÉA does not aim to replace established code-quality tools (CQT) — it integrates with and extends them; replacing them is not an objective of RÉA at this phase of the project, but a necessary side effect of codemods. This approach goes beyond pure transformation: it both evaluates the changes it performs and indicates when change is needed.

## Architecture of RÉA SKILLs

Most of RÉA functionality is implemented as SKILLs, following [Agent Skills][agent-skills] standard. Typical layout or our skill:

    my-skill/
    ├── SKILL.md            # Required: metadata + instructions
    ├── scripts/            # Optional: executable code
    │   └── find-*          # Find files to apply modifications (using Cinderella)
    ├── references/         # Optional: documentation
    │   ├── find-*.md       # Discovery doc for the find-* script
    │   ├── check-syntax.md # Standard syntax-verification doc
    │   ├── git-recall.md   # recall prior refactorings from git history
    │   └── ...             # Per-operation docs, metrics, etc.
    ├── assets/             # Optional: templates, resources
    └── ...                 # Any additional files or directories


**Extra layer of progressive disclosure:**

RÉA skills implement an **extra layer of progressive disclosure** to manage complexity.

**Dynamic Subskill Discovery:** RÉA Skills support **three** architectural approaches for handling **multiple operations per skill**. 

The **manual approach** (used by most skills) explicitly lists all available operations in `SKILL.md`, allowing the AI to pick the right one directly from the overview. The **purely dynamic approach** (pioneered in `rea-document-code`) defines only a discovery algorithm in `SKILL.md` — at runtime, the skill searches for files matching a pattern (e.g., `references/rea-document-code-*.md`), reads their YAML frontmatter to extract capabilities, and matches the appropriate subskill based on task description and target file characteristics. This offers **maximum extensibility: new operations can be added by simply creating a new reference file**, without modifying the parent skill. The 3rd experimental approach for tool heavy SKILLS is: The skill is **minimal/lean** — `SKILL.md` only instructs the AI to call `--help` (or `-h`) on each available command/script and parse the returned help text. Each script has **very heavy, self-describing help strings** containing usage, samples, schemas, output formats, and examples. The AI discovers capabilities at runtime by reading help/man output. This shifts documentation burden from `SKILL.md`/`references/` to the scripts themselves — making each tool self-documenting. Ideal when tools are stable, well-tested, and their help output is authoritative. This approach also encourages dry prinicple and non AI specific development, instead of creating AI only specific helps.

### Dynamic Subskill Discovery: manual approach (architecture 1)
 Each skill folder follows a structured organization: `SKILL.md` serves as the entry point with metadata and operation overview, loaded first; the `references/` folder contains detailed documentation for each operation (refactoring, codemod, eval) — including a special `metrics.md` that defines metrics for measuring refactoring impact (e.g., LOC, character count, link counts, duplicate detection) with collection commands and expected change directions — loaded lazily only when invoked; the `scripts/` folder holds executable code implementing operations using real tools — 3rd party libraries, AST/CST parsers, linters (ESLint, shellcheck), AST-grep rules, or simple bash/node/python scripts — this is where actual code transformation happens; special scripts like `find-*` query the codebase using Cinderella definitions to locate files matching specific tasks and patterns (e.g., find functions to extract), while `git-recall.md` (a reference, not a script) teaches how to search git history for prior refactorings when stuck. Each `find-*` script has a companion `references/find-*.md` describing its discovery modes, and every language skill ships a `references/check-syntax.md` for verifying syntax — both are language-specific; finally, the memory is stored in `.memory/rea-skills/<skill>/` (outside the `.kilo/` permission-protected area) — stores successful transformation patterns and lessons learned from past sessions, enabling the skill to improve over time. When using the skill, the AI assistant reads `SKILL.md` first, loads relevant reference files on demand, and stores successful refactorings in `.memory/rea-skills/<skill>/` for future reference — effectively "learning" from experience across projects.

**Example skill structure:**

```
my-skill/
├── SKILL.md              # Overview + list of operations (load first)
├── scripts/
│   ├── find-*            # Find files to apply modifications (using Cinderella)
│   ├── operation-a.sh    # Implementation
│   ├── operation-b.py    # Implementation
│   └── operation-c.js    # Implementation
└── references/
    ├── find-*.md         # find-* discovery doc (load on demand)
    ├── check-syntax.md   # syntax verification doc (load on demand)
    ├── git-recall.md     # when stuck, recall prior refactorings from git history
    ├── operation-a.md     # Detailed instructions (load on demand)
    ├── operation-b.md     # Detailed instructions (load on demand)
    ├── operation-c.md     # Detailed instructions (load on demand)
    └── metrics.md         # Metric definitions for measuring impact (optional)
```

**Detailed documentation for each operation:**

Reference files in `references/` start with a brief intro/description — this is where **when to perform** belongs, explaining when this operation should be applied, including checks to verify parent SKILL.md correctly loaded the skill, guidance for composite refactorings with multiple subskills, and potential instructions for ordering of refactoring steps.

The rest of the reference file then follows this consistent structure:

- **title** — operation name with "— Full Reference" suffix (e.g., `extract-function — Full Reference`)
- **when to perform** — guidance on when this operation should be applied; includes checks to verify parent SKILL.md correctly loaded the skill; useful when multiple subskills are loaded during composite refactorings; may contain instructions for ordering of refactoring steps
- **scope of the operation** — what files are involved (snipped code, user-supplied files, tool-detected files)
- **parameters** — what the user must specify to apply the operation
- **mechanics of the operation** — step-by-step instructions for performing the transformation, including:
  - what scripts in `scripts/` are involved
  - what real tools are called (e.g., ast-grep, shellcheck, js-yaml, linters)
  - how these tools integrate into the workflow
- **before/after examples** — short concrete code showing the transformation; keep examples minimal since the skill relies on memory and git-recall for detailed examples; examples are especially critical when LLMs have "broken knowledge and imagination" about how a particular refactoring/codemod should be performed
- **naming conventions** — rules for naming (if new files/functions are created)
- **edge cases** — special situations and how to handle them
- **operation ordering** — guidance on when this operation should be applied relative to other operations; ensures composite refactorings are applied in the correct sequence (e.g., extract-function before inline-command)
- **metrics** — what metrics to collect before and after the operation, including:
  - which metrics are relevant for this operation type
  - how to collect them (commands or scripts)
  - **expected changes** — how each metric should change after the operation (↑ increase, ↓ decrease, — unchanged)

### Dynamic Subskill Discovery: YAML frontmatter search (architecture 2)

Each reference document with subskill contains yaml frontmatter e.g: 

```yaml
---
name: rea-document-code-node-cli-selfdoc
description: Adds parameter checking and self-documenting help string to node.js CLI scripts (shebanged with `#!/usr/bin/env node`)
---
```

Discovery algorithm is simply based on greping yaml onliner descriptions, which has been proven as effective way even compared to similarity searches of vector databases. 
The rest of the file follows a similar structure as approach 1, but the SKILL.md is very lean compared to the original SKILL.

### Dynamic Subskill Discovery: Pure Help/Man Approach (architecture 3)
This approach is suitable for tool-heavy skills and is demonstrated in `rea-code-metrics`

**Key Principles of Pure Help/Man Approach**:

- Help = Specification: Each script's `-h` output is the authoritative documentation and MUST be obeyed — usage, samples, output format, schema, metrics definitions, dependencies
- No hardcoded tool list: Tools discovered dynamically at runtime by scanning `./scripts/` for executables with shebang
- Lean skill: `SKILL.md` only contains discovery instructions, not tool details
- Self-describing tools: Scripts must have comprehensive help (samples, schemas, examples, output formats)
- Extensible: Add new tools by simply adding executable scripts with shebang to `scripts/`

**Dynamic skill content generation (dynamic context injection):** the live-discovery variant demonstrated in `rea-code-metrics` takes this approach one step further — instead of merely instructing the model to *collect* the help/man output at runtime, the entire tool inventory (every script's `--help` text, ~26 KB — the authoritative specification) is **generated and injected into the skill prompt at skill load time**: `` !`cmd` `` placeholders in `SKILL.md` execute on load and their stdout replaces the placeholder before the model ever sees the content. This is a standard feature of modern skill-capable agents — see Claude Code's [skills documentation (inject dynamic context)][claude-skills-docs] and Kilo's [Shell commands in skills][kilo-skills-shell-commands]. Because injected commands run at the *project root*, not at the skill's own directory, the discovery command locates its scripts through the skill-directory variable `${SKILL_PATH}` (alias `${CLAUDE_SKILL_DIR}`) — agent requirements are listed in the references section below (Kilo ≥ 7.8.8-gratex-022, or any compatible agent per the design doc).

Example structure in `rea-code-metrics`:

```
skills/rea-code-metrics/scripts/javadoc-metrics/
├── javadoc-comments                    # ← executable (bash), extracts Javadoc comments via ast-grep
├── javadoc-metrics-ck                  # ← executable (bash), combines CK + Javadoc metrics
├── javadoc-metrics-lizard              # ← executable (bash), combines Lizard + Javadoc metrics
└── lib/                                # ← internal helpers (NOT executable, no shebang)
    ├── javadoc-comments.yml            #     ast-grep rule file
    ├── javadoc-metric-merge-ck.js      #     Node.js merge module for CK
    └── javadoc-metric-merge-lizard.js  #     Node.js merge module for Lizard
```

#### Pure Help/Man Approach (architecture 4, Future Extension: Unix MAN Principle

The Pure Help/Man approach can be extended to generate standard Unix **man pages** from the same help source:

```
┌─────────────────────────────────────────────────────────────┐
│  Single Source of Truth: Help String in Script              │
└─────────────────────────────────────────────────────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
       ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
       │  -h/--help  │ │  man page   │ │  SKILL.md   │
       │  (runtime)  │ │  (offline)  │ │  (index)    │
       └─────────────┘ └─────────────┘ └─────────────┘
              │               │               │
              ▼               ▼               ▼
       AI discovers    Human reads    AI discovers
       at runtime      via `man`      available tools
```

**Design for MAN extension:**
1. **Help string format** — Use a structured format (e.g., YAML frontmatter + markdown) that can be parsed to generate both `-h` output and man pages
2. **Build step** — `make man` generates `.1` man pages from help strings
3. **Install** — `make install-man` copies to `/usr/local/share/man/man1/`
4. **Discovery** — `whatis` / `apropos` work automatically

**Example: `rea-code-metrics` skill tree with MAN extension:**

```
skills/rea-code-metrics/
├── SKILL.md                          # Discovery instructions only
├── scripts/
│   ├── lizard                        # ← executable with help string (generic lizard wrapper)
│   ├── java-ck/
│   │   ├── java-ck                   # ← executable with help string
│   │   └── ck-0.7.0-jar-with-dependencies.jar
│   ├── javadoc-metrics/
│   │   ├── javadoc-metrics-ck        # ← executable with help string
│   │   ├── javadoc-metrics-lizard    # ← executable with help string
│   │   ├── javadoc-comments          # ← executable with help string
│   │   └── lib/
│   │       ├── javadoc-metric-merge-ck.js
│   │       ├── javadoc-metric-merge-lizard.js
│   │       └── javadoc-comments.yml
│   ├── dojodoc-metrics/
│   │   ├── dojodoc-metrics           # ← executable with help string
│   │   ├── dojodoc-comments          # ← executable with help string
│   │   └── dojodoc-metric-merge      # ← node merge script
│   ├── jsdoc-metrics/
│   │   └── jsdoc-metrics             # ← executable with help string
│   └── MANIFEST.json                 # ← generated: tool inventory for SKILL.md
├── man/                              # ← NEW: generated man pages
│   ├── java-ck.1
│   ├── javadoc-metrics-ck.1
│   ├── javadoc-metrics-lizard.1
│   └── javadoc-comments.1
└── Makefile                          # ← NEW: build targets
    # make help       - show all tool help
    # make man        - generate man pages
    # make install-man - install to system
    # make manifest   - update SKILL.md tool list
```


### Scripts and Tools Setup

Each skill maintains its own tool dependencies. The `scripts/` folder under each skill is an independent project (node or Python), not shared across the repo.

SKILL.md or operation.md files include a "Tool Setup" chapter to install dependencies in the respective skill/scripts folder. Where to place this chapter (SKILL.md vs operation.md) depends on tool scope — keep it minimal and avoid duplication.

If 3rd party tool used by skill or the scripts can be run as is without any needed modification, code wrapper and can be called directly, we prefer npx and uvx with registry or GitHub project location, with a pinned version.

Example from `rea-yaml-refactor`:

````markdown 
## Tool Setup

Before running any operation, ensure `js-yaml` is installed (pinned to `js-yaml@5.5.0`):

```bash
cd ./scripts
npm list --local js-yaml || npm install
```
````

Example from `tree-sitter-markdown-tools`:

````markdown
## Tool Setup

Before running code-block operations (`code-blocks-find`, `code-blocks-annotate`, `code-blocks-shellcheck`), ensure the markdown grammar toolkit is built. It is git-ignored, so a fresh clone needs this once:

```bash
cd scripts/tree-sitter-markdown-tools
npm install        # fetches the tree-sitter-markdown-text fork grammar
bash build.sh      # compiles libtree-sitter-markdown.so
```
````

### Private Skill Operations

Most RÉA operations build on own tooling or public, installable tooling (`ast-grep`, `shellcheck`, `js-yaml`, pinned `npx`/`uvx`). A meaningful subset, however, relies on a **non-trivial stack of internal tools and in-house toolboxes** — the [Cinderella][cinderella] comprehension toolkit, the `init` bootstrap toolbox — that need specialized setup (private registries, API tokens, curated repositories). Handing those to everyone is neither practical nor desirable.

RÉA handles this with **private skill operations**: the *operation* is private, not the whole skill. The skill stays public and discoverable, but a private operation ships behind an **existence guard** — a shell check the agent runs before loading the operation's reference. Coding agents do not support this dynamic nature out of the box, so this architectural workaround is suggested for other skills too.

`rea-audit` is the canonical example: its `npm-audit`, `npm-outdated`, and `pip-outdated` workflows run on public tooling, but `npm-stats` and `report-obsolete` are private — they need the internal `npm_stats` tool and `report-obsolete` (plus `CINDY_ROOT` env). The agent first runs existence checks; when tools are absent it skips the operation (per SKILL.md: *"Do not load reference file it is useless if the check fails"*) and politely answers *"this skill requires private tools"*.

Why private? Mainly because the tooling cannot be public — operations on internal toolboxes are only *correct* where the stack exists, and exporting it is not on the table. Secondarily, some operations are simply not meant for everyone: experiments, team-internal conveniences, capabilities the maintainer keeps close. The guard keeps both honest — nothing hard-hidden, nothing silently promised.

### Skill Memory

RÉA implements a **per-skill memory** — a design specific to RÉA, distinct from traditional per-agent or per-workspace memory approaches. All skills share common instructions for memory usage and each skill ships with pre-filled memory from real training projects, growing further with your own sessions. Memory is stored in `.memory/rea-skills/<skill>/` (outside the system-protected `.kilo/` area) — this enables key benefits: users control permissions explicitly in kilo.json (allow/deny/ask), so headless agents can write memory autonomously without user prompts; memory is git-tracked separately from skills, making it portable across agents (Kilo, Claude, etc.) and refactorable without affecting the skill itself; when `.memory/` is committed to the project repo, it becomes a shared knowledge base for the team or enterprise. Memory files are plain Markdown with YAML front matter, human-readable, directly editable, easy to customize, and suitable for future ingestion into vector databases if needed; but using files is practical and dependency-free, without the burden of vector database setup. The schema for front matter and Markdown content conventions are standardized in shared skill instructions. The agent searches and writes these files using `grep`. Combined with `git-recall.md`, this forms a powerful system of real-life examples for LLM context — externalized from skill instructions and lazy-loaded on demand.

```
.memory/rea-skills/rea-bash-refactor/
├── 1750081037000-extract-function-cate.md
├── 1779310101000-extract-command-stdin-pipe.md
└── 1779311300000-extract-function-main-guard.md
.memory/rea-skills/rea-yaml-refactor/
├── 1782937776000-convert.md
└── 1782937890000-convert.md
```

### Shared Memory Across Skills

When multiple skills are active in the same session and the agent produces a memory entry that belongs to more than one skill — for example, a solution discovered while both `ast-grep` and `rea-code-metrics` are loaded — it writes the file into one skill's memory folder and creates a symlink in the other skill's folder pointing to it. This keeps a single source of truth while making the memory visible to all relevant skills on the next invocation.

```
.memory/rea-skills/ast-grep/
└── 1784800000000-bash-loc-counting.md          ← canonical file
.memory/rea-skills/rea-code-metrics/
└── 1784800000001-bash-loc-astgrep.md -> ../ast-grep/1784800000000-bash-loc-counting.md
```

This convention is lightweight and requires no index or registry — the symlink itself is the cross-reference. The `memory.md` shared reference enforces this pattern formally.

### Teachable Skills

The skill memory feature enables a **teach-by-example** workflow. When a user has a proven solution or a tuned approach for a specific procedure, the traditional path is to open `SKILL.md` or an existing reference file and manually add a new sample — a process that requires understanding the skill's internal structure. The memory feature provides a faster alternative: the user simply pastes the approved solution directly into the prompt, prefixed with a natural-language instruction such as *"Dear ast-grep, let me teach you how to count bash pipeline components"*. The skill reads and understands the supplied solution, tests it, adjusts if needed, and writes a new memory file — which the user can review and commit to the workspace. On the next invocation, the skill recalls the solution from memory and applies it.

Some examples from this workspace illustrate the pattern:

- **`1784644518418-bash-pipeline-component-count.md`** — taught the `ast-grep` skill how to count bash pipeline components using `stopBy: neighbor` and secondary metavariable grouping in `jq`, covering both outer-only and nested-pipeline variants.
- **`1784645598269-java-inline-comments.md`** — taught the `ast-grep` skill how to extract and format inline `//` comments from Java source files using `kind: line_comment`, grouped by file with 0-indexed line numbers.

Each memory file also acts as a **generalization seed**: the LLM can use a stored example as a structural template to derive analogous solutions it was never explicitly taught. For instance, having learned how to extract `//` inline comments from Java files, the skill can reason by analogy to produce equivalent queries for Bash (`line_comment` with `language: Bash`), Python (`comment` kind), or any other language — without a separate teaching session. The richer the memory, the more confidently the skill generalizes to adjacent problems.

This makes skill evolution fast: new patterns are captured in seconds without touching `SKILL.md`, remain human-readable and git-trackable, and are immediately available for future sessions.

### Self-Describing Skills (whoami)

Sometimes it is difficult to imagine what a skill can do even after reading `SKILL.md` and all its references, and how the skill can be beneficial in the SDLC process. In REA skills, we have developed `whoami` — a simple principle loaded in every skill — which describes the skill for humans (agents already get the idea from system context). This is especially useful with Skill Memory and Teachable Skills, as `whoami` also prints the previous **practical expertise** of the agent based on the tasks it has actually performed.

`whoami` is a `references/whoami.md` file included in every skill alongside `memory.md` and `commit.md`. It contains **instructions for the LLM on how to build the self-description dynamically** — not the text itself. The agent assembles the answer at response time from three live sources: its reference files (distilled into abstract capability bullets), its memory files (scanned on the spot and rendered as first-person prose of genuine past experience), and a grounded extrapolation of what it dares to attempt next, every claim tied back to a real technique it has already used.

The output follows a fixed four-section structure:

```
# Who I Am                         — agent identity and what this skill enables
# What I Can Do                    — 4–5 abstract bullets from reference files
# My Practical Previous Experience — prose from memory, one paragraph per theme
# But I Can Do Much More...        — ambitious prompts grounded in real prior work
```

Because the experience section is generated from live memory files, it grows automatically as new tasks are taught to the skill — no one edits `whoami.md` to keep it current. The same file is shared across all skills, containing no hardcoded skill name, language, or tool references.

## git-recall — finding previous refactorings in codebase history

Locating prior refactorings and codemods in commit history presents a fundamental challenge: commit messages are often unreliable, and conventional line-based git diffs struggle to distinguish intentional structural changes from incidental edits. AI systems are well-suited to help here — the ability to recognise patterns, infer intent from code structure, and synthesise signals across multiple sources maps naturally onto this task. Several research efforts have explored AI-assisted mining of refactoring histories; while this broader research sits outside RÉA's scope, RÉA nonetheless attempts to address the problem pragmatically through its `git-recall.md` shared reference, distributed across refactoring skills via symlinks.

Our approach operates on two levels. First, structured [skill/operation] commit tags make previously-applied RÉA refactorings trivial to locate. Second, for untagged history lacking these markers, RÉA combines multiple git queries with AST-based analysis to identify candidate refactorings, then consolidates overlapping signals to eliminate false positives.

A worked example demonstrates the full workflow: the `drop-byline` codemod replaces the `byline` library with `node:readline`, producing a distinctive, easily verifiable transformation. Its reference document walks through the corresponding git-history search, showing how to combine query results and validate findings before treating them as recalled refactorings.


## RÉA — Custom Agent

While RÉA's core architecture is built on SKILLs and is designed to work with existing coding agents (Kilo, Claude,...) using their built-in modes (like Code) and subagents (Explore), we've encountered conflicts with existing system prompts that cause suboptimal behavior. We documented some of these these issues in `doc/design/glob-first-problem.md`. To avoid this, we created a custom `rea` agent (see `agents/rea.md`) with explicit execution order: (1) load the skill first, (2) read skill references/memory, (3) read operation reference, (4) only then execute file operations. This agent also declares that skill instructions override ALL default behavior — even after the skill is loaded.

As the architecture evolves, agents may take on more responsibilities currently handled by skills — such as replacing `find-*` scripts with custom explore agents, or moving git-recall and commit logic from skills to agents.

## Commands

Besides SKILLs and agents, functionality is also appended through **commands**. Commands never enter the AI context automatically: they are not visible to the model and must be invoked explicitly by the user — in Kilocode, by a human user in the root interactive session. Some workflows are implemented as commands on purpose: they serve as experiments or proofs of concept to be rewritten as SKILLs later, or they are simply too ad-hoc to be generalized into a skill. Existing commands (RÉA-specific; the commands shared with `roo-common` are omitted):

Internal — used to build and maintain RÉA itself:

- `/document-skill` — documents a skill or subskill into `doc/<skill>/<subskill>/index.md` chapter by chapter together with the user, freezing each agreed chapter into rules

External — used on a RÉA-enabled repository (or any other repository):

- `/code-essence` — layered essence analysis of a file or selected code: L1 action statements vs. the L2/L3/L4 support code that only makes them runnable and readable
- `/commit-hooks` — read-only, plain-language audit of any repository's commit hooks: what each hook guards, its inputs, when and how it halts, how it can be bypassed, and whether it is actually active in this clone
- [`/whoami`][command-whoami] — lists all RÉA-registered skills with their descriptions and operations, invokable by users in any session.

Commands follow the same structure as skills: flat source files in the root `commands/` folder, a symlinked local mirror in `.kilo/commands/rea-skills/` for this repository's own sessions, and an expanded-symlink install — the installer copies each command as a regular file into `.kilo/commands/rea-skills/` in the consumer project (directly into `.kilo/commands/` with `--flat`), leaving any pre-existing commands in `.kilo/commands/` untouched.


## Documentation

Each skill operation is documented in the `doc/` folder following a consistent structure. This documentation explains not just how to use the operation, but why specific tools and approaches were chosen. The documentation lives standalone (outside `SKILL.md`) to keep the skill's context minimal — `SKILL.md` provides the overview and lists operations for the AI, while `doc/` holds detailed reference material for human users and researchers to understand the theoretical background and implementation. Finding the right balance between `SKILL.md` (theoretical guidance, when to use what) and `doc/README.md` (practical implementation details, tool rationale) is an ongoing refinement — the goal is to keep SKILL.md lightweight while doc/ serves as the comprehensive reference.

Each operation's `README.md` follows this chapter structure: **Description** provides an overview of what the operation does and when to use it, including specific scenarios and related operations; **Design and Implementation** explains how the operation works, what tools it uses, and why those choices were made — this covers the tool choice rationale (why ast-grep and not grasp, why not pure LLM, when to use LLM vs scripted tools vs combinations, why this AST library and not another) plus implementation details like main script flow, edge cases, and integration points with Cinderella or other Réa components; finally, **Samples** provides references to sample transformations in the playground with links to actual test cases.

**Documentation structure example:**

```
doc/
├── rea-bash-refactor/
│   ├── extract-function/
│   │   └── README.md
│   │       ├── ## Description
│   │       │   ├── ### Refactoring docs (standardized structure)
│   │       │   └── ### Codemode docs (standardized structure)
│   │       ├── ## Design and Implementation
│   │       │   ├── ### Tool Choice Rationale
│   │       │   └── ### Implementation Details
│   │       └── ## Samples
│   └── inline-command/
│       └── README.md
├── rea-markdown-refactor/
│   ├── inline-document/
│   │   └── README.md
│   ├── extract-document/
│   │   └── README.md
│   └── refactor-links/
│       └── README.md
└── rea-yaml-refactor/
    └── format-multiline/
        └── README.md
```

This documentation approach ensures each operation is well-understood: the description covers usage, the design section explains the reasoning behind tool choices (helping users understand when to use LLM vs scripted tools vs combinations), and samples provide practical reference. 

## Samples and Replication Package

The aim of `samples/` is to deliver a **replication package** for the behaviours we observed while developing RÉA: every scenario is a reproducible experiment in which the same task is performed across deliberate variations — different models (from average and good to edge cloud-hosted ones), different agents, and agent-to-skill/tool assignments (skills on vs. off, skill + memory vs. skill without memory) — with a pure LLM baseline as just another, sometimes optional, entry in the matrix. Beyond the transformed artifacts themselves, the package keeps the **full LLM conversation transcripts**, because the interesting evidence is often not the output but how it was reached — where a model took shortcuts, cheated by peeking at neighbouring results, misunderstood the operation, or genuinely succeeded thanks to the skill. Together these runs let us tune skill instructions, analyse recurring pitfalls, and demonstrate both the effectiveness of RÉA Skills and their usability with the range of models practitioners actually have.

The `samples/changes` folder contains examples of code before and after a code modification was performed. Each sample includes a `before/` folder with the original files to change, and one or more `after_<variant>/` folders with the changed codes. Multiple `after_<variant>/` variants demonstrate different implementations of the same code modification or more general code change.

Most folders contain a `generate/generate` script describing how the code modification was performed — including the prompt used, models employed, and agent configuration. For non-AI code modifications, it contains the scripts used instead. The `test/` folder holds tests (mostly mocha) to evaluate each code modification and compare variant success. The `generate/logs/` folder contains AI session transcripts or tooling logs from individual variants executed. The `<usecase-id>/` folders are placeholders for additional scenarios (usually on other test files or datasets) to be executed.

The samples folder serves as a **replication package** — containing test files, experiments, and evaluations executed during the project.

[`samples/index.md`][samples-index] holds a short index of the samples reviewed for the replication package.

**Isolated runner environment.** Experience with the replication package showed that some scenarios need stronger isolation than a normal Kilo session provides: when an experiment must reflect only the configuration it ships, the ambient setup of the developer running it can become a confounder — extra config picked up from enclosing repositories silently changes permissions, providers, and available agents. The remedy is environmental: `KILO_DISABLE_PROJECT_CONFIG=1` switches off the normal walk through enclosing repositories' configs, and `KILO_CONFIG_DIR` (an absolute path) points Kilo at exactly one folder's `.kilo/`, so only the intended config is loaded. The same idea appears in lighter form in the sample generators: `KILO_CONFIG_CONTENT` injects a JSON permission overlay (skill/memory denies plus isolation globs) into a single `kilo run`, without touching any config file.

### Structure Pattern

```
samples/changes/
├── <language-or-skill>/
│   └── <operation-name>/
│       └── <usecase-id>/
│           ├── before/
│           │   └── ...
│           ├── after_<variant>/
│           │   └── ...
│           ├── generate/
│           │   └── logs/
│           ├── test/
│           │   └── ...
│           └── prompt-<variant>.md
```

### Examples

```
samples/changes/
├── js/
│   └── es6-var-let-const/
│       └── 01/
│           ├── before/
│           │   ├── var-simple.js
│           │   └── var-hoisting.js
│           ├── after_lebab/
│           ├── after_agent_code_model_minimax_skills_on/
│           └── after_agent_rea_model_minimax_skills_on/
├── yaml/
│   └── format-multiline/
│       └── 01/
│           ├── before/
│           ├── after_tool/
│           │   ├── max-80/
│           │   └── no-max/
│           ├── generate/
│           │   ├── generate
│           │   └── llm-prompt.md
│           └── test/
│               └── spec.js
└── bash/
    └── extract-command/
        └── 01/
            ├── before/
            │   └── query-calls-resolve
            ├── after_agent_code_model_minimax_skills_on/
            │   ├── query-calls-resolve
            │   └── resolve-type
            ├── generate/
            │   ├── generate
            │   ├── llm-prompt.md
            │   └── logs/
            └── test/
                └── spec.js
```   

### Tests

Tests are written as generic tests that evaluate the same assertions for each `after_<variant>/` folder. The test dynamically discovers all variant folders using glob patterns and runs identical verification logic against each one. Tests typically perform two types of verification: (1) **identical execution** — running the modified code and comparing output to ensure semantic equivalence is preserved (e.g., running JavaScript with Node and comparing stdout/stderr, or parsing YAML to JSON and comparing data structures), and (2) **structural inspection** — examining the code changes themselves to verify the transformation was applied correctly. These tests do not simulate running the full test suite of the original project — they serve as basic change verification checks. However, if the `before/` folder contains the original project's test suite, those real tests can also be included and executed as part of the test framework. This approach allows new variants to be added without modifying test code.

**Example test output** (es6-var-let-const sample):

```
  before
    ✔ should load all JS files
  after_5to6_codemod
    ✔ should identify all JS files
    1) running modified file should produce same output for var-hoisting.js
    ✔ running modified file should produce same output for var-simple (38ms)
    ✔ running modified file should produce same output for var-simple.js
  after_agent_code_model_minimax_skills_off
    ✔ should identify all JS files
    2) running modified file should produce same output for var-hoisting.js
    ✔ running modified file should produce same output for var-simple
    ✔ running modified file should produce same output for var-simple.js
  after_agent_code_model_minimax_skills_on
    ✔ should identify all JS files
    ✔ running modified file should produce same output for var-hoisting.js
    ✔ running modified file should produce same output for var-simple
    ✔ running modified file should produce same output for var-simple.js
```

This shows how different variants can pass or fail — the codemod and skills-off agent failed on `var-hoisting.js` due to hoisting behavior differences, while the skills-on agent passed all checks. 

By including multiple approaches (existing tools, skill-less AI agents, different models) in the replication package, **we can demonstrate the added value of RÉA Skills over baseline alternatives**, explain some design decisions, or compare the correctness of various LLM executing code modifications with or without our skills.

**Isolation granularity of test runs.** How finely runs must be separated depends on what the experiment is meant to demonstrate. Comparing variants, agents, skills, or models requires one isolated arm per `after_<variant>/` folder — enforced by the `KILO_CONFIG_CONTENT` deny globs prescribed in samples/README.md, so no arm can read a sibling's output, the tests, or the generator. Some experiments must go further and split at *file* granularity: `samples/code-metrics/code-essence/05` launches one `kilo run` per (model × before-file) pair instead of batching all fixtures into a single session, because each file's classification is an independent LLM judgment — a batched session would let context from one file's result bleed into the next, leaking information between measurements, exactly as reading a sibling `after_*/` folder would leak the answer a variant is supposed to produce on its own.

### Generate/Logs

The `generate/` folder contains the scripts used to generate each variant, along with execution logs in `generate/logs/`. Each log file captures the full AI session transcript — including tool calls, command executions, reasoning steps, and outputs. Log filenames include timestamps (e.g., `after_agent_rea_model_minimax_skills_on.2026-07-07T11:57:54.3NZ.log`), making it easy to track when each variant was executed.

Logs are valuable for several purposes: (1) **understanding LLM behavior** — seeing how the model approached the problem, what tools it used, and how it reasoned about the transformation; (2) **skill tuning** — analyzing logs helps identify gaps in skill instructions and improve them over time; (3) **historical comparison** — keeping logs from previous runs allows comparing how different models or skill versions perform; (4) **metrics extraction** — logs can be analyzed to count tool calls, measure command effectiveness, and extract timing information. Interpretation of logs and correlation with test results is an ongoing effort — the replication package preserves these artifacts to support continued analysis and refinement.

## Playground

The **Playground** folder (`_sample_repos`) is a dedicated space for testing and experimenting with RÉA Skills on external repositories.

### How to Use

1. **Link External Repositories**: Create symbolic links to point to external folders you want to experiment with. For example:
   ```bash
   cd _sample_repos
   ln -s ../../my-local-folder my-linked-folder
   ```
   (Replace `../../my-local-folder` with the actual path to the folder you want to link.)

2. **Run Skills**: Apply any of the RÉA Skills to files within the linked folders to test and evaluate their behavior.

### Structure

```
_sample_repos/
├── .gitignore     # Ignores all content except this file
└── [linked-folder-1]/  # Symlinked folders
    └── ...
```

The `.gitignore` in `_sample_repos` is configured to ignore everything except itself, so linked folders (which are stored externally) won't be duplicated in this repository.


## Skill Linking Design

Skills are stored in the root `skills/` folder and linked into different AI assistant configurations:

- `.kilo/skills/` — symlinks to individual skill folders for Kilo AI assistant
- ~~`.roo/skills/`~~ — symlinks to individual skill folders for Roo AI assistant (**discontinued since 08/2026** — RooCode is dead and RÉA has evolved beyond simple skills)

Each symlink points to a single skill folder (e.g., `rea-bash-refactor -> ../skills/rea-bash-refactor`), not the entire `skills/` directory. This allows per-skill configuration and selective loading.

Commands follow the same pattern: sources live flat in the root `commands/` folder and are symlinked file-by-file into `.kilo/commands/rea-skills/` for this repository's own sessions; when installed into a consumer project, the installer expands the same tree into regular files under `.kilo/commands/rea-skills/` (`.kilo/commands/` with `--flat`).

### Shared References (DRY Principle)

Common reference files are stored once in the root `skills/` folder and symlinked into each skill's `references/` directory to avoid duplication:

- `skills/memory.md` — shared memory instructions (symlinked as `references/memory.md` in each skill)
- `skills/commit.md` — shared commit message format (symlinked as `references/commit.md` in each skill)
- `skills/whoami.md` — shared self-description instructions (symlinked as `references/whoami.md` in each skill)
- `skills/git-recall.md` — shared instructions for recalling prior refactorings from git history when stuck (symlinked as `references/git-recall.md` in the refactoring skills)

This follows the same DRY principle as skill linking: each skill references the shared file, ensuring consistent instructions across all skills while maintaining a single source of truth.

```
skills/
├── memory.md              # Shared: memory instructions
├── commit.md              # Shared: commit message format
├── whoami.md              # Shared: self-description instructions
├── git-recall.md          # Shared: recall prior refactorings when stuck
├── rea-js-refactor/
│   └── references/
│       ├── memory.md -> ../../memory.md    # Symlink
│       ├── commit.md -> ../../commit.md    # Symlink
│       ├── whoami.md -> ../../whoami.md    # Symlink
│       └── git-recall.md -> ../../git-recall.md # Symlink
├── rea-bash-refactor/
│   └── references/
│       ├── memory.md -> ../../memory.md    # Symlink
│       ├── commit.md -> ../../commit.md    # Symlink
│       ├── whoami.md -> ../../whoami.md    # Symlink
│       └── git-recall.md -> ../../git-recall.md # Symlink
└── rea-yaml-refactor/
    └── references/
        ├── memory.md -> ../../memory.md    # Symlink
        ├── commit.md -> ../../commit.md    # Symlink
        ├── whoami.md -> ../../whoami.md    # Symlink
        └── git-recall.md -> ../../git-recall.md # Symlink
```

## Appendix: Skills Feature Overview

| Skill | Memory | Commit | Whoami | Metrics | Private | Memory Size | Architecture |
|-------|--------|--------|--------|---------|---------|-------------|--------------|
| ast-grep | ✓ | ✓ | ✓ | — | 0 | 36 files / 176K | Manual |
| ast-tools | ✓ | ✓ | ✓ | — | 0 | 2 files / 0B | Help/Man |
| rea-audit | ✓ | ✓ | ✓ | — | 2 | 62 files / 436K | Manual |
| rea-bash-refactor | ✓ | ✓ | ✓ | ✓ | 0 | 42 files / 192K | Mixed (Manual + Help) |
| rea-code-metrics | ✓ | ✓ | ✓ | — | 0 | 26 files / 148K | Help/Man (dynamic) |
| rea-document-code | ✓ | ✓ | ✓ | ✓ | 0 | 8 files / 40K | YAML frontmatter |
| rea-file-refactor | ✓ | ✓ | ✓ | — | 0 | 3 files / 4K | Help/Man |
| rea-fix-findings | — | — | — | — | 0 | 4 files / 28K | Manual |
| rea-js-refactor | ✓ | ✓ | ✓ | — | 0 | 16 files / 116K | Manual |
| rea-markdown-refactor | ✓ | ✓ | ✓ | ✓ | 0 | 9 files / 24K | Manual |
| rea-yaml-refactor | ✓ | ✓ | ✓ | — | 0 | 4 files / 20K | Manual |

### Feature Notes

> **Note**: Table shows features **actually used** in SKILL.md, not just file presence.

> **Note (dynamic content injection)**: exactly **one** skill — `rea-code-metrics` — has been **experimentally** modified to use dynamic skill content generation (`` !`cmd` `` injection resolving `${SKILL_PATH}` at load time, Kilo ≥ 7.8.8-gratex-022). All other skills intentionally keep the static approaches: `ast-tools` and `rea-file-refactor` still use the legacy `find ./scripts … --help` bash block (not yet converted), and `rea-code-metrics` itself retains its legacy fallback block. Treat the dynamic inventory as a single-skill pilot, not the current standard.

- **Memory**: Skill loads `references/memory.md` in SKILL.md
- **Commit**: Skill references `references/commit.md` in SKILL.md
- **Whoami**: Skill references `references/whoami.md` in SKILL.md
- **Metrics**: Skill has `references/metrics.md` for measuring refactoring impact
- **Private**: Number of **private skill operations** (guarded by an existence check — see [Private Skill Operations][private-skill-operations]); `rea-audit` has 2: `npm-stats` (requires `npm_stats` tool) and `report-obsolete` (requires `report-obsolete` + `CINDY_ROOT`)
- **Memory Size**: Actual `.memory/rea-skills/<skill>/` folder content (file count + size; cross-skill symlinks included)
- **Architecture**:
  - **Manual**: Operations explicitly listed in SKILL.md
  - **Mixed (Manual + Help)**: Some operations listed in SKILL.md, others discovered via `--help` (e.g., `format-pipeline`)
  - **YAML frontmatter**: Dynamic subskill discovery via YAML metadata search
  - **Help/Man**: Tool discovery via runtime `--help` parsing

### Missing Features

- `rea-audit`: Missing `metrics.md` (audits produce findings/reports, not metric deltas — decide if/when to add)
- `rea-yaml-refactor`: Missing `metrics.md` (planned for future)
- `rea-fix-findings`: Minimal skill — `references/` contains only the shared `git-recall.md` symlink; does NOT use memory/commit/whoami in SKILL.md
- `ast-tools`: Loads memory/commit/whoami; its memory folder holds 2 cross-skill symlinks shared from `rea-audit` (no own entries yet)
- Refactoring skills: Most lack `metrics.md` (only `rea-bash-refactor`, `rea-markdown-refactor`, and `rea-document-code` have it)
- `rea-code-metrics` memory count includes 6 cross-skill symlinks (4 shared with `ast-grep`, 2 with `rea-audit`)
- `rea-audit` operation references are early drafts and do not yet follow the standard RÉA reference structure (tracked in GitLab #49)

### Language × Feature Overview

Per-language matrix of available operations (refactorings/codemods), tools, supporting skills, and metrics collected in the relevant `metrics.md`. Rows without a dedicated refactoring skill rely on the generic `rea-file-refactor` skill and cross-cutting analysis skills. The final rows cover the **package-ecosystem audit workflows** of `rea-audit` (they analyse dependency registries rather than source code).

| Language | Refactorings / Mods | Tools | Skills | Metrics (from metrics.md) |
|----------|--------------------|-------|--------|---------------------------|
| **Bash** | 9 refactorings + doc + fix: `extract-command`, `extract-function`, `extract-function-pipeline`, `introduce-main-guard`, `format-pipeline`, `format-bash-shfmt`, `format-call-args-multiline`, `inline-command`, `sed-semicolon-delimiter`; `bash-cli-selfdoc`; shellcheck fixes; 1 metrics op: `pipelines-complexity` (pipeline structure) | ast-grep, shellcheck, pipelines-complexity, scc, lizard (no bash support), shfmt | rea-bash-refactor, rea-document-code, rea-fix-findings, rea-code-metrics, ast-grep | SLOC, SLOD, ELOC, Function Count, Shellcheck, CCN, Pipeline Count, Max Pipeline Length, Pipeline Shape, Components/Line, Long Lines (max/mean), Diff churn; doc: SLOC/NLOC/CLOC/ELOC |
| **JavaScript** | 2 refactorings + doc: `es6-var-let-const`, `drop-byline`; `node-cli-selfdoc` | lebab, eslint (check-syntax), ast-grep | rea-js-refactor, rea-document-code, ast-grep | doc: SLOC/NLOC/CLOC/ELOC |
| **Python** | — (generic) | lizard (CCN/NLOC), scc, ast-grep | rea-code-metrics, rea-file-refactor, ast-grep | CCN, NLOC (via lizard/scc) |
| **Groovy** | — | CodeNarc, dojodoc | rea-code-metrics | dojodoc doc-comment metrics, CodeNarc rule findings |
| **TypeScript** | — (generic) | lizard, scc | rea-code-metrics, rea-file-refactor | CCN, NLOC |
| **Java** | — (find/analyze only) | java-ck (CK), javadoc-metrics, lizard | rea-code-metrics, ast-grep | CK suite (WMC, CBO, LCOM, DIT…), CCN, NLOC, javadoc metrics |
| **HTML** | — (generic) | ast-grep | rea-file-refactor, ast-grep | — |
| **Markdown** | 8 ops: `extract-link`, `inline-link`, `resolve-link`, `inline-document`, `extract-document`, `code-blocks-find`, `code-blocks-annotate`, `code-blocks-shellcheck`; 1 metrics subskill: `markdown-metrics` (links + headings) | ast-grep, markdown-headings, markdown-inline-links, refactor-links-metrics.sh | rea-markdown-refactor, rea-code-metrics, ast-grep | SLOC, Char Count, Avg/Max Line Length, Link/Unique/Duplicate, Relative/Absolute refs, Code Blocks (total/indented/unnamed/named), Headings |
| **CSS** | — (generic) | ast-grep | rea-file-refactor, ast-grep | — |
| **XML** | — (generic) | ast-grep | rea-file-refactor, ast-grep | — |
| **XSD** | — (generic) | ast-grep | rea-file-refactor, ast-grep | — |
| **JSON** | — (generic) | ast-grep | rea-file-refactor, ast-grep | — |
| **JSON Schema** | — (generic) | ast-grep | rea-file-refactor, ast-grep | — |
| **YAML** | 2 ops: `convert`, `format-multiline` | js-yaml | rea-yaml-refactor, ast-grep | — (metrics.md planned) |
| **npm deps** | 4 audit ops: `npm-audit` (vulnerability), `npm-outdated` (staleness), `npm-stats` (downloads, **private**), `report-obsolete` (obsolete tech, **private**); 1 dep mod: `upgrade-dependency` (replace / bump / remove); 1 discovery op: `package-json-dependencies` (who uses X) | npm, `npm_stats` (private), `report-obsolete` (private), jq | rea-audit, rea-js-refactor | — (audit findings) |
| **pip deps** | 1 audit op: `pip-outdated` (staleness) | pip / PyPI registry, jq | rea-audit | — (audit findings) |
| **Bash audit** | 1 audit op: `shellcheck` (blast shellcheck of a whole folder) | shellcheck, jq | rea-audit | — (audit findings) |
| **Groovy audit** | 1 audit op: `groovy-narc` (blast CodeNarc of a whole folder) | codenarc wrapper (bundled CodeNarc 4.0.0 jar), jq | rea-audit, rea-code-metrics | — (audit findings) |

## RÉA and VS Code Integration

RÉA is designed to work with any coding agent, but optionally includes dedicated support for the Gratex fork of [Kilo Code][kilo-code-upstream] — this integration requires the forked VS Code extension to be installed. The additional integration is implemented through custom actions: YAML-defined prompt templates placed in `.kilo/actions/` that surface as editor context menu entries and lightbulb code actions, enabling project-specific operations to be triggered directly from the editor.

### Custom Actions: Editor First, Agent Next

Custom actions invert the agent workflow: instead of opening an agent conversation, describing the task, and waiting for it to load the right skill, the developer starts from the editor — select code, right-click or use the lightbulb, pick an operation. The agent executes next, with full editor context already provided.

This **editor-first, agent-next** flow matches how developers naturally work: they are already looking at the code, they already know what they want to change, and they trigger the operation from where they are — not from an agent chat panel.

Two delivery surfaces provide this workflow:

- **Editor context menu** — a "Custom Actions..." entry inside the Kilo Code submenu presents all available operations as a QuickPick list. The developer selects code, right-clicks, picks the operation — the prompt template is filled with editor context (file path, selection, line range, diagnostics) and sent to the agent as a task.
- **Lightbulb (CodeActionProvider)** — frequently used operations appear directly in the editor's lightbulb menu next to the cursor. Actions tagged as `quickfix` only appear when diagnostics are present; refactoring operations appear on any selection.

Actions are defined as YAML files in `.kilo/actions/` — one file per operation, with a prompt template and display name. Project teams can define their own operations without modifying skill files: a new YAML file instantly adds a new menu entry. Invalid files are silently skipped, so a broken template never disrupts the workflow.

This turns RÉA from an agent-only toolset into an editor-native experience: the same operations and prompt-enhancing templates that skills use, triggered through familiar VS Code UI instead of agent conversation.

## Relation to Other Gratex and InnovAIte Projects

- [Cinderella][cinderella] — our code comprehension toolkit (colloquially "Cindy"). This project draws primarily on its ideas for code pattern detection and analysis.
- [rea-eval-metrics][rea-eval-metrics] — a multi-language source code **readability analyser** based on the Scalabrino et al. 2018 ([doi:10.1002/smr.1958][doi-smr-1958]) textual readability model. It parses Python, JavaScript, Groovy, and Bash via tree-sitter, splits code into units (modules, classes, functions, imports, globals), and computes **nine readability metrics** (CIC, CIC_Syn, NM, NMI, ABS, TC, CR, FLC, NOCnorm) plus a comment-classification engine with structural diagnostics. It complements the **EVALUATION** domain of RÉA by quantifying readability — complementing the code metrics collected by `rea-code-metrics` — and is used to evaluate the quality of refactorings and codemods produced by the RÉA skills.
- [tree-sitter-markdown-text][tree-sitter-markdown-text] — the prose-aware Markdown grammar line behind RÉA's Markdown work. Lineage: upstream [tree-sitter-grammars/tree-sitter-markdown][tree-sitter-markdown-upstream] (`split_parser` block grammar) → [ophi-dev/tree-sitter-markdown-text][tree-sitter-markdown-text-ophi] (textlint-`TxtNode`-aligned AST, driver of the `mehen` documentation-metrics CLI) → [gratex/tree-sitter-markdown-text][tree-sitter-markdown-text] (our fork, adding four explicit link kinds — inline / full / collapsed / shortcut reference — with structurally parsed labels, all image reference forms, and a reference-link resolver usable as an ast-grep custom language; the version this repo installs, pinned by tag `v1.3.0` = SHA `f918a60`). This maps 1:1 onto `rea-markdown-refactor`'s link operations (`extract-link`, `inline-link`, `resolve-link`) and Markdown metrics, replacing today's regex/grep-based link detection; the same AST also gives code-block work exact kind selectors (`fenced_code_block`/`indented_code_block`, `language`, `code_fence_content`) instead of fence-opener regex heuristics.
- [grasp][grasp] — a JavaScript structural search, replace, and refactoring tool (upstream [graspjs.com][graspjs]), maintained here as a Gratex fork with our own enhancements. It is the original AST-query tool behind RÉA's early refactoring experiments; RÉA has since moved to `ast-grep` and general tree-sitter grammars, but grasp remains the reference for structural query/replace patterns.
- [grasp-samples][grasp-samples] — a collection of syntax-construct samples organized by individual constructs, primarily for the [grasp][grasp] AST query tool. Although RÉA no longer uses grasp directly (we prefer `ast-grep` and other general tree-sitter grammars), this remains a good source of **refactoring inspiration** — the sample queries and constructs transfer naturally to ast-grep rules and are useful in coding practice checks, QA, and refactoring.
- [grasp-tools][grasp-tools] — a set of higher-level grasp-based analysis and codemod tools for when the grasp CLI alone is not enough. It wraps the grasp query engine with ad-hoc AST queries and output helpers — e.g. AMD module/package alias reporting (`grasp-amd-aliases`, `-usage`, `-remove-unused`) and small structural analysers (`multiple-returns`, `event-not-set-null`). It demonstrates the pattern of building bespoke AST tools on top of a generic query engine, analogous to how RÉA skills layer `find-*` scripts and codemods over ast-grep/tree-sitter.
- [anti-babel][anti-babel] — a collection of refactoring scripts (grasp-based) that migrate proprietary library code (dojo, lodash, node) toward standard ES5/ES6 constructs. Its core idea — **incremental AST-refactoring** — is a key inspiration for RÉA's refactoring approach: the same refactoring is implemented as a series of **versioned scripts** (e.g. `hitch2bind.v01` → `v04`), each handling an increasingly complex set of match cases, replacing simple examples with more general ones step by step (from the safest, narrowest match to the broadest). RÉA will adopt this idea of progressive, versioned codemods — from simple to complex cases — in its refactoring approaches.
- [json2schema][json2schema] — a JavaScript CLI that converts JSON input into a JSON Schema (draft-03) with configurable inference options (`numberInteger`, `numberPositive`, `allMandatory`, date-time detection, naming conventions, etc.) and type merging across array items via `deepmerge`. It belongs to RÉA's **data-format / schema transformation** domain (JSON → JSON Schema codemod), complementing the schema and data-format skills.
- [schema2doc][schema2doc] — a schema-to-document generator that transforms JSON Schema (draft 3 and 4, with `$ref` support) into human-readable forms (CSV, HTML, raw) via a CLI or library API. It sits in RÉA's **data-format / schema transformation** domain — generating documentation from existing schemas. Its core idea is planned for incorporation into the `rea-document-code` skill as **schema description subskills**: scripts that produce or consume schemas, rendering them as **simplified schema descriptions that are easier for LLMs to understand** than raw JSON Schema (see `doc/rea-document-code/README.md` → "Schema Description Subskills").
- [caniuse][caniuse] — a fork of [Fyrd/caniuse][caniuse-fyrd] holding the **raw browser/feature support data** from caniuse.com as `features-json` (CC BY-NC 3.0). It is old, historical work, but it is slated to be **revived**: integration with the latest caniuse data is planned for the **JavaScript tooling in RÉA** (e.g. feature-support and compatibility awareness in JS refactorings and codemods).
- [Kilo Code][kilo-code-fork] — an open-source AI coding agent. This repository maintains a custom fork, in scope of RÉA it helps by adding support for custom context menu actions. **Version note for RÉA skills:** skills that use the dynamic skill-directory variable — e.g. `rea-code-metrics`'s live discovery via `${SKILL_PATH}` (alias `${CLAUDE_SKILL_DIR}`, plus the `${SKILL_PATH:-$CLAUDE_SKILL_DIR}` fallback form) — require **Gratex Kilo ≥ 7.8.8-gratex-022**, where this substitution ships (toggle `GTI_KILO_SKILL_PATH=off` reverts to upstream behavior). Any other coding agent implementing these variables as specified in the roo-common design doc (`doc/04-tech/12-development/kilo-gratex/20-skill-dir-variable.md`) is equally compatible.
- [ast-tools-node][ast-tools-node] — the native tree-sitter AST/CST CLI package (`ast-tools-parse`, `ast-tools-query`, `ast-tools-validate`, `ast-tools-dump`; pinned at `f5a0fe5`) behind the `ast-tools` skill. Extracted from [Cinderella][cinderella] (`tools/external/ast-tools`), it complements `ast-grep` with whole-tree XML dumps processable via xslt3/xmlstarlet and raw `.scm` query execution.

<!-- Link reference definitions (extract-link) -->

<!-- Absolute -->
[innovaite]: https://www.innovaite.sk
[fowler-codemods]: https://martinfowler.com/articles/codemods-api-refactoring.html
[facebook-codemod]: https://github.com/facebookarchive/codemod
[agent-skills]: https://agentskills.io/home
[claude-skills-docs]: https://docs.anthropic.com/en/docs/claude-code/skills
[kilo-skills-shell-commands]: https://kilo.ai/docs/customize/skills#shell-commands-in-skills
[cinderella]: https://github.com/ainthek/cinderella
[kilo-code-upstream]: https://github.com/Kilo-Org/kilocode
[rea-eval-metrics]: https://github.com/ainthek/rea-eval-metrics/
[doi-smr-1958]: https://doi.org/10.1002/smr.1958
[tree-sitter-markdown-text]: https://github.com/gratex/tree-sitter-markdown-text
[tree-sitter-markdown-upstream]: https://github.com/tree-sitter-grammars/tree-sitter-markdown
[tree-sitter-markdown-text-ophi]: https://github.com/ophi-dev/tree-sitter-markdown-text
[grasp]: https://github.com/gratex/grasp
[graspjs]: http://graspjs.com
[grasp-samples]: https://github.com/gratex/grasp-samples
[grasp-tools]: https://github.com/gratex/grasp-tools
[anti-babel]: https://github.com/gratex/anti-babel
[json2schema]: https://github.com/gratex/json2schema
[schema2doc]: https://github.com/gratex/schema2doc
[caniuse]: https://github.com/gratex/caniuse
[caniuse-fyrd]: https://github.com/Fyrd/caniuse
[kilo-code-fork]: https://github.com/gratex/kilocode
[ast-tools-node]: https://github.com/kristianrusnak/ast-tools-node

<!-- Relative (incl. relative with anchor) -->
[doc-install]: doc/install/index.md
[samples-index]: samples/index.md

<!-- Commands -->
[command-whoami]: commands/whoami.md

<!-- Local anchors (same document) -->
[language-feature-overview]: #language--feature-overview
[private-skill-operations]: #private-skill-operations

## License

Unless otherwise indicated, the original project materials in this package are licensed under the Apache License, Version 2.0. See [LICENSE](LICENSE).

Third-party materials and externally linked datasets, models and dependencies remain subject to their respective licences and notices.

## Use and responsibility

The materials are provided "AS IS", without warranties or conditions of any kind, to the extent permitted by applicable law. They do not constitute legal advice, certification or assurance of compliance.

Users are responsible for their own due diligence, assessing suitability, validating any adaptations and ensuring that their use complies with applicable laws and third-party rights.

The warranty disclaimer and limitation of liability in Sections 7 and 8 of the Apache License 2.0 apply. This guidance does not modify the licence or impose additional restrictions.

## Funding

Funded by the EU NextGenerationEU through the Recovery and Resilience Plan for Slovakia under the project No. 09I02-03-V01-00029.
