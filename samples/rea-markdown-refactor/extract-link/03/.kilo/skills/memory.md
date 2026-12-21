# Skill Memory

This skill collects successful transformations and lessons learned in the skill's memory folder. Memory files are stored in `.memory/rea-skills/<skill>/` (outside the `.kilo/` permission-protected area) and committed to git.

## Reading from memory (MUST)

**Order: skill first, memory second — no exceptions.**

1. **Read SKILL.md and the operation's reference file FULLY before touching
   memory.** Understand what the operation is, how it works, and what THIS
   task actually needs (execute? report-only? which checks?). Memory
   *supplements* the skill; it never replaces following it. Jumping to memory
   first and steering by whatever matches there is a twisted approach — the
   skill leads, memory only fills its named gaps.
2. **Decide whether memory is needed at all.** If the reference is
   self-contained for this task (routine run, report-only, all steps already
   spelled out), SKIP the search and say so. Memory is optional; a run with
   zero memory consulted can be perfectly correct.
3. **Search only relevant topics**, derived from: (a) the operation name,
   (b) the names/topics the reference's own *Related* section points to,
   (c) concrete keywords of the user's task. Do NOT browse the whole folder
   and adopt memories the reference does not connect to the operation —
   unrelated memories are noise, not guidance.

**Search commands — symlink-safe only.** Shared memories are symlinked
across skills, and BSD grep (macOS) ignores file symlinks even with `-R`,
silently hiding them. Never use bare `grep -r` on memory:

```bash
# Correct — find -L follows the shared-memory symlinks:
find -L ".memory/rea-skills/<skill>/" -type f -name '*.md' -exec grep -Hn "^prompt:" {} + | sort -r

# Targeted — search relevant topics across ALL skills' memories:
find -L ".memory/rea-skills/" -type f -name '*.md' -exec grep -Hil "operation-name\|related-topic" {} +

# example
find -L ".memory/rea-skills/rea-js-refactor/" -type f -name '*.md' -exec grep -Hn "^prompt:" {} + | sort -r
```

REAL INCIDENT (2026-11-01): an agent ran `grep -rln` on memory after the
`find -L` listing showed nothing relevant — the command returned **0 files**
in a directory where `find -L` saw the shared xs-sed memory (symlink), then
it declared *"Found suitable memory files"* anyway and followed two
cross-referenced files while the operation itself HAD NO memory. Both the
invisible-symlink search and the false success claim violated this guide.

Now you have candidate prompts from previous successful, curated sessions.
Analyse (not just grep) the prompts: read the promising memory files and pick
the best memory or memories FOR THIS TASK. Newest memories are on top.

If `prompt:` is empty (`prompt: ""`), use the filename as a hint for the
operation — filenames always encode the operation name and context. If still
unsure, read the full file. Always consult skill memory when encountering
errors.

Read ALL memories that are relevant (there may be several) — but relevance
comes first: a file that is merely about the same skill, not the task at
hand, is not a candidate.

**Reporting — honest either way:**

- After identifying suitable memories, answer with:
  ```Found suitable memory files, using memory1, memory2 etc```
  and be ready to state in one line WHY each file fits this task.
- If no memory matches the relevant topics, the required answer is:
  ```No memory for this operation — proceeding from the skill/reference.```
  Never force the "suitable" phrase over an empty or irrelevant result.

## Learning from memory
Memory usually contains process the previous task was solved with, so follow the process, 
adjust as needed based on original user request

Focus on Pitfall and Lessons learned sections in the matched files.
Make rules for current process based on pitfalls (to avoid) and to follow based on "Lessons Learned". 
Present them to user, ALWAYS add the rules to your checklists.

## Writing to memory

Each finished transformation **accepted by the user** shall be stored in memory UNLESS it is trivial (see checklist below) — and only after they have seen the result: **acceptance first, write last** (ADR 0004). Capture is a state machine, not a step of "finishing": a qualifying result is **not written when it finishes** — the **CHECKLIST** below selects candidates at G2, each candidate becomes a **pending entry** in a session-level review list, and the write happens at G4 only after explicit approval.

### The four capture gates

