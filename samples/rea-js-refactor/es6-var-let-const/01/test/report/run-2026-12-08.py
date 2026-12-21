#!/usr/bin/env python3
# Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash
"""Generate the test-result matrix for run-2026-12-08.

One basename per report run: run-2026-12-08.md / .svg / .py.
Writes run-2026-12-08.svg and refreshes the block between the
`matrix:begin` / `matrix:end` markers inside run-2026-12-08.md.
The block holds an image reference to the .svg, never the inline <svg> source:
GitHub's markdown sanitizer strips inline <svg> (it keeps the <text> content as
loose lines), so only the referenced file renders there and in other renderers.

Source of the dots: /tmp/es6-run.json (mocha --reporter json), rows reordered:
bad tools first, then the green tool, then agent arms sorted by model.
"""

import html
import pathlib

# ------------------------------------------------------------------ DATA
TITLE = "es6-var-let-const/01 — test results, run 2026-12-08T22-31-42Z (snapshot)"

# Rows: bad tools first, then the green tool, then models sorted by model token.
# G = pass, R = fail, Y = sampled cell whose repeat runs disagree (unstable).
# Columns: S1 case-a, S2 case-a.js, S3 case-b.js, then B1..B3.
ROWS = [
    ("after_5to6_codemod", "RRRGGR"),
    ("after_openrewrite", "RRRGGR"),
    ("after_lebab", "GGGGGG"),
    ("after_agent_code_model_glm_5_3_skills_off", "GGRGGG"),
    ("after_agent_code_model_qwen3_8_flash_next_skills_off", "GGRGGG"),
    ("after_agent_code_model_qwen3_8_flash_next_skills_on", "GGGGGG"),
    ("after_agent_code_model_sonnet_5_5_skills_off", "GGRGGG"),
    ("after_agent_code_model_sonnet_5_5_skills_off_no_reorder", "GGYGGG"),
    ("after_agent_code_model_sonnet_5_5_skills_off_no_reorder_v2", "GGGGGG"),
]

# Repeat runs of one arm, same prompt/model, n=5 (generate/evidence/).
# Value: (green/total, note). Only arms that were repeated are listed.
REPEATS = {
    "after_agent_code_model_sonnet_5_5_skills_off_no_reorder": ("4/5", "unstable"),
    "after_agent_code_model_sonnet_5_5_skills_off_no_reorder_v2": ("5/5", "stable in n=5"),
}

NOTE = [
    "sampled: model arms are non-deterministic — this matrix is the last run shown,",
    "models may change between runs. The mechanism is the point, not the snapshot.",
    "yellow S3 = repeat runs disagree: one of 5 kept `var globalBeforeUse` (S3 red,",
    "behavior green); the other four matched the curated tree.",
    "repeats column = runs matching the contract out of 5 (same prompt/model); 5/5 = stable in n=5.",
]

GROUPS = [
    ("structural", ["S1", "S2", "S3"]),
    ("behavioral", ["B1", "B2", "B3"]),
]

LEGEND = [
    "S1  case-a :: exact acorn AST = curated after/case-a",
    "S2  case-a.js :: exact acorn AST = curated after/case-a.js",
    "S3  case-b.js :: exact acorn AST = curated after/case-b.js",
    "B1  case-a :: stdout = before/case-a stdout",
    "B2  case-a.js :: stdout = before/case-a.js stdout",
    "B3  case-b.js :: stdout = before/case-b.js stdout",
]

FAIL_BLOCK = [
    "S1/S2 :: case-a, case-a.js :: after_5to6_codemod, after_openrewrite :: no-op /",
    "     let where curated has const; 5to6 skips the extensionless case-a.",
    "S3 :: case-b.js :: after_5to6_codemod, after_openrewrite :: in-place let;",
    "     glm, qwen-off, sonnet-off :: restructured or kept var.",
    "B3 :: case-b.js :: after_5to6_codemod, after_openrewrite :: TDZ ReferenceError",
    "     (both execute the same 5to6-codemod/transforms/let.js recipe).",
]

TOTALS = "totals: 43 pass · 11 fail — 54 tests (mocha: 43 passing, 11 failing, exit 11)"

DOT = {"G": "#22c55e", "R": "#ef4444", "Y": "#eab308"}
X0, CELL, R = 540, 40, 8
REP_X = X0 + 6 * CELL + 16
ROW0, STEP = 104, 26
# ------------------------------------------------------------------ build

HERE = pathlib.Path(__file__).resolve().parent
BASENAME = "run-2026-12-08"
NCOLS = sum(len(ids) for _, ids in GROUPS)
W = REP_X + 80
P = []


def t(x, y, s, size=13, fill="#374151", weight=None, anchor=None):
    w = f' font-weight="{weight}"' if weight else ""
    a = f' text-anchor="{anchor}"' if anchor else ""
    P.append(f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}"{w}{a}>{html.escape(s)}</text>')


