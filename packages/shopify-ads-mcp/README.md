# `@synterai/shopify-ads-mcp` — Shopify Attribution & Ads Reconciliation MCP Server

> Official MIT-licensed Synter MCP package for **Shopify Attribution & Ads Reconciliation MCP Server** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/shopify-ads-mcp.svg)](https://www.npmjs.com/package/@synterai/shopify-ads-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/shopify-ads-mcp`

- Reconcile actual Shopify net orders and revenue (`shopify_get_sales_summary`, `shopify_get_orders`) against Meta, Google, TikTok, Reddit, and Klaviyo in Claude — stop platform ROAS double-counting.
- Zero GMV / revenue tax: unlimited `$0` own-account reads; flat tier plans (`SOLO $20/mo`, `TEAM $149/mo`, `SCALE $500/mo`) regardless of store GMV.
- Deploy post-ScriptTag Shopify Web Pixels (`shopify_create_web_pixel`), `orders/paid` webhooks, and 13-destination server-side CAPI with shared `event_id` deduplication.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "shopify-ads-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/shopify-ads-mcp@latest"]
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

- **Hard read-only mode**: `npx -y @synterai/shopify-ads-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/shopify-ads-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/shopify-ads-mcp@latest --demo`

## Example Prompts

- "Reconcile our Shopify net revenue over the last 30 days against Meta Ads and Google Ads reported revenue, and calculate true blended MER."
- "Audit our Shopify Web Pixel and CAPI deduplication health across Meta, Google, and TikTok."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation, `$500.00` included monthly credits.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/shopify-attribution-mcp](https://synterai.com/shopify-attribution-mcp)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)
- Verified Comparisons: [Synter vs Pipeboard](https://synterai.com/vs/pipeboard) | [Synter vs Composio](https://synterai.com/vs/composio) | [Synter vs AdCP](https://synterai.com/vs/adcp)

## License

MIT License. See [LICENSE](./LICENSE).