| Gate | Action | Memory |
|---|---|---|
| **G1 — Work + verify** | Perform the transformation; run syntax check, linter, tests (`bash -n`, shellcheck, …). | No write. |
| **G2 — Present + queue** | Show the result and its evidence (diff, before/after, test output) to the user. Run the **CHECKLIST** below; when it finds a candidate, add a **pending entry** for this task — skill, target file, the **full rephrased `prompt:` line** that will be saved, **what** will be recorded, and **why** it qualifies — to the session-level pending list; do not write it. End the message with a lean checkpoint that lists **all pending entries for the session** (this task's plus every earlier unapproved one) and states that nothing has been written; per entry it shows the target file, the rephrased prompt in full, what, and why (*Checkpoint format* below); the user may `approve all`, approve named entries, `skip` an entry, or request changes. If this task has no candidate **and** the pending list is empty, use *"Result ready for review — memory will not be written: nothing qualifies under the capture gates."* followed by `[memory-skipped: <skill> \| reason: nothing-qualifies]`; when earlier entries are pending, list them regardless of this task's own qualification. Re-run the selection at every G3 re-presentation — a correction that creates a candidate adds an entry and supersedes this task's older entry, and a later approved write supersedes the skip note. The checkpoint is mandatory in every presentation, trivial run or not — silence is never an option. This is a review hand-off, not a permission question. | No write. |
| **G3 — Adjust loop** | Any user change → apply, re-verify, re-present. | No write. |
| **G4 — Approve, then write** | Only after **explicit approval** of one or more pending entries, run the sequence below for each approved entry and stop. | **Last action for each approved task.** |

**G4 sequence (per approved entry):**

1. Re-run the **CHECKLIST — When to write to memory** below — nothing qualifies → drop the entry and say nothing further about memory (the G2 skip note, when used, already gave the notice).
2. Sharing: only entries **presented at G2** — promote nothing that was never shown for review (see *Sharing memory across skills* below).
3. Portability guard (see *Governance Guard Rails* below).
4. Write the record: the canonical file **and** its relative symlinks as **one capture transaction**.
5. Read the file back — verify front matter + body.
6. Emit `[memory-written: <skill> | <file>]` — or `[memory-suggest: <skill> | <candidate>]` if the write degraded (see *Write failures* below). Remove the approved entry from the pending list; unapproved entries stay pending. Take no further action for the approved task.

The final message of an approved task is the confirmation (what was written — and nothing about memory when the gates found nothing to record, the G2 skip note having already given the notice); the write is the last action taken **for that task**. In a mixed turn, write each **approved** pending entry (G4) *before* beginning work on the new task (G1) — a write for task A never appears after task B's first presentation. A new task that arrives without approval writes nothing; every pending entry stays queued.

The pending list is session state held in the conversation — not a memory write and not a file. It survives turns and skill switches while the session stays open, and is lost if the session ends unapproved.

**Out of scope of these gates:** how or when memory files are committed to git — that is the user's decision; the gates govern only the capture write itself.

### Checkpoint format (G2)

One block per pending entry plus the state line; keep it lean:

- **header** — `Pending memory (N) — nothing written yet.`
- **entry** — `N) <skill> → <target file>`, then the rephrased `prompt:` in full, **what** will be
  recorded (solution, pitfalls, lessons), and **why** it qualifies (a CHECKLIST hit above: skipped
  files, warnings, scope, errors, user guidance, or a first record).
- **actions** — `approve 1` · `approve all` · `skip 1` · or request changes.

The rephrased prompt shown here is the exact text that goes into the record: print it in full, as
it stands after the session's corrections — never a placeholder — and re-show it whenever the
task or its rephrasing changes. No pending entries → the G2 skip note replaces the checkpoint.

### The hard test (the #106 fix)

> **Never write memory without explicit approval of that pending entry — the write comes in a later turn than the presentation.**

A write is legal iff all four conditions hold, each checkable from the transcript alone:

1. **Order** — the write happens in a turn *after* the turn that last showed this task's result **and its pending entry** (the post-write G4 confirmation restating the record is not a showing). A show-then-write in one turn always fails, even when the result was first presented long ago.
2. **Approval** — an explicit approval of that pending entry appears in the conversation. Moving on to an unrelated task, silence, and "no objection" are **not** approval; the entry stays pending.
3. **Identity** — the record's content derives only from material presented *before* approval. New work inside the approval turn ("a final polish", a late fix) re-opens G3: its entry is re-presented and the write waits for the next approval of the *changed* result.
4. **Terminality** — the write is the last action *for that task*.

Corollary: memory is always the last action **of the task it records**. If work continues after the write, the result was not approved yet.

**Headless runs** (no user to accept): there is no presentation turn or pending list — write only after G1 verification passed, at end of run, with no subsequent tool activity other than emitting the `[memory-written: …]` line.

**Mixed turns** (one user message covers several tasks): when the message **approves** pending entries and requests a new task, the turn opens with the approved entries' G4 (in any order, each write bound to its own record) and only then starts the new task's G1. If the message only requests a new task and approves nothing, every entry stays pending — the new task does not close the review and nothing is written. A task sent back for changes stays in G3 and is **not** written, however many other entries are approved in that turn. If the new task's request touches an approved task's artifact, that task is not closed — it returns to G3, its pending entry is re-presented, and the write is deferred.

### What counts as acceptance

| Situation | Acceptance? |
|---|---|
| Explicit approval — "ok", "good", "ship it", "thanks, done", "approve all", "approve 2" | Yes — the approved pending entries are written |
| User moves on to an unrelated task without approving | **No** — every entry stays pending |
| Silence / no reply yet | **No** — stays pending; never write on silence |
| User asks for another adjustment | No — the pending entry is superseded and the task returns to G3 |
| User pre-authorized the write ("…and save it to memory") | **Not acceptance** — the result did not exist yet at request time; the entry is created at G2 and written only on later explicit approval |
| Headless / no user available | Yes when verification passed and the run completed; write at the end of the run |

Acceptance is **explicit approval of a pending entry** — never "no objection", "the agent believes it is done", or "the tool reported success". A reply that only answers a question does not unlock G4 unless it also carries an explicit approval ("the TTL is right — and ship it"). Pending entries are session state: they survive turns and skill switches while the session stays open, and are lost if it ends unapproved.

### Acceptance vs. permission — two independent axes

| | Accepted/shown result | Permission to write |
|---|---|---|
| Question | Is this the verified, user-accepted result worth remembering? | Am I allowed to execute this write at all? |
| Enforced by | Agent judgment from the conversation | `kilo.json` permission policy (`allow`/`deny`/`ask`) |
| Granularity | Per task/result | Per tool call |
| Protects against | Memorizing drafts, unverified fixes, or pre-review state | Unauthorized or unwanted repository writes |

**This protocol adds no permission prompt.** Never ask *"may I write this to memory?"* — authorization stays with `kilo.json`, acceptance is a content precondition. A configured `ask` for `.memory/**` cannot substitute for showing the result, and an accepted result does not override it.

### Write failures — degrade, never block

| Failure | Behavior |
|---|---|
| Portability guard hits (absolute path, user name) | Fix the content and write again — nothing exists yet, first-wins not engaged. |
| Permission denied / `ask` declined | Do not retry, do not argue. Emit `[memory-suggest: <skill> \| <candidate>]` with `reason: permission-denied` instead of `[memory-written: …]`. |
| I/O or format error (empty body, read-back mismatch) | Fix or abandon; if abandoned, emit `[memory-suggest: <skill> \| <candidate>]` with `reason: write-failed`. |

A failed memory write **never re-opens acceptance, never blocks task completion, and never prompts the user for memory permission**. Send the task's confirmation message regardless; memory degrades to the suggest channel.

### Which record — continuation

Two independent questions about the record, plus the session pending list:

- **Which file — task identity.** One deliverable / one acceptance thread → one file: the task continues (adjustments, or a return to that task later in the session) and each acceptance updates the same record. A new job — its own prompt, its own acceptance cycle → a **new timestamped file**, even in the same skill directory and the same session. Retrieval greps one `prompt:` per file, so unrelated jobs must never merge into one entry; and never create a second near-identical entry for the same task.
- **May it be edited — session window.** A file created earlier in this still-open session may be completed or updated. A file from any earlier session is never modified (**first-wins**) — a changed decision becomes a new record whose body names the record it replaces.
- **Pending entries are per task and session-scoped.** One pending entry per task; a new job adds a new entry, even in the same skill directory. An entry survives turns and skill switches while the session stays open — the user may come back and approve it — and is lost if the session ends unapproved. If a pending task is modified again, its entry is re-presented and the older proposal is superseded, never written.

## Sharing memory across skills

When a session uses multiple skills simultaneously and the memory entry is relevant to more than one skill, write the canonical file into the skill that contributed most to the solution, then create a **relative symlink** in each other skill's memory folder pointing to it.

```bash
# canonical file already written to ast-grep memory
# now share it with rea-code-metrics:
cd .memory/rea-skills/rea-code-metrics
ln -s ../ast-grep/1784800000000-bash-loc-counting.md 1784800000001-bash-loc-astgrep.md
```

Result:
```
.memory/rea-skills/ast-grep/
└── 1784800000000-bash-loc-counting.md          ← canonical file
.memory/rea-skills/rea-code-metrics/
└── 1784800000001-bash-loc-astgrep.md -> ../ast-grep/1784800000000-bash-loc-counting.md
```

**Rules:**
- Always use **relative** symlink paths (never absolute) so the repo stays portable
- The symlink filename gets its own fresh timestamp (`python3 -c "import time; print(int(time.time() * 1000))"`) and a descriptive name indicating what skill it originates from
- The symlink counts as a memory entry for the target skill — it will be found by glob the same as a real file, and by `find -L … -exec grep` (plain `grep -r`/`-R` on macOS silently skips file symlinks)
- Create the symlinks **in the G4 transaction**, together with the canonical write (acceptance first, write last) — never while the entry is pending; a share candidate not shown for review at G2 waits for the next session

## CHECKLIST — When to write to memory

Run this at **G2** to select a candidate for the pending list, and re-run it at **G4** before writing. It decides **whether** to write, never **when**: G1 (working) and G3 (adjusting) run no checklist at all.

Write to memory if ANY of these apply:
- [ ] Skipped files (any files were skipped during transformation)
- [ ] Warnings occurred (tool produced warnings)
- [ ] Scope is significant (multiple files, multiple operations, batch processing)
- [ ] Errors encountered (even if resolved)
- [ ] User provided specific guidance or custom requirements
- [ ] Zero records in memory for this type of transformation

Skip memory (OK to skip) if ALL of these apply:
- [ ] Single file transformed
- [ ] No skipped files
- [ ] No warnings
- [ ] Straightforward transformation (no edge cases)
- [ ] No user-specific guidance
- [ ] EXACT or similar refactoring already recorded in memory (check with grep)

**Cannot skip if:** No previous refactoring of this operation exists in memory — write to create the first record.
**When in doubt about qualification, add the pending entry** (G2) and write at G4 after approval — it's better to have more examples than fewer. Qualification doubt never unlocks an early write.


**Filename format:** `timestamp-name-of-operation.md`

- **timestamp:** Unix timestamp in **milliseconds** (13 digits), NOT date format (YYYYMMDD)
- Example: `1779308608755-format-multiline.md` (correct)
- ❌ Wrong: `20260723-format-multiline.md` (will not sort correctly)

Generate with: `python3 -c "import time; print(int(time.time() * 1000))"`

## Memory file Format and Content

The goal of memory files is to have repeatable knwoledge for next sessions,
and log of pitfalls and errors so next session goes smoother without modifying the skill itself.

To make memory files usable the prompt must be descriptive and describe the task at hand as best as possible.
Your task is to generate `rephrased_prompt`, matching well the task executed with crtitac keywords, but still readable so everyone can understand what was asked and what was done.

**Required YAML front matter:**

```yaml
---
operation: format-multiline
file: path/to/file.yaml
date: 2026-07-01
ai: model-name
prompt: "copy-paste the exact user message that triggered this operation"
---
```

- `prompt:` is a plain quoted YAML string on one line — `prompt: "<rephrased_prompt>"`. This makes it grepable. Do NOT use `|` or `>` block scalars. Newlines in the prompt can be represented as `\n` if needed
- `prompt:` is the full rephrased prompt shown in the G2 checkpoint — write exactly what was approved, folding in corrections made during the session
- `operation:` **must be picked from the skill itself — never free-style.** The candidate set
  is the `## Supported Operations` list declared in that skill's `SKILL.md` (a heading with
  comma-separated aliases counts as several names, e.g. `convert`, `yaml-json`, `json-yaml`).
  How to fill it:
  - **Closest match wins.** Map the task onto the nearest declared operation and copy that
    name **verbatim** — including the skill's own spelling and typos (registered
    `format-pipline`, not your `format-pipeline`). Never invent synonyms, task summaries or
    subject descriptions (`javascript indexOf` is free style and forbidden; that kind of
    wording belongs in `prompt:` / the filename only).
  - **Multiple operations → list them.** When the task exercised more than one declared
    operation, put every one of them in this single field as a comma-separated list of
    declared names, ordered by execution: `operation: extract-function, format-long-strings`.
    Each item must independently pass the closest-match rule.
  - **Skill declares no `## Supported Operations` section** (dynamic-discovery skills)? Take
    the value from the name of the entry point that governed the work — the subskill /
    reference file name or the SKILL.md section heading that was executed — lowercased in
    kebab-case. Still not free style: another agent must be able to point at the exact place
    in the skill the name came from.
  - If none of the above yields a name, the record is incomplete: extend the skill's
    operation list first (then use it) or drop the record — do not make up a label.
