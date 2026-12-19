# legacy — arms captured with the retired `deepseek` id

These folders were produced before the `deepseek` model id was retired and
replaced by `deepseek-v4.1-flash` (issue #98). They are kept as a historical
archive because `generate/generate` no longer produces them (orphan arms,
convention §8 rule 2); the live result is in the sibling
`after_agent_*_model_deepseek-v4.1-flash_*` folder.

Nothing under `legacy/` is loaded by `test/` — the harnesses glob only `after_*`.

| Archived arm | How it differs from the v4.1 twin |
|---|---|
| `after_agent_code_model_deepseek_skills_off` | the v4.1 arm resolves `_SCRIPT_DIR` and inlines a `readline-js` block |
| `after_agent_rea_model_deepseek_skills_on` | the v4.1 arm resolves `_SCRIPT_DIR` and rewrites the call sites |
