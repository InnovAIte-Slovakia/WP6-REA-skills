# legacy — arms from retired model ids

This folder archives the two agent arms of this case whose model ids are no
longer offered (`kilo models`): `minimax-m2.5` and `qwen3-coder-next`. The
current `generate/generate` no longer targets them, so its wipe in `after()`
(§8 rule 1) can never destroy the archive, and `test/run.sh` globs only
`after_agent_*` at the case root, so nothing under `legacy/` is checked. Every
archived folder keeps its original name, which states the model the arm was
produced with (§4.1), so the archive can never be mistaken for a fresh run and
the live arms stay reproducible under their own names (§8 rule 2, A.6).

The live twins are the two supported mini arms,
`after_agent_mini_model_Gemma4-31b_skills_off` and
`after_agent_mini_model_Mistral_skills_off`; the per-model analysis lives in
[`../test/report/`](../test/report/).

| Archived arm | How it differs from the live arms |
|---|---|
| `after_agent_mini_model_minimax_skills_off` (`minimax-m2.5`) | vs the Gemma twin: identical conversion set (19 definitions, no inline link left) and identical prose, but it names reference labels after the source instead of the URL — `wiki-lorem-ipsum`, `wiki-cicero`, `webaim-screenreader`, `loremipzum` where Gemma writes `lorem-ipsum-history`, `cicero`, `webaim-guide`, `lorem-ipzum` — and its file has no trailing newline |
| `after_agent_mini_model_qwen_coder_skills_off` (`qwen3-coder-next`) | vs the Gemma twin: identical prose and link texts, but it mints 24 definitions instead of 19 by giving repeated URLs their own label (`web-design-article` and `smashing-magazine-guide` both point at smashingmagazine.com, `dev-blog` and `dev-community` at dev.to), where the live arms reuse one label per URL |

<!-- AI Marking: Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash -->

*Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash*
