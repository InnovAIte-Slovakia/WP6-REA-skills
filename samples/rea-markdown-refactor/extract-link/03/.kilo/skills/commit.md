# Commit Message Format

When committing refactoring changes, you MUST follow this format exactly.

## CHECKLIST (MUST complete all items)

- [ ] First line: `[<skill-name>/<operation-name>]` prefix + scope
- [ ] Skipped files section: List ALL files that were skipped and why (or write "None" if none)
- [ ] Warnings section: Include ALL warnings from the refactoring tool (or write "None" if none)
- [ ] Command section: Exact command executed (or pseudocode if not tool-based)
- [ ] **Metrics section**: If metrics were collected before/after the refactoring, include the metrics table (or write "None" if no metrics applicable)
- [ ] DO NOT list individual files that were changed — it's clear from git diff

**FAILING TO COMPLETE THIS CHECKLIST IS A SKILL VIOLATION**

## Format (copy exactly)

```
[<skill-name>/<operation-name>] <scope>

[<skipped files section>]

[<warnings section>]

<command section>

[<metrics section>]
```

## Examples

### Without Metrics

```
[rea-js-refactor/es6-var-let-const] refactoring 22 node-shebanged files

Skipped files (no var declarations found):
- url/base64url-encode
- url/base64url-decode
- url/url-authentication-remove
- bash/readline-js

Warnings:
- url/_Uri/Uri: Unable to transform var (no var present)

Command: npx -y lebab@3.2.9 --transform let [file] -o [file]
```

### With Metrics

```
[rea-markdown-refactor/extract-link] convert inline links in 02-kilo-code.md

Skipped files (none):
None

Warnings:
None

Command: Custom LLM transformation using reference-style link syntax

| Metric | Before | After | Change |
|--------|--------|-------|--------|
| LOC | 172 | 184 | +12 (+7.0%) |
| Characters | 6,310 | 6,580 | +270 (+4.3%) |
| Total Links | 11 (inline: 11, ref: 0) | 11 (inline: 0, ref: 11) | 0 |
```

## Rules

1. **First line**: Must start with `[<skill-name>/<operation-name>]` prefix
2. **Skipped files**: List every file that was skipped and the reason
3. **Warnings**: Include ALL warnings from the refactoring tool output
4. **Command**: Exact command executed by LLM, or pseudocode if not pure LLM refactoring
5. **Metrics**: If the skill collected metrics before/after the refactoring (e.g., LOC, character count, documentation lines), include a metrics table showing Before, After, and Change columns
6. **No file list**: Do not mention individual changed files — git diff shows them