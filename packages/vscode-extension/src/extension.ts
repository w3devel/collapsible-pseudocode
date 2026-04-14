import * as vscode from 'vscode';
import { CodeNodeTreeProvider } from './treeProvider';

export function activate(context: vscode.ExtensionContext): void {
  const provider = new CodeNodeTreeProvider();

  const treeView = vscode.window.createTreeView(
    'collapsiblePseudocode.outlineView',
    {
      treeDataProvider: provider,
      showCollapseAll: true,
    },
  );

  const refreshCmd = vscode.commands.registerCommand(
    'collapsiblePseudocode.refresh',
    () => provider.refresh(),
  );

  // Re-parse whenever the active editor changes or the document is saved.
  const onEditorChange = vscode.window.onDidChangeActiveTextEditor(() =>
    provider.refresh(),
  );

  const onDocSave = vscode.workspace.onDidSaveTextDocument(doc => {
    if (vscode.window.activeTextEditor?.document === doc) {
      provider.refresh();
    }
  });

  context.subscriptions.push(treeView, refreshCmd, onEditorChange, onDocSave);
}

export function deactivate(): void {
  // nothing to clean up
}
