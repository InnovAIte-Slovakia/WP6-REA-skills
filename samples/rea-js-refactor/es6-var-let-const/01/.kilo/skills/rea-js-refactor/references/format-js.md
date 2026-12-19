# format-js — reference

To make code more readable, no lines shall exceed reasonable limit length.
Important codes cannot be buried at the end of lines.

## Examples

Before:
```javascript
console.log(JSON.stringify(require(path.resolve(process.cwd(), moduleFile))));
```

After:
```javascript
console.log(
	JSON.stringify(
		require(
			path.resolve(process.cwd(), moduleFile)
		)
	)
);

```

