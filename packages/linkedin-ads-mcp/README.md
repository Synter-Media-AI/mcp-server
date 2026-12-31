# `@synterai/linkedin-ads-mcp` — LinkedIn Ads MCP Server (Campaign Manager & ABM)

> Official MIT-licensed Synter MCP package for **LinkedIn Ads MCP Server (Campaign Manager & ABM)** in Claude Desktop, Claude Code, Cursor, OpenAI Codex, OpenCode, Windsurf, Cline, and Google Antigravity.

[![npm version](https://img.shields.io/npm/v/@synterai/linkedin-ads-mcp.svg)](https://www.npmjs.com/package/@synterai/linkedin-ads-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

## Why `@synterai/linkedin-ads-mcp`

- LinkedIn does not ship an official LinkedIn Ads MCP server. `@synterai/linkedin-ads-mcp` provides direct LinkedIn Marketing API read and write tools in Claude, Cursor, Codex, and ChatGPT.
- Pull live LinkedIn campaign performance, company engagement reports (`pull_linkedin_company_engagement`), CPL, and pacing for `$0.00` (unlimited own-account reads).
- Create campaign groups and `PAUSED` campaigns, sync CRM ABM target account lists (HubSpot, Salesforce, Attio), pause underperformers, and adjust budgets with human approval gates.
- Built for B2B agencies managing 20+ clients: one workspace per client, workspace-pinned scoped API keys, `--allow-accounts`, and included audit logs.

## 30-Second Setup (Zero Restart Required)

### Option 1: Local Stdio (`npx`, MIT-licensed)

Add to your `.mcp.json`, `claude_desktop_config.json`, or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "linkedin-ads-mcp": {
      "command": "npx",
      "args": ["-y", "@synterai/linkedin-ads-mcp@latest"]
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

- **Hard read-only mode**: `npx -y @synterai/linkedin-ads-mcp@latest --read-only`
- **Client account allowlist**: `npx -y @synterai/linkedin-ads-mcp@latest --allow-accounts <id1,id2>`
- **Zero-credential sandbox**: `npx -y @synterai/linkedin-ads-mcp@latest --demo`

## Example Prompts

- "Pull LinkedIn Ads spend, leads, CPL, and top engaged target accounts for the last 30 days."
- "Compare LinkedIn Ads CPL vs Google Ads and Microsoft Ads for this client workspace."
- "Stage a PAUSED LinkedIn Sponsored Content campaign targeting VP Marketing at B2B SaaS accounts (dry_run: true)."

## Transparent Pricing (`0%` Ad Spend Markup)

- **Own-Account Reporting, Audits & `dry_run` Previews**: **`$0.00`** (unlimited, no weekly cap, no credit card required).
- **SOLO**: **`$20/mo`** (`$200/yr`), 1 seat, 1 workspace, `$20.00` included monthly credits.
- **TEAM**: **`$149/mo`** (`$1,490/yr`), 3 seats, 1 workspace, `$149.00` included monthly credits.
- **SCALE**: **`$500/mo`** (`$5,000/yr`), 5 seats, multi-workspace isolation, `$500.00` included monthly credits.
- **CUSTOM**: Sales-led enterprise & multi-client agency contracts.
- **Zero per-account slot tolls** and **0% ad spend fee**. Start or upgrade directly in-thread via `upgrade_plan`.

## Links

- Website: [synterai.com](https://synterai.com) | [https://synterai.com/linkedin-ads-mcp](https://synterai.com/linkedin-ads-mcp)
- Hosted MCP: `https://mcp.synterai.com`
- Full Source & 30+ Platform Core Server: [github.com/Synter-Media-AI/mcp-server](https://github.com/Synter-Media-AI/mcp-server)
- Multi-Tenant Agency Auth Guide: [docs.synterai.com/api/multi-tenant-auth](https://docs.synterai.com/api/multi-tenant-auth)
- Verified Comparisons: [Synter vs Pipeboard](https://synterai.com/vs/pipeboard) | [Synter vs Composio](https://synterai.com/vs/composio) | [Synter vs AdCP](https://synterai.com/vs/adcp)

## License

MIT License. See [LICENSE](./LICENSE).
