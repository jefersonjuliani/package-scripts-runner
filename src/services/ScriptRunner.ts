import * as vscode from 'vscode';
import { PackageData } from './PackageJsonScanner';

export class ScriptRunner implements vscode.Disposable {
  private readonly terminals = new Map<string, vscode.Terminal>();

  run(pkg: PackageData, scriptName: string): void {
    try {
      const terminal = this.getOrCreateTerminal(pkg);
      terminal.show(true);
      terminal.sendText(`npm run ${scriptName}`);
    } catch (err) {
      vscode.window.showErrorMessage(
        `Failed to run "${scriptName}": ${err instanceof Error ? err.message : String(err)}`
      );
    }
  }

  private getOrCreateTerminal(pkg: PackageData): vscode.Terminal {
    const existing = this.terminals.get(pkg.packageDir);
    if (existing && existing.exitStatus === undefined) {
      return existing;
    }

    const terminal = vscode.window.createTerminal({
      name: `npm: ${pkg.name}`,
      cwd: pkg.packageDir,
    });

    this.terminals.set(pkg.packageDir, terminal);
    return terminal;
  }

  dispose(): void {
    for (const terminal of this.terminals.values()) {
      terminal.dispose();
    }
    this.terminals.clear();
  }
}
