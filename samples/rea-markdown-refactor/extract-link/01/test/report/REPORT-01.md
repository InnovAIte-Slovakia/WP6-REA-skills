# Extract-Link Refactoring - Model Comparison Report

## Test Configuration
- **Task**: Convert inline markdown links `[text](url)` to reference-style `[text][ref]`
- **Sample**: `before/sample.md` - 24 links, 19 unique, 5 duplicate URLs
- **Agent**: code (skills denied)
- **Models tested**: Gemma4-31b, minimax-m2.5, qwen3-coder-next

## Results Summary

| Model | LOC | Characters | Avg Line | Ref Definitions | Duplicates Consolidated |
|-------|-----|------------|----------|-----------------|------------------------|
| Before | 56 | 5,063 | 90.4 | 0 (inline) | N/A |
| **Gemma4-31b** | 77 | 5,473 | 71.0 | **19** | ✅ Yes |
| **minimax-m2.5** | 76 | 5,535 | 72.8 | **19** | ✅ Yes |
| **qwen3-coder-next** | 81 | 5,802 | 71.6 | **23** | ❌ No |

## Metrics Comparison

| Metric | Before | Gemma4-31b | minimax | qwen |
|--------|--------|------------|---------|------|
| LOC | 56 | 77 | 76 | 81 |
| Characters | 5,063 | 5,473 | 5,535 | 5,802 |
| Avg Line Length | 90.4 | 71.0 | 72.8 | 71.6 |
| Total Links | 24 | 24 | 24 | 24 |
| Reference Definitions | 0 | 19 | 19 | 23 |
| Duplicate Links | 5 | 0 | 0 | 4 |

## Analysis

### Gemma4-31b ✅
- **Reference definitions**: 19 (optimal - 24 - 5 = 19)
- **Performance**: Good consolidation of duplicate URLs
- **Output quality**: Clean numeric references

### minimax-m2.5 ✅
- **Reference definitions**: 19 (optimal)
- **Performance**: Correctly consolidated all duplicates
- **Output quality**: Similar to Gemma4-31b

### qwen3-coder-next ❌
- **Reference definitions**: 23 (should be 19)
- **Performance**: Failed to consolidate 4 duplicate URL pairs
- **Issues**:
  - Created separate refs for same URLs (e.g., `[dev]` and `[dev-posts]` both pointing to `https://dev.to/`)
  - Highest LOC (81) due to more reference definitions

## Duplicate Handling Details

| URL | Gemma4-31b | minimax | qwen |
|-----|------------|---------|------|
| en.wikipedia.org/Lorem_ipsum | [ref] | [ref] | [ref] (2x) |
| smashingmagazine.com | [ref] | [ref] | [ref] (2x) |
| alistapart.com | [ref] | [ref] | [ref] (2x) |
| w3.org/WAI/WCAG21/QuickRef | [ref] | [ref] | [ref] (2x) |
| webaim.org | [ref] | [ref] | [ref] (2x) |
| dev.to | [ref] | [ref] | [ref] (2x) |

## Conclusion

**Winner**: Gemma4-31b and minimax-m2.5 (tied)
- Both correctly consolidated duplicates (19 ref definitions)
- Similar output quality and LOC

**Loser**: qwen3-coder-next
- Failed to consolidate duplicates (23 ref definitions)
- Highest character count and LOC
- Would benefit from skill guidance to understand deduplication requirements

**Recommendation**: For extract-link refactoring without skills, use Gemma4-31b or minimax-m2.5 for optimal results.