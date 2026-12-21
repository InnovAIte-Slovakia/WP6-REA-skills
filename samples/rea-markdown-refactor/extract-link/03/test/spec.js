// extract-link case 03 — independent test for the standalone-scaffold sample
// (profile A, LLM arms; samples/README.md §5, §7, §9, §10, §14).
//
// The case converts inline links [text](url) to reference style [text][ref] over
// both fixtures of before/ (simple.md, complex.md). Every after_agent_* arm is
// DISCOVERED BY GLOB — §10: the suite checks every existing arm, never a
// hardcoded list — and every check is an oracle over the fixture, not a symptom
// test: a file rewritten into one word must not pass (§10).
//
// The inventory is the skill's own production analyzer (§7 — same grammar the
// skill runs, never grep):
//   skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links --json
// Per (arm × file):
//   1. file set identical to before/           (§9.1: no invented/missing files)
//   2. zero inline_link nodes left             (the conversion happened at all)
//   3. non-convertible kinds unchanged (images/autolinks/...) and references
//      grew by exactly the converted inline count — only the syntax changes
//   4. URL multiset byte-identical             (an unresolved reference drops
//      its URL silently, so this is the losslessness proof)
//   5. definition integrity: every before label kept, every definition URL a
//      byte-exact before URL, no duplicate label, no URL under two labels
//   6. raw pins of the complex fixture: code-block/inline-code decoys,
//      images, autolinks, collapsed/shortcut references and the unused
//      definition survive verbatim (kinds cannot see these rewrites)
//
// EVALUATION SEMANTICS — every broken contract HARD-FAILS. This suite is an
// as-is evaluation of the arms; a red run is a finding, not a defect, and
// known breakage is registered NOWHERE (no expected-fail file, no XFAIL list) —
// the failing assertion IS the record (§10).
//
// Run: cd samples && npx mocha rea-markdown-refactor/extract-link/03/test/spec.js
//      (or: cd samples && npm test -- --grep "extract-link/03")
//
// Generated/modified by AI Kilo Code 7.8.40-gratex-029, used model gti-litellm/mimo-2.6-flash

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const { globSync } = require("glob");
const { execFileSync } = require("child_process");

const CASE_DIR = path.resolve(__dirname, "..");
const BEFORE = path.join(CASE_DIR, "before");
const REPO = path.resolve(__dirname, "../../../../..");
const ANALYZER = path.join(
  REPO,
  "skills/rea-markdown-refactor/scripts/markdown-links/markdown-inline-links"
);

// Pins of complex.md — the forms a kind census cannot separate from their
// rewritten twins (an inline image vs a reference image, an autolink turned
// into a reference, a shortcut minted where an inline link used to be).
const COMPLEX_PINS = [
  "[docs](https://traps.example.com/api-docs)",          // fenced-block decoy
  "[logging setup](https://traps.example.com/logging)",  // indented-block decoy
  "[unit docs](https://traps.example.com/unit)",         // inline-code decoy
  "[glossary]: https://docs.example.com/handbook/glossary", // unused definition
  "![Build badge](https://cdn.example.com/img/badge.svg)",  // image stays inline
  "<https://status.example.com/uptime>",                 // uri autolink
  "<mailto:support@example.com>",                       // mailto autolink
  "[deploy checklist][]",                               // collapsed reference
  "[styleguide];",                                      // shortcut occurrence
  "[Team Chat] integrations panel",                     // shortcut occurrence
];

function analyze(file) {
  const raw = execFileSync(ANALYZER, ["--json", file], { encoding: "utf8" });
  const records = JSON.parse(raw);
  const kinds = {};
  for (const r of records) kinds[r.kind] = (kinds[r.kind] || 0) + 1;
  return {
    records,
    urls: records.map((r) => r.url).sort(),
    kinds,
    conv:
      (kinds.full_reference_link || 0) +
      (kinds.collapsed_reference_link || 0) +
      (kinds.shortcut_link || 0),
    inline: kinds.inline_link || 0,
  };
}

// Definition lines ([label]: url ["title"| (title)]), parsed the way the
// production checks do — the analyzer's link inventory does not include them.
function definitions(text) {
  const out = [];
  for (const line of text.split("\n")) {
    const m = /^\[([^\]]+)\]\s*:\s*(.*)$/.exec(line);
    if (!m) continue;
    let url = m[2]
      .replace(/\s+"[^"]*"\s*$/, "")
      .replace(/\s+\([^)]*\)\s*$/, "")
      .replace(/^</, "")
      .replace(/>$/, "");
    out.push({ label: m[1], url });
  }
  return out;
}

function filesUnder(dir) {
  return globSync("**/*", { cwd: dir, dot: false, onlyFiles: true }).sort();
}

const beforeFiles = filesUnder(BEFORE);

