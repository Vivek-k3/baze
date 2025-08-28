# mobase Monorepo (Bun)

This repository is a Bun-powered monorepo using workspaces under `packages/*`.

## Requirements
- Bun 1.1+ (`curl -fsSL https://bun.sh/install | bash`)

## Getting Started
- Install dependencies: `bun install`
- Add a new package: create a folder under `packages/your-package` with its own `package.json`.
- Run scripts across all packages: `bun -w run build` (or `dev`, `test`).

## Structure
- `packages/*`: Individual workspace packages (libraries, CLIs, apps).
- `agents.md`: Central notes for agent helper details.

