#!/usr/bin/env node
/*
## Generates the `rea-markdown-refactor` code-blocks fixture set and its
## reference manifest.
##
## Produces a set of markdown fixtures that exercise code-block edge cases for
## the `rea-markdown-refactor` rules (find-all-code-blocks, find-bash-blocks,
## find-unnamed-and-indented): plain fenced blocks, indented blocks, fenced
## without info-string, bash/sh fenced blocks, fences inside list items,
## fences after unclosed emphasis, nested/lookalike fences (``` inside ~~~),
## and a closing fence shorter than the opening (CommonMark §4.5).
##
## Every case is written to ../before/case-<NNNN>-<slug>.md and registered in
## ../before/manifest.jsonl with the reference expectations — the counts of
## `fenced_code_block` / `indented_code_block` produced by the BUILT-IN
## tree-sitter `markdown` grammar (the correct baseline). The runner / spec
## then assert the custom `markdowntext` grammar agrees with this reference.
##
## Usage:
##     node gen-code-blocks-cases.mjs            # regenerate fixtures + manifest
##     node gen-code-blocks-cases.mjs --help     # this help
##
## Outputs:
##   ../before/case-*.md          one markdown fixture per case
##   ../before/manifest.jsonl     reference expectations, one JSON line per case
##
## Depends on:
##     - ast-grep on PATH (with the built-in `markdown` grammar) to compute the
##       reference code-block counts
*/
import { readFileSync } from 'node:fs';
import { writeFile, mkdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

if (process.argv.includes('--help')) {
  process.stdout.write(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const CASE_DIR = path.resolve(SCRIPT_DIR, '..');
const BEFORE_DIR = path.join(CASE_DIR, 'before');
const MANIFEST = path.join(BEFORE_DIR, 'manifest.jsonl');

// The two block kinds shared by both the built-in `markdown` grammar and the
// custom `markdowntext` fork — this is what makes the two comparable.
const KINDS = ['fenced_code_block', 'indented_code_block'];

// ---------------------------------------------------------------------------
// Case definitions (code-block-specific, one per targeted edge case)
// ---------------------------------------------------------------------------

let id = 0;
const cases = [];

// add(name, md): register a fixture with a human-readable name.
function add(name, md) {
  id += 1;
  cases.push({
    id: String(id).padStart(4, '0'),
    name,
    md: md.endsWith('\n') ? md : md + '\n',
  });
}

// Plain fenced code block with an info string (CommonMark §4.5).
add('plain-fenced',
  '```python\n' +
  'print("hello")\n' +
  '```\n'
);

// Indented code block: four leading spaces (CommonMark §4.4).
add('indented-block',
  '    indented line one\n' +
  '    indented line two\n'
);

// Fenced code block WITHOUT an info string — target of find-unnamed-and-indented.
add('fenced-no-info',
  '```\n' +
  'no language declared\n' +
  '```\n'
);

// Bash/sh fenced block — target of find-bash-blocks (regex ^bash$ on `language`).
add('bash-fenced',
  '```bash\n' +
  'echo "hello from bash"\n' +
  '```\n'
);

// Fenced code block inside a list item: the fence is indented relative to the
// list marker to align with the item's content (CommonMark §4.5 + §5.2). This
// is a known divergence point between parsers — the fence must still be a
// single fenced block, not parsed as content or split.
add('fenced-in-list',
  '- item\n' +
  '  ```js\n' +
  '  const x = 1;\n' +
  '  ```\n'
);

// A paragraph with an unclosed `*` emphasis delimiter must NOT swallow the
// following fenced code block (runaway-emphasis guard, analogous to the
// headings case 02).
add('fenced-after-unclosed-emphasis',
  'Some prose that opens an emphasis delimiter but never closes it: *unclosed\n\n' +
  '```bash\n' +
  'echo "still a fenced block"\n' +
  '```\n'
);

// Nested/lookalike: backtick-fence-looking lines INSIDE a tilde-fenced block.
// The opening fence is `~~~`, so per CommonMark §4.5 the closing fence must
// also be tildes; the ``` lines are plain content. Exactly ONE fenced block.
add('tilde-outer-backtick-inner',
  '~~~text\n' +
  '```js\n' +
  'const x = 1;\n' +
  '```\n' +
  '~~~\n'
);

// Closing fence shorter than the opening: opened with 4 backticks, a ` ``` `
// (3 backticks) line must NOT close it (CommonMark §4.5: "The closing code
// fence must be at least as long as the opening code fence"). The block only
// ends at the 4-backtick line, so it is exactly ONE fenced block spanning all
// four lines.
add('closing-fence-shorter',
  '````text\n' +
  'line one\n' +
  '```\n' +
  'more\n' +
  '````\n'
);

// ---------------------------------------------------------------------------
// Reference-counting via the built-in markdown grammar
// ---------------------------------------------------------------------------

function countKinds(file, kind) {
  try {
    const out = execFileSync('ast-grep', [
      'run', '--lang', 'markdown', '--kind', kind, '--json', file,
    ], { encoding: 'utf8' });
    const parsed = JSON.parse(out);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch (e) {
    // ast-grep exits 1 with an empty `[]` match set when there are genuinely no
    // matches — a valid reference count of 0. Any other failure (bad grammar
    // setup, missing binary) is a REAL error: surfacing it prevents writing an
    // all-zero manifest that would silently neuter the whole regression suite.
    if (e.status === 1) return 0;
    throw e;
  }
}

// ---------------------------------------------------------------------------
// Emit fixtures + manifest
// ---------------------------------------------------------------------------

await rm(BEFORE_DIR, { recursive: true, force: true });
await mkdir(BEFORE_DIR, { recursive: true });

const manifest = [];
for (const c of cases) {
  const file = `case-${c.id}-${c.name}.md`;
  await writeFile(path.join(BEFORE_DIR, file), c.md);

  const counts = {};
  for (const kind of KINDS) {
    counts[kind] = countKinds(path.join(BEFORE_DIR, file), kind);
  }

  manifest.push({ id: c.id, name: c.name, file, counts });
}

await writeFile(MANIFEST, manifest.map(m => JSON.stringify(m)).join('\n') + '\n');

process.stdout.write(
  `wrote ${cases.length} fixtures + ${MANIFEST}\n` +
  manifest
    .map(m => `${m.id} ${m.name.padEnd(34)} ${Object.entries(m.counts)
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${k}=${n}`)
      .join(' ')}`)
    .join('\n') +
  '\n'
);
