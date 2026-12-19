#!/usr/bin/env node
/*
## Runs the `rea-markdown-refactor` code-blocks fixture set through the custom
## `markdowntext` grammar and compares each fixture's code-block counts against
## the reference manifest.
##
## The manifest (../before/manifest.jsonl) holds the EXPECTED counts computed
## from the built-in tree-sitter `markdown` grammar by gen-code-blocks-cases.mjs
## — the correct baseline. This runner parses each fixture with the custom
## `markdowntext` grammar (our ast-grep language backed by
## libtree-sitter-markdown.so) and reports how many fixtures agree.
##
## On a future fork regression (e.g. a fence misparse, a shorter closing fence
## wrongly closing a block, or a runaway emphasis swallowing a block) some
## fixtures would diverge — the runner reports them explicitly instead of
## silently changing behaviour.
##
## Usage:
##     node run-code-blocks-cases.mjs            # summary + per-case status
##     node run-code-blocks-cases.mjs --json     # machine-readable results
##     node run-code-blocks-cases.mjs --help     # this help
##
## Inputs:
##   ../before/*.md  + ../before/manifest.jsonl
##
## Depends on:
##     - ast-grep on PATH
##     - the custom `markdowntext` grammar registered via
##       skills/rea-markdown-refactor/scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml
##     - libtree-sitter-markdown.so built from the installed grammar
*/
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const CASE_DIR = path.resolve(SCRIPT_DIR, '..');
const BEFORE_DIR = path.join(CASE_DIR, 'before');

// Resolve to the rea-markdown-refactor sgconfig.yml (registers `markdowntext`).
const CONFIG = path.resolve(
  SCRIPT_DIR,
  '../../../../../skills/rea-markdown-refactor/scripts/tree-sitter-markdown-tools/sgconfig.markdowntext.yml'
);

const HELP = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0];
if (process.argv.includes('--help')) {
  process.stdout.write(HELP);
  process.exit(0);
}
const AS_JSON = process.argv.includes('--json');

function readManifest() {
  return readFileSync(path.join(BEFORE_DIR, 'manifest.jsonl'), 'utf8')
    .split('\n')
    .filter(l => l.trim())
    .map(l => JSON.parse(l));
}

// Count matches of `kind` in `file` with the fork grammar.
// ast-grep exits 1 (with an empty `[]` match set) when there are genuinely no
// matches — that is a legitimate count of 0. Any other failure (bad config,
// invalid kind, missing binary) is a REAL error and must surface.
function countKind(file, kind) {
  try {
    const out = execFileSync('ast-grep', [
      'run', '--config', CONFIG, '--lang', 'markdowntext', '--kind', kind, '--json', file,
    ], { encoding: 'utf8' });
    return JSON.parse(out).length;
  } catch (e) {
    if (e.status === 1) return 0; // no matches — valid zero
    throw e;                       // anything else is a broken grammar/tool
  }
}

function runCase(entry) {
  const file = path.join(BEFORE_DIR, entry.file);
  const actual = {};
  const expected = entry.counts;
  const diffs = [];

  for (const kind of Object.keys(expected)) {
    actual[kind] = countKind(file, kind);
    if (actual[kind] !== expected[kind]) {
      diffs.push(`${kind}: expected ${expected[kind]}, got ${actual[kind]}`);
    }
  }

  return {
    id: entry.id,
    name: entry.name,
    file: entry.file,
    pass: diffs.length === 0,
    diffs,
    expected,
    actual,
  };
}

const manifest = readManifest();
const results = manifest.map(runCase);
const failures = results.filter(r => !r.pass);

if (AS_JSON) {
  process.stdout.write(JSON.stringify(results, null, 2) + '\n');
} else {
  for (const r of results) {
    const mark = r.pass ? 'PASS' : 'FAIL';
    const detail = r.pass ? '' : `  [${r.diffs.join('; ')}]`;
    process.stdout.write(`${mark}  ${r.id} ${r.name.padEnd(34)}${detail}\n`);
  }
  process.stdout.write(
    `\n${results.length - failures.length}/${results.length} pass, ${failures.length} fail (markdowntext)\n`
  );
}

process.exit(failures.length === 0 ? 0 : 1);
