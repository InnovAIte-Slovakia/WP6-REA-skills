#!/bin/bash
# md-refactor metrics collection script
# Usage: ./refactor-links-metrics.sh <file.md>
#
# Base metrics (LOC, characters, line lengths) are computed locally. Characters and line
# lengths count UTF-8 BYTES, not characters (see references/metrics.md); awk is pinned to
# LC_ALL=C so every awk implementation (mawk/gawk/BWK/busybox) reports the same numbers.
# Link counting is delegated to this skill's own tree-sitter analyzer
# scripts/markdown-links/markdown-inline-links (single source of truth — covers every link
# flavor, excludes fenced/indented code blocks, resolves reference-style links).
#
# Link metrics follow references/metrics.md sections 5-7:
#   Total     = number of link occurrences
#   Unique    = number of distinct URLs
#   Duplicate = number of distinct URLs occurring more than once (freq > 1)

set -u

FILE="${1:-}"

if [ -z "$FILE" ]; then
    echo "Usage: $0 <file.md>"
    exit 1
fi

if [ ! -e "$FILE" ]; then
    echo "Error: no such file: $FILE" >&2
    exit 1
fi

if [ ! -f "$FILE" ]; then
    echo "Error: not a regular file: $FILE" >&2
    exit 1
fi

if [ ! -r "$FILE" ]; then
    echo "Error: cannot read file: $FILE" >&2
    exit 1
fi

echo "=== Metrics for $FILE ==="
echo ""

# LOC
LOC=$(wc -l < "$FILE")
echo "LOC: $LOC"

# Characters
CHARS=$(wc -c < "$FILE")
echo "Characters: $CHARS"

# Average line length
if [ "$LOC" -gt 0 ]; then
    AVG=$(awk -v chars="$CHARS" -v loc="$LOC" 'BEGIN { printf "%.1f", chars / loc }')
else
    AVG="0"
fi
echo "Avg Line Length: $AVG"

# Max line length (byte-based; LC_ALL=C makes every awk implementation agree)
MAX=$(LC_ALL=C awk '{print length}' "$FILE" | sort -n | tail -1)
echo "Max Line Length: ${MAX:-0}"

# Link metrics below are optional: base metrics above are already printed, so a missing
# analyzer or jq still gives LOC/character/line-length numbers. The exit code stays
# non-zero, so callers never mistake partial output for a successful full run.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LINK_TOOL="$SCRIPT_DIR/markdown-links/markdown-inline-links"

if [ ! -x "$LINK_TOOL" ]; then
    echo "Error: link analyzer not found or not executable: $LINK_TOOL" >&2
    echo "       Build the markdown grammar toolkit once (SKILL.md -> Tool Setup):" >&2
    echo "       cd skills/rea-markdown-refactor/scripts/tree-sitter-markdown-tools && npm install && bash build.sh" >&2
    exit 1
fi

if ! command -v jq >/dev/null 2>&1; then
    echo "Error: jq is required to fold analyzer output but is not installed." >&2
    exit 1
fi

if ! JSONL=$("$LINK_TOOL" "$FILE"); then
    echo "Error: link analyzer failed on $FILE (its message is above)." >&2
    exit 1
fi

if ! COUNTS=$(printf '%s\n' "$JSONL" | jq -s '
        . as $links
        | [$links[].url] as $urls
        | { total: ($links | length),
            unique: ($urls | unique | length),
            duplicates: ($urls | group_by(.) | map(select(length > 1)) | length) }'); then
    echo "Error: could not fold analyzer output with jq." >&2
    exit 1
fi

TOTAL=$(jq -r '.total' <<<"$COUNTS")
UNIQUE=$(jq -r '.unique' <<<"$COUNTS")
DUPLICATES=$(jq -r '.duplicates' <<<"$COUNTS")

echo "Total Links: $TOTAL"
echo "Unique Links: $UNIQUE"
echo "Duplicate Links: $DUPLICATES"

echo ""
echo "=== After refactoring, run again and compare ==="
