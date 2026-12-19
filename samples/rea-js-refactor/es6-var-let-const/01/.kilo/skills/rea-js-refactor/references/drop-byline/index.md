# drop-byline — Full Reference

**Flavor recipe under [`upgrade-dependency.md`](../upgrade-dependency.md)** —
that file owns the procedure (investigate → tests → baseline → spec-ify →
hide impl details → refactor → manifest cleanup); this file owns the
mechanics and traps of the *replace-with-native* flavor for `byline`.

Replace the third-party **`byline`** line-splitting module with the built-in
**`node:readline`** interface in a Node stdin helper — no behavioral change.
(JavaScript refactoring; often the companion step of a `rea-bash-refactor`
`convert-to-node` when the inlined helper uses `byline`.)

## When to use

Any node script that reads stdin line-by-line via `byline`, e.g.:

```javascript
require("byline")(process.stdin).on("data", function (line) {
	process.stdout.write(line + "\t" + line.length + "\n");
});
```

`byline` is a small unmaintained dependency; `readline` is built in. The swap is
mechanical **except for one behavioral trap** (see Pitfalls).

## The recipe

1. Replace the `byline` pipeline with `readline`:

   ```javascript
   require('readline')
   	.createInterface({ input: process.stdin, crlfDelay: Infinity })
   	.on('line', function (line) {
   		// ... original per-line body ...
   	});
   ```

2. **Preserve the empty-line behavior of the original** (see Pitfalls for the direction).
3. Preserve the counting units exactly — `byline` hands a **Buffer**; `readline` hands a
   **String**. Convert with the same unit the old code used:
   - byte count: `Buffer.byteLength(line, 'utf8')`
   - UTF-16 code units (JS `String.length`): `line.length`
   Post-swap `line` is already a String — drop Buffer-era coercions
   (`line + ""`, `line += ""`, `line.toString()`) instead of carrying them over.
4. Keep the repo's module style — CommonJS `require`, not ESM `import`.
5. **Verify** in the repo's own suite: `<module>/t/<cmd>.test.js` (or the command's suite, if
   the helper is internal). Add edge cases that separate the two implementations.

## Empty-line behavior (the trap)

| | empty lines |
|---|---|
| `byline` (default) | **dropped** |
| `byline` `{ keepEmptyLines: true }` | delivered |
| `readline` | **delivered** |

So a naive swap changes output. Preserve the original:

- byline **default** (dropped) → filter in the handler: `if (line.length === 0) return;`
  (or, when the body is a single statement, the one-liner `line.length && <stmt>;`)
- byline `keepEmptyLines: true` → `readline` needs no filter; the body's own
  `if (line.length)` guard (if any) still applies.

## Line terminators

`byline` splits on `/\r\n|\r|\n/`; `readline` with `crlfDelay: Infinity` treats `\r\n` as a
single break and also splits on a lone `\r` — matching byline. Use `crlfDelay: Infinity` so a
`\r\n` split across chunks does not yield a spurious blank line.

## Scope of the Operation

| What | Description |
|------|-------------|
| Source file | A node file that `require('byline')` |
| Change | byline → `node:readline`, per-line body preserved |
| Output location | Same file, in place |

## Expected metrics

SLOC roughly flat (a few lines); `node --check` clean; behavior byte-identical on all
inputs including empty lines, CRLF, and no trailing newline.

## Pitfalls

- **empty-line direction** — the single real trap (table above).
- **Buffer vs String** — the old `line.length` on a byline Buffer is a **byte** length;
  on a readline String it is **UTF-16 code units**. Pick the unit deliberately — and do
  not pad String code with Buffer-era coercions (`line + ""` is a no-op after the swap).
- **`crlfDelay: Infinity`** — without it, a chunk-split `\r\n` can produce a blank line.
- **Module style** — follow the repo (`require`, CommonJS).
- **Verify in-repo** — copies of the old helper placed outside the repo cannot resolve
  `require('byline')`; encode the edge-case contract in the existing `<module>/t/` suite
  instead of testing in a scratch directory.


## git-recall and real life examples

If stuck or explicitly asked to `git-recall` commits performing `drop-byline` codemod, search the target repo's history for prior `byline` → `readline` swaps and reuse their shape. Search for commits tagged with `drop-byline` in the message and/or commits removing `byline` and adding `readline` in the diff.

Read **[Full details for rea-js-refactor/drop-byline/git-recall operation](./git-recall.md)**.
