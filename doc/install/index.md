# Installation

To install RÉA Skills in your project, run:

```bash
npx maintainers@example.com:ai/rea-skills.git

# Or local development version e.g.:
# npx $REA_REPO/
```

Default layout: skills, agents, actions, and commands go under `.kilo/{skills,agents,actions,commands}/rea-skills/`; `rules/` (minimal for now) always copies to `.kilo/rules/` root. Use `--flat` for the legacy flat 1:1 copy. `.memory/rea-skills/` is created for persistent memory.

Commands mirror the skills contract: the flat sources in the repo-root `commands/` folder are installed as regular files (any symlinks are expanded) into `.kilo/commands/rea-skills/` — or directly into `.kilo/commands/` with `--flat`. Only RÉA's own commands are written; command files already present in the consumer's `.kilo/commands/` are left untouched.

## Legacy memory migration

Projects installed before the memory rename (commit `bd83a60`) keep their memory in `.rea-memory/skills/<skill>/memory/`. To upgrade, run the installer with `--migration`:

```bash
npx maintainers@example.com:ai/rea-skills.git --migration
```

This performs a normal install **and** merges legacy memories into the new layout `.memory/rea-skills/<skill>/`:

- only files **not already present** in `.memory/` are migrated — the migration pass itself never overwrites; note that the normal install step (also without `--migration`) restores shipped default memory files over same-named `.memory/` files, so keep custom edits to same-named files versioned before reinstalling;
- legacy cross-skill memory symlinks (`../../<skill>/memory/<file>.md`) are recreated with retargeted relative paths (`../<skill>/<file>.md`); broken or unusual links are skipped; re-running is safe;
- skills whose legacy `memory` is not a real folder (e.g. a symlink) are skipped as a safety measure;
- the legacy `.rea-memory/` folder is left in place — remove it manually once you are satisfied with the migration.

`--migration` can be combined with `--flat`/`--as-subfolders`; the memory location is the same in both layouts.

`kilo.jsonc` is **not** copied — RÉA has no config-specific items and works with any existing `kilo.jsonc`. RÉA agents need no MCP or other special config; if a consuming repo needs any, configure it there.

---

Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash
<!-- Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash -->
