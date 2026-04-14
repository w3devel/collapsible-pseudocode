import { CodeNode, NodeKind } from './model';

/**
 * Build a deterministic one-line summary for a code node.
 *
 * @param kind    - The node kind.
 * @param name    - The primary identifier.
 * @param meta    - Additional key/value pairs extracted from the AST.
 */
export function buildSummary(
  kind: NodeKind,
  name: string,
  meta: Record<string, string>,
): string {
  const params = meta.params ?? '';
  const ret = meta.returnType ? `: ${meta.returnType}` : '';

  switch (kind) {
    case NodeKind.Function:
      return `fn ${name}(${params})${ret}`;

    case NodeKind.ArrowFunction:
      return `fn ${name}(${params})${ret}`;

    case NodeKind.Method:
      return `method ${name}(${params})${ret}`;

    case NodeKind.Class:
      return meta.extends
        ? `class ${name} extends ${meta.extends}`
        : `class ${name}`;

    case NodeKind.Interface:
      return meta.extends
        ? `interface ${name} extends ${meta.extends}`
        : `interface ${name}`;

    case NodeKind.If:
      return `Branch on ${meta.condition ?? '…'}`;

    case NodeKind.For:
      return `Loop [${meta.init ?? ''}; ${meta.condition ?? ''}; ${meta.incrementor ?? ''}]`;

    case NodeKind.ForOf:
      return `Loop over ${meta.expression ?? '…'}`;

    case NodeKind.ForIn:
      return `Loop keys of ${meta.expression ?? '…'}`;

    case NodeKind.While:
      return `Loop while ${meta.condition ?? '…'}`;

    case NodeKind.DoWhile:
      return `Do-while ${meta.condition ?? '…'}`;

    case NodeKind.Switch:
      return `Switch on ${meta.expression ?? '…'}`;

    case NodeKind.Try:
      return meta.hasFinallyBlock === 'true'
        ? 'Try / catch / finally'
        : 'Try / catch';

    case NodeKind.Variable:
      return meta.init
        ? `${meta.keyword ?? 'let'} ${name} = ${meta.init}`
        : `${meta.keyword ?? 'let'} ${name}`;

    case NodeKind.Return:
      return meta.expression ? `Return ${meta.expression}` : 'Return';

    case NodeKind.Expression:
      return meta.text ?? name;

    default:
      return name;
  }
}

/**
 * Build a numbered step-list from a node's children.
 * Used as the `detail` field on function / block nodes.
 */
export function buildStepList(children: CodeNode[]): string {
  if (children.length === 0) return '';
  return children.map((c, i) => `${i + 1}. ${c.summary}`).join('\n');
}
