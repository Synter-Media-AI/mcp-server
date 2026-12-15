# Claude Code Instructions — @synterai/mcp-server

## Project Overview

This is the Model Context Protocol (MCP) server and client library for interacting with the Synter advertising platform and 43+ connected ad platforms.

- Package: `@synterai/mcp-server`
- Entry point: `src/index.ts`
- Build: TypeScript (`npm run build` -> `dist/`)
- Tests: `npm test` (`node --test test/*.test.mjs`)

---

## Guidelines for Development

- **Public Open-Source Package**: This repository is public. Never hardcode API keys, access tokens, internal credentials, customer identifiers, or proprietary environment details in source files, tests, or documentation.
- **Strict Read-Only Mode**: Ensure tools with `readOnlyHint: true` never perform mutations. Mutating actions require explicit operator flags/tokens and start `PAUSED` by default.
- **Version Discipline**: Always bump `package.json` appropriately when updating functionality. Ensure version references in documentation use `@latest` or track the current release.
- **Grounded Verification**: All tests in `test/` must pass cleanly without network calls. Run `npm test` before committing any changes.
