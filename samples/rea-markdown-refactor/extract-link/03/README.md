# extract-link 03 — standalone-scaffold replication case

This case converts **two** `before/` fixtures (`simple.md`, `complex.md`) from inline links to reference-style links with one shared definition per URL, using **zero** source repositories (0 — both fixtures are authored for this operation) and **no human-made changes**: all six result folders are AI (LLM) arms produced by `generate/generate` under a case-local standalone scaffold (pinned models, agents and skill in `.kilo/`, hard deny-all permissions that expose only each arm's own folder), covering the operation described in [skills/rea-markdown-refactor/references/extract-link.md](../../../../skills/rea-markdown-refactor/references/extract-link.md) with the skill loaded (the three `rea` arms) and with skills denied (the `code` and `mini` arms), verified independently by `test/spec.js` against the skill's own AST analyzer rather than by pattern greps. The case skill is a **copy of the canonical `skills/` tree** (SKILL.md, `references/`, `scripts/`, plus the shared `skills/{whoami,memory,commit,git-recall}.md` the reference links point at) — never a copy of `./kilo/skills` — and it carries **no build outputs**: the grammar toolkit under `scripts/tree-sitter-markdown-tools/` is installed **lazily by the skill itself** (SKILL.md's setup block `npm install && bash build.sh`, run on demand when the skill loads), whose `node_modules/`, `libtree-sitter-markdown.so` and `__pycache__/` are gitignored build output of that tooling run — never created by `generate/`, `test/` or the scaffold.

*Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash*

### Finished Replication Package

After the package is fully approved by the user and committed, the results are simplified and published in [`index.md`](../../index.md).

See other packages as examples. If the report contains an SVG with dots, the snapshot is extracted (no legend — just the table) and included in `index.md` as the clear visual result of the replication package.
