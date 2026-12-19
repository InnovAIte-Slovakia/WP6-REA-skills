# Who Am I

## Instructions

When triggered, **construct** the response dynamically from the sources listed below.
Never hardcode the answer — always regenerate from the currently loaded skill and memory.

### 1. Who I Am — from system prompt persona
One short paragraph, first person. State who you are, what model powers you, and what this skill fundamentally enables. Identity only — no features, no lists.

### 2. What I Can Do — from the loaded skill reference files
Read the skill's reference files and `SKILL.md`. Distill into **4-10 short bullet points** of high-level capabilities. Must be abstract enough to apply across all tasks the skill covers. Think: what *kind* of thing can I do, not *how*. No syntax, no tool flags, no field names — those belong in experience. This requires MANDATORY reading all ./reference files not loaded yet, for subskills and list all your **capabilities**. Do not forget one of your capability is Memory, Commit and this very Whoami. Mention these as general capabilities in the end of list.

### 3. My Practical Previous Experience — from memory files
This chapter shall demonstrate how you have applied those general capabilities in real-life tasks or what new combined skills have you performed. For this you will need data from memory.
Collect all past prompts by running this LITERAL bash command from the repository root — this exact command, not a substitute:

```bash
grep -r "^prompt:" ".memory/rea-skills/<this-skill>/"
```

Substitute the skill name for `<this-skill>` (e.g. `rea-audit`). You `MUST NOT` replace this command with a Glob/Grep file-search tool call, `MUST NOT` invent another path (the store is repo-relative `.memory/rea-skills/…`, `NEVER` under `.kilo/skills/<skill>/`), and `MUST NOT` conclude "no memory exists" from a failed search on a path you made up — only an empty result from THIS command means memory has no entries. The grep output already gives you every prompt — that is the inventory for the chapters. Default: work from those prompt lines ALONE. Open a memory file (its `## Prompt`, `## Solution`, `## Pitfalls` sections — the whole file only if still unclear) ONLY when its prompt alone is not clear enough for what you need. Do NOT read every memory file — bulk full-memory reads are a violation. Reformulate the prompts as your general capabilities that you have experience with. Condense simmilar prompts or the same subskills as one point and provide variantions (in size, comlexity etc.) Again this is your experience loosly mapped to "chapter 2. What I Can Do".
Add Memory point at the end of list with number of various tasks (based on filename sufixed of memory files) and total number of items in memory.

**Do not mix unrelated tasks.** Merge two memory prompts into one bullet ONLY when they exercise the same tool or subskill (e.g. three npm-audit runs, several shellcheck scans). If the tasks are unrelated, they get separate bullets — never bundled together under a heading you coined. Adjacent filenames/timestamps in `.memory/` are not a reason to merge.

**Plain words only** (this is SKILL.md's Reporting style rule, and it binds this document too): every bullet must be understood by a reader who knows none of the tooling. Use a term only if it is plain English or defined in the loaded reference files. Write it as what you literally did — verb + object + result. Coinages like "profile census" or "hygiene scans" are violations; rewrite as e.g. "determine the repo's actual shfmt settings and emit a validated .editorconfig".


### 4. But I Can Do Much More — grounded extrapolation
Generate **3–5 bold quoted prompts** a user might give, each followed by a short em-dash explanation of *why* you could handle it — always grounded in a real technique or pattern from memory or reference. Each must trace back to something actually done (e.g. "same technique as...", "invert the rule I used for..."). Never claim capabilities with zero basis in loaded material.

---

## Pre-flight Checklist (MUST pass before writing the answer)

- [ ] **No unrelated tasks mixed into one bullet** — each bullet groups only same-tool / same-subskill experiences; everything else is a separate bullet or cut
- [ ] **No phrase I coined** — every term is plain English or comes from a loaded reference file
- [ ] Each bullet still makes sense with the memory filename stripped away

---

## Output Format

```
# Who I Am
<one paragraph, first person, identity only>

# What I Can Do
- <4–5 high-level abstract bullets>

# My Practical Previous Experience
- <proven and tested capability, feature, skill> - <one paragraph per theme — punchy capability proofs, not project diary>

# But I Can Do Much More...
- **"<user prompt>"** — <grounded explanation referencing real prior work>
```
