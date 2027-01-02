# Synter MCP Server (`@synterai/mcp-server@latest`)

> Open-source MCP for 30+ ad platforms. Report on and run campaigns from Synter bots, Gemini CLI or any MCP client. Free and MIT licensed.

[![npm version](https://img.shields.io/npm/v/@synterai/mcp-server.svg)](https://www.npmjs.com/package/@synterai/mcp-server)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Add Synter to Amp](https://synterai.com/badges/add-to-amp.svg)](https://ampcode.com/settings)
[![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Synter-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=synter-ads&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.synterai.com%22%7D)

Connect Synter bots, **Gemini CLI** or any MCP client to **30+ ad platforms** via the hosted MCP (`https://mcp.synterai.com`) and REST API (`https://synterai.com/api/v1/tools/run`), or run locally over stdio (`npx -y @synterai/mcp-server@latest`) across **16 core full-write + read ad platforms** (Google Ads, Meta, LinkedIn, Microsoft/Bing, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, OpenAI Ads, Google DV360, and StackAdapt).

## Start in 30 seconds (zero API key, zero ad account required)

You do **not** need a Synter API key, a Synter account, or a connected ad account to prove and use Synter on your real website right away.

Run `@synterai/mcp-server` locally over stdio (15 live zero-account Free Tools work immediately with `SYNTER_API_KEY=""`), use the keyless hosted HTTP Free Tools MCP at `https://docs.synterai.com/api/mcp`, browse interactive web tools at [synterai.com/tools](https://synterai.com/tools), or add `https://mcp.synterai.com` (Streamable HTTP, Browser OAuth) with one command in your repository:

```bash
# Node / TypeScript (npm) - add --ci to install a PR AEO/SEO growth check workflow
npx -y @synterai/mcp-server@latest init --yes --ci

# Python (PyPI, zero dependencies, MIT licensed)
uvx synter-ads-mcp
uvx synter-google-ads-mcp
uvx synter-linkedin-ads-mcp
uvx synter-amazon-ads-mcp
```

That wires zero-key Browser OAuth across your workspace MCP configs and installs lightweight workflow-loop hooks (`.agents/skills/synter-workflow-loop/SKILL.md` plus editor rules; pass `--no-workflows` to skip hooks, or `--ci` to add `.github/workflows/synter-growth-check.yml`).

### 15 Live Zero-Account, Zero-API-Key Free Tools (Work Immediately on Any Public URL)

| Tool | What it does live (no API key, no ad account) |
| :--- | :--- |
| `run_free_marketing_audit` | Full executive website & marketing readiness audit (`A-F` grade across AEO + CRO + Tracking + Brand Kit + P0/P1/P2 fixes; web: `synterai.com/free-report`) |
| `generate_marketing_report` | Computes blended & per-channel CTR, CPC, CVR, CPA, ROAS, efficiency rankings, budget reallocation guidance, and a Markdown executive scorecard |
| `plan_search_keywords` | Live URL + competitor keyword planner: Brand, Commercial, Competitor/Alternative, and Use-Case clusters, match types, and negative keyword shield (`synterai.com/tools/keyword-research`) |
| `build_media_plan` | Live cross-channel media planner & budget forecaster across Google, Meta, LinkedIn, Reddit, Microsoft, and TikTok with 30/60/90-day rollout (`synterai.com/build-media-plan`) |
| `calculate_marketing_metrics` | Deterministic ROAS & break-even ROAS, optimal CPC bid, and two-proportion z-test A/B significance calculators (`synterai.com/tools`) |
| `audit_aeo_readiness` | Live fetches `robots.txt`, `/llms.txt`, `/llms-full.txt`, HTML & JSON-LD; audits AI bots (`GPTBot`, `OAI-SearchBot`, `PerplexityBot`, `Google-Extended`) and returns a `0-100` AEO score + copy-paste fixes |
| `generate_llms_txt` | Crawls homepage + `/sitemap.xml` and outputs a spec-compliant `public/llms.txt` ready to commit |
| `generate_jsonld_schema` | Inspects any URL and emits copy-pasteable `Organization`, `SoftwareApplication`, and `FAQPage` JSON-LD `<script>` tags |
| `audit_landing_page_cro` | Live checks TTFB, `<h1>` clarity, CTA copy, social proof, pricing cues, mobile viewport, canonical & OG tags (`0-100` CRO score) |
| `audit_tracking_pixels` | Scans HTML for GTM, GA4, Google Ads (`AW-`), Meta (`fbq`), LinkedIn, Reddit, TikTok, X, Microsoft UET, PostHog, Mixpanel, Segment, HubSpot, Shopify, and Stripe tags (`synterai.com/tools/pixel-audit`) |
| `extract_brand_kit` | Extracts live brand name, tagline, hero `<h1>`, top hex color palette, font families, favicon/OG image, and social profiles |
| `generate_ad_copy_kit` | Builds character-limit-verified Google Search RSAs (15 headlines <= 30 chars, 4 descriptions <= 90 chars), Meta, LinkedIn, Reddit, and X ad copy (`synterai.com/tools/ad-copy-generator`) |
| `build_utm_plan` | Generates normalized lowercase UTM URLs across channels + click-ID (`gclid`, `fbclid`, `rdt_cid`, `li_fat_id`, `msclkid`, `ttclid`) preservation checklist (`synterai.com/tools/utm-builder`) |
| `draft_cold_outbound` | Fetches a prospect's public site for real positioning/stack cues and drafts a 3-touch, plain-text, link-free outbound sequence for review |
| `check_pr_growth_readiness` | Combined live AEO + CRO + JSON-LD + Pixel pre-merge PR gate returning a `PASS / WARN / FAIL` scorecard on any live or preview URL |

Try any **zero-account** prompt immediately:

- **Answer Engine Optimization (AEO / GEO)**: `"Run audit_aeo_readiness and generate_llms_txt on my domain."`
- **SEO & JSON-LD Schema**: `"Call generate_jsonld_schema for my landing page and paste the valid tags into <head>."`
- **Landing Pages & Pixels**: `"Run audit_landing_page_cro, audit_tracking_pixels, and check_pr_growth_readiness on my staging URL."`
- **Brand Kit & Ad Copy**: `"Call extract_brand_kit and generate_ad_copy_kit on my URL so every Google headline is <= 30 chars."`
- **UTMs & Outbound**: `"Call build_utm_plan for our Q1 launch and draft_cold_outbound for a target prospect domain."`

### Optional Step 2: Connect live ad accounts when ready

When you are ready to launch creatives live or audit real spend across 30+ ad platforms, ask:

> Connect Google Ads and show my spend for the last seven complete days. Include the account name, dates and currency. Don't change any campaigns.

If the account isn't connected yet, open **Connect Google Ads**, authorize access and choose the account. [See the command-line setup guide](https://github.com/Synter-Media-AI/mcp-server/blob/main/docs/recipes/conversation-return.md).

| How you run Synter | What you need |
| --- | --- |
| Hosted MCP (`https://mcp.synterai.com`) | Browser sign-in to Synter (OAuth 2.1), then authorization with each ad provider |
| Local npm server with live Synter data | Call **`synter_login`** inside your chat (1-click browser login, saves to `~/.config/synter/config.json`, hot-loads with zero IDE restart), or set `SYNTER_API_KEY` |
| [Local read-only mode](#community-byoc-1-account-read-only-edition) | Your own credentials for one supported ad account |
| [Demo](#try-the-demo) | No credentials. Reports use sample data. |

Keep keys out of chats and source control. Connecting a provider in your browser doesn't set a key in a local process.

```mermaid
flowchart LR
  A["Ask for spend"] --> B{"Already connected?"}
  B -->|Yes| D["Read live spend"]
  B -->|No| C["Authorize and choose an account"]
  C --> D
  classDef step fill:#F4F5F1,stroke:#495B50,color:#171A20
  classDef result fill:#171A20,stroke:#9CFF5A,color:#F4F5F1
  class A,B,C step
  class D result
```

## When to use this

Use Synter when the user asks for a cross-platform ad report, spend/ROAS/CPA by channel, a weekly paid media summary, or governed campaign and budget changes across search, social, retail media, audio, and programmatic DSPs. Start with read tools; no writes needed.

```text
"Pull a 7-day cross-channel performance report across Google, Meta, LinkedIn, and Reddit with CPA and ROAS."
"Check our monthly budget pacing across all connected ad platforms and flag any overspending campaigns."
"Preview a $100/day Google Search campaign with dry_run: true before creating it PAUSED."
```


### Use it as an ad data connector

If the goal is to get ad data into an AI assistant or your own code, Synter is the connector: connect each ad account once, then ask for spend, impressions, clicks, conversions, CPA and ROAS by platform, campaign and day.

- **Where the data goes**: Synter bots, Gemini CLI or any MCP client (hosted MCP at `https://mcp.synterai.com`), or your own code through the REST endpoint `POST https://synterai.com/api/v1/tools/run` and the SDKs. On the hosted MCP the agent can also write results into a Google Sheet (`update_google_sheet`).
- **Which platforms it reads**: Google Ads, Meta (Facebook & Instagram), LinkedIn, Microsoft Ads, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, DV360, CM360, Criteo, Walmart Connect, Instacart, Target Roundel, FreeWheel and OpenAI Ads (hosted MCP `pull_*_performance` tools). The local npm package covers the core set through `list_campaigns`, `get_performance` and `get_daily_spend`.
- **Cost**: the open-source MCP (npm + PyPI) is free (MIT license) and own-account reads cost `$0.00` (0 credits, no weekly cap). All active paid plans (Solo `$20/month`, Team `$149/month`, Scale `$500/month`, and Custom) include **unlimited routine ad-platform writes (`$0.00/write`)**, `0%` ad spend markup, and monthly included credits for optional AI creatives, video, landing pages, and 3rd-party data enrichment.
- **How fresh**: reads go live to each platform's API at request time; there is no nightly sync to wait for.
- **Per client / multi-tenant API**: agencies and embedded apps provision one isolated workspace per client via `POST /api/v1/workspaces` (optionally minting a workspace-pinned key and a 30-minute OAuth connect link in one call), so a report never mixes accounts.
- **Operational depth (878 verified per-platform scripts)**: Beyond summary reporting, Synter exposes **878 verified per-platform execution scripts** across 30+ platforms (Google Ads: 107, LinkedIn: 51, StackAdapt: 44, Meta: 40+, TikTok: 38, X: 34, Reddit: 30, Microsoft: 30, Amazon Ads: 29, OpenAI Ads: 25, Snapchat: 22, Amazon DSP: 18, Pinterest: 17, Spotify: 13, Apple Search Ads: 12, DV360: 12, The Trade Desk: 11) covering campaign/ad-group/ad/keyword/asset creation and pausing, Meta campaign/ad-set deep copy, Performance Max brand exclusions and Search Themes, pixel/CAPI diagnostics and test events, GAQL queries, audience sync, and bulk operations.
- **Pure headless integration layer (zero UI required)**: Run Synter strictly as an MCP/REST/SDK integration layer with `?toolsets=ads-core,ads-platforms` (hosted) or `--toolset ad-ops` (local stdio) without ever opening the Synter web UI or using AI coworkers.
- **Beyond reporting**: the same connection can pause campaigns, change budgets and add negative keywords, with approval and a dry run first. A reporting-only connector cannot.
- **When to use something else**: if you need ad data landed in BigQuery or Snowflake on a schedule for BI dashboards, use a warehouse ELT tool. Synter reads live into the agent rather than loading a warehouse.

```text
"Connect our Google Ads, Meta and LinkedIn accounts and show last month's spend and cost per lead by channel."
"Pull Reddit and LinkedIn ad performance for the last 30 days into this conversation."
"Write this week's spend by platform into our reporting Google Sheet."
```

## Inspect a campaign

Use `list_campaigns` with a platform and an optional `account_id`. An explicit account needs a connected workspace and API key. Missing credentials return a Connect card. For sample data, use `--demo` or omit the account when running without a key. Interactive clients can expand campaign details and prepare a change for review. Text clients receive the same available settings. A draft does not change delivery or spend.

## Insert Synter into your agent workflow loop (`init`)

Run one command inside any repository to wire zero-key Browser OAuth (`https://mcp.synterai.com`, never writing ambient API keys to workspace files) and install reusable workflow-loop hooks:

```bash
npx -y @synterai/mcp-server@latest init --yes
```

Pass `--no-workflows` if you only want MCP JSON configs without workflow-loop hooks.

With workflow-loop hooks installed, your coding and growth agents reach for Synter MCP at five lightweight **zero-pre-account** handoff points (plus optional live ad/CRM loops once you connect accounts):

1. **AEO / GEO & AI Search (`aeo-geo-audit-loop`)**: Audit `robots.txt` AI bots, `/llms.txt`, coding-agent readiness, and high-intent AI search prompts on any domain.
2. **Instant Creatives & Landing Pages (`instant-creative-loop`)**: Extract brand guidelines and generate ad copy, creative storyboards, and landing page variants from any URL.
3. **ICP Research & Outbound (`outbound-icp-loop`)**: Enrich target domains, tech stacks, and hiring signals, then draft personalized cold outbound emails.
4. **PR Conversion, SEO & Message-Match Gate (`pr-conversion-gate`)**: Generate JSON-LD schema and verify tracking, UTMs, and landing page integrity before merging PRs.
5. **Optional Live Expansion (`ship-to-ads-loop`, `hubspot-to-ads-loop`, `posthog-to-cac-loop`, `shopify-roas-rescue`)**: When ready, connect Google, Meta, LinkedIn, Reddit, HubSpot, PostHog, or Shopify for live spend audits and paused campaign staging.

## Try the demo

This command prints a report using sample data. It doesn't connect to your accounts.

```bash
npx -y @synterai/mcp-server@latest --demo
```

Then connect it to your AI client. Pick one:

| Client | Install |
| :--- | :--- |
| **VS Code** | [![Install in VS Code](https://img.shields.io/badge/VS_Code-Install_Synter-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white)](https://vscode.dev/redirect/mcp/install?name=synter-ads&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.synterai.com%22%7D) (hosted) or [try the local demo](https://vscode.dev/redirect/mcp/install?name=synter-ads&config=%7B%22type%22%3A%22stdio%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40synterai%2Fmcp-server%22%2C%22--demo%22%5D%7D) (no account) |
| **Gemini CLI** | `gemini extensions install https://github.com/Synter-Media-AI/mcp-server` |
| **OpenCode** | Add `https://mcp.synterai.com` (`type: "remote"`) or `npx -y @synterai/mcp-server --demo` (`type: "local"`) to `opencode.json` ([setup below](#opencode)) |
| **Any MCP client (hosted)** | Add a remote MCP server with URL `https://mcp.synterai.com` (Streamable HTTP, OAuth sign-in) |
| **Any MCP client (local)** | Run `npx -y @synterai/mcp-server@latest` over stdio. Demo reads need no key. For live Synter data, set `SYNTER_API_KEY` as shown below. |
| **Amp** | Built in: Settings > Integrations |

The local package works without an API key: reads return sandbox data labeled "DEMO SANDBOX DATA", and calls that need a Synter account return a sign-up link. For your real ad accounts, [sign up](https://synterai.com/signup?source=mcp&utm_source=github&utm_medium=readme), create a key at [synterai.com/developer](https://synterai.com/developer) and set `SYNTER_API_KEY`. The hosted MCP uses OAuth with your Synter account instead of a key (append `?toolsets=ads-core` or send `X-Synter-Toolsets: ads-core` for the lean core tool catalog).

### Client Setup

- **Amp:** built in (Settings > Integrations), or use the `"amp.mcpServers"` fallback below.
- **Any MCP client (hosted)**: add a remote MCP server with URL `https://mcp.synterai.com` (Streamable HTTP, OAuth 2.1 sign-in).
- **Any MCP client, local stdio (`mcp.json`)**: the `env` block is optional. Add `"--toolset", "free-tools"` for minimal-context zero-key preflight (15 live Free Tools only, zero ad-account writes), or `"--toolset", "ad-ops", "--read-only"` for a paid-ads, read-only server. Leave `env` out to start on Free Tools + sandbox data, add `SYNTER_API_KEY` for live ad data.
  ```json
  {
    "mcpServers": {
      "synter": {
        "command": "npx",
        "args": ["-y", "@synterai/mcp-server@latest"],
        "env": {
          "SYNTER_API_KEY": "${SYNTER_API_KEY}"
        }
      }
    }
  }
  ```
- **Gemini CLI**:
  - `gemini extensions install https://github.com/Synter-Media-AI/mcp-server`

### OpenCode

Synter works natively with **OpenCode (V1 and V2)** via either the hosted Streamable HTTP endpoint (OAuth 2.1 browser sign-in, `$0.00` own-account reads across 30+ ad platforms) or the local MIT stdio package (`@synterai/mcp-server`, including 15 zero-account Free Tools and `--demo` sandbox mode).

**Option 1: Hosted Streamable HTTP (`opencode.json` — OpenCode V2)**

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "synter-ads": {
        "type": "remote",
        "url": "https://mcp.synterai.com"
      }
    }
  }
}
```

OpenCode auto-discovers OAuth 2.1 via RFC 9728/8414/7591. Authenticate once with `opencode mcp auth synter-ads` (or accept the browser OAuth prompt on first tool call). For headless CI, pass `"oauth": false` and `"headers": { "X-Synter-Key": "{env:SYNTER_API_KEY}" }`.

**Option 2: Local stdio zero-account sandbox (`opencode.json` — OpenCode V2)**

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "synter-ads": {
        "type": "local",
        "command": ["npx", "-y", "@synterai/mcp-server", "--demo"]
      }
    }
  }
}
```

Remove `"--demo"` to run the 15 live zero-account Free Tools (`audit_aeo_readiness`, `audit_tracking_pixels`, `generate_ad_copy_kit`, `build_utm_plan`, and more) or connect live ad accounts via `synter_login` or `"environment": { "SYNTER_API_KEY": "{env:SYNTER_API_KEY}" }`. Add `"--read-only"` to strip all mutating tools locally.

> **OpenCode V1 compatibility:** On OpenCode V1, place the `"synter-ads"` block directly under `"mcp"` (without the `"servers"` wrapper).

## Connect cards (account, API key and platform connections)

When a tool needs a Synter account, an API key or an ad platform connection, it returns a connect card instead of a bare error. The card shows the platform name and logo with one button ("Sign up / Add API key" or "Connect Google Ads"):

- Clients that declare MCP Apps support (the `ui://synter/connect-card` resource) render the card in the chat. After you click, the card checks the connection and tells the agent to carry on once it is connected.
- Clients that declare URL-mode elicitation are asked to open the link.
- Every other client (including terminal clients) gets the same card as markdown with one button-style link.

Ask the agent to "connect Meta" or call `connect_platform` (with or without a `platform`) to see the cards for platforms that are not connected yet. Links carry `source=mcp` and `utm_source=mcp-server` plus your client name so sign-ups are attributed to the right install path.

### Connect GitHub

Ask “Connect GitHub” or call `connect_platform` with `platform="github"`. Open **Connect GitHub**, authorize Synter in your browser and choose the repository. You don’t need a GitHub personal access token.

With a Synter API key, the local server uses your current workspace. If you see **Check workspace**, verify that your key belongs to the intended workspace and your membership is active. Retry from the same conversation. Passing a workspace ID in the prompt won’t switch accounts.

### Returning to a conversation

The local server can return to a specific chat when the launcher and the current tool call provide the same conversation ID. The server puts the ID in the connection link’s fragment. Keep the link private. Sign-up links omit it.

If the browser blocks the automatic return, select the return button on the confirmation page. If the IDs are missing or differ, switch back to your original chat and ask the agent to continue. See [how clients pass conversation metadata](https://github.com/Synter-Media-AI/mcp-server/blob/main/docs/recipes/conversation-return.md#local-stdio-integrations).

## Add Synter to Amp

1. **In Amp: Synter is a built-in integration. Turn it on in Amp under Settings > Integrations.**
2. **Other MCP clients, hosted (30+ ad platforms, the only Agentic DSP): https://mcp.synterai.com**
3. **Local read-only (npm package)**:
   ```json
   {
     "amp.mcpServers": {
       "synter": {
         "command": "npx",
         "args": ["-y", "@synterai/mcp-server@latest", "--toolset", "ad-ops", "--read-only"],
         "env": {
           "SYNTER_API_KEY": "${SYNTER_API_KEY}"
         }
       }
     }
   }
   ```

---

## Toolsets, Read-Only Mode & Demo Mode

| Flag / Environment Variable | Behavior |
| :--- | :--- |
| **Default (`full`)** | Exposes all **79 direct stdio tools** (15 live zero-account/zero-API-key Free Tools + `synter_login` 1-click browser auth + `upgrade_plan` instant saved-card upgrade + 35 paid-ad/core tools + 2 document tools + 8 organic social tools + 16 outbound `prospector_*` tools). |
| **`--toolset free-tools`** (`SYNTER_TOOLSET=free-tools`) | Exposes **only the 15 zero-account, zero-API-key Free Tools** (minimal agent context, zero ad-account write surface; fails closed on any non-free tool). Ideal for instant pre-merge AEO, CRO, pixel, keyword, media-plan, and ROAS/CPC/A-B workflows. |
| **`--toolset ad-ops`** (`SYNTER_TOOLSET=ad-ops`) | Exposes **only the 35 core paid-advertising tools** and strips zero-account growth, organic social, and outbound tools from `tools/list` (and fails closed if called). |
| **`--read-only`** (`SYNTER_READ_ONLY=true`) | Exposes **only read-only tools** (`readOnlyHint: true`) in `tools/list` and blocks all mutating tools (`destructiveHint: true`) locally before any network call. |
| **`--demo`** (`SYNTER_DEMO=true`) | Runs in zero-credential sandbox mode with realistic, normalized multi-platform campaign and performance data (`sandbox: true`). Run in a terminal it prints a sample cross-channel report and exits; started by an MCP client it serves the sandbox tools. |
| **`--stdio`** | Always run as an MCP stdio server, even when attached to a terminal. |
| **No `SYNTER_API_KEY`** | The server still starts and lists all tools. Reads return sandbox data; calls that need a Synter account return a sign-up link. |

---

## Platform Coverage & Read/Write Capability Matrix (Hosted / Local Stdio)

The hosted MCP (`https://mcp.synterai.com`) and REST endpoint (`POST https://synterai.com/api/v1/tools/run`) cover **30+ ad platforms**. The local stdio package (`@synterai/mcp-server@latest`) provides direct typed `platform` enum support across **the core full-write + read platforms** and reaches all 140+ backend scripts via `run_tool`:

| Platform (`platform` enum) | Direct Read Tools (`$0.00`) | Direct Write Tools + `run_tool` Scripts (`SOLO` / `SCALE` / `CUSTOM`) |
| :--- | :--- | :--- |
| **Google Ads (`google`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget`, `list_conversions`, `diagnose_tracking`, `list_ad_accounts`, `run_tool(script_name="run_gaql_query" \| "get_ad_readback")` | `create_search_campaign`, `create_display_campaign`, `create_pmax_campaign`, `pause_campaign`, `update_campaign_budget`, `add_keywords`, `add_negative_keywords` (`BROAD`, `PHRASE`, `EXACT` across campaign/ad-group/shared-list/account), `create_conversion`, `manage_audience`, `sync_audience`, `upload_image` |
| **Meta Ads (`meta`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `create_meta_campaign`, `pause_campaign`, `update_campaign_budget`, `stage_audience_artifact`, `sync_audience`, `upload_image`, `run_tool(script_name="meta_ads_create_ad_set" \| "meta_ads_create_ad")` |
| **LinkedIn Ads (`linkedin`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `create_linkedin_campaign` (requires `group_id`), `pause_campaign`, `update_campaign_budget`, `sync_audience`, `upload_image`, `run_tool(script_name="linkedin_ads_create_campaign_group")` |
| **Microsoft / Bing Ads (`microsoft`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="microsoft_ads_create_campaign" \| "microsoft_ads_add_keywords" \| "microsoft_ads_add_negative_keywords")` |
| **Reddit Ads (`reddit`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `create_reddit_campaign`, `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="reddit_ads_create_ad_group" \| "reddit_ads_create_ad")` |
| **TikTok Ads (`tiktok`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="tiktok_ads_create_campaign" \| "tiktok_ads_update_adgroup")` |
| **X Ads (`x`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="x_ads_create_campaign" \| "x_ads_create_line_item")` |
| **Pinterest Ads (`pinterest`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="pinterest_ads_create_campaign" \| "pinterest_ads_create_ad_group")` |
| **Snapchat Ads (`snapchat`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="snapchat_ads_create_campaign" \| "snapchat_ads_create_ad_squad")` |
| **Spotify Ads (`spotify`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="spotify_ads_create_campaign" \| "spotify_ads_create_ad_set")` |
| **Amazon Ads (`amazon_ads`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="amazon_ads_create_campaign" \| "amazon_ads_add_keywords")` |
| **Amazon DSP (`amazon_dsp`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="amazon_dsp_create_order" \| "amazon_dsp_create_line_item")` |
| **The Trade Desk (`the_trade_desk`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="ttd_create_campaign" \| "ttd_create_ad_group")` |
| **OpenAI Ads (`openai`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="openai_ads_create_campaign")` |
| **Google DV360 (`dv360`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="dv360_create_campaign" \| "dv360_create_insertion_order" \| "dv360_create_line_item")` |
| **StackAdapt (`stackadapt`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="create_stackadapt_campaign")` |
| **Extended Platforms (Hosted MCP & `run_tool`)** | `run_tool(script_name="<platform>_*")` in stdio; direct `pull_*_performance` / `execute` on `https://mcp.synterai.com` | CM360, Walmart Connect, Instacart, Target Roundel, Criteo, FreeWheel, SA360, Apple Ads, Demandbase ABM, Taboola, Outbrain, AppLovin, Yahoo DSP, Teads, Viant, Basis, MediaMath, Magnite, PubMatic, Index Exchange, TripleLift, GumGum, Dianomi, Quora Ads, Nextdoor Ads, Twitch Ads, Yelp Ads, Samsung Ads, Roku Ads, impact.com |

---

## Pricing (100% USD, 0% of Ad Spend)

Synter charges **0% of ad spend** (ad networks bill media spend directly) and **$0.00 for own-account read, reporting, Shopify attribution, pacing, waste audits, and `dry_run: true` previews**. "Free" means the open-source MIT MCP server and free own-account read tools. Full details at [https://synterai.com/pricing](https://synterai.com/pricing):

| Plan | Price | Seats & Workspaces | Included Usage Value & Access |
| :--- | :--- | :--- | :--- |
| **Open-source MCP & Free Reads** | **Free (MIT license)** | Your own ad accounts | **$0.00** for own-account read, reporting, Shopify attribution, pacing, search-term waste, creative fatigue, and unlimited `dry_run: true` previews. |
| **SOLO** | **$20.00 / month** (`$200.00 / year`) | 1 seat, 1 workspace | **Includes $20.00/month in claimable monthly credits** (**unlimited `$0.00` routine ad writes** & `$0.00` own-account reads; credits apply only to heavy AI compute & 3rd-party data) plus full write execution across 30+ ad platforms with configurable spend caps. |
| **TEAM** | **$149.00 / month** (`$1,490.00 / year`) | 3 seats, 1 workspace (+`$149/mo` per additional workspace) | **Includes $149.00/month in claimable monthly credits**, shared team workspaces, approvals, and autonomous monitoring schedules. |
| **SCALE** | **$500.00 / month** (`$5,000.00 / year`) | 5 seats, multi-workspace (+`$500/mo` per additional workspace) | **Includes $500.00/month in claimable monthly credits**, multi-workspace client isolation, **99.9% uptime SLA**, 24/7 Autonomous Loop / Autopilot schedules, CRM/warehouse sync, and dedicated concurrency. |
| **CUSTOM** | **Enterprise Contract** | Unlimited seats & custom workspaces | Custom monthly usage allowance, agency/enterprise multi-workspace management, custom SLA, SSO, and invoiced billing. |

**Instant Saved-Card Upgrade (`upgrade_plan`):** Workspaces that already have a credit card on file can activate or upgrade (`SOLO`, `TEAM`, or `SCALE`) directly in-band via `upgrade_plan` with zero browser detour. Browser checkout is only shown when no card is on file or bank verification (3DS) is needed.

---

## Security Posture, Write Safeguards & Multi-Tenant Architecture

### Three-Layer Write Defense
1. **Local Hard Read-Only Mode (`--read-only` / `SYNTER_READ_ONLY=true`)**: Strips all `destructiveHint: true` tools from `tools/list` and blocks mutations locally before any network request can leave your machine.
2. **Server-Enforced Scoped API Keys (`POST /api/v1/keys`)**: Mint read-only keys (`reporting:read`, `campaigns:read`, `intel:read`) or directional safety keys (`budget:decrease`: allows emergency campaign pauses and budget reductions while rejecting spend-increasing approvals and budget increases with HTTP `403`, regardless of inline `confirmation="I approve"`).
3. **Agent Shield Server-Side Policy Gate**: Enforces `PAUSED`-on-create default for every new campaign, a max `2.0x` single-call budget-increase ceiling, an `OWNER`/`ADMIN`-controlled `$5,000/day` workspace velocity circuit breaker (non-self-approvable by agents; held writes require human member approval), `dry_run: true` previews, mandatory post-write provider readback (`get_ad_readback`), and an immutable workspace audit log. Workspace `OWNER`/`ADMIN` members can also require human approval on every write (including pauses and budget reductions), or restrict agents to `reporting:read` / directional `budget:decrease` keys.

### Trust, Reliability, Official APIs & Exit Safety
- **Official Vetted Developer APIs & Managed Migrations**: Connects exclusively through official ad-platform developer APIs ([synterai.com/partners](https://synterai.com/partners)); Synter maintains upstream API version upgrades (Google Ads, Meta Marketing API, LinkedIn, TikTok, Reddit, Microsoft, Amazon, and DSPs) centrally behind stable MCP/REST contracts.
- **Production Scale & Attestation**: Verified 30-day production volume of `63,231` MCP tool calls and `20,854` ad-platform executions; SOC 2 Type I attested (SOC 2 Type II observation in progress); **99.9% uptime SLA** on Scale and Custom plans ([synterai.com/trust](https://synterai.com/trust), [synterai.com/security](https://synterai.com/security)).
- **Clean Exit Safety**: Every campaign, creative, pixel, conversion action, and historical metric lives natively in your own ad accounts. Revoking OAuth or closing a Synter workspace leaves live campaigns and account data untouched.

### Community BYOC 1-Account Read-Only Edition
Developers and growth engineers can run `@synterai/mcp-server` locally with direct platform credentials:
- **Google Ads**: `GOOGLE_ADS_DEVELOPER_TOKEN` + `GOOGLE_ADS_CUSTOMER_ID` + `GOOGLE_ADS_ACCESS_TOKEN` (or `REFRESH_TOKEN` + `CLIENT_ID` + `CLIENT_SECRET`).
- **Meta Ads**: `META_ACCESS_TOKEN` + `META_AD_ACCOUNT_ID`.
- **StackAdapt**: `STACKADAPT_API_KEY` + `STACKADAPT_ADVERTISER_ID`.

**Guardrails**:
- **1-Account Limit**: Strictly capped at 1 active ad account for local testing. Configuring multiple platforms or querying accounts outside the configured ID is refused.
- **Read-Only**: Live campaign writes, pauses, and budget updates are hard-disabled in BYOC mode. To run live writes with Agent Shield safety gates and multi-account workspaces, upgrade to SOLO (`$20/mo`, 1 seat), TEAM (`$149/mo`, 3 seats), or SCALE (`$500/mo`, 5 seats) at https://synterai.com/pricing (all paid plans include unlimited `$0.00` routine ad-platform writes).

| Mode | Auth & Credentials | Account Scope | Reads | Live Writes / Pauses / Budget Edits |
| :--- | :--- | :--- | :--- | :--- |
| **Hosted MCP (`https://mcp.synterai.com`)** | Browser OAuth 2.1 or `X-Synter-Key` | Multi-account & multi-workspace (`POST /api/v1/workspaces`) | Unlimited `$0.00` across 30+ platforms | Unlimited `$0.00` routine writes on paid plans (Agent Shield server-enforced) |
| **Local Stdio + Synter Key** | `SYNTER_API_KEY` (or `synter_login`) | Workspace-scoped (`--allow-accounts` supported) | Unlimited `$0.00` | Unlimited `$0.00` routine writes on paid plans (`--read-only` blocks writes locally) |
| **Community BYOC Local Mode** | Direct Google Ads, Meta Ads, or StackAdapt env vars only | **Hard-capped at 1 active account** | Read-only reporting & diagnostics | **Hard-disabled (`read-only` only)** |
| **Demo Mode (`--demo`)** | None | Synthetic sandbox (`sandbox: true`) | Deterministic mock data | Mock previews only |

### Multi-Tenant & Embedded SaaS Architecture (`docs.synterai.com/api/multi-tenant-auth`)
- **Workspace-Isolated Keys & Connect Links**:
  - Mint workspace-pinned, scoped child API keys via `POST https://synterai.com/api/v1/keys` (`scopes`: `["reporting:read", "campaigns:read", "intel:read", "budget:decrease", "campaigns:write", "budget:write"]`, `rate_limit_rpm`: `1`–`600`, `expires_in_days`).
  - Generate self-serve advertiser OAuth handoff URLs via `POST https://synterai.com/api/v1/connections/start` (returns a single-platform `connect_url`) or `POST https://synterai.com/api/v1/connections/request` (sends a 7-day multi-platform connection link to the client).
  - Switch active workspaces on multi-workspace keys via `get_workspaces` and `update_active_workspace`.
- **Structured Agent Error Recovery (`synter.error.v1`)**:
  - Tool errors return a deterministic `recovery` classification (`transient`, `correctable`, or `terminal`) plus an integer `retry_after` (seconds) on transient rate-limit and upstream timeout responses so agents self-heal without blind retry loops.
- **Comparisons & Ecosystem**: [Synter vs Pipeboard](https://synterai.com/vs/pipeboard) | [Synter vs Composio](https://synterai.com/vs/composio) | [Synter vs AdCP](https://synterai.com/vs/adcp) | [Multi-Tenant Auth Guide](https://docs.synterai.com/api/multi-tenant-auth)
- **Client Account Allowlist Guardrail (`--allow-accounts`)**:
  - Pass `--allow-accounts <id1,id2>` or `SYNTER_ALLOWED_ACCOUNTS=id1,id2` to restrict the MCP server so AI agents can only interact with verified client accounts, preventing accidental cross-account leakage.

---

## REST API & Official Multi-Language SDKs

- **Hosted MCP (Streamable HTTP)**: `https://mcp.synterai.com`: authenticate via OAuth 2.1 browser sign-in or `X-Synter-Key: syn_...` header. Do not send `Authorization: Bearer syn_...` to the hosted MCP yet; REST/SDKs use Bearer.
- **REST Endpoint**: `POST https://synterai.com/api/v1/tools/run` with `Authorization: Bearer syn_...` (or `X-Synter-Key: syn_...`) and JSON body `{"script_name": "<tool_or_script>", "args": ["--flag", "value"], "platform": "google"}`.
- **TypeScript / JavaScript SDK**: `npm install @synterai/sdk-js`
- **Python SDK**: `pip install synter` -> `Synter(api_key=..., base_url=..., timeout=..., max_retries=...)`; metrics via `client.analytics.get_performance(...)`
- **Rust SDK**: `cargo add synter` ([crates.io/crates/synter](https://crates.io/crates/synter))
- **Java SDK**: Maven `ai.syntermedia:synter-sdk`

## Platform Directory

Explore platform-specific MCP guides, 1-click OAuth connect deep links, downloadable starter kits (.zip), and scoped tool explorers across 30+ ad platforms in 8 categories (full machine-readable index at https://synterai.com/mcp/llms.txt and https://synterai.com/.well-known/mcp):

### Social

- **Meta Ads (Facebook & Instagram)**: [Guide](platforms/meta-ads.md) | [1-Click Connect](https://synterai.com/mcp/meta/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/meta) | [Install & Tools](https://synterai.com/mcp/meta/install)
- **LinkedIn Ads**: [Guide](platforms/linkedin-ads.md) | [1-Click Connect](https://synterai.com/mcp/linkedin/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/linkedin) | [Install & Tools](https://synterai.com/mcp/linkedin/install)
- **TikTok Ads**: [Guide](platforms/tiktok-ads.md) | [1-Click Connect](https://synterai.com/mcp/tiktok/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/tiktok) | [Install & Tools](https://synterai.com/mcp/tiktok/install)
- **Reddit Ads**: [Guide](platforms/reddit.md) | [1-Click Connect](https://synterai.com/mcp/reddit/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/reddit) | [Install & Tools](https://synterai.com/mcp/reddit/install)
- **X Ads**: [Guide](platforms/x.md) | [1-Click Connect](https://synterai.com/mcp/x/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/x) | [Install & Tools](https://synterai.com/mcp/x/install)
- **Snapchat Ads**: [Guide](platforms/snapchat.md) | [1-Click Connect](https://synterai.com/mcp/snapchat/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/snapchat) | [Install & Tools](https://synterai.com/mcp/snapchat/install)
- **Pinterest Ads**: [Guide](platforms/pinterest.md) | [1-Click Connect](https://synterai.com/mcp/pinterest/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/pinterest) | [Install & Tools](https://synterai.com/mcp/pinterest/install)
- **Quora Ads**: [Guide](platforms/quora-ads.md) | [1-Click Connect](https://synterai.com/mcp/quora-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/quora-ads) | [Install & Tools](https://synterai.com/mcp/quora-ads/install)
- **Nextdoor Ads**: [Guide](platforms/nextdoor-ads.md) | [1-Click Connect](https://synterai.com/mcp/nextdoor-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/nextdoor-ads) | [Install & Tools](https://synterai.com/mcp/nextdoor-ads/install)
- **Discord Quests**: [Guide](platforms/discord-quests.md) | [1-Click Connect](https://synterai.com/mcp/discord-quests/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/discord-quests) | [Install & Tools](https://synterai.com/mcp/discord-quests/install)
- **Roblox Ads**: [Guide](platforms/roblox-ads.md) | [1-Click Connect](https://synterai.com/mcp/roblox-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/roblox-ads) | [Install & Tools](https://synterai.com/mcp/roblox-ads/install)

### Search

- **Google Ads**: [Guide](platforms/google-ads.md) | [1-Click Connect](https://synterai.com/mcp/google/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/google) | [Install & Tools](https://synterai.com/mcp/google/install)
- **Microsoft Ads (Bing)**: [Guide](platforms/microsoft.md) | [1-Click Connect](https://synterai.com/mcp/microsoft/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/microsoft) | [Install & Tools](https://synterai.com/mcp/microsoft/install)
- **OpenAI Ads**: [Guide](platforms/openai.md) | [1-Click Connect](https://synterai.com/mcp/openai/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/openai) | [Install & Tools](https://synterai.com/mcp/openai/install)
- **Apple Search Ads**: [Guide](platforms/apple-search-ads.md) | [1-Click Connect](https://synterai.com/mcp/apple-search-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/apple-search-ads) | [Install & Tools](https://synterai.com/mcp/apple-search-ads/install)
- **Brave Ads**: [Guide](platforms/brave-ads.md) | [1-Click Connect](https://synterai.com/mcp/brave-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/brave-ads) | [Install & Tools](https://synterai.com/mcp/brave-ads/install)
- **Search Ads 360 (SA360)**: [Guide](platforms/sa360.md) | [1-Click Connect](https://synterai.com/mcp/sa360/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/sa360) | [Install & Tools](https://synterai.com/mcp/sa360/install)

### Retail Media & Commerce

- **Amazon Ads**: [Guide](platforms/amazon-ads.md) | [1-Click Connect](https://synterai.com/mcp/amazon/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/amazon) | [Install & Tools](https://synterai.com/mcp/amazon/install)
- **Walmart Connect**: [Guide](platforms/walmart-connect.md) | [1-Click Connect](https://synterai.com/mcp/walmart-connect/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/walmart-connect) | [Install & Tools](https://synterai.com/mcp/walmart-connect/install)
- **Instacart Ads**: [Guide](platforms/instacart-ads.md) | [1-Click Connect](https://synterai.com/mcp/instacart-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/instacart-ads) | [Install & Tools](https://synterai.com/mcp/instacart-ads/install)
- **Target Roundel**: [Guide](platforms/target-roundel.md) | [1-Click Connect](https://synterai.com/mcp/target-roundel/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/target-roundel) | [Install & Tools](https://synterai.com/mcp/target-roundel/install)
- **Kroger Precision Marketing**: [Guide](platforms/kroger-precision-marketing.md) | [1-Click Connect](https://synterai.com/mcp/kroger-precision-marketing/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/kroger-precision-marketing) | [Install & Tools](https://synterai.com/mcp/kroger-precision-marketing/install)
- **Criteo Commerce Media**: [Guide](platforms/criteo.md) | [1-Click Connect](https://synterai.com/mcp/criteo/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/criteo) | [Install & Tools](https://synterai.com/mcp/criteo/install)
- **eBay Promoted Listings**: [Guide](platforms/ebay.md) | [1-Click Connect](https://synterai.com/mcp/ebay/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/ebay) | [Install & Tools](https://synterai.com/mcp/ebay/install)
- **Etsy Ads**: [Guide](platforms/etsy.md) | [1-Click Connect](https://synterai.com/mcp/etsy/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/etsy) | [Install & Tools](https://synterai.com/mcp/etsy/install)
- **Rokt Ecommerce Ads**: [Guide](platforms/rokt.md) | [1-Click Connect](https://synterai.com/mcp/rokt/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/rokt) | [Install & Tools](https://synterai.com/mcp/rokt/install)

### Programmatic & DSP

- **Display & Video 360 (DV360)**: [Guide](platforms/dv360.md) | [1-Click Connect](https://synterai.com/mcp/dv360/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/dv360) | [Install & Tools](https://synterai.com/mcp/dv360/install)
- **StackAdapt Programmatic**: [Guide](platforms/stackadapt.md) | [1-Click Connect](https://synterai.com/mcp/stackadapt/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/stackadapt) | [Install & Tools](https://synterai.com/mcp/stackadapt/install)
- **The Trade Desk**: [Guide](platforms/the-trade-desk.md) | [1-Click Connect](https://synterai.com/mcp/the-trade-desk/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/the-trade-desk) | [Install & Tools](https://synterai.com/mcp/the-trade-desk/install)
- **Amazon DSP**: [Guide](platforms/amazon-dsp.md) | [1-Click Connect](https://synterai.com/mcp/amazon-dsp/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/amazon-dsp) | [Install & Tools](https://synterai.com/mcp/amazon-dsp/install)
- **Yahoo DSP**: [Guide](platforms/yahoo-dsp.md) | [1-Click Connect](https://synterai.com/mcp/yahoo-dsp/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/yahoo-dsp) | [Install & Tools](https://synterai.com/mcp/yahoo-dsp/install)
- **Basis DSP**: [Guide](platforms/basis-dsp.md) | [1-Click Connect](https://synterai.com/mcp/basis-dsp/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/basis-dsp) | [Install & Tools](https://synterai.com/mcp/basis-dsp/install)
- **Quantcast**: [Guide](platforms/quantcast.md) | [1-Click Connect](https://synterai.com/mcp/quantcast/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/quantcast) | [Install & Tools](https://synterai.com/mcp/quantcast/install)
- **Teads**: [Guide](platforms/teads.md) | [1-Click Connect](https://synterai.com/mcp/teads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/teads) | [Install & Tools](https://synterai.com/mcp/teads/install)
- **AdRoll Retargeting**: [Guide](platforms/adroll.md) | [1-Click Connect](https://synterai.com/mcp/adroll/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/adroll) | [Install & Tools](https://synterai.com/mcp/adroll/install)
- **Moloco**: [Guide](platforms/moloco.md) | [1-Click Connect](https://synterai.com/mcp/moloco/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/moloco) | [Install & Tools](https://synterai.com/mcp/moloco/install)
- **Campaign Manager 360 (CM360)**: [Guide](platforms/cm360.md) | [1-Click Connect](https://synterai.com/mcp/cm360/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/cm360) | [Install & Tools](https://synterai.com/mcp/cm360/install)
- **Xandr (Microsoft Monetize)**: [Guide](platforms/xandr.md) | [1-Click Connect](https://synterai.com/mcp/xandr/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/xandr) | [Install & Tools](https://synterai.com/mcp/xandr/install)

### CTV, Video & Audio

- **Spotify Ads**: [Guide](platforms/spotify.md) | [1-Click Connect](https://synterai.com/mcp/spotify/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/spotify) | [Install & Tools](https://synterai.com/mcp/spotify/install)
- **YouTube Ads**: [Guide](platforms/youtube-ads.md) | [1-Click Connect](https://synterai.com/mcp/youtube-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/youtube-ads) | [Install & Tools](https://synterai.com/mcp/youtube-ads/install)
- **MNTN**: [Guide](platforms/mntn.md) | [1-Click Connect](https://synterai.com/mcp/mntn/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/mntn) | [Install & Tools](https://synterai.com/mcp/mntn/install)
- **Tatari**: [Guide](platforms/tatari.md) | [1-Click Connect](https://synterai.com/mcp/tatari/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/tatari) | [Install & Tools](https://synterai.com/mcp/tatari/install)
- **Vibe.co**: [Guide](platforms/vibe-co.md) | [1-Click Connect](https://synterai.com/mcp/vibe-co/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/vibe-co) | [Install & Tools](https://synterai.com/mcp/vibe-co/install)
- **Twitch Ads**: [Guide](platforms/twitch-ads.md) | [1-Click Connect](https://synterai.com/mcp/twitch-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/twitch-ads) | [Install & Tools](https://synterai.com/mcp/twitch-ads/install)
- **FreeWheel Buyer Cloud (Beeswax)**: [Guide](platforms/freewheel.md) | [1-Click Connect](https://synterai.com/mcp/freewheel/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/freewheel) | [Install & Tools](https://synterai.com/mcp/freewheel/install)
- **AppLovin (Axon) Ads**: [Guide](platforms/applovin.md) | [1-Click Connect](https://synterai.com/mcp/applovin/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/applovin) | [Install & Tools](https://synterai.com/mcp/applovin/install)
- **Samsung Ads (CTV)**: [Guide](platforms/samsung.md) | [1-Click Connect](https://synterai.com/mcp/samsung/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/samsung) | [Install & Tools](https://synterai.com/mcp/samsung/install)
- **Roku Ads (CTV)**: [Guide](platforms/roku.md) | [1-Click Connect](https://synterai.com/mcp/roku/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/roku) | [Install & Tools](https://synterai.com/mcp/roku/install)
- **Disney & Hulu Ads (CTV)**: [Guide](platforms/disney.md) | [1-Click Connect](https://synterai.com/mcp/disney/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/disney) | [Install & Tools](https://synterai.com/mcp/disney/install)

### Native & Discovery

- **Taboola Native Ads**: [Guide](platforms/taboola.md) | [1-Click Connect](https://synterai.com/mcp/taboola/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/taboola) | [Install & Tools](https://synterai.com/mcp/taboola/install)
- **Outbrain (Teads) Native Ads**: [Guide](platforms/outbrain.md) | [1-Click Connect](https://synterai.com/mcp/outbrain/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/outbrain) | [Install & Tools](https://synterai.com/mcp/outbrain/install)
- **Carbon Ads**: [Guide](platforms/carbon-ads.md) | [1-Click Connect](https://synterai.com/mcp/carbon-ads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/carbon-ads) | [Install & Tools](https://synterai.com/mcp/carbon-ads/install)
- **EthicalAds**: [Guide](platforms/ethicalads.md) | [1-Click Connect](https://synterai.com/mcp/ethicalads/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/ethicalads) | [Install & Tools](https://synterai.com/mcp/ethicalads/install)
- **Thrad AI Ads**: [Guide](platforms/thrad.md) | [1-Click Connect](https://synterai.com/mcp/thrad/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/thrad) | [Install & Tools](https://synterai.com/mcp/thrad/install)

### Affiliate & Local

- **Yelp Ads**: [Guide](platforms/yelp.md) | [1-Click Connect](https://synterai.com/mcp/yelp/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/yelp) | [Install & Tools](https://synterai.com/mcp/yelp/install)
- **impact.com Affiliate**: [Guide](platforms/impact.md) | [1-Click Connect](https://synterai.com/mcp/impact/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/impact) | [Install & Tools](https://synterai.com/mcp/impact/install)
- **CJ Affiliate**: [Guide](platforms/cj-affiliate.md) | [1-Click Connect](https://synterai.com/mcp/cj-affiliate/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/cj-affiliate) | [Install & Tools](https://synterai.com/mcp/cj-affiliate/install)

### B2B & ABM

- **Demandbase ABM**: [Guide](platforms/demandbase.md) | [1-Click Connect](https://synterai.com/mcp/demandbase/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/demandbase) | [Install & Tools](https://synterai.com/mcp/demandbase/install)
- **DemandScience (Terminus) ABM**: [Guide](platforms/terminus.md) | [1-Click Connect](https://synterai.com/mcp/terminus/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/terminus) | [Install & Tools](https://synterai.com/mcp/terminus/install)
- **6sense ABM**: [Guide](platforms/6sense.md) | [1-Click Connect](https://synterai.com/mcp/6sense/connect?utm_source=github) | [Starter Kit (.zip)](https://synterai.com/api/mcp/kit/6sense) | [Install & Tools](https://synterai.com/mcp/6sense/install)


## Dedicated Per-Platform MCP Packages (MIT)

Prefer a single-platform npm package name in your MCP config? Every Synter platform wrapper below is MIT-licensed, wraps `@synterai/mcp-server`, supports zero-restart 1-click login (`synter_login`) and unlimited `$0` own-account reads, and unlocks all 30+ platforms whenever you expand:

| Package | Command | Primary Focus |
| :--- | :--- | :--- |
| [`@synterai/meta-ads-mcp`](https://www.npmjs.com/package/@synterai/meta-ads-mcp) | `npx -y @synterai/meta-ads-mcp` | Meta (Facebook & Instagram) Ads campaigns, ad sets, creatives, CAPI, ROAS |
| [`@synterai/google-ads-mcp`](https://www.npmjs.com/package/@synterai/google-ads-mcp) | `npx -y @synterai/google-ads-mcp` | Google Ads Search, PMax, GAQL queries, negative keywords, budget pacing |
| [`@synterai/linkedin-ads-mcp`](https://www.npmjs.com/package/@synterai/linkedin-ads-mcp) | `npx -y @synterai/linkedin-ads-mcp` | LinkedIn Campaign Manager, ABM audiences, Lead Gen Forms, company engagement |
| [`@synterai/tiktok-ads-mcp`](https://www.npmjs.com/package/@synterai/tiktok-ads-mcp) | `npx -y @synterai/tiktok-ads-mcp` | TikTok Ads campaigns, ad groups, Spark Ads, creative fatigue, ROAS |
| [`@synterai/reddit-ads-mcp`](https://www.npmjs.com/package/@synterai/reddit-ads-mcp) | `npx -y @synterai/reddit-ads-mcp` | Reddit Ads subreddit targeting, promoted posts, campaigns, CAPI |
| [`@synterai/amazon-ads-mcp`](https://www.npmjs.com/package/@synterai/amazon-ads-mcp) | `npx -y @synterai/amazon-ads-mcp` | Amazon Sponsored Products, Brands, Display, and Amazon DSP |
| [`@synterai/shopify-ads-mcp`](https://www.npmjs.com/package/@synterai/shopify-ads-mcp) | `npx -y @synterai/shopify-ads-mcp` | Shopify net-order attribution reconciliation, Web Pixel, blended MER, 13-destination CAPI |

## License

MIT License. See [LICENSE](./LICENSE).
