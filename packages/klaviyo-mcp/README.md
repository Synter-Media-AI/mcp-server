# `@synterai/klaviyo-mcp` — Klaviyo Email, Flows & Paid Media Audience Sync MCP Server

> Official MIT-licensed Synter MCP package for **Klaviyo Email, Flows & Paid Media Audience Sync MCP Server** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/klaviyo-mcp.svg)](https://www.npmjs.com/package/@synterai/klaviyo-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/klaviyo-mcp`

- Pull Klaviyo campaigns, campaign metrics, flows, lists, and templates (`klaviyo_get_campaigns`, `klaviyo_get_campaign_metrics`, `klaviyo_get_flows`, `klaviyo_get_lists`) for `$0.00`.
- Create campaigns/events and update profile lists (`klaviyo_create_campaign`, `klaviyo_update_list_profiles`) with approval gates.
- Sync Klaviyo VIP and churn-risk cohorts directly into Meta, Google, and TikTok ad audiences.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "klaviyo-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/klaviyo-mcp@latest"]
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

- **Hard read-only mode**: `npx -y @synterai/klaviyo-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/klaviyo-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/klaviyo-mcp@latest --demo`

## Example Prompts

- "Pull Klaviyo campaign and flow revenue metrics for the last 30 days."
- "Reconcile Klaviyo attributed revenue with Shopify net sales and Meta/Google ad spend."
- "Sync our high-LTV Klaviyo list into a Meta lookalike seed audience."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **Routine Ad-Platform Writes (All Active Paid Plans)**: **`$0.00/write`** (unlimited campaign, ad, budget, keyword, pause/enable, and audience mutations).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits for optional AI creatives and 3rd-party data.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation (`POST /api/v1/workspaces`), `$500.00` included monthly credits, 99.9% SLA.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/mcp/klaviyo](https://synterai.com/mcp/klaviyo)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)

## License

MIT License. See [LICENSE](./LICENSE).
