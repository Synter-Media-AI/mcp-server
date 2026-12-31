# `synter-shopify-ads-mcp`

> MIT-licensed Shopify Attribution & Ads Reconciliation MCP server for Python & uvx. Reconcile Shopify net orders against Meta, Google, TikTok, and Klaviyo with zero GMV tax.

**Zero external dependencies** (pure Python 3.9+ stdlib) — runs instantly via `uvx` or `pip` in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

## Quickstart (`uvx` — 10 Seconds)

Add to your `claude_desktop_config.json`, `.mcp.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "synter-shopify-ads-mcp": {
      "command": "uvx",
      "args": ["synter-shopify-ads-mcp"],
      "env": {
        "SYNTER_API_KEY": "syn_live_your_key"
      }
    }
  }
}
```

Or install with `pip`:

```bash
pip install synter-shopify-ads-mcp
synter-shopify-ads-mcp --read-only
```

Or connect zero-key via hosted OAuth 2.1 Streamable HTTP (`https://mcp.synterai.com`):

```bash
claude mcp add --transport http synter-ads "https://mcp.synterai.com?toolsets=ads-core"
```

## Security & Agency Isolation Flags

- `--read-only` (`SYNTER_READ_ONLY=true`): hard read-only mode (zero mutations).
- `--allow-accounts <id1,id2>` (`SYNTER_ALLOWED_ACCOUNTS`): restrict tool execution to verified client ad account IDs.
- Programmatic per-client workspace provisioning (`POST https://synterai.com/api/v1/workspaces`, optionally minting a workspace-pinned scoped API key + 30-minute single-use OAuth connect link in one call) + two-phase `PAUSED` staging with `execute_token` approvals and live API readback.

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits, GAQL & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **SOLO**: `$20/mo` (`$200/yr`), 1 seat, 1 workspace — unlimited routine ad management writes (`0%` ad spend fee, zero per-account slot tolls) plus `$20/mo` included credits for AI creative/enrichment.
- **TEAM**: `$149/mo` (`$1,490/yr`), 3 seats, 1 workspace.
- **SCALE**: `$500/mo` (`$5,000/yr`), 5 seats, multi-workspace isolation & autonomous schedules.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.

## Links

- Website: [https://synterai.com/shopify-attribution-mcp](https://synterai.com/shopify-attribution-mcp)
- Hosted MCP Endpoint: `https://mcp.synterai.com`
- Open-Source MIT Repo & npm Package (`@synterai/mcp-server`): [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant & Agency Auth Docs: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)
- Verified Comparisons: [Synter vs Pipeboard](https://synterai.com/vs/pipeboard) | [Synter vs Composio](https://synterai.com/vs/composio) | [Synter vs AdCP](https://synterai.com/vs/adcp)

## License

MIT License.
