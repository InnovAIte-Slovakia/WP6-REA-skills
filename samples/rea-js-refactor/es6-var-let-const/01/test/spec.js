// es6-var-let-const (case 01) — two-layer test for the var->let/const sample
// (profile A/B hybrid: tool arms + LLM agent arms, samples/README.md).
//
// The sample is a MATRIX across mixed variables: producer (tool vs agent),
// model (Qwen3-32b / qwen3.8-flash-next / google/claude-sonnet-5-5), skills
// (on/off). Cells are discovered by glob — §10: every existing after_* MUST be
// checked. The curated `after/` folder (NO suffix) is the structural oracle.
//
// Layer 1 — structural checks: every arm file must be AST-TREE identical to
// the curated after/ file of the same name (acorn, comment-free,
// position/raw dropped, same canonicalisation as changes/js/no-strict/02).
// Declaration kind is part of the tree: a no-op (still `var`) fails, and so
// does a `let` where the oracle has `const`.
//
// Layer 2 — behavioral checks: does the arm's file still RUN like before/
// (stdout identical). case-b.js reads `x`/`globalVar` before their
// declarations — only `var` hoisting allows that; `let`/`const` at the same
// position sits in its temporal dead zone (TDZ) and throws ReferenceError:
// Cannot access ... before initialization.
//
// EVALUATION SEMANTICS — every broken contract HARD-FAILS. This suite is an
// as-is evaluation of the tools and agents; the suite going red on every run
// is the intended result, not a defect. Known breakage is not registered
// anywhere — it IS the failing test, with the mechanism in the failure
// message and the analysis in test/report/.
//
// Run: cd samples && npx mocha rea-js-refactor/es6-var-let-const/01/test/spec.js

const assert = require("assert");
const acorn = require("acorn");
const { globSync } = require("glob");
const path = require("path");
const fs = require("fs");
const { execSync } = require("child_process");

const CASE_DIR = path.resolve(__dirname, "..");
const BEFORE = path.join(CASE_DIR, "before");
const AFTER = path.join(CASE_DIR, "after"); // curated expected result, no suffix
const HOISTING = "case-b.js";

const beforeFiles = listFiles(BEFORE);
const afterDirs = globSync("after_*/", { cwd: CASE_DIR }).sort();
const armVerdicts = new Map();

assert.ok(beforeFiles.length > 0, "before/ is empty");
assert.ok(afterDirs.length > 0, "no after_* arm found — run generate/generate");

