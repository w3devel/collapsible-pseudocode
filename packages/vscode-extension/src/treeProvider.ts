import * as vscode from 'vscode';
import { parseTypeScript, CodeNode, NodeKind } from '@collapsible-pseudocode/core';

// Map each node kind to a VS Code ThemeIcon id.
const KIND_ICON: Record<NodeKind, string> = {
  [NodeKind.Function]: 'symbol-function',
  [NodeKind.ArrowFunction]: 'symbol-function',
  [NodeKind.Method]: 'symbol-method',
  [NodeKind.Class]: 'symbol-class',
  [NodeKind.Interface]: 'symbol-interface',
  [NodeKind.If]: 'git-branch',
  [NodeKind.For]: 'sync',
  [NodeKind.ForOf]: 'sync',
  [NodeKind.ForIn]: 'sync',
  [NodeKind.While]: 'sync',
  [NodeKind.DoWhile]: 'sync',
  [NodeKind.Switch]: 'list-unordered',
  [NodeKind.Try]: 'warning',
  [NodeKind.Variable]: 'symbol-variable',
  [NodeKind.Return]: 'arrow-right',
  [NodeKind.Expression]: 'symbol-misc',
  [NodeKind.Other]: 'circle-outline',
};

class CodeNodeItem extends vscode.TreeItem {
  constructor(public readonly node: CodeNode) {
    super(
      node.summary,
      node.children.length > 0
        ? vscode.TreeItemCollapsibleState.Collapsed
        : vscode.TreeItemCollapsibleState.None,
    );

    this.tooltip = node.detail
      ? new vscode.MarkdownString(`**${node.summary}**\n\n${node.detail}`)
      : node.summary;

    this.description = `L${node.startLine}`;
    this.iconPath = new vscode.ThemeIcon(KIND_ICON[node.kind] ?? 'circle-outline');
  }
}

export class CodeNodeTreeProvider
  implements vscode.TreeDataProvider<CodeNodeItem>
{
  private readonly _onDidChangeTreeData =
    new vscode.EventEmitter<CodeNodeItem | undefined | void>();

  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  refresh(): void {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: CodeNodeItem): vscode.TreeItem {
    return element;
  }

  getChildren(element?: CodeNodeItem): CodeNodeItem[] {
    if (element) {
      return element.node.children.map(c => new CodeNodeItem(c));
    }

    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      return [];
    }

    const { languageId, getText, fileName } = editor.document;
    if (languageId !== 'typescript' && languageId !== 'typescriptreact') {
      return [];
    }

    const nodes = parseTypeScript(getText(), fileName);
    return nodes.map(n => new CodeNodeItem(n));
  }
}
