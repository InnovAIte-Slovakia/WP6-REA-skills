# Grammar Test File

This file exercises the custom `tree-sitter-markdown-text` grammar across several
code-block shapes and edge cases.

## Bash fenced block (with language)

```bash
echo hello world
echo old
```

## Bare fenced block (no info_string)

```
printf 'no language\n'
```

## Python fenced block

```python
print("hello")
```

## Indented code block

    ls -la
    git status

## Runaway-emphasis edge case (bold directly before a bare fence)

**bold text**
```
whoami
```

## Heading with double underscore

## _build_log

Some trailing paragraph so corpus-style cases close cleanly.
