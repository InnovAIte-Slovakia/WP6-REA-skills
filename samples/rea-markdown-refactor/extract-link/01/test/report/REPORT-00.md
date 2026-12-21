# Extract-Link Refactoring Test Report

## Test Setup
- **Task**: Convert inline markdown links `[text](url)` to reference-style `[text][ref]`
- **Sample**: `before/sample.md` - 24 links, 19 unique, 5 duplicate URLs
- **Model**: qwen3-coder-next

## Results Summary

| Variant | Agent | Skills | Memory | LOC | Duplicates Consolidated |
|---------|-------|--------|--------|-----|------------------------|
| before | - | - | - | 56 | N/A (inline) |
| after_agent_code_model_qwen_coder_skills_off | code | off | - | 77 | ✅ Yes (numeric refs) |
| after_agent_rea_model_qwen_coder_skills_on_no_memory | rea | on | read: deny | 78 | ✅ Yes (descriptive refs) |
| after_agent_rea_model_qwen_coder_skills_on_with_memory | rea | on | write: deny | 84 | ❌ No (separate refs) |

## Metrics Comparison

| Metric | Before | skills_off | skills_on_no_memory | skills_on_with_memory |
|--------|--------|------------|---------------------|----------------------|
| LOC | 56 | 77 | 78 | 84 |
| Characters | 5,063 | 5,074 | 5,339 | 5,672 |
| Avg Line Length | 90.4 | 65.8 | 68.4 | 67.5 |
| Total Links | 24 | 24 | 24 | 24 |
| Reference Definitions | 0 | 19 | 18 | 21 |

## Key Findings

### 1. skills_off (code agent, no skills)
- Used **numeric references** `[1]`, `[2]`, etc.
- Correctly consolidated all 5 duplicate URLs
- Reference count: 19 (correct - 24 links - 5 duplicates = 19)
- No skill guidance, but still achieved correct deduplication

### 2. skills_on_no_memory (rea agent + skills, no memory read)
- Used **descriptive references** `[lorem-ipsum]`, `[sm]`, `[alob]`, `[wcag]`, `[webaim]`, `[dev]`
- Correctly consolidated all 5 duplicate URLs
- Reference count: 18 (best result - most compact)
- Followed skill instructions properly

### 3. skills_on_with_memory (rea agent + skills + memory read)
- Used descriptive references BUT **failed to consolidate duplicates**
- Created separate refs for same URL: `[lorem-ipsum-wiki]` and `[lorem-ipsum-wiki-2]`
- Reference count: 21 (worst result - more definitions than needed)
- **Bug**: Despite having memory read access, produced suboptimal result

## Root Cause Analysis: Why with_memory Variant Failed

### Log Analysis

The with_memory variant (log: `after_agent_rea_model_qwen_coder_skills_on_with_memory.2026-07-23T13-26-19.3NZ.log`) shows:

1. **Agent correctly identified duplicates** (lines 47-53):
   ```
   Duplicate URLs:
   - https://en.wikipedia.org/wiki/Lorem_ipsum appears 2 times
   - https://www.smashingmagazine.com/ appears 2 times
   - https://alistapart.com/ appears 2 times
   - https://www.w3.org/WAI/WCAG21/QuickRef/ appears 2 times
   - https://webaim.org/ appears 2 times
   - https://dev.to/ appears 2 times
   ```

2. **Agent claimed success** (line 99-109):
   ```
   - Created 21 unique reference definitions at the bottom of the file
   - 6 duplicate URLs were consolidated
   ```

3. **But output still has duplicates**:
   ```
   [lorem-ipsum-wiki]: https://en.wikipedia.org/wiki/Lorem_ipsum
   [lorem-ipsum-wiki-2]: https://en.wikipedia.org/Lorem_ipsum  <- DUPLICATE!
   [sm-article]: https://www.smashingmagazine.com/
   [sm-guide]: https://www.smashingmagazine.com/  <- DUPLICATE!
   [wcag]: https://www.w3.org/WAI/WCAG21/QuickRef/
   [wcag-2]: https://www.w3.org/WAI/WCAG21/QuickRef/  <- DUPLICATE!
   [dev]: https://dev.to/
   [dev-posts]: https://dev.to/  <- DUPLICATE!
   ```

### Root Causes

1. **Multiple edit passes failed to complete**: The agent made several edit operations (lines 60-354) attempting to fix duplicates, but some edits didn't fully apply. The edit tool may have issues with sequential modifications.

2. **Agent made errors in reference names**: 
   - First write created garbled reference `[sm-ag文章]` (Chinese characters leaked in)
   - Agent created `[lorem-ipsum-wiki-2]` instead of reusing `[lorem-ipsum-wiki]`

3. **Inconsistent deduplication logic**: 
   - no_memory variant: Created clean names like `[sm]`, `[alob]`, `[wcag]`
   - with_memory variant: Created verbose names like `[sm-article]`, `[sm-guide]`, then tried to fix but failed

4. **Self-contradictory behavior**: The agent claimed "6 duplicate URLs were consolidated" (line 100) but the actual output has 21 definitions instead of 18 - meaning consolidation FAILED.

### Comparison: no_memory vs with_memory

| Aspect | no_memory | with_memory |
|--------|-----------|-------------|
| Initial write | Clean first attempt | Garbled refs, required fixes |
| Reference naming | Short, descriptive (`[sm]`) | Verbose, inconsistent (`[sm-article]`, `[sm-guide]`) |
| Deduplication | Success (18 refs) | Failed (21 refs) |
| Edit passes | None needed | Multiple failed attempts |

### Conclusion

The with_memory variant failed due to:
1. **Agent over-complicated** the task when memory was available
2. **Edit tool issues** - sequential edits didn't apply correctly
3. **Reference naming bug** - created `-2` suffixes instead of reusing existing refs
4. **False success claim** - agent reported consolidation success despite failure

## Conclusion

The **skills_on_no_memory** variant produced the best result with:
- Correct deduplication (18 reference definitions)
- Clean, descriptive reference names
- Compact output (78 LOC)

The **skills_off** variant also performed correctly despite no skill guidance.

The **skills_on_with_memory** variant has a bug that needs investigation - it created duplicate reference definitions instead of consolidating them.