rows_bottom = ROW0 + len(ROWS) * STEP
cy_colors = rows_bottom + 26
legend_hdr = cy_colors + 30
legend_ids = legend_hdr + 22
note_y = legend_ids + (len(LEGEND) - 1) * 17 + 26
fail_hdr = note_y + (len(NOTE) - 1) * 15 + 30
fail_lines = fail_hdr + 22
totals_y = fail_lines + (len(FAIL_BLOCK) - 1) * 17 + 30
H = totals_y + 22

col_x = []
x = X0
group_spans = []
for gname, ids in GROUPS:
    group_spans.append((gname, x, x + len(ids) * CELL, (x + x + len(ids) * CELL) // 2))
    for _ in ids:
        col_x.append(x + CELL // 2)
        x += CELL

P.append(
    f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" '
    f'viewBox="0 0 {W} {H}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13">'
)
P.append(f'<rect width="{W}" height="{H}" fill="#ffffff"/>')
t(16, 26, TITLE, 14, "#111827", "bold")
for gname, gx0, gx1, gcx in group_spans:
    t(gcx, 54, gname, 9, "#6b7280", anchor="middle")
for gname, gx0, gx1, gcx in group_spans[1:]:
    P.append(f'<line x1="{gx0}" y1="44" x2="{gx0}" y2="{rows_bottom - 14}" stroke="#e5e7eb"/>')
t(REP_X + 26, 54, "repeats n=5", 10, "#6b7280", anchor="middle")
P.append(f'<line x1="{REP_X}" y1="44" x2="{REP_X}" y2="{rows_bottom - 14}" stroke="#d1d5db" stroke-dasharray="3 3"/>')
for gi, (gname, ids) in enumerate(GROUPS):
    for ii, tid in enumerate(ids):
        t(col_x[sum(len(i) for _, i in GROUPS[:gi]) + ii], 80, tid, 13, "#374151", "bold", anchor="middle")
P.append(f'<line x1="16" y1="90" x2="{W - 16}" y2="90" stroke="#e5e7eb"/>')

for ri, (name, dots) in enumerate(ROWS):
    assert len(dots) == NCOLS, f"{name}: {len(dots)} dots, expected {NCOLS}"
    y = ROW0 + ri * STEP
    if ri % 2 == 1:
        P.append(f'<rect x="16" y="{y - 13}" width="{W - 32}" height="{STEP}" fill="#f9fafb"/>')
    t(16, y + 4, name, 13, "#111827")
    for ci, d in enumerate(dots):
        P.append(f'<circle cx="{col_x[ci]}" cy="{y}" r="{R}" fill="{DOT[d]}" stroke="#00000022"/>')
    if name in REPEATS:
        ratio, verdict = REPEATS[name]
        color = "#b45309" if verdict != "stable in n=5" else "#15803d"
        t(REP_X + 6, y + 4, f"{ratio}", 12, color)

lx = 16
for col, lab in [("#22c55e", "pass"), ("#ef4444", "fail"), ("#eab308", "sampled / repeats disagree")]:
    P.append(f'<circle cx="{lx + 7}" cy="{cy_colors}" r="7" fill="{col}" stroke="#00000022"/>')
    t(lx + 20, cy_colors + 4, lab, 12, "#374151")
    lx += 30 + 7.2 * len(lab) + 22

t(16, legend_hdr, "test ids — column: file :: assertion", 13, "#111827", "bold")
for i, line in enumerate(LEGEND):
    t(16, legend_ids + i * 17, line, 12, "#374151")

for i, line in enumerate(NOTE):
    t(16, note_y + i * 15, line, 11, "#6b7280")

t(16, fail_hdr, "failed — test :: file :: arms :: why", 13, "#b91c1c", "bold")
for i, line in enumerate(FAIL_BLOCK):
    t(16, fail_lines + i * 17, line, 12, "#7f1d1d")

t(16, totals_y, TOTALS, 12, "#374151")
P.append("</svg>")
svg = "\n".join(P)

# ------------------------------------------------------------------ output
(HERE / f"{BASENAME}.svg").write_text(svg + "\n")

md_path = HERE / f"{BASENAME}.md"
md = md_path.read_text()
begin = "<!-- matrix:begin"
end = "<!-- matrix:end -->"
i0, i1 = md.index(begin), md.index(end)
block = f"{begin} — generated by {BASENAME}.py, edit the script, not this block -->\n\n![{TITLE}]({BASENAME}.svg)\n\n{end}"
md_path.write_text(md[:i0] + block + md[i1 + len(end):])

print(f"wrote {BASENAME}.svg and refreshed the matrix block in {BASENAME}.md ({W}x{H})")
