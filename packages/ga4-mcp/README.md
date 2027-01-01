# `@synterai/ga4-mcp` — Google Analytics 4 (GA4) & Ad Attribution MCP Server

> Official MIT-licensed Synter MCP package for **Google Analytics 4 (GA4) & Ad Attribution MCP Server** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/ga4-mcp.svg)](https://www.npmjs.com/package/@synterai/ga4-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/ga4-mcp`

- List GA4 properties, pull custom GA4 reports, and audit GA4 conversions (`ga4_get_properties`, `ga4_get_report`, `ga4_get_conversions`) for `$0.00`.
- Reconcile GA4 attributed conversions against Google Ads, Meta, LinkedIn, TikTok, and Shopify.
- Audit AI referral traffic and UTM tagging hygiene across every ad channel.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "ga4-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/ga4-mcp@latest"]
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

- **Hard read-only mode**: `npx -y @synterai/ga4-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/ga4-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/ga4-mcp@latest --demo`

## Example Prompts

- "Pull a GA4 report by session source/medium and key events for the last 30 days."
- "Compare GA4 paid conversions against reported Google Ads and Meta conversions."
- "Audit AI referral traffic (ChatGPT, Perplexity, Claude) in GA4 over the last 30 days."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **Routine Ad-Platform Writes (All Active Paid Plans)**: **`$0.00/write`** (unlimited campaign, ad, budget, keyword, pause/enable, and audience mutations).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits for optional AI creatives and 3rd-party data.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation (`POST /api/v1/workspaces`), `$500.00` included monthly credits, 99.9% SLA.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/mcp/ga4](https://synterai.com/mcp/ga4)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)

## License

MIT License. See [LICENSE](./LICENSE).
