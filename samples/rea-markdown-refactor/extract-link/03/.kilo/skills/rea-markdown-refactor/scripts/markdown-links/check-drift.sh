#!/bin/bash
## check-drift.sh — compare the vendored link analyzer with its upstream copy
##
## Checks three things against rea-code-metrics/scripts/markdown-metrics/:
##   1. rule files (rules/ and rules-resolver/) are byte-identical, including
##      both one-sided cases: upstream-only files (missing locally) and
##      local-only files (deleted upstream — e.g. the retired 13-image-block.yml)
##   2. render-text.mjs is byte-identical
##   3. ./markdown-inline-links and the upstream analyzer produce identical
##      JSONL over the same files
##
## The CLI and resolver.mjs are intentionally not byte-compared: their headers
## and import/config paths are adapted for this skill.
##
## Version: 1.2
##
## Inputs:
##   Optional: one or more markdown file paths. Default: fixtures/links.md
##
## Outputs:
##   Differences on stdout/stderr. Exit 0 when identical or upstream is absent,
##   exit 1 when any difference is found.
##
## Usage:
##     check-drift.sh [file.md ...]
##
## Examples:
##     check-drift.sh
##     check-drift.sh "doc.md" "other.md"

set -euo pipefail

if [ "${1:-}" = "-h" ] || [ "${1:-}" = "--help" ]; then
    perl -ne '/^## ?/ && s/^## ?//g && print' "${BASH_SOURCE[0]}"
    exit 0
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)"
LOCAL_ANALYZER="${SCRIPT_DIR}/markdown-inline-links"
UPSTREAM_ANALYZER="${SCRIPT_DIR}/../../../rea-code-metrics/scripts/markdown-metrics/markdown-inline-links"
UPSTREAM_DIR="$(dirname "${UPSTREAM_ANALYZER}")"

if [ "$#" -gt 0 ]; then
    FILES=("$@")
else
    FILES=("${SCRIPT_DIR}/fixtures/links.md")
fi

if [ ! -x "$UPSTREAM_ANALYZER" ]; then
    echo "SKIP: upstream analyzer not found at ${UPSTREAM_ANALYZER}" >&2
    exit 0
fi

DRIFT=0

check_identical() {
    local upstream_file="$1"
    local local_file="$2"
    if ! diff -q "${upstream_file}" "${local_file}" >/dev/null; then
        echo "DRIFT: ${local_file} differs from ${upstream_file}" >&2
        DRIFT=1
    fi
}

for rule_file in "${UPSTREAM_DIR}"/rules/*.yml; do
    check_identical "${rule_file}" "${SCRIPT_DIR}/rules/$(basename "${rule_file}")"
done

for rule_file in "${UPSTREAM_DIR}"/tree-sitter-markdown-tools/rules/*.yml; do
    check_identical "${rule_file}" "${SCRIPT_DIR}/rules-resolver/$(basename "${rule_file}")"
done

# Reverse direction: a local rule file with no upstream counterpart means the
# file was deleted (or renamed) upstream while the vendored copy lingers.
for rule_file in "${SCRIPT_DIR}"/rules/*.yml; do
    [ -e "${rule_file}" ] || continue
    if [ ! -e "${UPSTREAM_DIR}/rules/$(basename "${rule_file}")" ]; then
        echo "DRIFT: local-only rule ${rule_file} (no upstream counterpart)" >&2
        DRIFT=1
    fi
done

for rule_file in "${SCRIPT_DIR}"/rules-resolver/*.yml; do
    [ -e "${rule_file}" ] || continue
    if [ ! -e "${UPSTREAM_DIR}/tree-sitter-markdown-tools/rules/$(basename "${rule_file}")" ]; then
        echo "DRIFT: local-only resolver rule ${rule_file} (no upstream counterpart)" >&2
        DRIFT=1
    fi
done

check_identical "${UPSTREAM_DIR}/render-text.mjs" "${SCRIPT_DIR}/render-text.mjs"

TMP_LOCAL="$(mktemp)"
TMP_UPSTREAM="$(mktemp)"
trap 'rm -f "${TMP_LOCAL}" "${TMP_UPSTREAM}"' EXIT

"${LOCAL_ANALYZER}" "${FILES[@]}" > "${TMP_LOCAL}"
"${UPSTREAM_ANALYZER}" "${FILES[@]}" > "${TMP_UPSTREAM}"

if ! diff -u "${TMP_UPSTREAM}" "${TMP_LOCAL}"; then
    echo "DRIFT: analyzer output differs from upstream" >&2
    DRIFT=1
fi

if [ "${DRIFT}" -ne 0 ]; then
    exit 1
fi

echo "OK: vendored analyzer matches upstream (${#FILES[@]} file(s))"
