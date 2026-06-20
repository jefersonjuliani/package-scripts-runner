import * as vscode from 'vscode';
import * as path from 'path';

export interface PackageData {
  packageJsonPath: string;
  packageDir: string;
  name: string;
  scripts: Record<string, string>;
}

export class PackageJsonScanner {
  async scan(): Promise<PackageData[]> {
    const uris = await vscode.workspace.findFiles(
      '**/package.json',
      '**/node_modules/**'
    );

    const results: PackageData[] = [];

    for (const uri of uris) {
      try {
        const raw = await vscode.workspace.fs.readFile(uri);
        const json = JSON.parse(Buffer.from(raw).toString('utf8'));

        if (!json.scripts || Object.keys(json.scripts).length === 0) {
          continue;
        }

        const packageDir = path.dirname(uri.fsPath);
        const name: string = json.name || path.basename(packageDir);

        results.push({
          packageJsonPath: uri.fsPath,
          packageDir,
          name,
          scripts: json.scripts as Record<string, string>,
        });
      } catch {
        // skip malformed package.json files silently
      }
    }

    return results.sort((a, b) => a.name.localeCompare(b.name));
  }

  watch(onChange: () => void): vscode.Disposable {
    const watcher = vscode.workspace.createFileSystemWatcher('**/package.json');

    const d1 = watcher.onDidCreate(() => onChange());
    const d2 = watcher.onDidChange(() => onChange());
    const d3 = watcher.onDidDelete(() => onChange());

    return vscode.Disposable.from(watcher, d1, d2, d3);
  }
}
