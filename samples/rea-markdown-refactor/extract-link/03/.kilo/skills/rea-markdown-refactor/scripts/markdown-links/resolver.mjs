/*
## resolver.mjs — reference-style link resolver for markdown files.
##
## Runs ast-grep custom-language scans over the given .md files using this
## directory's sgconfig.markdowntext.yml (registers the `markdowntext` custom
## language) plus the rules-resolver/*.yml in this directory. Collects
## link_reference_definition nodes, normalizes labels per CommonMark 0.30 §6.2,
## and resolves reference-style links (shortcut/fullref/collapsed, and reference
## images) against them.
##
## VENDORED COPY of rea-code-metrics/scripts/markdown-metrics/tree-sitter-markdown-tools/resolver.mjs
## (upstream version 1.0). The grammar library is reused from the skill's
## existing ../tree-sitter-markdown-tools toolkit; only the config path was
## adapted (sgconfig.markdowntext.yml here points at rules-resolver).
##
## Version: 1.1 (vendored from upstream 1.0)
##
## Inputs:
##   One or more markdown file paths (glob-expanded by the shell, e.g. *.md).
##
## Outputs:
##   A JSON array of per-link result objects, pretty-printed with
##   JSON.stringify(results, null, 2), written to stdout. Each element has fields:
##     file             input file path
##     kind             shortcut | fullref | collapsed | image
##     label            the [...] label text including brackets
##     normalizedLabel  label normalized per CommonMark 0.30 §6.2
##     resolved         boolean — whether a matching definition was found
##     url              destination from the matching definition (may be undefined)
##     title            title from the matching definition (may be undefined)
##     start            { line, column } of the matched node
##     end              { line, column } of the matched node
##     text             raw matched node text
##
## Usage:
##     node resolver.mjs <file.md>...
##
## Examples:
##     node resolver.mjs README.md                # resolve links in one file
##     node resolver.mjs *.md                     # all markdown files in the dir
##     node resolver.mjs a.md b.md | jq 'length'  # count results in a pipeline
##
## Depends on:
##     - ast-grep on PATH
##     - ../tree-sitter-markdown-tools/libtree-sitter-markdown.so (the skill's
##       existing grammar toolkit — see ../tree-sitter-markdown-tools/README.md)
##     - tree-sitter-markdown-text grammar installed via `npm install`
##     - this directory's sgconfig.markdowntext.yml + rules-resolver/
*/
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const RESOLVER_DIR = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_FILE = path.join(RESOLVER_DIR, 'sgconfig.markdowntext.yml');

// Link kinds produced by our rules (ruleId -> kind). Definitions are handled
// separately before links.
const LINK_RULES = {
  shortcut: 'shortcut',
  fullref: 'fullref',
  collapsed: 'collapsed',
  image: 'image',
  'image-collapsed-shortcut': 'image',
};
const DEFINITION_RULES = new Set(['defs', 'defs-titled']);

// Definition child parts (rules 03–05): the tree already splits each
// link_reference_definition into link_label / link_destination / link_title
// nodes, so label/url/title are read straight from those child nodes instead
// of re-parsing the raw definition text.
const DEFINITION_CHILD_RULES = new Set(['def-label', 'def-dest', 'def-title']);

// ---------------------------------------------------------------------------
// Normalization (CommonMark 0.30 §6.2 / commonmark.js normalizeReference):
//   1. strip surrounding brackets
//   2. trim
//   3. collapse space/tab/CR/LF into single space (NOT \s — \s also eats \v\f)
//   4. Unicode case fold approximation: toLowerCase().toUpperCase()
//   Empty result => invalid label.
// ---------------------------------------------------------------------------
export function normalizeLabel(text) {
  let s = String(text);
  if (s.startsWith('[') && s.endsWith(']')) {
    s = s.slice(1, s.length - 1);
  }
  s = s.trim();
  s = s.replace(/[ \t\r\n]+/g, ' ');
  s = s.toLowerCase().toUpperCase();
  return s;
}

// stripDest(t): `<url>` -> `url`
export function stripDest(t) {
  if (t.length >= 2 && t[0] === '<' && t[t.length - 1] === '>') return t.slice(1, -1);
  return t;
}

