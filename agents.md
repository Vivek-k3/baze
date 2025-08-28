# Agent Helpers

Use this document to capture shared agent patterns, utilities, and guidance used across packages in this monorepo.

## Purpose
- Document common agent helper functions and conventions.
- Provide examples and usage patterns for packages.
- Track decisions and TODOs related to agent tooling.

## Guidelines
- Keep helpers small, composable, and framework-agnostic where possible.
- Prefer pure functions and explicit inputs/outputs.
- Add minimal dependencies; favor internal utilities within this monorepo.
- Include examples and tests in each package.

## Catalog Template
- Name: <helper-name>
- Package: <@scope/package>
- Purpose: <what problem it solves>
- API: <primary functions/types>
- Example:
  ```ts
  // usage example
  ```
- Notes: <caveats, alternatives, links>

## TODOs
- [ ] Identify first `@mobase/*` helper package to scaffold.
- [ ] Define shared types for agents (inputs, outputs, metadata).
- [ ] Add testing approach (Bun test or other) and examples.

