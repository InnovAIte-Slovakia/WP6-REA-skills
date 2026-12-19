# git-recall — learn from refactorings already performed on this repo

## Purpose — why recall git history at all?

Before starting any refactoring, an LLM should ask: **has this been done here before,
and how?** Often the repo's own git history is the best source of real, working answers. Operation `git-recall` serves two goals:

1. **Avoid duplicate work** — if a refactoring was already performed on a file (by RÉA or
   by a human), doing it again is wasted and can undo prior decisions. Recall finds that the
   work exists so the skill skips it or builds on it.
2. **Learn real recipes instead of guessing** — LLMs have "broken knowledge and imagination"
   about how a particular refactoring should be done. A past commit on this exact repo shows
   the transformation that actually worked, in the project's own style. Recall supplies the
   concrete before/after to copy, rather than the LLM improvising.

**What it looks at** — two sources, in order: (1) **RÉA commits** (primary, tagged `[rea…]`,
bodies follow `commit.md`), and (2) **human refactor commits** (secondary, `refactor(…)`).
Both carry real refactoring recipes.

**Also check the skill you have loaded** — this file is only the generic layer; a skill
**may** carry its own `git-recall` section with operation-specific, repo-proven instructions
(e.g. `skills/rea-bash-refactor/references/convert-to-node/index.md` § *git-recall and real life
examples*, `skills/rea-js-refactor/references/drop-byline/index.md`, and the `## git-recall`
section of the loaded `SKILL.md`) — if one exists, read and run it too; a message `--grep`
search from this file alone is a **lower bound, never a complete inventory**.

---

## Finding RÉA and human refactor commits

RÉA commits follow a standardized subject prefix (see `commit.md`): they start with
`[<skill>/<operation>]`, `[rea][...]`, or `[skills/rea-...]`. `git-recall` searches the
git history for those commits, **and secondarily for any commit marked as a refactor
(human-made)**, inspects their diffs, and extracts the transformation recipe — so a future
refactoring reuses the proven approach instead of re-deriving it or duplicating work already
done.

**Search order — learn from both sources:**
1. **RÉA commits** (primary) — tagged with `[rea…]`; bodies follow the `commit.md` format.
2. **Human refactor commits** (secondary) — conventional `refactor(scope): …` commits, not
   RÉA-tagged, but equally valuable: they capture refactorings the team did by hand, often
   the canonical way to do the change.

**The search is deliberately loose, but anchored to the RÉA tag.** A strict `^\[rea` matches
only `[rea]`-first prefixes and misses `[skills/rea-…]` / `[rea-<skill>/…]`; a bare `rea`
matches "create", "readme", "refactor(cate)" — any word containing the letters. The right
net is **any bracket group containing `rea`**: `\[[^]]*rea` catches every RÉA-tagged
refactoring regardless of prefix style, and nothing else. Beyond that, cast wider for
*related* work by operation name or file path.

## 1. Find RÉA / human-refactor commits (use git's native grep — no piping git log into grep)

`git log --grep` filters by commit message natively; `git log -- <path>` filters by file.
Prefer both over `git log | grep`.

> **Note: `--grep` matches the full commit message (subject + body), not just the first
> line.** So `--grep='shellcheck'` also returns commits that merely mention shellcheck in
> their body. For a precise "this subject is about X" hit, anchor the pattern (e.g. the
> RÉA tag `\[[^]]*rea` lives only in the subject) or accept body hits as a loose net to
> skim.

