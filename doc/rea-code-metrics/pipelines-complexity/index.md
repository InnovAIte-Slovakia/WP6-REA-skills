# pipelines-complexity

## What is it

It is the bash pipeline measurement operation of **rea-code-metrics**, positioned across the **evaluation** domain on **bash** language files. Traditional complexity metrics count branches and conditionals — they miss how real shell code expresses logic. This metric closes that gap: it measures how deeply composed shell pipelines are, how tightly they pack commands into lines, and how symmetrical or chaotic their layout is — turning the visual noise of `cat | grep | awk | sed | sort | uniq` into observable signals. It is one of several metrics in the REA ecosystem designed specifically for **bash readability and cognitive load**, detecting one-liners that strain eyes, semantically grouped pipelines that hide complexity behind line breaks, and nested pipelines buried inside braces that escape casual review. Currently it measures **pipeline component counts**, **layout shapes**, **nesting**, **symmetry**, and **coefficient of variation** across every pipeline it finds.

## What it does

It takes bash pipelines — commands chained with pipes — and measures their structure. A pipeline is any sequence joined by `|`, like `cat "a" | grep "b" | grep "c"` — three components on one line. Pipelines can hide inside braces or parentheses: `cat a | { grep b | grep c; } | cat d` has an outer pipeline of three components (cat a, brace-group, cat d) plus a nested two-component pipeline inside the braces. The `--outer` variant counts only what sits on the page; `--nested` exposes every hidden pipeline and flags it `is_nested: 1`.

For each pipeline it reports the following metrics:

- **Components** — the number of commands or subshells chained.
- **LOC** — lines the pipeline spans.
- **Components per LOC** — density: components divided by lines, rounded to two decimals.
- **Shape** — layout category: `1xC` for one-liners (all components on one line), `Lx1` for fully formatted (one component per line), `LxC` for semantically grouped (some lines carry multiple components).
- **Shape dim** — exact dimension like `4x3` meaning four lines with three components max on one line.
- **Symmetry** — how uniformly components distribute across lines (1 = perfect balance, 0 = uneven).
- **CV** — coefficient of variation of components-per-line, measuring layout irregularity.

Example input (`01.sh`):

```bash
cat "a" | grep "b" | grep "c"
```

Example output (`--outer` mode, one pipeline):

| File | Nested | Lines | Components | Comp/Loc | Shape | Shape Dim | Symmetry | CV |
|------|--------|-------|------------|----------|-------|-----------|----------|-----|
| 01.sh | no | 1–1 | 3 | 3.00 | 1xC | 1x3 | 1.00 | 0.00 |

Example input (`03.sh` with nested pipelines):

```bash
cat "a" | grep "b" | grep "c" | \
cat "a" | { grep "b|c" | grep "d|e"; } |
(cat "a" | grep "b|c" | grep "d|e") | \
cat "a" | grep "b" | grep "c"
```

Example output (`--nested` mode, three pipelines detected):

| File | Nested | Lines | Components | Comp/Loc | Shape | Shape Dim | Symmetry | CV |
|------|--------|-------|------------|----------|-------|-----------|----------|-----|
| 03.sh | no | 3–6 | 9 | 2.25 | LxC | 4x3 | 0.63 | 0.37 |
| 03.sh | yes | 4–4 | 2 | 2.00 | 1xC | 1x2 | 1.00 | 0.00 |
| 03.sh | yes | 5–5 | 3 | 3.00 | 1xC | 1x3 | 1.00 | 0.00 |

## How it Works

Implemented as Bash script [pipelines-complexity][pipelines-complexity-script] which is a pipeline of: `find-bash` discovers bash files, the `ast-grep` wrapper (extended) [ast-grep] runs two custom YAML rules ([pipeline-component-outer.yml][pipeline-component-outer-yml], [pipeline-component-all.yml][pipeline-component-all-yml]), and `jq` groups the component stream into pipeline records, computing shape dimensions, symmetry, and coefficient of variation.

**Schema** (each record is a complete pipeline observation):

- `file` — source file path
- `is_nested` — 1 if this pipeline sits inside another pipeline, 0 if outer
- `pipeline_start_line` — first line (1-based)
- `pipeline_end_line` — last line (1-based)
- `pipeline_stats.components` — total components in the pipeline
- `pipeline_stats.loc` — lines spanned by the pipeline
- `pipeline_stats.components_per_loc` — density, rounded to two decimals
- `pipeline_stats.shape` — layout category: `1xC` (one-liner), `Lx1` (fully formatted), `LxC` (semantically grouped)
- `pipeline_stats.shape_dim` — exact dimension, e.g. `3x2` meaning three lines with two components max on one line
- `pipeline_stats.symmetry` — ratio in 0–1 reflecting how uniform the component distribution is (1 = perfect balance)
- `pipeline_stats.cv` — coefficient of variation of components-per-line