// stripDefDest(t): `<url>` -> `url`; bare and `(url)` stay as-is. Definition
// destinations (CommonMark 0.30 §6.5) may be angle-bracket enclosed or bare;
// the `(url)` form is also legal, but there the parentheses are PART of the
// value (balanced, unescaped parens), not delimiters — unlike `< >` which
// are real delimiters and get stripped. Hence this separate helper.
function stripDefDest(t) {
  if (t.length >= 2 && t[0] === '<' && t[t.length - 1] === '>') {
    return t.slice(1, -1);
  }
  return t;
}

// stripTitle(t): `"T"`/`'T'`/`(T)` -> `T` (falsy stays empty)
export function stripTitle(t) {
  if (!t) return '';
  if (t.length >= 2 &&
      ((t[0] === '"' && t[t.length - 1] === '"') ||
       (t[0] === "'" && t[t.length - 1] === "'") ||
       (t[0] === '(' && t[t.length - 1] === ')'))) {
    return t.slice(1, -1);
  }
  return t;
}

// Scan from `from` (pointing at a `[`) to its matching `]` with bracket-depth
// counting that skips backslash escapes and backtick code spans — inside a
// code span (or an escaped `\]`) brackets are literal text, not nesting. This
// is what a naive /\[[^\]]*\]/ gets wrong: `` [a `code] with` b] `` would
// otherwise stop at the `]` inside the code span. Returns the balanced
// `[...]` slice (brackets included), or null if no match is found.
function extractBalancedBracket(text, from) {
  let depth = 0;
  let i = from;
  while (i < text.length) {
    const ch = text[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '`') {
      let j = i;
      while (j < text.length && text[j] === '`') j++;
      const ticks = text.slice(i, j);
      const close = text.indexOf(ticks, j);
      if (close === -1) return null;
      i = close + ticks.length;
      continue;
    }
    if (ch === '[') {
      depth++;
    } else if (ch === ']') {
      depth--;
      if (depth < 0) return null;
      if (depth === 0) return text.slice(from, i + 1);
    }
    i++;
  }
  return null;
}

// Extract the first `[...]` from an `image` node text (`![alt][ref]` etc.).
// The alt label may itself contain markup whose text can include `]`:
//   ![a `code] with` b][]   code span with a `]` inside
//   ![**bold [x]**][]       strong with nested brackets
// Returns the label text including brackets, or null if no balanced `[...]`
// follows the `!`.
export function extractImageLabel(text) {
  const s = String(text);
  if (!s.startsWith('!') || s[1] !== '[') return null;
  return extractBalancedBracket(s, 1);
}

// Parse the stdout of a `scan --json=compact` invocation: trim any leading
// noise (e.g. deprecation warnings) up to the first `[` (the matches array),
// then JSON.parse. Throws a descriptive error if no array is present.
export function parseScanStdout(stdout) {
  const start = stdout.indexOf('[');
  if (start === -1) throw new Error(`unexpected scan stdout: ${stdout.slice(0, 200)}`);
  return JSON.parse(stdout.slice(start));
}

// Run one `scan --json=compact` over all files using a grammar config (by
// default OUR sgconfig.markdowntext.yml in this dir, which registers the `markdowntext`
// custom language; .md files are dispatched to it by extension). Returns the
// parsed match array via parseScanStdout. `binary` defaults to `ast-grep`;
// consumers that shell out to `ast-grep` instead pass it explicitly.
export function runSgScan(files, { binary = 'ast-grep', config = CONFIG_FILE } = {}) {
  const args = ['scan', '--config', config, '--json=compact', ...files];
  try {
    const stdout = execFileSync(binary, args, {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
    });
    return parseScanStdout(stdout);
  } catch (e) {
    const stderr = e.stderr ? `\n${String(e.stderr)}` : '';
    const err = new Error(`${binary} scan failed (${[binary, ...args].join(' ')}): ${e.message}${stderr}`);
    err.cause = e;
    throw err;
  }
}

