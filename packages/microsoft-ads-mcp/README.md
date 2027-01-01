# `@synterai/microsoft-ads-mcp` — Microsoft Ads (Bing Ads) MCP Server

> Official MIT-licensed Synter MCP package for **Microsoft Ads (Bing Ads) MCP Server** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/microsoft-ads-mcp.svg)](https://www.npmjs.com/package/@synterai/microsoft-ads-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/microsoft-ads-mcp`

- Pull Microsoft Ads / Bing campaign performance (`pull_microsoft_ads_performance`), keywords (`microsoft_ads_get_keywords`), and search terms (`microsoft_ads_get_search_terms`) for `$0.00`.
- Add negative keywords, adjust budgets, pause campaigns, and stage `PAUSED` search campaigns with `dry_run: true` previews.
- Compare Bing Ads CPC and CPA directly against Google Ads in one MCP workspace.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "microsoft-ads-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/microsoft-ads-mcp@latest"]
    }
  }
}
```

Then ask your AI assistant to run **`synter_login`** for 1-click browser sign-in with **no IDE restart**, or start immediately with 15 zero-account free marketing/AEO/CRO tools.

### Option 2: Hosted Streamable HTTP (OAuth 2.1, All 30+ Ad Platforms)

```bash
claude mcp add --transport http synter-ads "https://mcp.synterai.com?toolsets=ads-core"
```

### Security & Agency Flags

- **Hard read-only mode**: `npx -y @synterai/microsoft-ads-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/microsoft-ads-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/microsoft-ads-mcp@latest --demo`

## Example Prompts

- "Audit Microsoft Ads search terms over the last 30 days and highlight wasted spend."
- "Compare Microsoft Ads vs Google Ads CPA and impression share for non-brand search."
- "Preview adding negative keywords to stop irrelevant Bing queries (dry_run: true)."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **Routine Ad-Platform Writes (All Active Paid Plans)**: **`$0.00/write`** (unlimited campaign, ad, budget, keyword, pause/enable, and audience mutations).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits for optional AI creatives and 3rd-party data.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation (`POST /api/v1/workspaces`), `$500.00` included monthly credits, 99.9% SLA.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/mcp/microsoft-ads](https://synterai.com/mcp/microsoft-ads)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)

## License

MIT License. See [LICENSE](./LICENSE).
