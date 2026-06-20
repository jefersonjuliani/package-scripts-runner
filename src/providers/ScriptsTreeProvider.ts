import * as vscode from 'vscode';
import { PackageData, PackageJsonScanner } from '../services/PackageJsonScanner';

export class PackageItem extends vscode.TreeItem {
  readonly contextValue = 'package';

  constructor(public readonly pkg: PackageData) {
    super(pkg.name, vscode.TreeItemCollapsibleState.Expanded);
    this.iconPath = new vscode.ThemeIcon('package');
    this.description = vscode.workspace.asRelativePath(pkg.packageDir);
    this.tooltip = pkg.packageJsonPath;
  }
}

export class ScriptItem extends vscode.TreeItem {
  readonly contextValue = 'script';

  constructor(
    public readonly pkg: PackageData,
    public readonly scriptName: string,
    public readonly scriptCommand: string
  ) {
    super(scriptName, vscode.TreeItemCollapsibleState.None);
    this.iconPath = new vscode.ThemeIcon('terminal');
    this.description = scriptCommand;
    this.tooltip = new vscode.MarkdownString(`**${scriptName}**\n\n\`${scriptCommand}\``);
    this.command = {
      command: 'npmScripts.run',
      title: 'Run Script',
      arguments: [this],
    };
  }
}

type TreeNode = PackageItem | ScriptItem;

export class ScriptsTreeProvider implements vscode.TreeDataProvider<TreeNode> {
  private readonly _onDidChangeTreeData = new vscode.EventEmitter<TreeNode | undefined | void>();
  readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

  private packages: PackageData[] = [];

  constructor(private readonly scanner: PackageJsonScanner) {}

  async refresh(): Promise<void> {
    this.packages = await this.scanner.scan();
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element: TreeNode): vscode.TreeItem {
    return element;
  }

  getChildren(element?: TreeNode): TreeNode[] {
    if (!element) {
      return this.packages.map(pkg => new PackageItem(pkg));
    }

    if (element instanceof PackageItem) {
      return Object.entries(element.pkg.scripts).map(
        ([name, cmd]) => new ScriptItem(element.pkg, name, cmd)
      );
    }

    return [];
  }

  getPackages(): PackageData[] {
    return this.packages;
  }
}
