import * as ts from 'typescript';
import { CodeNode, NodeKind } from './model';
import { buildSummary, buildStepList } from './summarizer';

// ─── helpers ────────────────────────────────────────────────────────────────

const MAX_EXPR_LEN = 40;

function truncate(text: string, max: number = MAX_EXPR_LEN): string {
  const s = text.trim().replace(/\s+/g, ' ');
  return s.length <= max ? s : `${s.slice(0, max - 1)}…`;
}

function srcSlice(node: ts.Node, sf: ts.SourceFile, src: string, max?: number): string {
  return truncate(src.slice(node.getStart(sf), node.getEnd()), max);
}

function lineOf(pos: number, sf: ts.SourceFile): number {
  return sf.getLineAndCharacterOfPosition(pos).line + 1;
}

function startLine(node: ts.Node, sf: ts.SourceFile): number {
  return lineOf(node.getStart(sf), sf);
}

function endLine(node: ts.Node, sf: ts.SourceFile): number {
  return lineOf(node.getEnd(), sf);
}

function formatParams(
  params: ts.NodeArray<ts.ParameterDeclaration>,
  src: string,
  sf: ts.SourceFile,
): string {
  return params
    .map(p => {
      const nameText = p.name.getStart
        ? src.slice(p.name.getStart(sf), p.name.getEnd()).trim()
        : src.slice(p.name.pos, p.name.end).trim();
      const typeText = p.type
        ? ': ' + src.slice(p.type.getStart(sf), p.type.getEnd()).trim()
        : '';
      return nameText + typeText;
    })
    .join(', ');
}

function makeNode(
  kind: NodeKind,
  name: string,
  meta: Record<string, string>,
  children: CodeNode[],
  sl: number,
  el: number,
): CodeNode {
  const summary = buildSummary(kind, name, meta);
  const detail = buildStepList(children);
  return { kind, name, summary, detail, children, startLine: sl, endLine: el };
}

// ─── public API ─────────────────────────────────────────────────────────────

/**
 * Parse a TypeScript source string and return the top-level CodeNode tree.
 *
 * @param code     - Full source text of the TypeScript file.
 * @param fileName - Optional file name used by the TS compiler for diagnostics.
 */
export function parseTypeScript(
  code: string,
  fileName = 'file.ts',
): CodeNode[] {
  const sf = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    /* setParentNodes */ true,
    ts.ScriptKind.TS,
  );
  return parseStatements(sf.statements, sf, code);
}

// ─── statement list ──────────────────────────────────────────────────────────

function parseStatements(
  stmts: readonly ts.Statement[],
  sf: ts.SourceFile,
  src: string,
): CodeNode[] {
  const nodes: CodeNode[] = [];
  for (const stmt of stmts) {
    const n = parseStatement(stmt, sf, src);
    if (n) nodes.push(n);
  }
  return nodes;
}

function parseStatement(
  node: ts.Statement,
  sf: ts.SourceFile,
  src: string,
): CodeNode | null {
  if (ts.isFunctionDeclaration(node)) return parseFunctionDecl(node, sf, src);
  if (ts.isClassDeclaration(node)) return parseClassDecl(node, sf, src);
  if (ts.isInterfaceDeclaration(node)) return parseInterfaceDecl(node, sf, src);
  if (ts.isVariableStatement(node)) return parseVariableStmt(node, sf, src);
  if (ts.isIfStatement(node)) return parseIfStmt(node, sf, src);
  if (ts.isForStatement(node)) return parseForStmt(node, sf, src);
  if (ts.isForOfStatement(node)) return parseForOfStmt(node, sf, src);
  if (ts.isForInStatement(node)) return parseForInStmt(node, sf, src);
  if (ts.isWhileStatement(node)) return parseWhileStmt(node, sf, src);
  if (ts.isDoStatement(node)) return parseDoWhileStmt(node, sf, src);
  if (ts.isSwitchStatement(node)) return parseSwitchStmt(node, sf, src);
  if (ts.isTryStatement(node)) return parseTryStmt(node, sf, src);
  if (ts.isReturnStatement(node)) return parseReturnStmt(node, sf, src);
  if (ts.isExpressionStatement(node)) return parseExprStmt(node, sf, src);
  return null;
}