describe("es6-var-let-const", function () {
  describe("structural checks", function () {
    afterDirs.forEach(function (rel) {
      const variant = rel.replace(/\/$/, "");
      const afterDir = path.join(CASE_DIR, variant);

      describe(`after_*/${variant}`, function () {
        for (const file of beforeFiles) {
          it(`${file}: AST matches curated after/${file}`, function () {
            const armPath = path.join(afterDir, file);
            assert.ok(fs.existsSync(armPath), `${variant}: ${file} is missing`);
            const got = fs.readFileSync(armPath, "utf8");
            const expected = fs.readFileSync(path.join(AFTER, file), "utf8");
            if (!astEqual(got, expected)) {
              const at = firstDiffIndex(got, expected);
              assert.fail(
                `${variant}: ${file} AST differs from curated after/${file} ` +
                  `(first differing top-level statement #${at})\n` +
                  `  got:      ${structuralFacts(file, got)}\n` +
                  `  expected: ${structuralFacts(file, expected)}`
              );
            }
          });
        }
      });
    });
  });

  describe("behavioral checks", function () {
    afterDirs.forEach(function (rel) {
      const variant = rel.replace(/\/$/, "");
      const afterDir = path.join(CASE_DIR, variant);
      const state = { broken: false };
      armVerdicts.set(variant, state);

      describe(`after_*/${variant}`, function () {
        for (const file of beforeFiles) {
          if (file === HOISTING) continue;
          it(`running modified file should produce same output for ${file}`, function () {
            const afterFilePath = path.join(afterDir, file);
            assert.ok(fs.existsSync(afterFilePath), `${variant}: ${file} is missing`);
            const beforeOut = runJs(path.join(BEFORE, file));
            const afterOut = runJs(afterFilePath);
            assert.strictEqual(
              afterOut,
              beforeOut,
              `${variant}: ${file} output differs\nbefore: ${JSON.stringify(beforeOut)}\nafter:  ${JSON.stringify(afterOut)}`
            );
          });
        }

        it(`running modified file should produce same output for ${HOISTING}`, function () {
          const afterFilePath = path.join(afterDir, HOISTING);
          assert.ok(fs.existsSync(afterFilePath), `${variant}: ${HOISTING} is missing`);
          const beforeOut = runJs(path.join(BEFORE, HOISTING));
          let afterOut;
          try {
            afterOut = runJs(afterFilePath);
          } catch (err) {
            state.broken = true;
            const detail = String(err.stderr || err.message || err).trim().split("\n")[0];
            throw new Error(
              `${variant}: ${HOISTING} crashed: ${detail}\n` +
                `  mechanism: the arm converted var->let/const without moving the reads above the ` +
                `declarations (TDZ)`
            );
          }
          if (afterOut !== beforeOut) {
            state.broken = true;
            assert.strictEqual(
              afterOut,
              beforeOut,
              `${variant}: ${HOISTING} output differs\nbefore: ${JSON.stringify(beforeOut)}\nafter:  ${JSON.stringify(afterOut)}`
            );
          }
        });
      });
    });

    after(function () {
      const broken = [...armVerdicts].filter(([, s]) => s.broken).map(([name]) => name);
      const total = armVerdicts.size;
      console.log(
        `\n  VERDICT: ${total} arms in matrix — ${total - broken.length} preserve hoisting behavior, ` +
          `${broken.length} break it and HARD-FAIL the suite (as-is evaluation, no fix expected): ` +
          `${broken.join(", ") || "none"}\n`
      );
    });
  });
});

function runJs(filePath) {
  return execSync(`node "${filePath}"`, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

function listFiles(dir) {
  return globSync("**/*", { cwd: dir, nodir: true }).sort();
}

function parse(text) {
  return acorn.parse(text, { ecmaVersion: "latest", sourceType: "module", allowHashBang: true });
}

function canonical(node) {
  if (Array.isArray(node)) return node.map(canonical);
  if (node instanceof RegExp) return String(node);
  if (node && typeof node === "object") {
    const out = {};
    for (const key of Object.keys(node).sort()) {
      if (key === "start" || key === "end" || key === "loc" || key === "range" || key === "raw") continue;
      out[key] = canonical(node[key]);
    }
    return out;
  }
  return node;
}

function treeKey(text) {
  return JSON.stringify(canonical(parse(text)));
}

function astEqual(a, b) {
  return treeKey(a) === treeKey(b);
}

function walk(node, fn) {
  if (!node || typeof node !== "object") return;
  if (Array.isArray(node)) {
    for (const item of node) walk(item, fn);
    return;
  }
  if (typeof node.type === "string") fn(node);
  for (const key of Object.keys(node)) {
    if (key === "start" || key === "end" || key === "loc" || key === "range") continue;
    walk(node[key], fn);
  }
}

function declarationKind(text, name) {
  let kind = null;
  walk(parse(text), (node) => {
    if (
      node.type === "VariableDeclaration" &&
      node.declarations.some((decl) => decl.id && decl.id.name === name)
    ) {
      kind = node.kind;
    }
  });
  return kind;
}

function firstDiffIndex(a, b) {
  const A = parse(a).body;
  const B = parse(b).body;
  let i = 0;
  while (i < A.length && i < B.length && JSON.stringify(canonical(A[i])) === JSON.stringify(canonical(B[i]))) i++;
  return i;
}

function structuralFacts(file, text) {
  try {
    const kw = declarationKind(text, "globalVar");
    if (file === HOISTING) return `globalVar='${kw}', x-decl='${declarationKind(text, "x")}'`;
    return `globalVar='${kw}'`;
  } catch (err) {
    return `unparsable: ${err.message}`;
  }
}
