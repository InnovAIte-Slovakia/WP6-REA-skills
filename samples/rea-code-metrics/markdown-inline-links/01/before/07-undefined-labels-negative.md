# Undefined Labels and Footnotes (Negative Cases)

These look like links but have no matching definition and MUST NOT be reported:

A plain [TODO] in text.

A bracket note [note] without definition.

A numeric [1] without definition.

A footnote reference [^1] and another [^long-note].

An undefined full reference [ghost][no-such-def].

An undefined collapsed [undefined-collapsed][].

An undefined shortcut [undefined-shortcut].

An undefined reference image: ![ghost image][ghost-img].

These ARE real links (definition exists) and MUST be reported:

A defined full reference [real-ref].

A defined collapsed [real-collapsed][].

A defined shortcut [real-shortcut].

[real-ref]: https://example.com/real-ref
[real-collapsed]: https://example.com/real-collapsed
[real-shortcut]: https://example.com/real-shortcut
