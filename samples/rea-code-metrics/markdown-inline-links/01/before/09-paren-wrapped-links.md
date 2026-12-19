# Paren-wrapped inline links — regression fixture

In CommonMark, an inline link that is wrapped in parentheses or brackets is a
valid link and must be reported by `markdown-inline-links`:

- Paren-wrapped, closing paren immediately after the link: ([A1](https://example.com/a1))
- Paren-wrapped, punctuation after the link: ([A2](https://example.com/a2).)
- Paren-wrapped, more text after the link: ([A3](https://example.com/a3) and more)
- Bare link with a trailing paren: [A4](https://example.com/a4))
- Plain inline link: [A5](https://example.com/a5)
- Two links in parens, semicolon-separated: ([A6](https://example.com/a6); [A7](https://example.com/a7))
- Two links in parens, space-separated: ([A8](https://example.com/a8) [A9](https://example.com/a9))
- Link wrapped in square brackets: [[A10](https://example.com/a10)]

Every one of A1–A10 is a valid CommonMark inline link and ALL of them must be
reported. The current fork grammar drops any link whose opening `[` is
immediately preceded by `(` or `[` (see spec.js), so this test documents that
bug and turns green once the extractor is fixed.
