## Baze

Mobile automation agent and CLI, built with TypeScript. This monorepo contains:

- **`@baze/cli`**: A command-line interface that provides an interactive Chat UI and helper commands.
- **`@baze/core`**: Core library for agents, mobile automation, and utilities.

### Features

- **Interactive TUI** powered by Ink (`baze` with no subcommand)
- **Easy setup** via `baze init` (creates `~/.baze/config.json`)
- **Dependency management** via `baze upgrade`
- **Workspace-ready** PNPM monorepo with build and dev scripts

## Quickstart

### Prerequisites

- Node.js >= 20.9.0
- PNPM (repo uses `packageManager: pnpm@10.x`)
- Optional: Android ADB installed and on PATH if you plan to automate Android devices

### Clone and install

```bash
git clone <your-fork-or-repo-url> baze
cd baze
pnpm install
```

### Build all packages

```bash
pnpm build
```

### Use the CLI (recommended: global link during development)

```bash
# Link the CLI globally so `baze` is available on your PATH
pnpm --filter @baze/cli link --global

# Verify
baze --version
```

If you prefer to run locally without linking, you can also execute the CLI via Node after building:

```bash
node packages/cli/dist/index.mjs --help
```

## CLI Usage

Once linked or executed directly, the CLI provides the following:

```bash
# Launch the interactive Chat UI (default action)
baze

# Initialize configuration under ~/.baze/config.json
baze init

# Upgrade dependencies across the monorepo
baze upgrade [--yes] [--deps-only] [--dev-deps-only]
```

### `baze init`

Guides you through:

- Selecting an AI provider: `openai` or `anthropic`
- Supplying an API key
- Choosing a default model (e.g., `gpt-4o` or `claude-3-5-sonnet-20241022`)
- Enabling agent memory with a local database path
- Basic UI preferences

Creates `~/.baze/config.json`. Example (abbreviated):

```json
{
  "version": "1.0.0",
  "ai": {
    "provider": "openai",
    "apiKey": "<YOUR_API_KEY>",
    "model": "gpt-4o"
  },
  "mobile": {
    "deviceType": "real",
    "adbPath": "<optional>"
  },
  "agent": {
    "memory": {
      "enabled": true,
      "databasePath": "/Users/<you>/.baze/memory.db"
    }
  },
  "ui": {
    "theme": "dark",
    "showTimestamps": true
  }
}
```

### `baze upgrade`

Checks for outdated dependencies across all workspaces, lets you select packages to upgrade, installs updated versions, and rebuilds the repo.

Options:

- `--yes, -y`: Skip interactive selection and upgrade all
- `--deps-only`: Only regular dependencies
- `--dev-deps-only`: Only dev dependencies

## Monorepo Layout

- `packages/cli` — CLI app exposing the `baze` binary
- `packages/mobase` — Core library published as `@baze/core`
- `agents.md` — Agent helpers, patterns, and internal guidelines

Scripts (run at repo root):

```bash
pnpm dev    # Start all packages in watch mode where available
pnpm build  # Build all packages
pnpm test   # Run tests (when present)
```

Node engine: `>=20.9.0`

## Development

1) Install and build

```bash
pnpm install
pnpm build
```

2) Run in watch mode while editing packages

```bash
pnpm dev
```

3) Work on the CLI locally

```bash
pnpm --filter @baze/cli dev     # watch build
pnpm --filter @baze/cli build   # build once
```

4) Link CLI globally for quick iteration

```bash
pnpm --filter @baze/cli link --global
baze --help
```

## Contributing

- Open an issue to discuss significant changes before sending a PR
- Keep changes focused and add tests where applicable
- Follow clear naming and TypeScript best practices
- Ensure `pnpm build` passes and there are no linter/type errors

When contributing to agent helpers and patterns, see `agents.md` for shared guidelines.

## Security

Please do not include API keys in issues or PRs. If you believe you’ve found a security issue, open a minimal, private report and avoid sharing sensitive details publicly.

## License

ISC — see the license field in package manifests. By contributing, you agree that your contributions are licensed under the ISC license.

## Acknowledgements

- Ink (TUI), Commander (CLI), Inquirer (prompts)
- Mastra ecosystem for agent building blocks

