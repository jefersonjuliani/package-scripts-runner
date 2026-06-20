import {
  ScriptsTreeProvider,
  PackageItem,
  ScriptItem,
} from '../../providers/ScriptsTreeProvider';
import { PackageJsonScanner, PackageData } from '../../services/PackageJsonScanner';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const vscode = require('vscode');

function makePkg(overrides: Partial<PackageData> = {}): PackageData {
  return {
    packageJsonPath: '/project/package.json',
    packageDir: '/project',
    name: 'my-app',
    scripts: { start: 'node index.js', test: 'jest' },
    ...overrides,
  };
}

function makeScanner(packages: PackageData[] = []): jest.Mocked<PackageJsonScanner> {
  return {
    scan: jest.fn().mockResolvedValue(packages),
    watch: jest.fn(),
  } as unknown as jest.Mocked<PackageJsonScanner>;
}

describe('ScriptsTreeProvider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── refresh() ────────────────────────────────────────────────────────────

  describe('refresh()', () => {
    it('calls scanner.scan()', async () => {
      const scanner = makeScanner();
      const provider = new ScriptsTreeProvider(scanner);

      await provider.refresh();

      expect(scanner.scan).toHaveBeenCalledTimes(1);
    });

    it('updates the internal package list after scan', async () => {
      const pkg = makePkg();
      const scanner = makeScanner([pkg]);
      const provider = new ScriptsTreeProvider(scanner);

      await provider.refresh();

      expect(provider.getPackages()).toEqual([pkg]);
    });

    it('fires onDidChangeTreeData after scan completes', async () => {
      const scanner = makeScanner();
      const provider = new ScriptsTreeProvider(scanner);
      const listener = jest.fn();
      provider.onDidChangeTreeData(listener);

      await provider.refresh();

      expect(listener).toHaveBeenCalledTimes(1);
    });

    it('replaces the old package list on each refresh', async () => {
      const scanner = makeScanner([makePkg({ name: 'first' })]);
      const provider = new ScriptsTreeProvider(scanner);
      await provider.refresh();

      scanner.scan.mockResolvedValue([makePkg({ name: 'second' })]);
      await provider.refresh();

      expect(provider.getPackages()).toHaveLength(1);
      expect(provider.getPackages()[0].name).toBe('second');
    });
  });

  // ─── getTreeItem() ────────────────────────────────────────────────────────

  describe('getTreeItem()', () => {
    it('returns the same element that was passed in', () => {
      const provider = new ScriptsTreeProvider(makeScanner());
      const item = new PackageItem(makePkg());

      expect(provider.getTreeItem(item)).toBe(item);
    });
  });

  // ─── getChildren() ────────────────────────────────────────────────────────

  describe('getChildren()', () => {
    it('returns empty array at root when no packages are loaded', () => {
      const provider = new ScriptsTreeProvider(makeScanner());

      expect(provider.getChildren()).toEqual([]);
    });

    it('returns one PackageItem per package at root level', async () => {
      const pkgs = [makePkg({ name: 'a' }), makePkg({ name: 'b' })];
      const scanner = makeScanner(pkgs);
      const provider = new ScriptsTreeProvider(scanner);
      await provider.refresh();

      const children = provider.getChildren();

      expect(children).toHaveLength(2);
      children.forEach(c => expect(c).toBeInstanceOf(PackageItem));
    });

    it('maps each package to a PackageItem with the correct pkg reference', async () => {
      const pkg = makePkg();
      const provider = new ScriptsTreeProvider(makeScanner([pkg]));
      await provider.refresh();

      const [item] = provider.getChildren() as PackageItem[];

      expect(item.pkg).toBe(pkg);
    });

    it('returns one ScriptItem per script when given a PackageItem', async () => {
      const pkg = makePkg({ scripts: { start: 'node index.js', test: 'jest', build: 'tsc' } });
      const provider = new ScriptsTreeProvider(makeScanner([pkg]));
      await provider.refresh();

      const [packageItem] = provider.getChildren() as PackageItem[];
      const scripts = provider.getChildren(packageItem);

      expect(scripts).toHaveLength(3);
      scripts.forEach(s => expect(s).toBeInstanceOf(ScriptItem));
    });

    it('creates ScriptItems with correct scriptName and scriptCommand', async () => {
      const pkg = makePkg({ scripts: { dev: 'vite' } });
      const provider = new ScriptsTreeProvider(makeScanner([pkg]));
      await provider.refresh();

      const [packageItem] = provider.getChildren() as PackageItem[];
      const [scriptItem] = provider.getChildren(packageItem) as ScriptItem[];

      expect(scriptItem.scriptName).toBe('dev');
      expect(scriptItem.scriptCommand).toBe('vite');
      expect(scriptItem.pkg).toBe(pkg);
    });

    it('returns empty array when given a ScriptItem', async () => {
      const pkg = makePkg();
      const provider = new ScriptsTreeProvider(makeScanner([pkg]));
      await provider.refresh();

      const scriptItem = new ScriptItem(pkg, 'start', 'node index.js');
      const children = provider.getChildren(scriptItem);

      expect(children).toEqual([]);
    });
  });

  // ─── PackageItem ──────────────────────────────────────────────────────────

  describe('PackageItem', () => {
    it('sets label to the package name', () => {
      const item = new PackageItem(makePkg({ name: 'awesome-lib' }));
      expect(item.label).toBe('awesome-lib');
    });

    it('has Expanded collapsible state', () => {
      const item = new PackageItem(makePkg());
      expect(item.collapsibleState).toBe(vscode.TreeItemCollapsibleState.Expanded);
    });

    it('has contextValue "package"', () => {
      const item = new PackageItem(makePkg());
      expect(item.contextValue).toBe('package');
    });

    it('sets description to the relative path of the package directory', () => {
      vscode.workspace.asRelativePath.mockReturnValue('packages/api');
      const item = new PackageItem(makePkg({ packageDir: '/repo/packages/api' }));
      expect(item.description).toBe('packages/api');
    });

    it('sets tooltip to the full path of package.json', () => {
      const item = new PackageItem(makePkg({ packageJsonPath: '/repo/packages/api/package.json' }));
      expect(item.tooltip).toBe('/repo/packages/api/package.json');
    });
  });

  // ─── ScriptItem ───────────────────────────────────────────────────────────

  describe('ScriptItem', () => {
    it('sets label to the script name', () => {
      const item = new ScriptItem(makePkg(), 'build', 'tsc --outDir dist');
      expect(item.label).toBe('build');
    });

    it('has None collapsible state (leaf node)', () => {
      const item = new ScriptItem(makePkg(), 'build', 'tsc');
      expect(item.collapsibleState).toBe(vscode.TreeItemCollapsibleState.None);
    });

    it('has contextValue "script"', () => {
      const item = new ScriptItem(makePkg(), 'build', 'tsc');
      expect(item.contextValue).toBe('script');
    });

    it('sets description to the script command string', () => {
      const item = new ScriptItem(makePkg(), 'dev', 'vite --port 3000');
      expect(item.description).toBe('vite --port 3000');
    });

    it('attaches a command that triggers npmScripts.run with itself as argument', () => {
      const item = new ScriptItem(makePkg(), 'start', 'node index.js');

      expect(item.command?.command).toBe('npmScripts.run');
      expect(item.command?.arguments).toEqual([item]);
    });

    it('stores pkg, scriptName, and scriptCommand as public properties', () => {
      const pkg = makePkg();
      const item = new ScriptItem(pkg, 'lint', 'eslint src');

      expect(item.pkg).toBe(pkg);
      expect(item.scriptName).toBe('lint');
      expect(item.scriptCommand).toBe('eslint src');
    });
  });

  // ─── getPackages() ────────────────────────────────────────────────────────

  describe('getPackages()', () => {
    it('returns empty array before first refresh', () => {
      const provider = new ScriptsTreeProvider(makeScanner());
      expect(provider.getPackages()).toEqual([]);
    });

    it('returns the scanned packages after refresh', async () => {
      const pkgs = [makePkg({ name: 'alpha' }), makePkg({ name: 'beta' })];
      const provider = new ScriptsTreeProvider(makeScanner(pkgs));
      await provider.refresh();

      expect(provider.getPackages()).toEqual(pkgs);
    });
  });
});
