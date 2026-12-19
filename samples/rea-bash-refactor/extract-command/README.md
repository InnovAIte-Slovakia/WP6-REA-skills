# extract-command — samples

Replication samples for the `extract-command` operation of the `rea-bash-refactor` skill: extracting an embedded command fragment into a standalone executable script, and wiring the caller to invoke it.

Linked reference: [`skills/rea-bash-refactor/references/extract-command/index.md`](../../../skills/rea-bash-refactor/references/extract-command/index.md)

## Cases

- **01/** — Full eval harness: curated fixture set with multiple agent arms (skills on/off, different models), verified by `test/spec.js` for file completeness, bash syntax validity, and proof of extraction. Contains `before/`, `generate/`, `test/`, and `after_*` variants.
- **02/** — Real-world before/after dataset: 4 samples from 2 source repos (3 human-performed extractions, 1 AI-assisted), preserved as `before/sampleNN` + `after/sampleNN` pairs. No generate or test.
