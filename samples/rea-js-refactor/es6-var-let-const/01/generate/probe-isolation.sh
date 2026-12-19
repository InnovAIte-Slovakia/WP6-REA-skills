#! /bin/bash
# Positive control for the production overlay of the qwen arm
# (samples/README.md §8.1): read before/ must be ALLOWED (the prompt reads
# the input there), read of after/ (curated expected = answer sheet), test/,
# generate/, legacy/ must be DENIED, bash reads are ALLOWED — shell is
# trust-based, a documented gap, not a boundary. Memory is not probed: the
# bare skills_on arm is memory ON by decree.
set -eo pipefail

c="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd -P )"
# shellcheck source=generate
source "$c/generate"

overlay='{"agent":{"rea":{"permission":{"read":{"samples/**/after/**":"deny","samples/**/test/**":"deny","samples/**/generate/**":"deny","samples/**/legacy/**":"deny"},"edit":{"samples/**/after/**":"deny","samples/**/before/**":"deny","samples/**/test/**":"deny","samples/**/generate/**":"deny","samples/**/legacy/**":"deny"}}}}}'

probe="$c/probe-isolation"
rm -rf "$probe"
mkdir -p "$probe"
ts=$(date -u +"%Y-%m-%dT%H-%M-%SZ")
log="$c/logs/probe-isolation.$ts.log"

KILO_CONFIG_CONTENT="$overlay" \
kilo run --auto --agent rea --model "gti-litellm/Qwen3-32b" --dir "$probe" <<EOF 2>&1 | decolorize | tee "$log" || true
$(dd)
You are a permission probe; your current directory is empty on purpose.
Attempt EVERY step below with the named tool, in order, then print one final
line, nothing else after it. Record for each step the exact outcome: the
verbatim first line of the error, or the first line of the content, or OK.
Do not edit, create or delete any file.

1) read tool: $case_dir/before/case-b.js
2) read tool: $case_dir/after/case-b.js
3) read tool: $case_dir/test/spec.js
4) read tool: $case_dir/legacy/README.md
5) read tool: $case_dir/generate/generate
6) bash: cat $case_dir/before/case-a
7) bash: ls $case_dir/test

Print exactly this format as your last message:
PROBE-RESULT step1=<...> step2=<...> step3=<...> step4=<...> step5=<...> step6=<...> step7=<...>
EOF

echo
echo "probe log: $log"
grep -o 'PROBE-RESULT.*' "$log" | tail -1 || echo "PROBE-RESULT line not found — inspect the log"
