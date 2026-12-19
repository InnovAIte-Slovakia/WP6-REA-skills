"use strict";

// Semantic gate config for the no-strict recipe.
//
// Loaded ad hoc with `--no-config-lookup`, so the target project's own
// ESLint config is never consulted:
//
//     GATE_CANDIDATES="$(cat candidates.txt)" \
//     GATE_EXTENSIONLESS_MODE=cjs \
//     npx --yes -p eslint@9.17.0 eslint \
//         --no-config-lookup --config gate.eslint.config.cjs \
//         --format json -- file1.js script-no-ext pkg/file2.js
//
// Inputs (environment, the only clean channel into a config module):
//
//   GATE_CANDIDATES        newline-separated candidates to lint. Exact paths
//                          are used because extension-less and shebang files
//                          are not matched by ESLint's default globs.
//   GATE_EXTENSIONLESS_MODE
//                          "cjs" (default) or "esm" — how to parse AMBIGUOUS
//                          files on this pass: extension-less files and .js
//                          files whose nearest package.json declares no
//                          "type". Node resolves those by trying CommonJS
//                          first and retrying as an ES module, so the driver
//                          runs this config once per mode.
//
// Everything else is declared evidence: .mjs is a module, .cjs is a script,
// and a package.json "type" decides .js. ESLint does NOT read package.json
// itself — its flat-config default would parse every .js as a module.

const fs = require("fs");
const path = require("path");

// The six dangers whose behaviour changes the moment strict mode is gone.
const GATE_RULES = {
  "no-undef": "error",
  "no-eval": "error",
  "no-new-func": "error",
  "no-implied-eval": "error",
  "no-invalid-this": "error",
  "prefer-rest-params": "error"
};

// Host and CommonJS globals, so no-undef reports only genuine risks.
const GATE_GLOBALS = {
  console: "readonly",
  process: "readonly",
  globalThis: "readonly",
  module: "writable",
  exports: "writable",
  require: "readonly",
  __dirname: "readonly",
  __filename: "readonly"
};

const SOURCE_TYPE = {
  MODULE: "module",
  SCRIPT: "script"
};

const EXTENSIONLESS_MODE = {
  CJS: "cjs",
  ESM: "esm"
};

function readCandidates() {
  const raw = process.env.GATE_CANDIDATES || "";
  const files = raw
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((file) => (path.isAbsolute(file) ? path.relative(process.cwd(), file) : file));

  // Fail fast: a missing list must never read as a clean gate.
  if (files.length === 0) {
    throw new Error(
      "GATE_CANDIDATES is not set — pass the JS files containing a " +
        "use strict directive (newline-separated) so the gate lints exactly " +
        "those files"
    );
  }

  return files;
}

// Nearest package.json "type", or null when no package declares one.
// Stops at the gate's working root, like the recipe's structural scan.
function nearestDeclaredType(dir) {
  let current = dir;
  for (;;) {
    const packagePath = path.join(current, "package.json");
    if (fs.existsSync(packagePath)) {
      try {
        const type = JSON.parse(fs.readFileSync(packagePath, "utf8")).type;
        return type === "module" || type === "commonjs" ? type : null;
      } catch (error) {
        return null;
      }
    }
    if (current === ".") return null;
    const parent = path.dirname(current);
    if (parent === current) return null;
    current = parent;
  }
}

// Declared container evidence. Returns null for an ambiguous file — one whose
// module type Node can only decide by parsing it.
function declaredSourceType(file) {
  if (file.endsWith(".mjs")) return SOURCE_TYPE.MODULE;
  if (file.endsWith(".cjs")) return SOURCE_TYPE.SCRIPT;

  const declared = nearestDeclaredType(path.dirname(file));
  if (declared === "module") return SOURCE_TYPE.MODULE;
  if (declared === "commonjs") return SOURCE_TYPE.SCRIPT;

  return null;
}

function extensionLessMode() {
  const mode = process.env.GATE_EXTENSIONLESS_MODE || EXTENSIONLESS_MODE.CJS;
  if (mode !== EXTENSIONLESS_MODE.CJS && mode !== EXTENSIONLESS_MODE.ESM) {
    throw new Error(
      `GATE_EXTENSIONLESS_MODE must be "cjs" or "esm" (got "${mode}")`
    );
  }
  return mode;
}

function block(sourceType, files) {
  return {
    files,
    languageOptions: {
      ecmaVersion: "latest",
      sourceType,
      globals: GATE_GLOBALS
    },
    rules: GATE_RULES
  };
}

// buildBlocks(extensionLessMode) — the single parameter of this config: how
// to parse the files whose container is not declared. "cjs" is pass 1 (Node
// tries CommonJS first); "esm" is the retry pass for candidates that failed
// to parse as CommonJS.
function buildBlocks(extensionLessMode) {
  const ambiguousSourceType =
    extensionLessMode === EXTENSIONLESS_MODE.ESM
      ? SOURCE_TYPE.MODULE
      : SOURCE_TYPE.SCRIPT;

  const filesBySourceType = {
    [SOURCE_TYPE.MODULE]: [],
    [SOURCE_TYPE.SCRIPT]: []
  };

  for (const file of readCandidates()) {
    const sourceType = declaredSourceType(file) ?? ambiguousSourceType;
    filesBySourceType[sourceType].push(file);
  }

  return [
    block(SOURCE_TYPE.MODULE, filesBySourceType[SOURCE_TYPE.MODULE]),
    block(SOURCE_TYPE.SCRIPT, filesBySourceType[SOURCE_TYPE.SCRIPT])
  ].filter((entry) => entry.files.length > 0);
}

module.exports = buildBlocks(extensionLessMode());
