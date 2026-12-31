# `@synterai/tiktok-ads-mcp` — TikTok Ads MCP Server (Campaigns, Ad Groups & Creative Fatigue)

> Official MIT-licensed Synter MCP package for **TikTok Ads MCP Server (Campaigns, Ad Groups & Creative Fatigue)** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/tiktok-ads-mcp.svg)](https://www.npmjs.com/package/@synterai/tiktok-ads-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/tiktok-ads-mcp`

- Query live TikTok Ads spend, impressions, CTR, CPA, ROAS, and creative fatigue signals for `$0.00` (unlimited own-account reads).
- Create and update TikTok campaigns and ad groups with `PAUSED` defaults, `dry_run: true` previews, hard spend caps, and live readback.
- Reconcile TikTok Ads conversions against Shopify net orders, GA4, and server-side CAPI alongside Meta and Google Ads.
- Agency-safe workspace isolation, `--allow-accounts`, and zero per-account slot tolls.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "tiktok-ads-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/tiktok-ads-mcp@latest"]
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

- **Hard read-only mode**: `npx -y @synterai/tiktok-ads-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/tiktok-ads-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/tiktok-ads-mcp@latest --demo`

## Example Prompts

- "Pull last 30 days of TikTok Ads performance and flag creatives with declining CTR or rising CPA."
- "Compare TikTok Ads blended CAC against Meta Ads and Shopify net orders."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation, `$500.00` included monthly credits.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/tiktok-ads-mcp](https://synterai.com/tiktok-ads-mcp)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)
- Verified Comparisons: [Synter vs Pipeboard](https://synterai.com/vs/pipeboard) | [Synter vs Composio](https://synterai.com/vs/composio) | [Synter vs AdCP](https://synterai.com/vs/adcp)

## License

MIT License. See [LICENSE](./LICENSE).
