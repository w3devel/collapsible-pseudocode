# collapsible-pseudocode

A VS Code extension that produces a **collapsible pseudocode outline** for TypeScript files — no LLM required.

## Packages

| Package | Description |
|---------|-------------|
| [`packages/core`](packages/core) | Language-agnostic node model, deterministic summarizer templates, and TypeScript AST parser |
| [`packages/vscode-extension`](packages/vscode-extension) | VS Code extension that shows the outline in the Explorer's **Pseudocode Outline** panel |

## How it works

The extension parses the active TypeScript file with the TypeScript compiler API and builds a hierarchical tree of `CodeNode` objects.  Each node receives a deterministic one-line summary:

| Construct | Summary template |
|-----------|-----------------|
| `function foo(a: T): R` | `fn foo(a: T): R` |
| Arrow / function expression | `fn name(…): R` |
| `class Dog extends Animal` | `class Dog extends Animal` |
| `interface Drawable` | `interface Drawable` |
| `if (x > 0)` | `Branch on x > 0` |
| `for (let i = 0; i < n; i++)` | `Loop [let i = 0; i < n; i++]` |
| `for (const item of list)` | `Loop over list` |
| `for (const k in obj)` | `Loop keys of obj` |
| `while (cond)` | `Loop while cond` |
| `do { … } while (cond)` | `Do-while cond` |
| `switch (expr)` | `Switch on expr` |
| `try/catch` | `Try / catch` |
| `try/catch/finally` | `Try / catch / finally` |
| `const x = 1` | `const x = 1` |

Functions and blocks also get a numbered **step-list** tooltip derived from their top-level statements.

## Getting started (development)

```bash
# Install all workspace dependencies
npm install

# Build both packages
npm run build

# Run core tests
npm test
```

Open the `packages/vscode-extension` folder in VS Code and press **F5** to launch the extension in the Extension Development Host.  Open any `.ts` file and expand the **Pseudocode Outline** view in the Explorer panel.

## Project structure

```
packages/
  core/
    src/
      model.ts        – CodeNode interface & NodeKind enum
      summarizer.ts   – deterministic summary & step-list builders
      parser.ts       – TypeScript AST → CodeNode tree
      index.ts        – public API
      __tests__/      – Jest tests
  vscode-extension/
    src/
      extension.ts    – VS Code activate / deactivate
      treeProvider.ts – TreeDataProvider backed by @collapsible-pseudocode/core
```
