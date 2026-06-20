import * as path from 'path';
import { PackageJsonScanner } from '../../services/PackageJsonScanner';

// vscode is resolved via moduleNameMapper → __mocks__/vscode.ts
// eslint-disable-next-line @typescript-eslint/no-require-imports
const vscode = require('vscode');

function makeUri(fsPath: string) {
  return { fsPath };
}

function toBuffer(obj: unknown): Uint8Array {
  return Buffer.from(JSON.stringify(obj));
}

describe('PackageJsonScanner', () => {
  let scanner: PackageJsonScanner;

  beforeEach(() => {
    jest.clearAllMocks();
    scanner = new PackageJsonScanner();
  });

  // ─── scan() ───────────────────────────────────────────────────────────────

  describe('scan()', () => {
    it('returns empty array when workspace has no package.json files', async () => {
      vscode.workspace.findFiles.mockResolvedValue([]);

      const result = await scanner.scan();

      expect(result).toEqual([]);
    });

    it('calls findFiles with the correct glob patterns', async () => {
      vscode.workspace.findFiles.mockResolvedValue([]);

      await scanner.scan();

      expect(vscode.workspace.findFiles).toHaveBeenCalledWith(
        '**/package.json',
        '**/node_modules/**'
      );
    });

    it('returns a package with its name and scripts', async () => {
      const fsPath = path.join('/project', 'package.json');
      vscode.workspace.findFiles.mockResolvedValue([makeUri(fsPath)]);
      vscode.workspace.fs.readFile.mockResolvedValue(
        toBuffer({ name: 'my-app', scripts: { start: 'node index.js', test: 'jest' } })
      );

      const result = await scanner.scan();

      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({
        name: 'my-app',
        packageJsonPath: fsPath,
        packageDir: path.dirname(fsPath),
        scripts: { start: 'node index.js', test: 'jest' },
      });
    });

    it('skips package.json that has no "scripts" field', async () => {
      vscode.workspace.findFiles.mockResolvedValue([makeUri('/lib/package.json')]);
      vscode.workspace.fs.readFile.mockResolvedValue(
        toBuffer({ name: 'lib', version: '1.0.0' })
      );

      const result = await scanner.scan();

      expect(result).toHaveLength(0);
    });

    it('skips package.json whose "scripts" object is empty', async () => {
      vscode.workspace.findFiles.mockResolvedValue([makeUri('/lib/package.json')]);
      vscode.workspace.fs.readFile.mockResolvedValue(
        toBuffer({ name: 'lib', scripts: {} })
      );

      const result = await scanner.scan();

      expect(result).toHaveLength(0);
    });

    it('skips malformed (non-JSON) package.json without throwing', async () => {
      vscode.workspace.findFiles.mockResolvedValue([makeUri('/bad/package.json')]);
      vscode.workspace.fs.readFile.mockResolvedValue(Buffer.from('{ not valid json }'));

      const result = await scanner.scan();

      expect(result).toHaveLength(0);
    });

    it('uses the directory basename as name when "name" field is absent', async () => {
      const fsPath = path.join('/projects', 'my-project', 'package.json');
      vscode.workspace.findFiles.mockResolvedValue([makeUri(fsPath)]);
      vscode.workspace.fs.readFile.mockResolvedValue(
        toBuffer({ scripts: { build: 'tsc' } })
      );

      const result = await scanner.scan();

      expect(result[0].name).toBe('my-project');
    });

    it('returns results sorted alphabetically by name', async () => {
      const uris = [
        makeUri('/z-pkg/package.json'),
        makeUri('/a-pkg/package.json'),
        makeUri('/m-pkg/package.json'),
      ];
      vscode.workspace.findFiles.mockResolvedValue(uris);
      vscode.workspace.fs.readFile
        .mockResolvedValueOnce(toBuffer({ name: 'z-pkg', scripts: { start: 'node' } }))
        .mockResolvedValueOnce(toBuffer({ name: 'a-pkg', scripts: { start: 'node' } }))
        .mockResolvedValueOnce(toBuffer({ name: 'm-pkg', scripts: { start: 'node' } }));

      const result = await scanner.scan();

      expect(result.map(r => r.name)).toEqual(['a-pkg', 'm-pkg', 'z-pkg']);
    });

    it('handles multiple valid package.json files in a monorepo', async () => {
      const uris = [
        makeUri('/repo/packages/api/package.json'),
        makeUri('/repo/packages/ui/package.json'),
      ];
      vscode.workspace.findFiles.mockResolvedValue(uris);
      vscode.workspace.fs.readFile
        .mockResolvedValueOnce(toBuffer({ name: 'api', scripts: { dev: 'ts-node src' } }))
        .mockResolvedValueOnce(toBuffer({ name: 'ui', scripts: { dev: 'vite' } }));

      const result = await scanner.scan();

      expect(result).toHaveLength(2);
      expect(result.map(r => r.name)).toEqual(['api', 'ui']);
    });

    it('continues processing remaining files when one readFile rejects', async () => {
      const uris = [makeUri('/bad/package.json'), makeUri('/good/package.json')];
      vscode.workspace.findFiles.mockResolvedValue(uris);
      vscode.workspace.fs.readFile
        .mockRejectedValueOnce(new Error('Permission denied'))
        .mockResolvedValueOnce(toBuffer({ name: 'good', scripts: { start: 'node' } }));

      const result = await scanner.scan();

      expect(result).toHaveLength(1);
      expect(result[0].name).toBe('good');
    });
  });

  // ─── watch() ──────────────────────────────────────────────────────────────

  describe('watch()', () => {
    function makeMockWatcher() {
      return {
        onDidCreate: jest.fn().mockReturnValue({ dispose: jest.fn() }),
        onDidChange: jest.fn().mockReturnValue({ dispose: jest.fn() }),
        onDidDelete: jest.fn().mockReturnValue({ dispose: jest.fn() }),
        dispose: jest.fn(),
      };
    }

    it('creates a file system watcher for **/package.json', () => {
      const mockWatcher = makeMockWatcher();
      vscode.workspace.createFileSystemWatcher.mockReturnValue(mockWatcher);

      scanner.watch(jest.fn());

      expect(vscode.workspace.createFileSystemWatcher).toHaveBeenCalledWith('**/package.json');
    });

    it('registers handlers for create, change, and delete events', () => {
      const mockWatcher = makeMockWatcher();
      vscode.workspace.createFileSystemWatcher.mockReturnValue(mockWatcher);

      scanner.watch(jest.fn());

      expect(mockWatcher.onDidCreate).toHaveBeenCalled();
      expect(mockWatcher.onDidChange).toHaveBeenCalled();
      expect(mockWatcher.onDidDelete).toHaveBeenCalled();
    });

    it('calls onChange when a package.json is created', () => {
      const mockWatcher = makeMockWatcher();
      vscode.workspace.createFileSystemWatcher.mockReturnValue(mockWatcher);
      const onChange = jest.fn();

      scanner.watch(onChange);
      mockWatcher.onDidCreate.mock.calls[0][0]();

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('calls onChange when a package.json is changed', () => {
      const mockWatcher = makeMockWatcher();
      vscode.workspace.createFileSystemWatcher.mockReturnValue(mockWatcher);
      const onChange = jest.fn();

      scanner.watch(onChange);
      mockWatcher.onDidChange.mock.calls[0][0]();

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('calls onChange when a package.json is deleted', () => {
      const mockWatcher = makeMockWatcher();
      vscode.workspace.createFileSystemWatcher.mockReturnValue(mockWatcher);
      const onChange = jest.fn();

      scanner.watch(onChange);
      mockWatcher.onDidDelete.mock.calls[0][0]();

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('returns a disposable object', () => {
      const mockWatcher = makeMockWatcher();
      vscode.workspace.createFileSystemWatcher.mockReturnValue(mockWatcher);

      const disposable = scanner.watch(jest.fn());

      expect(disposable).toHaveProperty('dispose');
      expect(typeof disposable.dispose).toBe('function');
    });
  });
});
