# Contributing

Thanks for looking. Synter is an MIT-licensed MCP server, and issues, PRs, and platform guides are all welcome.

## Start here

- **Brand new?** Pick something with the [`good first issue`](https://github.com/Synter-Media-AI/mcp-server/labels/good%20first%20issue) label.
- **Connecting a new ad platform?** Open an issue first so we can agree on the tool shape before you write it. See "Adding a platform" below.
- **Found a bug?** Include the client you use (Claude Code, Cursor, Codex, ...), the tool name, the arguments, and the exact error. A redacted response is worth ten sentences.

## Development

Requires Node 20 or newer.

```bash
git clone https://github.com/Synter-Media-AI/mcp-server
cd mcp-server
npm install
npm run build      # tsc to dist/
npm test           # unit tests
node dist/index.js --demo   # smoke: prints a sandbox report, no credentials
```

Run the server against a real client while you work:

```bash
claude mcp add synter-dev -- node "$PWD/dist/index.js"
```

No `SYNTER_API_KEY` is fine. Reads return sandbox data; account-only calls return a connect card.

## Conventions that matter

1. **Reads never require an account.** Any read tool must work in demo mode. If it cannot, it needs to fall back to sandbox data, not to an error.
2. **Every mutating tool declares both hints.** `readOnlyHint: false` and `destructiveHint: true` for anything that writes. `--read-only` filters on `destructiveHint`, so a wrong hint silently breaks the read-only mode guarantee.
3. **Descriptions are the contract.** The tool `description` is what the model sees. Say what the tool does, when to use it, and anything it needs (`dry_run`, IDs, enums). No marketing.
4. **Writes default to safe.** New campaigns are created `PAUSED`. Budget changes respect the `2.0x` single-call ceiling. Every write's result must be readable back through a read tool.
5. **Toolset membership is explicit.** Paid-ad tools belong to `ad-ops`. Organic social and outbound tools live outside it. Adding a paid tool means adding it to the `ad-ops` set in the same change.
6. **TypeScript, no `any` in tool schemas.** Schemas are generated from zod; keep the enums exhaustive and the descriptions accurate.

## Adding a platform

A new platform needs, in one PR:

- a `platform` enum member and its client wrapper under `src/`,
- at minimum `list_campaigns` and `get_performance` reads, mapped to the shared result shape,
- a `platforms/<name>.md` guide following an existing guide,
- a demo-mode fixture so the read tools render in `--demo`,
- a matching entry in the README capability matrix.

Writes can follow later. A read-only platform in the matrix is useful; a half-working write tool is not.

## Review

Two things gate a merge: green CI (`npm run build`, `npm test`) and one maintainer review. Expect a review within a few days. If a PR sits longer than that, ping in the issue.

We squash-merge. Keep the PR title in conventional-commit form (`feat:`, `fix:`, `docs:`) because it becomes the changelog line.

## License

By contributing you agree your work is licensed under the [MIT License](./LICENSE).
