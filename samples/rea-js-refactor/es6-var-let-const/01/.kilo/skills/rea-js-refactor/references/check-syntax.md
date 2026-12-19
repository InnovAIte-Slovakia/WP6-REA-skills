# check-syntax — verifying JavaScript scripts

Ideas for checking JS syntax, from quick to thorough:

- `node --check <file>` — **fastest, mandatory baseline**; parses without executing, flags syntax errors.
- `eslint <file>` — static analysis for bugs, pitfalls, and style. No new issues should be introduced by a refactoring.
- Run in a sandbox / `node --test` — catches runtime failures (requires user permission to execute).
- Diff review — compare before/after to confirm the transformation preserved semantics.

For refactorings, `node --check` is mandatory; run the file's own `## Samples:` invocations and verify identical output.
