# legacy — arms captured with retired model ids (`deepseek`, `minimax-m2.5`)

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

## Archived arms of the retired `minimax-m2.5` id

`minimax-m2.5` is absent from `kilo models` (retired, same as in the extract-link
samples); `generate/generate` no longer runs it. The committed twins were moved
here from the case root (convention §8 rule 2, A.6) so the tested matrix holds
only live ids (`deepseek-v4.1-flash`, `glm`):

| Archived arm | Live successor |
|---|---|
| `after_agent_code_model_minimax_skills_off` | `after_agent_code_model_glm_skills_off` / `…deepseek-v4.1-flash…` |
| `after_agent_rea_model_minimax_skills_on` | `after_agent_rea_model_glm_skills_on` / `…deepseek-v4.1-flash…` |

