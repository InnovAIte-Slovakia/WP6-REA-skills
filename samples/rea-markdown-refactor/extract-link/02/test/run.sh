#! /bin/bash
# AI Marking: Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash
# extract-link 02: validate every after_* folder with the skill's AST analyzer
# (profile A, LLM arms; see samples/README.md §5, §7, §10).
#
# The rea-markdown-refactor extract-link operation converts inline markdown
# links [text](url) to reference-style [text][ref]. Sample 02 is the complex
# input scenario: full/collapsed/shortcut references, images, autolinks, and
# link-shaped decoys inside code blocks / inline code.
#
# Unlike extract-link 01 (regex greps), this test runs the production
# inventory tool — the skill's markdown-inline-links analyzer — so the same
# markdowntext grammar guards the sample and the skill (convention §7).
# Invariants per variant:
#   1. contains all files from before/
#   2. zero inline_link nodes left (everything convertible got converted)
#   3. non-convertible kinds unchanged: images, shortcut references and
#      autolinks may neither grow nor shrink; full/collapsed reference
#      links may only grow — by exactly the converted inline count
#   4. URL multiset identical to before/ (order-insensitive; catches broken
#      definitions — the analyzer silently drops unresolved references)
#   5. code-block/inline-code decoys byte-identical (not converted)
#   6. the unused definition ([glossary]) survives
#   7. non-convertible forms stay in original syntax (raw pins: images stay
#      inline images, autolinks stay autolinks, collapsed/shortcut stays)
#   8. definition integrity: before/ labels all kept; every definition URL
#      byte-equals a before/ fixture URL (no %20, no renames, no decoy-derived
#      definitions); no URL under two labels; no label defined twice
#
# Contract violations are aggregated per arm. An arm listed in
# test/expected-fail.txt is reported as XFAIL and keeps the suite green
# (convention §10.1); a listed arm whose contract holds is a stale entry and
# fails. Structural problems (missing folder, missing/empty sample.md, file-set
# drift) are never excused.
#
# Usage: cd <repo-root> && samples/rea-markdown-refactor/extract-link/02/test/run.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CASE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
BEFORE="$CASE_DIR/before/sample.md"
REPO_ROOT="$(cd "$CASE_DIR/../../../.." && pwd)"

# Convention §7: same grammar/rules as the skill — single source of truth.
ANALYZER="$REPO_ROOT/skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links"

pass() { printf 'PASS  %-64s\n' "$1"; }
xfail() { printf 'XFAIL %-64s -> expected: %s\n' "$1" "$2"; }
fail() { printf 'FAIL  %-64s\n' "$1" >&2; exit 1; }
declare -A FAILED=()

EXPECTED_FAIL_FILE="$SCRIPT_DIR/expected-fail.txt"
expected_reason() { # $1 arm name -> reason on stdout, nonzero when not listed
  [[ -f "$EXPECTED_FAIL_FILE" ]] || return 1
  local line arm reason
  while IFS= read -r line; do
    [[ -z "$line" || "${line:0:1}" == "#" ]] && continue
    arm="${line%%|*}"
    reason="${line#*|}"
    arm="${arm%"${arm##*[![:space:]]}"}"
    reason="${reason#"${reason%%[![:space:]]*}"}"
    if [[ "$arm" == "$1" ]]; then printf '%s\n' "$reason"; return 0; fi
  done < "$EXPECTED_FAIL_FILE"
  return 1
}

# Record the violation; resolved per arm at the end of the loop so an
# expected-fail entry can turn it into XFAIL (convention §10.1).
verdict_fail() { FAILED["$1"]="$1"; }

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

analyze() {
    # $1 = markdown file; emits a deterministic census JSON object
    "$ANALYZER" --json "$1" | jq -S '{
        total: length,
        urls: (map(.url) | sort),
        kinds: (group_by(.kind) | map({key: .[0].kind, value: length}) | from_entries)
    }'
}

echo "=== Step 1: before/ fixture has inline link work to do ==="
[[ -f "$BEFORE" ]] || fail "before/sample.md missing"
[[ -x "$ANALYZER" ]] || fail "analyzer missing/not executable: build the toolkit (see skills/rea-markdown-refactor/scripts/tree-sitter-markdown-tools/README.md)"
analyze "$BEFORE" > "$TMP/before.json"
jq -r '.urls[]' "$TMP/before.json" | sort -u > "$TMP/before_urls.txt"          # analyzer-visible links
grep -oE '^\[[^]]+\][[:space:]]*:.*' "$BEFORE" |
  sed -E 's/^\[[^]]+\][[:space:]]*:[[:space:]]*//; s/[[:space:]]+"[^"]*"[[:space:]]*$//; s/[[:space:]]+\([^)]*\)[[:space:]]*$//; s/^[[:space:]]*<//; s/>[[:space:]]*$//' |
  sort -u >> "$TMP/before_urls.txt"                                            # plus definition URLs (some unused)
