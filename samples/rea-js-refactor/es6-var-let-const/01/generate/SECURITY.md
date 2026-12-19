<!-- Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash -->

# Security

This directory redistributes **ancient, obsolete tooling** (`5to6-codemod@1.8.0`,
`jscodeshift@17.3.0` with a nested `jscodeshift@0.6.4`) as a replication-package
sample. It is effectively unmaintained upstream and its dependency tree carries
known vulnerabilities. **Install and run it at your own risk.**

Status 2026-12-10, after the non-breaking `npm audit fix` (browserslist 4.29.6,
brace-expansion 1.1.22, baseline-browser-mapping 2.11.43): **9 vulnerabilities
(5 moderate, 4 high)** remain, all inside the nested `5to6-codemod` subtree.
They are DoS/ReDoS-class flaws in old pattern-matching libraries, reachable only
through hostile patterns — we do not fix them because npm's only offered fix is a
breaking downgrade to `5to6-codemod@1.1.0`, and forced overrides would break the
tool. Re-check anytime with:

```bash
npm audit
```

Vulnerability tree (from the rea-audit `npm-audit-tree` skill; a number is that
node's own vulnerable instances plus the sum of its children):

```text
VULNERABILITY TREE — level 1 = every package declared in package.json (dependencies 2, devDependencies 0, optionalDependencies 0)
node number = own vulnerable INSTANCE (1 if that name@version is in npm audit nodes) + sum of children; branches without vulnerable instances are pruned; (0) = clean

5to6-codemod@1.8.0  (9)  [VULN:moderate]
└─ jscodeshift@0.6.4  (8)  [VULN:moderate]
   ├─ micromatch@3.1.10  (4)  [VULN:high]
   │  ├─ braces@2.3.2  (1)  [VULN:high]
   │  └─ snapdragon@0.8.2  (2)
   │     └─ source-map-resolve@0.5.3  (2)  [VULN:high]
   │        └─ decode-uri-component@0.2.2  (1)  [VULN:high]
   └─ temp@0.8.4  (3)  [VULN:moderate]
      └─ rimraf@2.6.3  (2)  [VULN:moderate]
         └─ glob@7.2.3  (1)  [VULN:moderate]
jscodeshift@17.3.0  (0)

SUMMARY
- declared packages: 2 (level-1 nodes)
- RED (≥1 vulnerable in subtree): 1 | clean: 1
- sum of level-1 counts (vulnerable NODE occurrences): 9
- distinct vulnerable packages covered: 9/9
- npm audit baseline: 9 vulnerable packages (5 moderate, 4 high)
```

*Generated/modified by AI Kilo Code 7.8.27-gratex-028, used model gti-litellm/mimo-2.6-flash*
