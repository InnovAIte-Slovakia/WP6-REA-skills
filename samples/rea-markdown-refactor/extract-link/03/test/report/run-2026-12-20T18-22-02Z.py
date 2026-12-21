#!/usr/bin/env python3
# Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash
"""Generate the test-result matrix for run-2026-12-20T18-22-02Z.

One basename per report run: run-2026-12-20T18-22-02Z.md / .svg / .py.
Writes run-2026-12-20T18-22-02Z.svg and refreshes the block between the
`matrix:begin` / `matrix:end` markers inside run-2026-12-20T18-22-02Z.md.
The block holds an image reference to the .svg, never the inline <svg> source:
GitHub's markdown sanitizer strips inline <svg> (it keeps the <text> content as
loose lines), so only the referenced file renders there and in other renderers.

Source of the dots: /tmp/03final.json (mocha --reporter json on test/spec.js,
6 arms), rows sorted by model token, then agent, then skills. Single structural
group (analyzer + byte diff); the 2 suite-level tests are not arm cells.
"""

import html
import pathlib

# ------------------------------------------------------------------ DATA
TITLE = "extract-link/03 — test results, run 2026-12-20T18-22-02Z (snapshot)"

# Rows: model token (deepseek-v4.1-flash, Gemma4-31b, Mistral), then agent, then skills.
# G = pass, R = fail. Columns: F1, S1..S4 (simple.md), C1..C5 (complex.md).
ROWS = [
    ("after_agent_code_model_deepseek-v4.1-flash_skills_off", "GGGGGGGGGG"),
    ("after_agent_rea_model_deepseek-v4.1-flash_skills_on", "GGGGGGGGGG"),
    ("after_agent_mini_model_Gemma4-31b_skills_off", "GGGGGGGRGR"),
    ("after_agent_rea_model_Gemma4-31b_skills_on", "GGGGGGGGGG"),
    ("after_agent_mini_model_Mistral_skills_off", "GRGRRRGGRG"),
    ("after_agent_rea_model_Mistral_skills_on", "GGRRRGGRGR"),
]

NOTE = [
    "sampled: model arms are non-deterministic — this matrix is the last run shown,",
    "models may change between runs. The mechanism is the point, not the snapshot.",
    "columns: F1 (file set), S1–S4 (simple.md), C1–C5 (complex.md); the two suite-level",
    "tests (arm discovery glob, §9.2 skeleton guard) are not arm cells — they pass 2/2.",
    "purely static suite (markdown-inline-links analyzer + byte diff): one structural",
    "group, no behavioral tests, no group divider; no repeat harness, no yellow cells.",
    "scaffold = copy of canonical skills/ (no build outputs); case analyzer entry is a",
    "dispatcher -> .mjs so it runs under any ancestor package.json; skills_on = agent rea.",
]

GROUPS = [
    ("structural", ["F1", "S1", "S2", "S3", "S4", "C1", "C2", "C3", "C4", "C5"]),
]

LEGEND = [
    "F1  arm folder :: exact before/ file set (§9.1)",
    "S1  simple.md :: URL multiset byte-identical (losslessness proof)",
    "S2  simple.md :: converts every inline link (0 inline_link remain)",
    "S3  simple.md :: definition integrity (labels kept, byte-exact URLs, no dup label)",
    "S4  simple.md :: only the syntax changes (kinds kept, refs grow by converted count)",
    "C1  complex.md :: URL multiset byte-identical (losslessness proof)",
    "C2  complex.md :: converts every inline link (0 inline_link remain)",
    "C3  complex.md :: definition integrity (labels kept, byte-exact URLs, no dup label)",
    "C4  complex.md :: only the syntax changes (kinds kept, refs grow by converted count)",
    "C5  complex.md :: raw pins survive (decoys, images, autolinks, shortcuts, unused def)",
]

FAIL_BLOCK = [
    "C3 :: complex.md :: after_agent_mini_model_Gemma4-31b_skills_off :: duplicate definition",
    "     label(s): logging_setup, team_chat, deploy_checklist, windows_setup, release_notes,",
    "     api_reference, setup_guide, project_overview — each URL defined twice.",
    "C5 :: complex.md :: after_agent_mini_model_Gemma4-31b_skills_off :: pin lost —",
    "     [logging setup](https://traps.example.com/logging) became [logging setup][logging_setup].",
    "C1/C4 :: complex.md :: after_agent_mini_model_Mistral_skills_off :: reference count",
    "     4 != before references 4 + converted inline 9; URL multiset drops ./docs/setup windows.md.",
    "S1/S3/S4 :: simple.md :: after_agent_mini_model_Mistral_skills_off :: no definition lines —",
    "     nothing was extracted; ref count 0 != 0 + 24; URL multiset [] vs before/.",
    "C2/C4 :: complex.md :: after_agent_rea_model_Mistral_skills_on :: 9 inline link(s) left —",
    "     conversion incomplete; reference count 4 != before references 4 + converted inline 9.",
    "S2/S3/S4 :: simple.md :: after_agent_rea_model_Mistral_skills_on :: 24 inline link(s) left",
    "     — conversion incomplete; no definition lines; ref count 0 != 0 + 24.",
]

TOTALS = "totals: 50 pass · 12 fail — 62 tests (mocha: 50 passing, 12 failing, exit 12); suite guards 2/2"

DOT = {"G": "#22c55e", "R": "#ef4444", "Y": "#eab308"}
X0, CELL, R = 470, 40, 8
ROW0, STEP = 104, 26
# ------------------------------------------------------------------ build

HERE = pathlib.Path(__file__).resolve().parent
BASENAME = "run-2026-12-20T18-22-02Z"
NCOLS = sum(len(ids) for _, ids in GROUPS)
W = X0 + NCOLS * CELL + 20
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
P.append("<!-- Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash -->")
P.append(f'<rect width="{W}" height="{H}" fill="#ffffff"/>')
t(16, 26, TITLE, 14, "#111827", "bold")
for gname, gx0, gx1, gcx in group_spans:
    t(gcx, 54, gname, 9, "#6b7280", anchor="middle")
for gname, gx0, gx1, gcx in group_spans[1:]:
    P.append(f'<line x1="{gx0}" y1="44" x2="{gx0}" y2="{rows_bottom - 14}" stroke="#e5e7eb"/>')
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

lx = 16
for col, lab in [("#22c55e", "pass"), ("#ef4444", "fail")]:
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