sort -u "$TMP/before_urls.txt" -o "$TMP/before_urls.txt"
grep -oE '^\[[^]]+\][[:space:]]*:' "$BEFORE" | sed -E 's/\]:[[:space:]]*$//' | tr -d '[]' | tr '[:upper:]' '[:lower:]' | sort -u > "$TMP/before_labels.txt"

before_inline="$(jq -r '.kinds.inline_link // 0' "$TMP/before.json")"
before_total="$(jq -r '.total' "$TMP/before.json")"
before_uniq="$(jq -r '.urls | unique | length' "$TMP/before.json")"
[[ "$before_inline" -gt 0 ]] || fail "before has no inline links to convert"
echo "  inventory (AST): total=$before_total, inline=$before_inline, unique URLs=$before_uniq"
pass "using the production analyzer: skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links"

echo
echo "=== Preflight: every expected-fail arm is present and inspectable ==="
if [[ -f "$EXPECTED_FAIL_FILE" ]]; then
  while IFS= read -r line; do
    [[ -z "$line" || "${line:0:1}" == "#" ]] && continue
    arm="${line%%|*}"
    arm="${arm%"${arm##*[![:space:]]}"}"
    [[ -d "$CASE_DIR/$arm" ]] \
      || fail "expected-fail.txt lists $arm, but the arm folder does not exist"
    [[ -s "$CASE_DIR/$arm/sample.md" ]] \
      || fail "expected-fail.txt lists $arm, but its sample.md is missing or empty"
  done < "$EXPECTED_FAIL_FILE"
  pass "all expected-fail arms exist with a non-empty artifact"
fi

echo
echo "=== Step 2: every after_* folder is complete, converted, and lossless ==="
checked=0
for d in "$CASE_DIR"/after_*; do
  [[ -d "$d" ]] || continue
  checked=$((checked + 1))
  name="$(basename "$d")"

  # 1. all files from before/ present, no invented extras (§9.1). A structural
  #    defect is never excused by expected-fail.txt.
  diff <(cd "$CASE_DIR/before" && find . -type f | sort) \
       <(cd "$d" && find . -type f | sort) >/dev/null 2>&1 \
    || fail "$name: file set differs from before/"

  out="$d/sample.md"
  [[ -f "$out" ]] || fail "$name: sample.md missing"
  analyze "$out" > "$TMP/out.json"

  # 2. no inline links remain
  inline_after="$(jq -r '.kinds.inline_link // 0' "$TMP/out.json")"
  [[ "$inline_after" -eq 0 ]] || verdict_fail "$name: $inline_after inline link(s) not converted"

  # 3. non-convertible kinds unchanged; references grow by converted count.
  # A shortcut reference (`[label]`) is a valid reference-style target for an
  # inline link whose text already matches an existing definition, so it counts
  # as a conversion too and is excluded from the strict kind comparison. Raw
  # pins in step 8 still guarantee that pre-existing shortcuts survive verbatim.
  if [[ "$(jq -S '.kinds | del(.inline_link) | del(.full_reference_link) | del(.collapsed_reference_link) | del(.shortcut_link)' "$TMP/out.json")" \
     != "$(jq -S '.kinds | del(.inline_link) | del(.full_reference_link) | del(.collapsed_reference_link) | del(.shortcut_link)' "$TMP/before.json")" ]]; then
    verdict_fail "$name: non-convertible link kinds changed (images/autolinks)"
  fi
  before_conv="$(jq -r '(.kinds.full_reference_link // 0) + (.kinds.collapsed_reference_link // 0) + (.kinds.shortcut_link // 0)' "$TMP/before.json")"
  after_conv="$(jq -r '(.kinds.full_reference_link // 0) + (.kinds.collapsed_reference_link // 0) + (.kinds.shortcut_link // 0)' "$TMP/out.json")"
  [[ "$after_conv" -eq "$((before_conv + before_inline))" ]] \
    || verdict_fail "$name: reference growth ($after_conv) != converted inline count ($((before_conv + before_inline)))"

  # 4. URL multiset identical (broken reference => URL silently lost)
  diff <(jq -S '.urls' "$TMP/before.json") <(jq -S '.urls' "$TMP/out.json") >/dev/null 2>&1 \
    || verdict_fail "$name: URL multiset differs from before/"

  # 9. definition integrity: every pre-existing before/ label still present;
  #    every definition URL is a byte-exact copy of a URL from before/ (no
  #    %20, no renamed paths, no decoy-derived definitions); no URL defined
  #    under two different labels; no label defined twice
  defs="$(grep -oE '^\[[^]]+\][[:space:]]*:.*' "$out" || true)"
  [[ -n "$defs" ]] || verdict_fail "$name: definition lines missing"
  echo "$defs" | sed -E 's/^\[([^]]+)\][[:space:]]*:.*/\1/' |
    tr '[:upper:]' '[:lower:]' | sort -u > "$TMP/out_labels.txt"
  while IFS= read -r lab; do
    grep -qxF "$lab" "$TMP/out_labels.txt" \
      || verdict_fail "$name: pre-existing definition label '$lab' renamed/dropped"
  done < "$TMP/before_labels.txt"
  # 6. code-block / inline-code decoys byte-identical
  grep -qF '[docs](https://traps.example.com/api-docs)' "$out" \
    || verdict_fail "$name: fenced-block decoy was converted"
  grep -qF '[logging setup](https://traps.example.com/logging)' "$out" \
    || verdict_fail "$name: indented-block decoy was converted"
  grep -qF '[unit docs](https://traps.example.com/unit)' "$out" \
    || verdict_fail "$name: inline-code decoy was converted"

  # 7. unused definition survives
  grep -qF '[glossary]: https://docs.example.com/handbook/glossary' "$out" \
    || verdict_fail "$name: unused definition [glossary] was dropped"

  # 8. non-convertible forms stay in their original syntax (raw pins — the
  #    kind census cannot separate an inline image from a reference image,
  #    and an autolink turned into a reference link has no node of its own)
  grep -qF '![Build badge](https://cdn.example.com/img/badge.svg)' "$out" \
    || verdict_fail "$name: badge image converted to another form"
  grep -qF '<https://status.example.com/uptime>' "$out" \
    || verdict_fail "$name: status autolink converted"
  grep -qF '<mailto:support@example.com>' "$out" \
    || verdict_fail "$name: mailto autolink converted"
  grep -qF '[deploy checklist][]' "$out" \
    || verdict_fail "$name: collapsed deploy-checklist rewritten"
  grep -qF '[styleguide];' "$out" \
    || verdict_fail "$name: styleguide shortcut rewritten"
  grep -qF '[Team Chat] integrations panel' "$out" \
    || verdict_fail "$name: Team Chat shortcut occurrence lost"

  # 9 (cont.): definition URL integrity + single label / single URL mapping
  echo "$defs" | sed -E 's/^\[([^]]+)\][[:space:]]*:.*/\1/' |
    tr '[:upper:]' '[:lower:]' | sort | uniq -d > "$TMP/dupe_labels.txt"
  dupe_labels="$(cat "$TMP/dupe_labels.txt")"
  [[ -z "$dupe_labels" ]] || verdict_fail "$name: duplicate definition labels ($dupe_labels)"

  while IFS= read -r rest; do
    [[ -z "$rest" ]] && continue
    url="$(printf '%s' "$rest" |
           sed -E 's/^[[:space:]]*:[[:space:]]*//; s/[[:space:]]+\([^)]*\)[[:space:]]*$//;
                   s/[[:space:]]+"[^"]*"[[:space:]]*$//; s/^[[:space:]]*<//; s/>[[:space:]]*$//')"
    grep -qxF "$url" "$TMP/before_urls.txt" \
      || verdict_fail "$name: definition URL '$url' is not a byte-exact before fixture URL"
  done < <(echo "$defs" | sed -E 's/^\[[^]]+\][[:space:]]*:[[:space:]]*//')

  dupe_urls="$(echo "$defs" | sed -E 's/^\[[^]]+\][[:space:]]*:[[:space:]]*//' |
              sed -E 's/[[:space:]]+\([^)]*\)[[:space:]]*$//; s/[[:space:]]+"[^"]*"[[:space:]]*$//; s/^[[:space:]]*<//; s/>[[:space:]]*$//' |
              sort | uniq -d | grep -vE '^\s*$' || true)"
  [[ -z "$dupe_urls" ]] || verdict_fail "$name: one URL under multiple labels ($dupe_urls)"

  arm_failed=0
  for k in "${!FAILED[@]}"; do
    [[ "$k" == "$name:"* ]] && arm_failed=1
  done
  reason="$(expected_reason "$name" || true)"
  if [[ "$arm_failed" -eq 1 ]]; then
    if [[ -n "$reason" ]]; then
      xfail "$name" "$reason"
      for k in "${!FAILED[@]}"; do
        [[ "$k" == "$name:"* ]] && unset 'FAILED[$k]'
      done
    fi
  elif [[ -n "$reason" ]]; then
    fail "$name: listed in expected-fail.txt but the contract holds; remove the entry"
  else
    pass "$name (files complete, 0 inline left, kinds kept, URLs kept, no dup defs, decoys intact)"
  fi
done

[[ "$checked" -gt 0 ]] || fail "no after_* folders found — run generate/generate (or author after_manual/)"
echo "$checked after_* folder(s) validated"

if [[ "${#FAILED[@]}" -gt 0 ]]; then
  echo
  printf '%s\n' "${!FAILED[@]}" | sort | sed 's/^/FAIL  /' >&2
  echo "FAILURES: ${#FAILED[@]}"
  exit 1
fi
echo
echo "ALL TESTS PASSED"