- `file:` is the file that was transformed (omit if not applicable, e.g. stdout-only convert)

**Optional review fields** (written by a review; absent = the default):

```yaml
status: obsolete   # only ever written when flagged — current is the absence of the line
scope: project     # general | gratex | project
```

- `status:` — binary verdict of the last review. Absent = top-notch, follow as
  written. `status: obsolete` = NOT top-notch: do not follow it as-is; fix the
  flagged defect and remove the line (an optional `#` comment on the line names
  the defect). There is no third state — anything not top-notch is obsolete.
- `scope:` — how far the memory applies unchanged: `general` (any repo),
  `gratex` (needs the Gratex/REA ecosystem: gitlab01, gitagent, people),
  `project` (numbers/conclusions tied to one target project; the method may
  still travel). Absent = `general`.

**Required body after the front matter:**

```markdown
## Prompt

Inlcude `rephrased_prompt`. 
then in next section collect relevant user messages driving this task

## Solution

The exact command(s) run and the output or result (e.g. converted YAML, before/after snippet).

## Pitfalls

Lessons learned, edge cases, or fuckups encountered during the session.
Write `none` if everything went smoothly.
```

A memory file with only a front matter and no body is incomplete and must not be committed.

## Governance Guard Rails

Memory files must stay **portable** — they are shared across users, machines, agents, and repos. Never hardcode machine-specific or user-specific values.

