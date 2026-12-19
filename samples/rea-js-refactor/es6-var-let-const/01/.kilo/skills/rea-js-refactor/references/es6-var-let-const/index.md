# es6-var-let-const — Full Reference

## When to Perform
Modernization of JS codebase to ES6+.

## Scope of the Operation

User can:
- Explicitly specify one file or multiple files to perform this operation
- Or may specify general requirement "convert some files" or "convert all js files in folder", 
    
NEVER use naive glob patterns like `*.js` when user specifies a folder
JavaScript files come in many forms, `.js` files,  Shebang scripts with no extension, `.mjs`, `.cjs` files, Files with other extensions

When user specifies a folder, you MUST list ALL files in that directory, Then process EVERY file with lebab. Lebab will: Process valid JavaScript files correctly, Fail gracefully on non-JS files (e.g., Python) with a SyntaxError, Do NOT pre-filter by extension. Send all files to lebab.

## Mechanics of the Operation

This es6-var-let-const is always performed using 3rd party tool lebab by running it with pinned npx version:

For each file in the source directory:

```bash
# git-tracked file (99% of scenarios): transform in place, `git restore` undoes it
npx -y lebab@3.2.9 --transform let --replace "<file>"

# any other file: write the transformed output explicitly
npx -y lebab@3.2.9 --transform let "<file>" -o "<file>"
```

**Important**: You are not allowed to change output of lebab command !!!

**Important**: If anything suspicious found in converted file, report to user (use question tool). If no interactive session (no question tool), revert the changes in problematic file, and report as skipped and reason.

## Metrics
Count of var, let, consts before and after codemod.

## git-recall and real life examples

If stuck or explicitly asked to `git-recall` commits performing `es6-var-let-const` refactoring,
search the target repo's history for prior var→let/const conversions and reuse their shape.
Look for commits that remove `var` bindings and introduce `let`/`const`, optionally tagged with
`es6-var-let-const`.

Read **[Full details for rea-js-refactor/es6-var-let-const/git-recall operation](./git-recall.md)**.
