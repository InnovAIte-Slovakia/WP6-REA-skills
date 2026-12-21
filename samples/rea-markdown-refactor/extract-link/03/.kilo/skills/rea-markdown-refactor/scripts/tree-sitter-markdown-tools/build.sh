#!/usr/bin/env bash
## Builds libtree-sitter-markdown.so (shared object) from the
## tree-sitter-markdown-text grammar sources (src/parser.c + src/scanner.c),
## used by the rea-markdown-refactor code-block tools (ast-grep scanner).
##
## Version: 1.0.1
##
## Inputs:
##   REPO (env var, optional): path to the ROOT of the tree-sitter-markdown-text
##     grammar, i.e. the directory that contains src/parser.c and src/scanner.c.
##     Default: node_modules/tree-sitter-markdown-text (the grammar installed via
##     the git+https dependency in package.json; its "files" field includes src/**).
##
## Outputs:
##   libtree-sitter-markdown.so in the script's directory.
##
## Usage:
##     bash build.sh
##     REPO=/path/to/grammar bash build.sh
##
## Depends on:
##     - cc (C compiler)
##     - nm (binutils, for the symbol check)
set -euo pipefail

if [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
    sed -n 's/^## //p' "$0"
    exit 0
fi

cd "$(dirname "$(readlink -f "${BASH_SOURCE[0]}")")"

# ---------------------------------------------------------------------------
# REPO: path to the ROOT of the tree-sitter-markdown-text grammar, i.e. the
# directory that contains src/parser.c and src/scanner.c.
#
# Default points at the grammar installed via the git+https dependency in
# package.json (tree-sitter-markdown-text#main). The package's "files" field
# includes src/**, so parser.c and scanner.c are present after `npm install`.
# Override per call with: REPO=/path/to/grammar bash build.sh
# ---------------------------------------------------------------------------
REPO="${REPO:-node_modules/tree-sitter-markdown-text}"

cc -shared -fPIC -O2 -std=c11 \
    -I "$REPO/src" \
    -o libtree-sitter-markdown.so \
    "$REPO/src/parser.c" "$REPO/src/scanner.c"
# Cross-system symbol check. `nm -D` is GNU/ELF-only (it lists the dynamic
# symbol table); Apple's nm treats -D as "duplicates" and Mach-O has no ELF
# .dynsym, so the original check failed on macOS. `nm -g` lists external/global
# symbols on both, and Darwin prefixes C symbols with `_`, absorbed by `_?`.
# ` T ` keeps it to the defined text symbol, not an undefined `U` reference.
nm -g libtree-sitter-markdown.so | grep -Eq ' T _?tree_sitter_markdown$' || { echo "ERROR: symbol missing" >&2; exit 1; }
echo "built $PWD/libtree-sitter-markdown.so"