function parseBody(
  body: ts.Block | ts.Statement,
  sf: ts.SourceFile,
  src: string,
): CodeNode[] {
  if (ts.isBlock(body)) {
    return parseStatements(body.statements, sf, src);
  }
  const n = parseStatement(body as ts.Statement, sf, src);
  return n ? [n] : [];
}

// ─── individual parsers ──────────────────────────────────────────────────────

function parseFunctionDecl(
  node: ts.FunctionDeclaration,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const name = node.name?.text ?? '(anonymous)';
  const params = formatParams(node.parameters, src, sf);
  const returnType = node.type ? truncate(srcSlice(node.type, sf, src), 30) : '';
  const children = node.body ? parseBody(node.body, sf, src) : [];
  return makeNode(
    NodeKind.Function,
    name,
    { params, returnType },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseClassDecl(
  node: ts.ClassDeclaration,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const name = node.name?.text ?? '(anonymous)';
  const extendsClause = node.heritageClauses?.find(
    h => h.token === ts.SyntaxKind.ExtendsKeyword,
  );
  const extendsName = extendsClause
    ? truncate(srcSlice(extendsClause.types[0], sf, src), 30)
    : '';

  const children: CodeNode[] = [];
  for (const member of node.members) {
    if (ts.isMethodDeclaration(member) || ts.isConstructorDeclaration(member)) {
      children.push(parseMethodDecl(member, sf, src));
    }
  }

  return makeNode(
    NodeKind.Class,
    name,
    { extends: extendsName },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseMethodDecl(
  node: ts.MethodDeclaration | ts.ConstructorDeclaration,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const name = ts.isConstructorDeclaration(node)
    ? 'constructor'
    : ts.isIdentifier(node.name)
      ? node.name.text
      : truncate(srcSlice(node.name, sf, src), 30);

  const params = formatParams(node.parameters, src, sf);
  const returnType =
    !ts.isConstructorDeclaration(node) && node.type
      ? truncate(srcSlice(node.type, sf, src), 30)
      : '';

  const children = node.body ? parseBody(node.body, sf, src) : [];
  return makeNode(
    NodeKind.Method,
    name,
    { params, returnType },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseInterfaceDecl(
  node: ts.InterfaceDeclaration,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const name = node.name.text;
  const extendsClause = node.heritageClauses?.find(
    h => h.token === ts.SyntaxKind.ExtendsKeyword,
  );
  const extendsName = extendsClause
    ? truncate(srcSlice(extendsClause.types[0], sf, src), 30)
    : '';
  return makeNode(
    NodeKind.Interface,
    name,
    { extends: extendsName },
    [],
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseVariableStmt(
  node: ts.VariableStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode | null {
  const { declarations, flags } = node.declarationList;
  if (declarations.length === 0) return null;

  const keyword =
    flags & ts.NodeFlags.Const
      ? 'const'
      : flags & ts.NodeFlags.Let
        ? 'let'
        : 'var';

  // Handle only the first declarator for brevity.
  const decl = declarations[0];
  const name = ts.isIdentifier(decl.name)
    ? decl.name.text
    : truncate(srcSlice(decl.name, sf, src), 20);

  // Promote function / arrow function initialisers to function nodes.
  if (decl.initializer) {
    if (
      ts.isFunctionExpression(decl.initializer) ||
      ts.isArrowFunction(decl.initializer)
    ) {
      const fn = decl.initializer;
      const params = formatParams(fn.parameters, src, sf);
      const returnType = fn.type ? truncate(srcSlice(fn.type, sf, src), 30) : '';
      const kind = ts.isArrowFunction(decl.initializer)
        ? NodeKind.ArrowFunction
        : NodeKind.Function;
      const body = fn.body;
      const children = ts.isBlock(body)
        ? parseStatements(body.statements, sf, src)
        : [];
      return makeNode(
        kind,
        name,
        { params, returnType },
        children,
        startLine(node, sf),
        endLine(node, sf),
      );
    }
  }

  const init = decl.initializer
    ? truncate(srcSlice(decl.initializer, sf, src), 30)
    : '';
  return makeNode(
    NodeKind.Variable,
    name,
    { keyword, init },
    [],
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseIfStmt(
  node: ts.IfStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const condition = truncate(srcSlice(node.expression, sf, src));
  const thenChildren = parseBody(node.thenStatement, sf, src);
  const elseChildren = node.elseStatement
    ? parseBody(node.elseStatement, sf, src)
    : [];
  return makeNode(
    NodeKind.If,
    'if',
    { condition },
    [...thenChildren, ...elseChildren],
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseForStmt(
  node: ts.ForStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const init = node.initializer
    ? truncate(srcSlice(node.initializer, sf, src), 20)
    : '';
  const condition = node.condition
    ? truncate(srcSlice(node.condition, sf, src), 20)
    : '';
  const incrementor = node.incrementor
    ? truncate(srcSlice(node.incrementor, sf, src), 20)
    : '';
  const children = parseBody(node.statement, sf, src);
  return makeNode(
    NodeKind.For,
    'for',
    { init, condition, incrementor },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseForOfStmt(
  node: ts.ForOfStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const expression = truncate(srcSlice(node.expression, sf, src));
  const children = parseBody(node.statement, sf, src);
  return makeNode(
    NodeKind.ForOf,
    'for-of',
    { expression },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseForInStmt(
  node: ts.ForInStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const expression = truncate(srcSlice(node.expression, sf, src));
  const children = parseBody(node.statement, sf, src);
  return makeNode(
    NodeKind.ForIn,
    'for-in',
    { expression },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseWhileStmt(
  node: ts.WhileStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const condition = truncate(srcSlice(node.expression, sf, src));
  const children = parseBody(node.statement, sf, src);
  return makeNode(
    NodeKind.While,
    'while',
    { condition },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseDoWhileStmt(
  node: ts.DoStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const condition = truncate(srcSlice(node.expression, sf, src));
  const children = parseBody(node.statement, sf, src);
  return makeNode(
    NodeKind.DoWhile,
    'do-while',
    { condition },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseSwitchStmt(
  node: ts.SwitchStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const expression = truncate(srcSlice(node.expression, sf, src));
  const children: CodeNode[] = [];
  for (const clause of node.caseBlock.clauses) {
    children.push(...parseStatements(clause.statements, sf, src));
  }
  return makeNode(
    NodeKind.Switch,
    'switch',
    { expression },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseTryStmt(
  node: ts.TryStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const hasFinallyBlock = node.finallyBlock ? 'true' : 'false';
  const children = [
    ...parseStatements(node.tryBlock.statements, sf, src),
    ...(node.catchClause
      ? parseStatements(node.catchClause.block.statements, sf, src)
      : []),
    ...(node.finallyBlock
      ? parseStatements(node.finallyBlock.statements, sf, src)
      : []),
  ];
  return makeNode(
    NodeKind.Try,
    'try',
    { hasFinallyBlock },
    children,
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseReturnStmt(
  node: ts.ReturnStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const expression = node.expression
    ? truncate(srcSlice(node.expression, sf, src))
    : '';
  return makeNode(
    NodeKind.Return,
    'return',
    { expression },
    [],
    startLine(node, sf),
    endLine(node, sf),
  );
}

function parseExprStmt(
  node: ts.ExpressionStatement,
  sf: ts.SourceFile,
  src: string,
): CodeNode {
  const text = truncate(srcSlice(node.expression, sf, src));
  return makeNode(
    NodeKind.Expression,
    text,
    { text },
    [],
    startLine(node, sf),
    endLine(node, sf),
  );
}
