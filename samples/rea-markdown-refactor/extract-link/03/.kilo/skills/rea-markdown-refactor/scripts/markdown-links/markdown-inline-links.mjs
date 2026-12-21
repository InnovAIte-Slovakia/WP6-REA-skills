#!/usr/bin/env node
/*
## Finds ALL markdown link flavors in one pass over a single tree-sitter-markdown-text
## parse tree (fork grammar), using a custom ast-grep scan plus the local
## reference-style resolver (./resolver.mjs). Inline-code spans and
## strong/emphasis inside a label are matched too. Standalone images (a paragraph
## made of a single image — `paragraph > inline > image`, incl. list items and
## blockquotes) are reported as `image` in every position.
##
## VENDORED COPY of rea-code-metrics/scripts/markdown-metrics/markdown-inline-links
## (upstream version 1.4), kept here so rea-markdown-refactor is self-contained.
## Only the import path and the grammar library reference were adapted; run
## ./check-drift.sh to compare this copy against the upstream tool.
##
## Useful for accurate link auditing, refactoring impact analysis (extract-link,
## inline-link, resolve-link), and duplicate/broken-link detection — unlike regex-based
## counting, it correctly skips links inside code blocks and covers every link flavor.
## Reference-style links (full/collapsed/shortcut, and reference images) are resolved
## against their link_reference_definition via resolver.mjs: url/title come from the
## definition, and occurrences whose label has no definition (plain [text],
## footnotes [^1], ...) are NOT reported by default, matching CommonMark; pass
## --unresolved to emit those dangling occurrences with resolved:false.
##
## Version: 1.5 (vendored from upstream 1.4)
##
## Inputs:
##   One or more markdown file paths (glob-expanded by the shell, e.g. *.md).
##
## Outputs:
##   JSONL by default (one JSON object per link, per line). --json for a JSON array,
##   --text for a human-readable listing grouped by file.
##   Example: {"kind":"inline_link","line":12,"col":3,"endLine":12,"endCol":40,
##             "byteOffset":{"start":113,"end":131},"raw":"[text](url)",
##             "label":"text","url":"url","title":"","file":"README.md"}
##   byteOffset is the UTF-8 byte range [start,end) of the construct — rewriting
##   helpers splice by it, not by col (columns drift on tabs and multibyte text).
##   --unresolved appends dangling reference occurrences as
##   {"resolved":false,...} with empty url/title (hidden by default; resolved
##   records never carry the field).
##   --definitions replaces the link stream with link_reference_definition
##   records: kind, label, normalizedLabel, url, title, byteOffset, line/col, raw.
##   Precedence: when --definitions is given, --unresolved is inert (modes are
##   mutually exclusive). endLine/endCol describe the LAST line of a multiline
##   construct; they are character positions, never byte addresses — use
##   byteOffset for anything that splices bytes.
##   Note: exit code is 1 if any input file could not be read, 0 otherwise.
##
## Usage:
##     markdown-inline-links [--text] [--json] [--unresolved] [--definitions] <file.md> [...]
##
## Examples:
##     markdown-inline-links README.md                    # JSONL output
##     markdown-inline-links --text README.md             # Human-readable
##     markdown-inline-links --json *.md                  # JSON array
##     markdown-inline-links README.md | jq -s 'length'   # count total links in a pipeline
##     markdown-inline-links --definitions --json doc.md  # definition ranges only
##     markdown-inline-links --unresolved doc.md          # include dangling labels
##
## File Path: same as input
##     The `file` field preserves the input path format:
##       relative input -> relative file paths
##       absolute input -> absolute file paths
##
## Depends on:
##     - ast-grep on PATH
##     - ../tree-sitter-markdown-tools/libtree-sitter-markdown.so (the skill's
##       existing grammar toolkit — see ../tree-sitter-markdown-tools/README.md)
##     - tree-sitter-markdown-text (fork) v1.3.0 — parses structured inline labels
##     - ./resolver.mjs + ./sgconfig.yml + ./rules + ./rules-resolver
##
# This help string was: hand-written, following rea-document-code-node-cli-selfdoc
#
*/
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { resolveFiles, normalizeLabel, stripDest, stripTitle, runSgScan } from './resolver.mjs';
import { renderText } from './render-text.mjs';

const TOOL_DIR = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_FILE = path.join(TOOL_DIR, 'sgconfig.yml');

const WHOLE_RULES = new Set(['inline', 'count-image', 'count-image-collapsed-shortcut', 'count-fullref', 'count-collapsed', 'count-shortcut', 'autolink']);
const CHILD_RULES = new Set(['label', 'dest', 'title', 'uri', 'email']);