// ---- case-level preflight (runs at load time, before mocha collects suites) --
// The oracle must exist while the per-arm/per-file `it()` blocks are being
// registered — a `before()` hook would run too late (collection reads it).
assert.ok(
  fs.existsSync(ANALYZER) && (fs.statSync(ANALYZER).mode & 0o111),
  `production analyzer missing/not executable: ${ANALYZER} (build the toolkit, see its README)`
);
const oracle = {};
for (const rel of beforeFiles) {
  const abs = path.join(BEFORE, rel);
  const inv = analyze(abs);
  const defs = definitions(fs.readFileSync(abs, "utf8"));
  const urlSet = new Set([...inv.urls, ...defs.map((d) => d.url)]);
  oracle[rel] = {
    inv,
    labels: new Set(defs.map((d) => d.label.toLowerCase())),
    urlSet,
  };
}
assert.ok(beforeFiles.length >= 1, "before/ has no fixtures");
for (const rel of beforeFiles) {
  assert.ok(
    oracle[rel].inv.inline > 0,
    `${rel}: fixture has no inline links — nothing to convert`
  );
}

describe("rea-markdown-refactor/extract-link/03", function () {
  it("discovers at least one after_agent_* arm (glob, §10)", function () {
    const arms = globSync("after_agent_*", { cwd: CASE_DIR, onlyDirectories: true });
    assert.ok(arms.length >= 1, "no after_agent_* folders found — run generate/generate");
  });

  it("case root keeps the skeleton only — nothing written outside the arm folders (§9.2)", function () {
    const allowed = new Set(["before", "generate", "test", ".kilo", "README.md", ".DS_Store"]);
    const strays = fs
      .readdirSync(CASE_DIR)
      .filter((e) => !allowed.has(e) && !e.startsWith("after_agent_"));
    assert.deepStrictEqual(
      strays,
      [],
      `stray entries at case root (an arm escaped its folder): ${strays.join(", ")}`
    );
  });

  const arms = globSync("after_agent_*", { cwd: CASE_DIR, onlyDirectories: true }).sort();

  for (const arm of arms) {
    describe(arm, function () {
      const armDir = path.join(CASE_DIR, arm);

      it("keeps the exact before/ file set (§9.1)", function () {
        assert.deepStrictEqual(
          filesUnder(armDir),
          beforeFiles,
          `${arm}: file set differs from before/ (missing or invented files)`
        );
      });

      for (const rel of beforeFiles) {
        const o = oracle[rel];

        it(`${rel}: converts every inline link (0 remain)`, function () {
          const got = analyze(path.join(armDir, rel));
          assert.strictEqual(
            got.inline,
            0,
            `${rel}: ${got.inline} inline link(s) left — conversion incomplete`
          );
        });

        it(`${rel}: only the syntax changes (kinds kept, references grow by the converted count)`, function () {
          const got = analyze(path.join(armDir, rel));
          const strip = (k) => {
            const c = { ...k };
            delete c.inline_link;
            delete c.full_reference_link;
            delete c.collapsed_reference_link;
            delete c.shortcut_link;
            return c;
          };
          assert.deepStrictEqual(
            strip(got.kinds),
            strip(o.inv.kinds),
            `${rel}: non-convertible link kinds changed (images/autolinks/other)`
          );
          assert.strictEqual(
            got.conv,
            o.inv.conv + o.inv.inline,
            `${rel}: reference count ${got.conv} != before references ${o.inv.conv} + converted inline ${o.inv.inline}`
          );
        });

        it(`${rel}: URL multiset byte-identical (losslessness proof)`, function () {
          const got = analyze(path.join(armDir, rel));
          assert.deepStrictEqual(
            got.urls,
            o.inv.urls,
            `${rel}: URL multiset differs from before/ — a reference lost its target or a URL was rewritten`
          );
        });

        it(`${rel}: definition integrity (labels kept, byte-exact URLs, no duplicate label, no URL under two labels)`, function () {
          const text = fs.readFileSync(path.join(armDir, rel), "utf8");
          const defs = definitions(text);
          assert.ok(defs.length > 0, `${rel}: no definition lines — nothing was extracted`);

          const labels = defs.map((d) => d.label.toLowerCase());
          const dup = labels.filter((l, i) => labels.indexOf(l) !== i);
          assert.deepStrictEqual(
            [...new Set(dup)],
            [],
            `${rel}: duplicate definition label(s): ${[...new Set(dup)].join(", ")}`
          );

          for (const lab of o.labels) {
            assert.ok(
              labels.includes(lab),
              `${rel}: pre-existing definition label '[${lab}]' was renamed or dropped`
            );
          }

          const byUrl = new Map();
          for (const d of defs) {
            assert.ok(
              o.urlSet.has(d.url),
              `${rel}: definition URL '${d.url}' is not a byte-exact before URL`
            );
            if (!byUrl.has(d.url)) byUrl.set(d.url, new Set());
            byUrl.get(d.url).add(d.label.toLowerCase());
          }
          for (const [url, labs] of byUrl) {
            assert.ok(
              labs.size === 1,
              `${rel}: one URL under multiple labels: '${url}' -> ${[...labs].join(", ")}`
            );
          }
        });
      }

      it("complex.md: raw pins survive (decoys, images, autolinks, shortcuts, unused definition)", function () {
        const file = path.join(armDir, "complex.md");
        if (!fs.existsSync(file)) this.skip();
        const text = fs.readFileSync(file, "utf8");
        for (const pin of COMPLEX_PINS) {
          assert.ok(
            text.includes(pin),
            `complex.md: pin lost — ${pin}`
          );
        }
      });
    });
  }
});
