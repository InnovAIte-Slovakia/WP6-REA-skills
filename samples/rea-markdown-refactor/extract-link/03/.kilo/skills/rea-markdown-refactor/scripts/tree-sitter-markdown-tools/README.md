# tree-sitter-markdown-tools

A **tool-local grammar toolkit** for `rea-markdown-refactor`'s code-block and
link work. It ships the custom `tree-sitter-markdown-text` (fork) grammar as an
ast-grep custom language and a shared library so code blocks and links can be
located with exact AST kind selectors instead of regex heuristics:

- **Custom grammar** — the `tree-sitter-markdown-text` fork, registered as the
  ast-grep language `markdowntext` via `sgconfig.markdowntext.yml`
- **Shared library** — `libtree-sitter-markdown.so` compiled from the fork
  grammar (`build.sh`), pointed at by the config's `libraryPath`
- **No resolver here** — this copy is the bare grammar layer. The reference-link
  resolver and link analyzer live in the sibling `../markdown-links/` folder and
  reuse this library instead of shipping a second grammar copy.

The grammar does **not** modify `tree-sitter-markdown-text`; it consumes its
parse tree via [ast-grep](https://ast-grep.github.io/) custom-language scanning.

## Build (once)

Build the shared library from the grammar sources into this directory:

```bash
bash build.sh
```

`build.sh` compiles `parser.c` and `scanner.c` from the
`tree-sitter-markdown-text` grammar. Its `REPO` variable defaults to
`node_modules/tree-sitter-markdown-text` — install the grammar first with:

```bash
npm install
```

Override the grammar root per call if needed:

```bash
REPO=/path/to/tree-sitter-markdown-text bash build.sh
```

Produces `libtree-sitter-markdown.so` in this directory (git-ignored).

## Consumers

This directory is the **tool-local dependency set** for `rea-markdown-refactor`'s
code-block operations. Build and test it once, in place; consumers load the
`.so` via ast-grep by relative path from this dir's `sgconfig.markdowntext.yml`,
so do not copy or re-build the `.so`:

- `../rules/find-all-code-blocks.yml`, `../rules/find-bash-blocks.yml`,
  `../rules/find-unnamed-and-indented.yml` — the production rules that switched
  from ast-grep's built-in `markdown` to the `markdowntext` grammar (language
  `markdowntext` in each rule).
- `../extract-bash-blocks` — extracts fenced bash blocks, running
  `ast-grep scan --config <this>/sgconfig.markdowntext.yml`.
- `../references/code-blocks/*.md` — the operation references (`find.md`,
  `annotate.md`, `shellcheck.md`) that drive the rules with this config.
- `../markdown-links/` — AST link analyzer (`markdown-inline-links` + `resolver.mjs`);
  its `sgconfig.yml` and `sgconfig.markdowntext.yml` both point `libraryPath` at
  this directory's `libtree-sitter-markdown.so`.

Verify a consumer still works after changing this library by running its
self-check, e.g. `extract-bash-blocks` over a sample `.md` file, or
`tools/grammar-diff/full-repo-diff.mjs` for a built-in vs fork comparison.
