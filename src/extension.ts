import * as vscode from 'vscode';
import { ScriptsTreeProvider, ScriptItem } from './providers/ScriptsTreeProvider';
import { PackageJsonScanner, PackageData } from './services/PackageJsonScanner';
import { ScriptRunner } from './services/ScriptRunner';

export function activate(context: vscode.ExtensionContext): void {
  const scanner = new PackageJsonScanner();
  const runner = new ScriptRunner();
  const provider = new ScriptsTreeProvider(scanner);

  const treeView = vscode.window.createTreeView('npmScriptsView', {
    treeDataProvider: provider,
    showCollapseAll: true,
  });

  provider.refresh();

  const watcher = scanner.watch(() => provider.refresh());

  const refreshCmd = vscode.commands.registerCommand('npmScripts.refresh', () => {
    provider.refresh();
  });

  const runCmd = vscode.commands.registerCommand(
    'npmScripts.run',
    async (item?: ScriptItem) => {
      if (item instanceof ScriptItem) {
        runner.run(item.pkg, item.scriptName);
        return;
      }
      await showScriptQuickPick(provider, runner);
    }
  );

  context.subscriptions.push(treeView, watcher, refreshCmd, runCmd, runner);
}

export function deactivate(): void {}

async function showScriptQuickPick(
  provider: ScriptsTreeProvider,
  runner: ScriptRunner
): Promise<void> {
  const packages = provider.getPackages();

  if (packages.length === 0) {
    vscode.window.showInformationMessage('No npm scripts found in the workspace.');
    return;
  }

  interface ScriptQuickPickItem extends vscode.QuickPickItem {
    pkg: PackageData;
    scriptName: string;
  }

  const items: ScriptQuickPickItem[] = packages.flatMap(pkg =>
    Object.entries(pkg.scripts).map(([scriptName, scriptCmd]) => ({
      label: `$(terminal) ${scriptName}`,
      description: pkg.name,
      detail: scriptCmd,
      pkg,
      scriptName,
    }))
  );

  const picked = await vscode.window.showQuickPick(items, {
    placeHolder: 'Select a script to run',
    matchOnDescription: true,
    matchOnDetail: true,
  });

  if (picked) {
    runner.run(picked.pkg, picked.scriptName);
  }
}
