import { ScriptRunner } from '../../services/ScriptRunner';
import { PackageData } from '../../services/PackageJsonScanner';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const vscode = require('vscode');

function makePkg(overrides: Partial<PackageData> = {}): PackageData {
  return {
    packageJsonPath: '/project/package.json',
    packageDir: '/project',
    name: 'my-app',
    scripts: { start: 'node index.js' },
    ...overrides,
  };
}

function makeMockTerminal(alive = true) {
  return {
    show: jest.fn(),
    sendText: jest.fn(),
    dispose: jest.fn(),
    exitStatus: alive ? undefined : { code: 0 },
  };
}

describe('ScriptRunner', () => {
  let runner: ScriptRunner;
  let mockTerminal: ReturnType<typeof makeMockTerminal>;

  beforeEach(() => {
    jest.clearAllMocks();
    runner = new ScriptRunner();
    mockTerminal = makeMockTerminal();
    vscode.window.createTerminal.mockReturnValue(mockTerminal);
  });

  afterEach(() => {
    runner.dispose();
  });

  // ─── run() ────────────────────────────────────────────────────────────────

  describe('run()', () => {
    it('creates a terminal with the package name and cwd', () => {
      const pkg = makePkg();

      runner.run(pkg, 'start');

      expect(vscode.window.createTerminal).toHaveBeenCalledWith({
        name: 'npm: my-app',
        cwd: '/project',
      });
    });

    it('shows the terminal and sends the npm run command', () => {
      runner.run(makePkg(), 'start');

      expect(mockTerminal.show).toHaveBeenCalledWith(true);
      expect(mockTerminal.sendText).toHaveBeenCalledWith('npm run start');
    });

    it('sends the correct command for any script name', () => {
      runner.run(makePkg(), 'build:prod');

      expect(mockTerminal.sendText).toHaveBeenCalledWith('npm run build:prod');
    });

    it('reuses the existing terminal on a second call for the same package', () => {
      const pkg = makePkg();

      runner.run(pkg, 'start');
      runner.run(pkg, 'test');

      expect(vscode.window.createTerminal).toHaveBeenCalledTimes(1);
      expect(mockTerminal.sendText).toHaveBeenCalledTimes(2);
      expect(mockTerminal.sendText).toHaveBeenLastCalledWith('npm run test');
    });

    it('creates a new terminal when the existing one has exited', () => {
      const pkg = makePkg();
      runner.run(pkg, 'start');

      // Simulate terminal exit
      mockTerminal.exitStatus = { code: 0 };
      const freshTerminal = makeMockTerminal();
      vscode.window.createTerminal.mockReturnValue(freshTerminal);

      runner.run(pkg, 'test');

      expect(vscode.window.createTerminal).toHaveBeenCalledTimes(2);
      expect(freshTerminal.sendText).toHaveBeenCalledWith('npm run test');
    });

    it('uses separate terminals for packages in different directories', () => {
      const pkgA = makePkg({ packageDir: '/project-a', name: 'app-a' });
      const pkgB = makePkg({ packageDir: '/project-b', name: 'app-b' });
      const terminalB = makeMockTerminal();
      vscode.window.createTerminal
        .mockReturnValueOnce(mockTerminal)
        .mockReturnValueOnce(terminalB);

      runner.run(pkgA, 'start');
      runner.run(pkgB, 'start');

      expect(vscode.window.createTerminal).toHaveBeenCalledTimes(2);
      expect(vscode.window.createTerminal).toHaveBeenNthCalledWith(1, { name: 'npm: app-a', cwd: '/project-a' });
      expect(vscode.window.createTerminal).toHaveBeenNthCalledWith(2, { name: 'npm: app-b', cwd: '/project-b' });
    });

    it('shows a friendly error message when terminal creation throws', () => {
      vscode.window.createTerminal.mockImplementation(() => {
        throw new Error('Terminal creation failed');
      });

      runner.run(makePkg(), 'start');

      expect(vscode.window.showErrorMessage).toHaveBeenCalledWith(
        'Failed to run "start": Terminal creation failed'
      );
    });

    it('shows a friendly error message for non-Error exceptions', () => {
      vscode.window.createTerminal.mockImplementation(() => {
        throw 'something went wrong'; // intentional non-Error throw to test the catch branch
      });

      runner.run(makePkg(), 'start');

      expect(vscode.window.showErrorMessage).toHaveBeenCalledWith(
        'Failed to run "start": something went wrong'
      );
    });
  });

  // ─── dispose() ────────────────────────────────────────────────────────────

  describe('dispose()', () => {
    it('disposes a single terminal', () => {
      runner.run(makePkg(), 'start');
      runner.dispose();

      expect(mockTerminal.dispose).toHaveBeenCalledTimes(1);
    });

    it('disposes all terminals when multiple packages were run', () => {
      const terminalB = makeMockTerminal();
      vscode.window.createTerminal
        .mockReturnValueOnce(mockTerminal)
        .mockReturnValueOnce(terminalB);

      runner.run(makePkg({ packageDir: '/a', name: 'a' }), 'start');
      runner.run(makePkg({ packageDir: '/b', name: 'b' }), 'start');
      runner.dispose();

      expect(mockTerminal.dispose).toHaveBeenCalledTimes(1);
      expect(terminalB.dispose).toHaveBeenCalledTimes(1);
    });

    it('does not throw when called with no terminals open', () => {
      expect(() => runner.dispose()).not.toThrow();
    });

    it('creates a fresh terminal after dispose', () => {
      const pkg = makePkg();
      runner.run(pkg, 'start');
      runner.dispose();

      const freshTerminal = makeMockTerminal();
      vscode.window.createTerminal.mockReturnValue(freshTerminal);
      runner.run(pkg, 'start');

      expect(vscode.window.createTerminal).toHaveBeenCalledTimes(2);
      expect(freshTerminal.sendText).toHaveBeenCalledWith('npm run start');
    });
  });
});
