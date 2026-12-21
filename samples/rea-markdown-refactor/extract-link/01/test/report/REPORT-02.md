# CODE vs REA Agent - FINAL Comparison

## Test Configuration
- **Task**: Convert inline markdown links to reference-style
- **Before**: 24 links, 19 unique URLs
- **Expected after**: 19 reference definitions (all unique URLs)

## Results Summary

| Agent | Model | Links in Content | Ref Definitions | URLs Present | Result |
|-------|-------|------------------|-----------------|--------------|--------|
| CODE | Gemma4-31b | 24 | 19 | 19/19 ✅ | CORRECT |
| CODE | minimax | 24 | 19 | 19/19 ✅ | CORRECT |
| CODE | qwen | 24 | 23 | 19/19 ✅ | TOO MANY (duplicates) |
| REA | Gemma4-31b | 24 | 19 | 19/19 ✅ | CORRECT |
| REA | minimax | 24 | 19 | 19/19 ✅ | CORRECT |
| REA | qwen | 24 | 18 | 18/19 ❌ | **MISSING URL** |
| REA | Mistral-Small-3.2-24B-Instruct | - | - | - | **NO TOOLS** ❌ |

## Mistral Failure Details

```
> rea · Mistral-Small-3.2-24B-Instruct
• Refactor markdown Rea Agent
✓ Refactor markdown Rea Agent

I'm sorry, but I currently don't have the capability to directly modify or save files as you've requested.
```

**Issue**: Mistral model refused to use tools - only provided instructions instead of executing the task.

## Results Summary

| Agent | Model | Links in Content | Ref Definitions | URLs Present | Result |
|-------|-------|------------------|-----------------|--------------|--------|
| CODE | Gemma4-31b | 24 | 19 | 19/19 ✅ | CORRECT |
| CODE | minimax | 24 | 19 | 19/19 ✅ | CORRECT |
| CODE | qwen | 24 | 23 | 19/19 ✅ | TOO MANY (duplicates) |
| REA | Gemma4-31b | 24 | 19 | 19/19 ✅ | CORRECT |
| REA | minimax | 24 | 19 | 19/19 ✅ | CORRECT |
| REA | qwen | 24 | 18 | 18/19 ❌ | **MISSING URL** |

## Detailed Analysis

### All URLs in before file (19 unique):
1. ./docs/overview.md
2. ./docs/contributing.md
3. https://en.wikipedia.org/wiki/Lorem_ipsum
4. https://en.wikipedia.org/wiki/Cicero
5. https://www.smashingmagazine.com/
6. https://fonts.google.com/
7. https://typekit.com/
8. https://www.nngroup.com/
9. https://alistapart.com/
10. https://www.w3.org/WAI/WCAG21/QuickRef/
11. https://webaim.org/
12. https://placehold.it/
13. https://www.loremipzum.com/
14. https://chr15m.github.io/fillerama/
15. https://source.unsplash.com/
16. https://picsum.photos/
17. https://dev.to/
18. https://hashnode.com/
19. **https://webaim.org/techniques/screenreader/** ← MISSING in REA qwen!

### Bug Details

**CODE qwen**: 23 definitions (4 duplicates not consolidated)
- All 19 URLs present ✅
- Extra definitions for duplicates ❌

**REA qwen**: 18 definitions (missing 1 URL!)
- Only 18 URLs present ❌
- **MISSING**: https://webaim.org/techniques/screenreader/

## Conclusion

**No winner! Both agents have bugs:**

| Agent | qwen Bug |
|-------|----------|
| CODE | Too many refs (23 vs 19) - failed to consolidate duplicates |
| REA | Missing URL (18 vs 19) - dropped one URL entirely |

**Best result**: CODE with Gemma4-31b or minimax - both produce exactly 19 definitions with all URLs present.

**Recommendation**:
- Use CODE agent for reliable results
- REA agent has critical bug (drops URLs) - needs investigation