```bash
# (1) PRIMARY — all RÉA-tagged refactorings (any prefix style)
git log --grep='\[[^]]*rea' -i --format='%h %ad %s' --date=short

# (2) SECONDARY — any commit marked as a refactor (human-made, conventional commits)
git log --grep='refactor' -i --format='%h %ad %s' --date=short
#   tighter: conventional `refactor(scope):` subjects only
git log --grep='^refactor' --format='%h %ad %s' --date=short

# by operation name, regardless of the commit prefix (catches related refactorings)
git log --grep='extract-function' --format='%h %ad %s' --date=short
git log --grep='format-pipeline'   --format='%h %ad %s' --date=short
git log --grep='shellcheck'        --format='%h %ad %s' --date=short

# related refactorings touching the SAME file(s) — the most direct recall signal
git log --format='%h %ad %s' --date=short -- <path>

# by a specific skill's work (per commit.md prefix)
git log --grep='rea-fix-codesmells' -i --format='%h %s'
```

Combine filters to tighten a loose hit once candidates are found:

```bash
# related commits on one file, limited to recent history
git log --since='6 months ago' --format='%h %s' -- <path>

# any operation matching either of two names
git log --grep='extract-function\|inline-command' -E --format='%h %s'
```

## 2. List what a candidate commit touched

```bash
# files changed per matching commit (name-only)
git log --grep='\[[^]]*rea' -i --name-only --format='%h %s'

# with add/modify/delete status
git log --grep='\[[^]]*rea' -i --name-status --format='%h %s'
```

## 3. Make the diff for a specific commit

```bash
# full commit: subject + body + patch
git show "<sha>"

# summary of changes (files + line counts)
git show "<sha>" --stat

# diff for a single file within the commit
git show "<sha>" -- <path>

# equivalent to git show "<sha>"
git diff "<sha>"~1 "<sha>"
```

## 4. Learn from the diff

Distil the transformation into a reusable recipe:

1. **Read the subject** — `[<skill>/<operation>]` (when present) tells you which skill+operation
   performed the change; reuse that skill/op for the same kind of work. For human refactor
   commits (`refactor(scope): …`), infer the operation from the subject/scope.
2. **Read the commit body** — RÉA bodies follow the `commit.md` format and already record:
   skipped files, warnings, the exact command executed, and metrics (before/after). This is
   the fastest path to the recipe. Human refactor commits rarely carry such a body — lean on
   the patch instead.
3. **Read the patch** — the before/after diff shows the mechanical transformation
   (pattern → replacement). Identify the rule, not just the instance.
4. **Note conventions** — e.g. self-doc header style, pipeline shape, quoting/shellcheck
   standards the commit applied.
5. **Persist the recipe** — write the distilled pattern to `.memory/rea-skills/<skill>/`
   so it is recalled on the next invocation instead of re-derived.

## 5. Example (against a repo with RÉA history)

```bash
# (1) PRIMARY: every RÉA-tagged refactoring, any prefix style
git log --grep='\[[^]]*rea' -i --format='%h %ad %s' --date=short

#  2bf91ba9 2026-08-10 [rea][actions/improve-bash-script] git-file-versions: self-doc header, gratex pipeline, shellcheck cleanup
#  0f455954 2026-08-10 [rea-document-code/bash-cli-selfdoc] fix path parsing and self-document git-dirty
#  8cb8f420 [skills/rea-fix-codesmells] fix(cate): SC2155 separate declare and assign

# (2) SECONDARY: human-made refactor commits, conventional `refactor(...)` style
git log --grep='^refactor' --format='%h %ad %s' --date=short
#  1099ea8c refactor(cate): rename delimiter to HERE_DOC_DELIMITER with random suffix ...
#  0b751364 refactor(cate): extract-function concat_files_with_new_line from apply_shell_expansion

# widen for related shellcheck/self-doc work, or narrow to one file
git log --grep='shellcheck\|self-doc' -i --format='%h %ad %s' --date=short
git log --format='%h %ad %s' --date=short -- git/git-file-versions

# inspect a candidate (RÉA or human) and learn from its body + patch
git show 2bf91ba9
git show 0b751364
```

`git show 2bf91ba9` yields a RÉA subject, the full `commit.md`-formatted body (command,
metrics, shellcheck deltas), and the patch. `git show 0b751364` (a human refactor) has no
such body — learn from its patch alone. Together they reproduce the refactoring recipe and
show this work was already performed.
