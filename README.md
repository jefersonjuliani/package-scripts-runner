# NPM Scripts Runner

[![CI](https://github.com/your-username/npm-scripts-runner/actions/workflows/ci.yml/badge.svg)](https://github.com/your-username/npm-scripts-runner/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![VS Code Marketplace](https://img.shields.io/visual-studio-marketplace/v/your-publisher-id.npm-scripts-runner)](https://marketplace.visualstudio.com/items?itemName=your-publisher-id.npm-scripts-runner)

A VS Code extension that discovers and runs `npm` scripts from every `package.json` in your workspace, with full monorepo and multi-root workspace support.

---

## Features

- **Auto-discovery** of all `package.json` files (ignores `node_modules`)
- **Tree view** in the Activity Bar grouping scripts by project
- **Inline play button** to run any script with a single click
- **Terminal reuse** per project — no new terminal opened on each run
- **Live refresh** when a `package.json` is created, changed, or deleted
- **Monorepo & multi-root workspace** support
- **Command Palette** integration: `Refresh NPM Scripts` and `Run NPM Script`

---

## Usage

### 1. Open your workspace

Open any folder (or multi-root workspace) that contains one or more `package.json` files with a `scripts` field.

### 2. Scripts panel

Click the **NPM Scripts** icon in the Activity Bar. The panel shows detected projects and their scripts:

```
▾ my-app                    packages/my-app
    ▶  start     node index.js
    ▶  build     tsc --outDir dist
    ▶  test      jest
▾ api                       packages/api
    ▶  dev       ts-node src/server.ts
    ▶  lint      eslint src
```

### 3. Running a script

| Action | Result |
|--------|--------|
| Click the inline **▶ button** | Runs the script |
| Press **Enter** on a selected item | Runs the script |
| **Double-click** on the item | Runs the script |

The terminal is named after the package (`npm: <name>`) and uses the package directory as its working directory. On the next run for the same package, the existing terminal is reused.

### 4. Command Palette

Open the palette (`Ctrl+Shift+P` / `Cmd+Shift+P`) and use:

| Command | Description |
|---------|-------------|
| `Refresh NPM Scripts` | Re-scans all `package.json` files |
| `Run NPM Script` | Opens a Quick Pick with all available scripts |

### 5. Refresh button

Click the **↺** icon in the panel header to manually reload the script list.

---

## Development

### Prerequisites

- [Node.js](https://nodejs.org) 18 or higher
- [VS Code](https://code.visualstudio.com) 1.85 or higher

### Install dependencies

```bash
npm install
```

### Run in development mode (F5)

1. Open this repository in VS Code
2. Press **F5**

VS Code compiles TypeScript automatically (via `tsc --watch`) and opens an **Extension Development Host** window with the extension loaded.

> The build task is configured in `.vscode/tasks.json` and runs automatically before the launch.

### Build

```bash
# Single compile
npm run compile

# Watch mode (recompiles on save)
npm run watch
```

Compiled output goes to `out/`.

### Lint

```bash
npm run lint        # Check for issues
npm run lint:fix    # Auto-fix where possible
```

### Tests

```bash
npm test                # Run all tests
npm run test:coverage   # Run with coverage report
```

Tests use **Jest** with a `vscode` module mock and enforce ≥ 80% coverage on core modules (`PackageJsonScanner`, `ScriptRunner`, `ScriptsTreeProvider`).

---

## Packaging

### Build a `.vsix` file

The `.vsix` file is the installable extension package, distributable without publishing to the Marketplace.

**1. Install `vsce`**

```bash
npm install -g @vscode/vsce
```

**2. Package**

```bash
npm run package
# or: vsce package
```

This generates a file like `npm-scripts-runner-0.0.1.vsix` in the project root.

**3. Install locally**

Via Command Palette:
1. `Ctrl+Shift+P` → `Extensions: Install from VSIX...`
2. Select the generated `.vsix` file

Via terminal:
```bash
code --install-extension npm-scripts-runner-0.0.1.vsix
```


## Project structure

```
.
├── .github/
│   └── workflows/
│       └── ci.yml                 # CI pipeline (build, lint, test)
├── __mocks__/
│   └── vscode.ts                  # vscode module mock for tests
├── .vscode/
│   ├── launch.json                # Debug configuration (F5)
│   └── tasks.json                 # Automatic build task
├── resources/
│   └── npm.svg                    # Activity Bar icon
├── src/
│   ├── extension.ts               # Entry point (activate/deactivate)
│   ├── providers/
│   │   └── ScriptsTreeProvider.ts # TreeDataProvider + PackageItem + ScriptItem
│   ├── services/
│   │   ├── PackageJsonScanner.ts  # package.json discovery and file watcher
│   │   └── ScriptRunner.ts        # Terminal management
│   └── test/
│       ├── providers/
│       │   └── ScriptsTreeProvider.test.ts
│       └── services/
│           ├── PackageJsonScanner.test.ts
│           └── ScriptRunner.test.ts
├── .editorconfig
├── .eslintrc.json
├── .vscodeignore
├── CHANGELOG.md
├── jest.config.js
├── LICENSE
├── package.json
└── tsconfig.json
```

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Make your changes and add tests
4. Ensure lint and tests pass: `npm run lint && npm test`
5. Commit and open a Pull Request

---

## License

[MIT](./LICENSE)
