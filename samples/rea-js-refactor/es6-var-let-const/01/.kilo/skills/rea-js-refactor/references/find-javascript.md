# find-javascript — identifying JavaScript files

What counts as a JavaScript file is defined authoritatively by [`scripts/find-javascript`](../scripts/find-javascript) — do not rely on file extension alone. When a directory or ad-hoc scope is given, use it to enumerate the files. Do NOT pre-filter by extension.

`find-javascript` supports two discovery modes via a switch (default is **git**):
- `--git` (default) — `git ls-files` + `git grep`; fast, but only sees **git-tracked** files
- `--filesystem` (`--fs`) — `find` + `grep`; sees **every** file on disk, including untracked ones

`--git` is the mechanical default in every case (even outside the repo), but
it is **wrong for any working-tree operation**: it silently omits untracked and
newly written files, so a gate can review a truncated candidate list while
looking complete. Any recipe that edits or gates the working tree — the
`no-strict` recipe included — **MUST** pass `--filesystem`. Use the `--git`
default only for a deliberate inventory of committed files.

In both modes it enumerates: `*.js` / `*.mjs` / `*.cjs` / `*.ajs` files, plus any file whose first line is a node shebang.