function resolveFile(matches) {
  // (a) Collect definitions, deduping by (file, byteOffset.start) and
  //     preferring the `defs-titled` match for the same start.
  const defsByStart = new Map();
  for (const m of matches) {
    if (!DEFINITION_RULES.has(m.ruleId)) continue;
    const key = m.range.byteOffset.start;
    const existing = defsByStart.get(key);
    if (!existing || (m.ruleId === 'defs-titled' && existing.ruleId !== 'defs-titled')) {
      defsByStart.set(key, m);
    }
  }

  // (a2) Gather the definition child parts (label/destination/title) so each
  //     parent definition can be read straight from its ready child nodes.
  const childParts = matches.filter((m) => DEFINITION_CHILD_RULES.has(m.ruleId));

  // inside(c, p): child c's range is contained within parent p's range
  // (boundary-inclusive on both ends — same grouping as markdown-inline-links).
  const inside = (c, p) =>
    (c.range.start.line > p.range.start.line ||
     (c.range.start.line === p.range.start.line && c.range.start.column >= p.range.start.column)) &&
    (c.range.end.line < p.range.end.line ||
     (c.range.end.line === p.range.end.line && c.range.end.column <= p.range.end.column));

  // (b) Map normalized label -> {url,title}; FIRST definition in document
  //     order wins.
  const labelMap = new Map();
  const parents = [...defsByStart.values()]
    .sort((a, b) => a.range.start.line - b.range.start.line || a.range.start.column - b.range.start.column);
  for (const p of parents) {
    const labelChild = childParts.find((c) => c.ruleId === 'def-label' && inside(c, p));
    const destChild = childParts.find((c) => c.ruleId === 'def-dest' && inside(c, p));
    if (!labelChild || !destChild) continue;
    const norm = normalizeLabel(labelChild.text);
    if (!norm) continue;
    if (labelMap.has(norm)) continue;
    const titleChild = childParts.find((c) => c.ruleId === 'def-title' && inside(c, p));
    labelMap.set(norm, {
      url: stripDefDest(destChild.text),
      title: titleChild ? stripTitle(titleChild.text) : undefined,
    });
  }

  // (c+d) Resolve each link match.
  const results = [];
  for (const m of matches) {
    const kind = LINK_RULES[m.ruleId];
    if (!kind) continue;

    // With kind-selector rules the matched node is already the reference
    // link_label (brackets included). For `image` the selector
    // `image > link_label:nth-child(2)` never matches inline images (their 2nd
    // child is a link_destination); the starts-with-`[` check below is a
    // defensive guard for that invariant.
    //
    // `image-collapsed-shortcut` (rule 10) matches the WHOLE image node
    // (`![alt][]` / `![alt]`), so the label must be re-extracted from the node
    // text instead of being the node itself.
    let label = m.text;
    if (m.ruleId === 'image-collapsed-shortcut') {
      label = extractImageLabel(m.text);
      if (!label) continue;
    } else if (kind === 'image' && !label.startsWith('[')) {
      continue;
    }

    const normalizedLabel = normalizeLabel(label);
    if (!normalizedLabel) continue;

    const def = labelMap.get(normalizedLabel);
    results.push({
      file: m.file,
      kind,
      label,
      normalizedLabel,
      resolved: Boolean(def),
      url: def?.url,
      title: def?.title,
      start: { line: m.range.start.line, column: m.range.start.column },
      end: { line: m.range.end.line, column: m.range.end.column },
      text: m.text,
    });
  }
  // ast-grep returns matches rule-by-rule; sort into document order for
  // deterministic output.
  results.sort((a, b) => a.start.line - b.start.line || a.start.column - b.start.column);
  return results;
}

export function resolveFiles(files) {
  const matches = runSgScan(files);
  const results = [];
  for (const file of files) {
    const fileMatches = matches.filter((m) => m.file === file);
    results.push(...resolveFile(fileMatches));
  }
  return results;
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('-h') || args.includes('--help')) {
    const header = readFileSync(fileURLToPath(import.meta.url), 'utf8')
      .match(/^## ?.*/gm)
      .map((line) => line.replace(/^## ?/, ''))
      .join('\n');
    console.log(header);
    process.exit(0);
  }
  const files = args;
  if (files.length === 0) {
    console.error('usage: node <path-to-resolver.mjs> <file.md>...');
    console.error('use --help for details');
    process.exit(1);
  }
  const results = resolveFiles(files);
  process.stdout.write(`${JSON.stringify(results, null, 2)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
