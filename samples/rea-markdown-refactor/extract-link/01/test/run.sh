#! /bin/bash
# AI Marking: Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash
# extract-link: test the after_agent_* LLM outputs (profile A).
#
# The rea-markdown-refactor extract-link operation converts inline markdown links
# [text](url) to reference-style links [text][ref] with definitions at the bottom
# of the file, without duplicate link entries. This test validates every after_*
# folder produced by generate/generate:
#
#   1. it contains all files from before/ (here: sample.md)
#   2. no inline [text](url) links remain (all converted)
#   3. reference definitions [ref]: url are present
#   4. no duplicate definitions
#   5. every URL from before/ is still reachable (as a definition) in the output
#
# Usage: cd <repo-root> && samples/rea-markdown-refactor/extract-link/01/test/run.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CASE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BEFORE="$CASE_DIR/before/sample.md"

pass() { printf 'PASS  %-52s\n' "$1"; }
fail() { printf 'FAIL  %-52s\n' "$1" >&2; exit 1; }

echo "=== Step 1: before/ has sample.md and inline links ==="
[[ -f "$BEFORE" ]] || fail "before/sample.md missing"
before_urls="$(grep -oE '\([^)]+\)' "$BEFORE" | tr -d '()' | sort -u)"
[[ -n "$before_urls" ]] || fail "before has no inline links"
pass "before: $(echo "$before_urls" | wc -l) unique URLs"

echo
echo "=== Step 2: every after_* folder is complete and refactored ==="
checked=0
for d in "$CASE_DIR"/after_agent_*; do
  [[ -d "$d" ]] || continue
  checked=$((checked + 1))
  name="$(basename "$d")"
  out="$d/sample.md"
  [[ -f "$out" ]] || { echo "  $name missing sample.md" >&2; fail "$name sample.md missing"; }

  # 2a. no inline [text](url) links remain
  if grep -qE '\]\(' "$out"; then
    echo "  $name still has inline links" >&2
    fail "$name: inline links not converted"
  fi

  # 2b. reference definitions present
  if ! grep -qE '^\[[^]]+\]: ' "$out"; then
    echo "  $name has no reference definitions" >&2
    fail "$name: no reference definitions"
  fi

  # 2c. no duplicate definitions (case-sensitive, on the ref label)
  defs="$(grep -oE '^\[[^]]+\]:' "$out" | sort)"
  uniq_defs="$(echo "$defs" | sort -u)"
  if [[ "$defs" != "$uniq_defs" ]]; then
    echo "  $name has duplicate definitions" >&2
    fail "$name: duplicate definitions"
  fi

  # 2d. every original URL is still reachable in the output
  out_text="$(cat "$out")"
  missing=""
  while IFS= read -r url; do
    [[ -z "$url" ]] && continue
    echo "$out_text" | grep -qF "$url" || missing="$missing $url"
  done <<< "$before_urls"
  if [[ -n "$missing" ]]; then
    echo "  $name lost URLs:$missing" >&2
    fail "$name: some before URLs not present"
  fi

  pass "$name (no inline links, refs present, no dups, all URLs kept)"
done
[[ "$checked" -gt 0 ]] || fail "no after_agent_* folders found"
echo "$checked after_agent_* folders validated"

echo
echo "ALL TESTS PASSED"
