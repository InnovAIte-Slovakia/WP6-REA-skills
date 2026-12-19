# Links Inside Code Blocks (Negative Cases)

These links live inside code and MUST NOT be picked up by markdown-inline-links —
this is exactly what regex-based counters get wrong.

A fenced code block containing markdown-looking syntax:

```markdown
This is example syntax: [not a real link](https://should-be-ignored.example.com)
And an image too: ![also fake](https://should-be-ignored.example.com/img.png)
```

An indented code block:

    [still not a real link](https://should-be-ignored.example.com/indented)

Inline code containing link syntax: `[fake link](https://should-be-ignored.example.com/inline)` should also be ignored.

But this one, outside any code, is real: [a genuine link](https://real-link.example.com).
