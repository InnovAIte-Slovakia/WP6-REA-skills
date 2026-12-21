/*
## render-text.mjs — shared `--text` renderer for markdown-inline-links (ESM).
## Kept in its own module (not
## in resolver.mjs) because resolver.mjs's contract is structured
## link-resolution data (JSON) and CLI text presentation is a consumer concern:
## this keeps the resolver lib decoupled from presentation while letting both
## consumers share one implementation regardless of their module system.
##
## Output (byte-identical to the historic text block):
##   - 0 results        -> `No links found.`
##   - grouped by file (insertion order of results); when showFileHeaders is
##     set, each file prints `  <file> (<n> links):` before its links
##   - each link: `  L<line>:<col> [<kind>] "<label>" -> <url> "<title>"`
##     (label/url/title segments only when truthy)
##   - trailing `\nTotal: <n> links` plus per-kind counts sorted desc
## Returns results.length (so callers can check > 0).
*/
export function renderText(results, { showFileHeaders = false } = {}) {
  if (results.length === 0) {
    console.log('No links found.');
    return 0;
  }

  const byFileOut = {};
  for (const r of results) {
    if (!byFileOut[r.file]) byFileOut[r.file] = [];
    byFileOut[r.file].push(r);
  }

  for (const [file, links] of Object.entries(byFileOut)) {
    if (showFileHeaders) console.log(`${file} (${links.length} links):`);
    for (const r of links) {
      const parts = [`L${r.line}:${r.col}`];
      parts.push(`[${r.kind}]`);
      if (r.label) parts.push(`"${r.label}"`);
      if (r.url) parts.push(`-> ${r.url}`);
      if (r.title) parts.push(`"${r.title}"`);
      console.log(`  ${parts.join(' ')}`);
    }
  }

  const byKind = {};
  for (const r of results) byKind[r.kind] = (byKind[r.kind] || 0) + 1;
  console.log(`\nTotal: ${results.length} links`);
  for (const [kind, count] of Object.entries(byKind).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${kind}: ${count}`);
  }

  return results.length;
}
