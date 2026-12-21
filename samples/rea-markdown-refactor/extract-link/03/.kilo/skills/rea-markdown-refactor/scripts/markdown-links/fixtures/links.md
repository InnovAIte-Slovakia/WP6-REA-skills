# Link fixture

Inline [docs](https://example.com/docs) and [docs again](https://example.com/docs).

Inline image ![logo](https://example.com/logo.png).

Autolinks <https://example.com/auto> and <mailto:team@example.com>.

Full reference [guide][guide-ref], collapsed [guide-ref][], shortcut [guide-ref].

Reference image ![diagram][diagram-ref] and collapsed image ![diagram-ref][].

Definition with a title [titled][title-ref].

Destination with a space [spaced][space-ref].

Inline code `[not a link](https://example.com/inline-code)` must be skipped.

```bash
echo "[code block link](https://example.com/code-block)"
echo "[guide-ref] is literal here"
```

[guide-ref]: https://example.com/guide
[diagram-ref]: https://example.com/diagram.png "Diagram title"
[title-ref]: https://example.com/titled "Titled destination"
[space-ref]: <./with space.md>
