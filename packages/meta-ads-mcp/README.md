# `@synterai/meta-ads-mcp` — Meta Ads MCP Server (Facebook & Instagram + CAPI)

> Official MIT-licensed Synter MCP package for **Meta Ads MCP Server (Facebook & Instagram + CAPI)** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/meta-ads-mcp.svg)](https://www.npmjs.com/package/@synterai/meta-ads-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/meta-ads-mcp`

- Pull live Meta Ads campaign, ad-set, and ad insights, creative fatigue diagnostics, and Meta CAPI/pixel health for `$0.00` (unlimited own-account reads).
- Stage `PAUSED` Meta campaigns, duplicate ad sets/ads, adjust budgets, sync Custom Audiences, and apply spend caps with `dry_run: true` previews.
- Reconcile Meta ROAS against Shopify net orders and GA4 with multi-client workspace isolation.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "meta-ads-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/meta-ads-mcp@latest"]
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

- **Hard read-only mode**: `npx -y @synterai/meta-ads-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/meta-ads-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/meta-ads-mcp@latest --demo`

## Example Prompts

- "Pull Meta Ads performance by campaign for the last 30 days and flag fatigued creatives with rising CPA."
- "Preview pausing Meta ad sets that spent over $250 with 0 purchases in the last 14 days (dry_run: true)."
- "Audit my Meta Pixel and CAPI event match quality and deduplication."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **Routine Ad-Platform Writes (All Active Paid Plans)**: **`$0.00/write`** (unlimited campaign, ad, budget, keyword, pause/enable, and audience mutations).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits for optional AI creatives and 3rd-party data.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation (`POST /api/v1/workspaces`), `$500.00` included monthly credits, 99.9% SLA.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/meta-ads-mcp](https://synterai.com/meta-ads-mcp)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)

## License

MIT License. See [LICENSE](./LICENSE).
