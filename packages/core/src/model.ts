/**
 * Kinds of code nodes recognised by the deterministic summarizer.
 */
export enum NodeKind {
  Function = 'Function',
  Method = 'Method',
  ArrowFunction = 'ArrowFunction',
  Class = 'Class',
  Interface = 'Interface',
  If = 'If',
  For = 'For',
  ForOf = 'ForOf',
  ForIn = 'ForIn',
  While = 'While',
  DoWhile = 'DoWhile',
  Switch = 'Switch',
  Try = 'Try',
  Variable = 'Variable',
  Return = 'Return',
  Expression = 'Expression',
  Other = 'Other',
}

/**
 * A single node in the hierarchical pseudocode outline.
 */
export interface CodeNode {
  /** The semantic kind of this node. */
  kind: NodeKind;
  /** Primary identifier (function name, variable name, etc.). */
  name: string;
  /** One-line deterministic summary shown as the tree item label. */
  summary: string;
  /** Multi-line detail: numbered step-list for functions / blocks with children. */
  detail: string;
  /** Structural children (nested functions, methods, inner control-flow). */
  children: CodeNode[];
  /** 1-based start line in the source file. */
  startLine: number;
  /** 1-based end line in the source file. */
  endLine: number;
}
