## git-recall and real life examples

This is **Full details for rea-js-refactor/drop-byline/git-recall operation** instruction file.

If stuck or explicitly asked to `git-recall` commits performing `drop-byline` codemod, search the target repo's history for prior `byline` → `readline` swaps and reuse their shape. Search for commits tagged with `drop-byline` in the message and/or commits removing `byline` and adding `readline` in the diff:

```bash
# 1. RÉA-tagged drop-byline commits (bracket-anchored; skips body/test mentions)
git log -i -E --grep='\[[^]]*drop-byline\]' --format='%h %ad %s' --date=short

# 2. RÉA + human swaps: message mentions byline AND diff changes readline count
#    (git overwrites repeated -S/-G flags, so intersect --grep with -S)
git log -i --grep=byline -Sreadline --format='%h %ad %s' --date=short

# 3. Broad code-only pickaxe when commit messages omit "byline"
#    (-S = count changed, added or removed; git cannot tell direction alone)
#    no node_modules exclude: git walks only tracked files — untracked is a no-op,
#    tracked is real history that shall be scanned; *lock* stays (tracked noise)
git log -Sbyline   --format='%h %ad %s' --date=short -- . ':(exclude)*lock*'
git log -Sreadline --format='%h %ad %s' --date=short -- . ':(exclude)*lock*'

# 4. Others — create queries as needed

```

Combine the candidate lists and inspect diffs (`git show "<sha>"`) to keep only real `byline` → `readline` refactorings. Do not assume `require` (vs ESM `import`), `.js` extensions (extensionless CLI scripts exist), or conventional commit subjects — cast a broad `git log` net first, then filter out false positives.
