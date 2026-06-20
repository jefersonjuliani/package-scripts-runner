# Changelog

All notable changes to NPM Scripts Runner will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.0.1] - 2026-06-20

### Added
- Automatic discovery of all `package.json` files in the workspace (ignores `node_modules`)
- Tree view in the Activity Bar grouping scripts by project
- Inline play button to run any script with a single click
- Terminal reuse per project — no new terminal opened for each run
- Automatic refresh when a `package.json` is created, changed, or deleted
- Monorepo and multi-root workspace support
- Command Palette commands: `Refresh NPM Scripts` and `Run NPM Script`
- Quick Pick UI for selecting scripts from the Command Palette
