# Dash/asterisk-prefixed inline links — regression fixture

A link whose opening `[` is immediately preceded by a list marker character
(`-`, `*`) with no separating space is a valid CommonMark inline link and must
be reported by `markdown-inline-links`:

- [D2](https://example.com/d2)
-[D1](https://example.com/d1)
*[D3](https://example.com/d3)

The current fork grammar drops a link when its `[` is immediately preceded by
`-` or `*` (no space): D1 and D3 are lost, only D2 survives. This test
documents that bug and turns green once the extractor is fixed.
