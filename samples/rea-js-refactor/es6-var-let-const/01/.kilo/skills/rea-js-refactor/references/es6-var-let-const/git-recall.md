## git-recall and real life examples

This is **Full details for rea-js-refactor/es6-var-let-const/git-recall operation** instruction file.

If stuck or explicitly asked to `git-recall` commits performing `es6-var-let-const` refactoring,
search the target repo's history for prior var→let/const conversions and reuse their shape.
Look for commits that remove `var` bindings and introduce `let`/`const`, optionally tagged with
`es6-var-let-const`:

```bash
# 1. RÉA-tagged es6-var-let-const commits (bracket-anchored; skips body/test mentions)
git log -i -E --grep='\[[^]]*es6-var-let-const\]' --format='%h %ad %s' --date=short

# 2. Message mentions ES6/var/let AND diff shows let/const introduction
git log -i --grep='ES6\|var.*let\|var.*const' -Slet --format='%h %ad %s' --date=short
git log -i --grep='ES6\|var.*let\|var.*const' -Sconst --format='%h %ad %s' --date=short

# 3. Broad code-only pickaxe when commit messages omit keywords
git log -Svar --format='%h %ad %s' --date=short -- . ':(exclude)*lock*'
git log -Slet --format='%h %ad %s' --date=short -- . ':(exclude)*lock*'
git log -Sconst --format='%h %ad %s' --date=short -- . ':(exclude)*lock*'
```

Combine the candidate lists and inspect diffs (`git show "<sha>"`) to keep only real
var→let/const refactorings. Do not assume `.js` only (extensionless scripts exist),
do not assume `var` is always replaced by `let` (may be `const`), and do not trust
the commit subject alone — cast a broad `git log` net first, then filter out false positives.