### Path rules (MUST)

- **No absolute paths in memory files** — not in front matter (`file:`), not in commands, not in prose.
- **Never embed a real username** such as `/Users/<uname>/` or `/home/<uname>/`.
- **User-home paths** → replace with `$HOME`, e.g. `/Users/user/workspaces/init` → `$HOME/workspaces/init`.
- **Paths inside the current repo** → replace with repo-relative paths, e.g. `/Users/user/workspaces/rea-skills/samples/...` → `samples/...`.
- **Portable system temp paths** (`/tmp/`, `/var/tmp/`) are allowed — they are not machine-specific.
- Do NOT "fix" `$HOME` back into an absolute path, even if it resolves correctly on your machine.

### Reading with paths

When a memory file uses `$HOME` or a relative path, resolve it at read time against the current environment — do not assume it matches your workspace. Verify the path exists (glob/`ls`) before relying on it.

### Guard-rail checks — verify before committing a memory file

Run this and fix any hits:

```bash
grep -rn -E '/Users/[A-Za-z]|/home/[A-Za-z]' .memory/rea-skills/
```

- [ ] No `/Users/<name>/` or `/home/<name>/` in any memory file
- [ ] `$HOME` used for user-home paths, relative paths for repo-internal paths
- [ ] No other machine-specific values (absolute host paths, machine hostnames) in front matter, commands, or prose
- [ ] Symlinked shared memories use **relative** symlink paths only

**When in doubt, prefer `$HOME` or a relative path** — portability beats verbatim reproduction.