## Roles

| Human | AI | Tools |
|-------|----|-------|
| Asks for pipeline complexity measurement on a target | Executes the skill when handed a measurement task | find-bash discovers bash files |
| Supplies the target path or file list | Initiates (launches) the skill from its own task context | **ast-grep** runs the **rules** |
| Sets the variant (--outer or --nested) | Interprets the results and writes the report | jq reshapes component stream into pipeline records |
| Reviews the metrics | Measures only, never fixes | sgconfig.yml controls rule loading |

## Evidence and Guardrails

Every documented skill declares two things: where its results are kept as evidence, and which guardrails bound its work. This skill has implemented the following:

**In commits** — measurement results provided by this metric can appear as metrics tables in commit messages of other workflows. 

**Guardrails** — measures only, never fixes. Claims stay inside what was measured. External-repo gate loads before touching foreign codebases.

## Replication Package - Samples

The **[replication package][replication-package]** validates the measurement logic manually: representative fixtures are measured under both outer and nested modes, golden expectations are maintained, and an automated arm regenerates outputs to compare against them. Tests assert discoverability, grouping, mode separation, and metric correctness. The complete skill path as invoked by an agent is not exercised here.

## Real Usage

Collected in commit messages across sample repos `init` and `cinderella` after real operations. Used by **rea-bash-refactor** codemods that reshape pipeline structure: `format-pipeline` (consolidates layout to gratex/simple styles), `extract-function-pipeline` (pulls dense pipelines into named functions, lowering call-site length), `inline-all` / `inline-command` (collapse or expand external calls into local functions, altering pipeline count and nesting). Also emitted by `rea-document-code/bash-cli-selfdoc` (self-doc headers), `stdin-contract-guards` (stdin-sniff feeders — an ad-hoc codemode of rea-bash-refactor, confirmed in cinderella #625; never shipped as a rea-skills operation), and `rea-fix-findings` (shellcheck fixes, previously known as `rea-fix-codesmells`). Each commit's table recorded the resulting shift in `Pipeline Count`, `Max Pipeline Length`, `Components/Line`, and `Shape Dim` — e.g. `7x3 → 9x1` after `bash-cli-selfdoc` + `format-pipeline`, `1x5 → 5x1` after `format-pipeline`, `32 → 41` after `stdin-contract-guards` on ten tools. Emitted only when the operation actually touched pipeline structure.

## Related
- **ast-grep** — extended with our custom rules; drives the parsing in this skill
- **rea-bash-refactor/format-pipeline** — consumes this metric as a measurement signal; consolidates layout (e.g. `1x5 → 5x1`).
- **rea-bash-refactor/extract-function-pipeline** — consumes this metric; pulls dense pipelines into named functions, lowering call-site pipeline length.
- **rea-bash-refactor/inline-all** — consumes this metric; collapses multi-stage pipelines into one self-contained script, altering pipeline count and nesting.
- **rea-bash-refactor/inline-command** — consumes this metric; inlines one external command as a local function, shifting pipeline structure.
- **[rea-bash-refactor/format-bash-shfmt](../../rea-bash-refactor/format-bash-shfmt/index.md)** — consumes this metric; runs shfmt formatter, which can alter pipeline layout (indentation, line wrapping) and thus shape metrics.


### Existing Tools

We have not encountered any existing tools measuring or interpreting pipeline complexity in this form. Instead of building from scratch, we reused **ast-grep** with our custom YAML rules (built-in bash grammar). The full survey of existing tools and why none fit lives in **doc/20-existing-tools**.

[pipeline-component-outer-yml]: ../../../skills/rea-code-metrics/scripts/bash/pipelines-complexity/rules/pipeline-component-outer.yml
[pipeline-component-all-yml]: ../../../skills/rea-code-metrics/scripts/bash/pipelines-complexity/rules/pipeline-component-all.yml
[ast-grep]: ../../../skills/ast-grep/scripts/ast-grep
[pipelines-complexity-script]: ../../../skills/rea-code-metrics/scripts/bash/pipelines-complexity/pipelines-complexity
[replication-package]: ../../../samples/rea-code-metrics/bash/pipelines-complexity