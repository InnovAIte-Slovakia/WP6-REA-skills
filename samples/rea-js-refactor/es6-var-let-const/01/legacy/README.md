# legacy — arms from superseded model ids

This folder archives the four agent arms of this case that the current
`generate/generate` no longer targets: the two `minimax-m2.5` arms and the two
July arms (`google/claude-sonnet-4-5`, `qwen3-coder-next`). Nothing under
`legacy/` is loaded by `test/` — the harness globs only `after*` at the case
root — and the `generate/generate` wipe never touches this folder (§8 rule 1,
A.6). Every archived folder keeps its original name, which states the model the
arm was produced with (§4.1), so an archive can never be mistaken for a fresh
run and the live arms stay reproducible under their own names (§8 rule 2).

| Archived arm | How it differs from the live arms |
|---|---|
| `after_agent_code_model_minimax_skills_off` | vs the live `code` twins (qwen/claude): rewrites the hoisting case as a split `let x;` … `x = 10;` with the original comments dropped, declares the shadowing global as `const globalVar` where the live qwen arm leaves it `var`, and omits the trailing newline in all three files |
| `after_agent_rea_model_minimax_skills_on` | byte-identical to the `after_lebab` golden output (hoisting case and original comments preserved); the live `rea` twin (qwen3-32b) matches it on both `.js` files but leaves the extensionless `case-a` unconverted |
| `after_agent_code_model_claude_sonnet_4_5_skills_off` | vs the live `claude-sonnet-5-5` twin: keeps the original comments and writes the hoisting fix as a split `let x;` … `x = 10;`, hoists `const globalVar` above its use instead of the live arm's declare-then-assign `let globalVar;`, and adds no AI-marking line (the live 5.5 arm writes one into all three files) |
| `after_agent_code_model_qwen3_coder_next_skills_off` | vs the live `qwen3-32b` twin: converts **all three** files including the extensionless `case-a` (live qwen leaves it `var`), drops the fixture comments in the hoisting case, uses `let` for both globals, and keeps the trailing newlines the live arm strips |