// stripLabel(t): `[label]` -> `label`
function stripLabel(t) {
  if (t.startsWith('[') && t.endsWith(']')) return t.slice(1, -1);
  return t;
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

  let textOutput = false;
  let jsonOutput = false;
  let definitionsMode = false;
  let includeUnresolved = false;
  const files = [];
  for (const a of args) {
    if (a === '--text') textOutput = true;
    else if (a === '--json') jsonOutput = true;
    else if (a === '--definitions') definitionsMode = true;
    else if (a === '--unresolved') includeUnresolved = true;
    else files.push(a);
  }

  if (files.length === 0) {
    console.error('Usage: markdown-inline-links [--text] [--json] <file.md> [...]');
    process.exit(1);
  }

  // Readability check: report per-file errors, keep only readable files for the
  // scans (sg would throw on a missing path, breaking the other files too).
  let readFailed = false;
  const readableFiles = [];
  for (const f of files) {
    try {
      readFileSync(f, 'utf8');
      readableFiles.push(f);
    } catch (err) {
      console.error(`Error reading file "${f}": ${err.message}`);
      readFailed = true;
    }
  }

  // (a) resolver: reference-style links (shortcut/fullref/collapsed/image) with
  //     url/title/resolved per definition. Build Map<file::normalizedLabel>.
  const defMap = new Map();
  const resolved = resolveFiles(readableFiles);
  for (const r of resolved) {
    defMap.set(`${r.file}::${r.normalizedLabel}`, {
      url: r.url,
      title: r.title,
      resolved: r.resolved,
    });
  }

  // (b) own whole-node scan: ALL link nodes (raw text + positions) plus their
  //     child label/dest/title/uri/email nodes.
  const matches = runSgScan(readableFiles, { binary: 'ast-grep', config: CONFIG_FILE });

  // Group matches by file; group children under their enclosing parent.
  const byFile = new Map();
  for (const m of matches) {
    if (!byFile.has(m.file)) byFile.set(m.file, []);
    byFile.get(m.file).push(m);
  }

  const allResults = [];

  // inside(c, p): child c's range is contained within parent p's range
  // (boundary-inclusive on both ends).
  const inside = (c, p) =>
    (c.range.start.line > p.range.start.line ||
     (c.range.start.line === p.range.start.line && c.range.start.column >= p.range.start.column)) &&
    (c.range.end.line < p.range.end.line ||
     (c.range.end.line === p.range.end.line && c.range.end.column <= p.range.end.column));

  for (const file of files) {
    const fileMatches = byFile.get(file) || [];
    const parents = fileMatches.filter((m) => WHOLE_RULES.has(m.ruleId));
    const children = fileMatches.filter((m) => CHILD_RULES.has(m.ruleId));

    // --definitions: report link_reference_definition nodes (label, destination,
    // title, exact byte range) INSTEAD of occurrences. The rule intentionally
    // stays out of WHOLE_RULES, so the default stream is unchanged.
    if (definitionsMode) {
      const defParents = fileMatches.filter((m) => m.ruleId === 'count-definition');
      defParents.sort((a, b) => a.range.start.line - b.range.start.line || a.range.start.column - b.range.start.column);
      for (const p of defParents) {
        const kids = children.filter((c) => inside(c, p));
        const labelKid = kids.find((c) => c.ruleId === 'label');
        const destKid = kids.find((c) => c.ruleId === 'dest');
        const titleKid = kids.find((c) => c.ruleId === 'title');
        if (!labelKid || !destKid) continue;
        let raw = p.text;
        let endLine = p.range.end.line + 1;
        let endCol = p.range.end.column + 1;
        let byteEnd = p.range.byteOffset.end;
        // same contract: the range covers the construct only,
        // not the trailing line ending (\n or \r\n)
        let trimmed = false;
        if (raw.endsWith('\r\n')) {
          raw = raw.slice(0, -2);
          byteEnd = p.range.byteOffset.end - 2;
          trimmed = true;
        } else if (raw.endsWith('\n')) {
          raw = raw.slice(0, -1);
          byteEnd = p.range.byteOffset.end - 1;
          trimmed = true;
        }
        if (trimmed) {
          // a definition may span lines (title on the following line): endLine
          // is the LAST content line, not the start line
          const segs = raw.split('\n');
          endLine = p.range.start.line + segs.length;
          endCol = segs.length === 1
            ? p.range.start.column + 1 + segs[0].length
            : segs[segs.length - 1].length + 1;
        }
        allResults.push({
          kind: 'link_reference_definition',
          line: p.range.start.line + 1,
          col: p.range.start.column + 1,
          endLine,
          endCol,
          byteOffset: { start: p.range.byteOffset.start, end: byteEnd },
          raw,
          label: stripLabel(labelKid.text),
          normalizedLabel: normalizeLabel(labelKid.text),
          url: stripDest(destKid.text),
          title: titleKid ? stripTitle(titleKid.text) : '',
          file,
        });
      }
      continue;
    }

    parents.sort((a, b) => a.range.start.line - b.range.start.line || a.range.start.column - b.range.start.column);

    for (const p of parents) {
      const kids = children
        .filter((c) => inside(c, p))
        .sort((a, b) => a.range.start.line - b.range.start.line || a.range.start.column - b.range.start.column);

      const labels = kids.filter((c) => c.ruleId === 'label');
      const dests = kids.filter((c) => c.ruleId === 'dest');
      const titles = kids.filter((c) => c.ruleId === 'title');
      const uris = kids.filter((c) => c.ruleId === 'uri');
      const emails = kids.filter((c) => c.ruleId === 'email');

      let kind;
      let label = '';
      let url = '';
      let title = '';
      let raw = p.text;
      let endLine = p.range.end.line + 1;
      let endCol = p.range.end.column + 1;
      let unresolved = false;

      const resolveRef = (refLabel) => {
        const key = `${file}::${normalizeLabel(refLabel)}`;
        const def = defMap.get(key);
        if (!def || def.resolved === false) return false;
        url = def.url || '';
        title = def.title || '';
        return true;
      };

      // Like resolveRef, but with --unresolved: a dangling label no longer
      // discards the occurrence — it is emitted with `resolved: false` (url and
      // title stay empty). Occurrences whose label normalizes to nothing (a
      // grammar artifact like `[]`) stay discarded: there is no label to report.
      const resolveRefOrMark = (refLabel) => {
        if (resolveRef(refLabel)) return true;
        if (!includeUnresolved || !normalizeLabel(refLabel)) return false;
        unresolved = true;
        return true;
      };

      switch (p.ruleId) {
        case 'inline':
          kind = 'inline_link';
          label = labels.length ? stripLabel(labels[0].text) : '';
          url = dests.length ? stripDest(dests[0].text) : '';
          title = titles.length ? stripTitle(titles[0].text) : '';
          break;
        case 'count-image':
          if (dests.length > 0) {
            // inline image: ![alt](url "title")
            kind = 'image';
            label = labels.length ? stripLabel(labels[0].text) : '';
            url = stripDest(dests[0].text);
            title = titles.length ? stripTitle(titles[0].text) : '';
          } else if (labels.length >= 2) {
            // reference image: ![alt][ref] / ![alt][] / ![alt]
            kind = 'image';
            label = stripLabel(labels[0].text);
            const ref = labels[1].text;
            if (!resolveRefOrMark(ref)) continue;
          } else {
            continue;
          }
          break;
        case 'count-image-collapsed-shortcut':
          kind = 'image';
          label = labels.length ? stripLabel(labels[0].text) : '';
          if (labels.length < 1) continue;
          if (!resolveRefOrMark(labels[0].text)) continue;
          break;
        case 'count-fullref':
          kind = 'full_reference_link';
          label = labels.length ? stripLabel(labels[0].text) : '';
          if (labels.length < 2) continue;
          if (!resolveRefOrMark(labels[1].text)) continue;
          break;
        case 'count-collapsed':
          kind = 'collapsed_reference_link';
          label = labels.length ? stripLabel(labels[0].text) : '';
          if (labels.length < 1) continue;
          if (!resolveRefOrMark(labels[0].text)) continue;
          break;
        case 'count-shortcut':
          kind = 'shortcut_link';
          label = labels.length ? stripLabel(labels[0].text) : '';
          if (labels.length < 1) continue;
          if (!resolveRefOrMark(labels[0].text)) continue;
          break;
        case 'autolink':
          if (uris.length > 0) {
            kind = 'uri_autolink';
            url = uris[0].text;
            label = url;
          } else if (emails.length > 0) {
            kind = 'email_autolink';
            url = emails[0].text;
            label = url;
          } else {
            continue;
          }
          break;
        default:
          continue;
      }

      // byteOffset mirrors ast-grep's range.byteOffset (UTF-8 byte indices).
      // Columns drift on tabs/multibyte text; rewriting helpers splice by
      // bytes, so the record must carry them.
      const byteEnd = p.range.byteOffset.end;
      allResults.push({
        kind,
        line: p.range.start.line + 1,
        col: p.range.start.column + 1,
        endLine,
        endCol,
        byteOffset: { start: p.range.byteOffset.start, end: byteEnd },
        raw,
        label,
        url,
        title,
        ...(unresolved ? { resolved: false } : {}),
        file,
      });
    }
  }

  // Drain stdout before exiting: process.exit() right after console.log() drops
  // still-buffered pipe writes when the reader is slow (tool | jq truncated
  // mid-line). Set exitCode and let the event loop flush stdout naturally.
  const finish = () => { process.exitCode = readFailed ? 1 : 0; };

  // JSONL output (default)
  if (!textOutput && !jsonOutput) {
    for (const r of allResults) console.log(JSON.stringify(r));
    return finish();
  }

  // JSON array output
  if (jsonOutput) {
    console.log(JSON.stringify(allResults, null, 2));
    return finish();
  }

  // Text output
  renderText(allResults, { showFileHeaders: files.length > 1 });
  return finish();
}

main();
