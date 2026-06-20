/* eslint-disable @typescript-eslint/no-explicit-any */

class TreeItem {
  label: string;
  collapsibleState?: number;
  contextValue?: string;
  iconPath?: any;
  description?: string | boolean;
  tooltip?: any;
  command?: any;

  constructor(label: string, collapsibleState?: number) {
    this.label = label;
    this.collapsibleState = collapsibleState;
  }
}

class ThemeIcon {
  constructor(public readonly id: string) {}
}

class MarkdownString {
  constructor(public readonly value: string) {}
}

class EventEmitter<T = void> {
  private readonly _listeners: Array<(e: T) => any> = [];

  readonly event = (listener: (e: T) => any): { dispose(): void } => {
    this._listeners.push(listener);
    return {
      dispose: () => {
        const idx = this._listeners.indexOf(listener);
        if (idx >= 0) { this._listeners.splice(idx, 1); }
      },
    };
  };

  fire(data?: T): void {
    [...this._listeners].forEach(l => l(data as T));
  }

  dispose(): void {
    this._listeners.length = 0;
  }
}

const TreeItemCollapsibleState = {
  None: 0,
  Collapsed: 1,
  Expanded: 2,
} as const;

const Disposable = {
  from: (...items: Array<{ dispose(): void }>): { dispose(): void } => ({
    dispose: () => items.forEach(d => d?.dispose?.()),
  }),
};

const workspace = {
  findFiles: jest.fn(),
  fs: {
    readFile: jest.fn(),
  },
  createFileSystemWatcher: jest.fn(),
  asRelativePath: jest.fn((p: string) => p),
};

const window = {
  createTerminal: jest.fn(),
  showErrorMessage: jest.fn(),
  showInformationMessage: jest.fn(),
  showQuickPick: jest.fn(),
  createTreeView: jest.fn(),
};

const commands = {
  registerCommand: jest.fn(),
};

const vscode = {
  TreeItem,
  ThemeIcon,
  MarkdownString,
  EventEmitter,
  TreeItemCollapsibleState,
  Disposable,
  workspace,
  window,
  commands,
};

export = vscode;
