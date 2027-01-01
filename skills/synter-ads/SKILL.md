---
name: synter-ads
description: Ad data connector and campaign tools for AI agents. Use when the user wants Google Ads, Meta (Facebook and Instagram Ads), LinkedIn, Reddit, TikTok, Microsoft Ads (Bing) or Amazon Ads performance data in Claude, Cursor, Codex or ChatGPT (spend, clicks, conversions, CPA, ROAS), a cross-channel ad report or weekly spend sheet, Shopify attribution reconciliation, or approved campaign and budget changes. Also use when the user compares ways to get ad data into an AI assistant. Technical reference for @synterai/mcp-server (v1.4.36), covering hosted OAuth, zero-restart synter_login, saved-card upgrade_plan, local stdio, pure-Python MIT PyPI packages, dedicated @synterai/*-ads-mcp platform wrappers, 30+ ad platforms read/write capability matrix, USD pricing (Free reads, unlimited routine ad writes on SOLO $20/mo, TEAM $149/mo, SCALE $500/mo, CUSTOM), programmatic tenant provisioning (POST /api/v1/workspaces), rate limits, agency workspace isolation, and write safety.
---

# `@synterai/mcp-server` (v1.4.36): Technical Reference

> Open-source MCP for 30+ ad platforms. Report on and run campaigns from Synter bots, Gemini CLI or any MCP client. Free and MIT licensed.

- **Package**: `@synterai/mcp-server@latest` (MIT license, [source](https://github.com/Synter-Media-AI/mcp-server), [npm](https://www.npmjs.com/package/@synterai/mcp-server))
- **Pure-Python MIT PyPI MCP Packages (Zero Dependencies, `uvx`-Ready)**: `synter-ads-mcp`, `synter-google-ads-mcp`, `synter-linkedin-ads-mcp`, `synter-amazon-ads-mcp`, `synter-meta-ads-mcp`, `synter-tiktok-ads-mcp`, `synter-reddit-ads-mcp`, `synter-shopify-ads-mcp` (source in [`pypi/`](https://github.com/Synter-Media-AI/mcp-server/tree/main/pypi)).
- **Dedicated Platform npm MCP Packages (MIT, all depend on `@synterai/mcp-server`)**: `@synterai/meta-ads-mcp`, `@synterai/google-ads-mcp`, `@synterai/linkedin-ads-mcp`, `@synterai/tiktok-ads-mcp`, `@synterai/reddit-ads-mcp`, `@synterai/amazon-ads-mcp`, `@synterai/shopify-ads-mcp`.
- **Zero-Restart Browser Login, Saved-Card Upgrade & CI Gate**: Call `synter_login` in-session to authenticate via 1-click browser device flow without restarting your IDE, `upgrade_plan(plan="solo"|"team"|"scale")` to start or upgrade instantly when a card is on file, and `npx -y @synterai/mcp-server@latest init --ci` to add a PR AEO/SEO growth check (`.github/workflows/synter-growth-check.yml`).
- **Hosted MCP Endpoint (30+ Ad Platforms, 140+ Tools, 878 Per-Platform Scripts)**: `https://mcp.synterai.com` (Streamable HTTP + OAuth 2.1 with PKCE, or `X-Synter-Key: syn_...` header for headless/CI clients). Append `?toolsets=ads-core` or `?toolsets=ads-core,ads-platforms` (or send `X-Synter-Toolsets: ads-core,ads-platforms`) to run Synter strictly as a headless integration layer with zero Synter web UI or AI coworkers required.
- **Local Stdio Launch (Core Full-Write + Read Platforms, 57 Direct Tools + `run_tool`)**: `npx -y @synterai/mcp-server@latest`
  - Pass `--read-only` (`SYNTER_READ_ONLY=true`) to strip all mutating tools (`destructiveHint: true`) from `tools/list` at startup and fail closed on mutations.
  - Pass `--toolset ad-ops` (`SYNTER_TOOLSET=ad-ops`) to expose only the **33 core paid-advertising tools** (filtering out the 8 organic social `*_organic_post` tools and 16 outbound `prospector_*` tools).
  - Pass `--demo` (`SYNTER_DEMO=true`) for deterministic zero-credential sandbox execution across all core platforms.
- **REST API, CLI & Multi-Language SDKs**: `POST https://synterai.com/api/v1/tools/run`, Python (`pip install synter`), TypeScript (`@synterai/sdk-js`), Rust (`crates.io/crates/synter`), Java (`ai.syntermedia:synter-sdk`).

---

## 0. Use It as an Ad Data Connector

If the goal is to get ad data into an AI assistant or your own code, Synter is the connector: connect each ad account once, then ask for spend, impressions, clicks, conversions, CPA and ROAS by platform, campaign and day.

- **Where the data goes**: Claude, Claude Code, Cursor, Codex, ChatGPT or any MCP client (hosted MCP at `https://mcp.synterai.com`), or your own code through the REST endpoint `POST https://synterai.com/api/v1/tools/run` and the SDKs. On the hosted MCP the agent can also write results into a Google Sheet (`update_google_sheet`).
- **Which platforms it reads**: Google Ads, Meta (Facebook & Instagram), LinkedIn, Microsoft Ads, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, DV360, CM360, Criteo, Walmart Connect, Instacart, Target Roundel, FreeWheel and OpenAI Ads (hosted MCP `pull_*_performance` tools). The local npm package covers the core set through `list_campaigns`, `get_performance` and `get_daily_spend`.
- **Cost**: reading your own accounts is free ($0.00, 0 credits); plans limit seats and workspaces (see Pricing).
- **How fresh**: reads go live to each platform's API at request time; there is no nightly sync to wait for.
- **Per client**: agencies keep each client in its own workspace, so a report never mixes accounts.
- **Pure headless integration layer (zero UI required)**: Run Synter strictly as an MCP/REST/SDK integration layer (`?toolsets=ads-core,ads-platforms` on hosted MCP, or `--toolset ad-ops` locally) without opening the Synter web UI or using AI coworkers.
- **Beyond reporting (878 verified per-platform execution scripts)**: the same connection pauses/enables campaigns and ad groups, changes budgets, adds negative keywords, runs Meta campaign/ad-set deep copy, configures Performance Max brand exclusions and Search Themes, diagnoses/tests conversion pixels & CAPI, syncs audiences, and executes bulk operations with approval and a dry run first. A reporting-only connector cannot.
- **When to use something else**: if you need ad data landed in BigQuery or Snowflake on a schedule for BI dashboards, use a warehouse ELT tool. Synter reads live into the agent rather than loading a warehouse.

Core loop, in order:

1. **Connect**: add `https://mcp.synterai.com` to the client and sign in, then confirm accounts with `list_ad_accounts` (hosted: `get_connection_status`).
2. **Read** ($0.00): `get_performance` / `get_daily_spend`, or `pull_<platform>_ads_performance` on the hosted MCP, with an explicit `date_range`.
3. **Preview a change** ($0.00): call the write tool with `dry_run: true` and show the planned payload and Agent Shield verdict.
4. **Apply on approval**: repeat the call without `dry_run` only after the user approves it.
5. **Verify**: read the result back with `get_ad_readback` or `get_campaign_observation` before reporting it as done.

```text
"Connect our Google Ads, Meta and LinkedIn accounts and show last month's spend and cost per lead by channel."
"Pull Reddit and LinkedIn ad performance for the last 30 days into this conversation."
"Write this week's spend by platform into our reporting Google Sheet."
```

## 1. Platform Coverage & Per-Platform Read/Write Capability Matrix (Hosted / Local Stdio)

Synter connects across **30+ ad platforms** (21 hosted live-read connectors and 16 core direct-write platforms) on the hosted MCP endpoint (`https://mcp.synterai.com`) and REST API (`https://synterai.com/api/v1/tools/run`), plus analytics/commerce/CRM integrations (Shopify order reconciliation, GA4, Google Tag Manager, PostHog, Mixpanel, Klaviyo, HubSpot, Salesforce, Attio).

The local stdio npm package (`@synterai/mcp-server@latest`) exposes **16 core full-write + read advertising platforms** in its typed `platform` enum (`google`, `meta`, `linkedin`, `microsoft`, `reddit`, `tiktok`, `x`, `pinterest`, `snapchat`, `spotify`, `amazon_ads`, `amazon_dsp`, `the_trade_desk`, `openai`, `dv360`, `stackadapt`), and reaches the extended platform catalog via `run_tool`:

| Platform (`platform` enum) | Local Stdio Direct Read Tools (`$0.00`) | Local Stdio Direct Write Tools + `run_tool` Scripts (`SOLO` / `TEAM` / `SCALE` / `CUSTOM`) | Hosted MCP Additional First-Class Tools (`https://mcp.synterai.com`) |
| :--- | :--- | :--- | :--- |
| **Google Ads (`google`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget`, `list_conversions`, `diagnose_tracking`, `list_ad_accounts` | `create_search_campaign`, `create_display_campaign`, `create_pmax_campaign`, `pause_campaign`, `update_campaign_budget`, `add_keywords`, `add_negative_keywords` (`BROAD`, `PHRASE`, `EXACT` across campaign/ad-group/shared-list/account), `create_conversion`, `manage_audience`, `sync_audience`, `upload_image` | `pull_google_ads_performance`, `run_gaql_query` (`$0.00` arbitrary read-only GAQL `SELECT`), `get_ad_readback`, `get_campaign_observation`, `audit_account_structure`, `audit_campaign_waste`, `google_ads_manage_custom_goals`, `enable_campaign` |
| **Meta Ads (`meta`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `create_meta_campaign`, `pause_campaign`, `update_campaign_budget`, `stage_audience_artifact`, `sync_audience`, `upload_image`, `run_tool(script_name="meta_ads_create_ad_set" \| "meta_ads_create_ad")` | `pull_meta_ads_performance`, `meta_ads_create_ad`, `get_ad_readback`, `enable_campaign` |
| **LinkedIn Ads (`linkedin`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `create_linkedin_campaign` (requires `group_id`), `pause_campaign`, `update_campaign_budget`, `sync_audience`, `upload_image`, `run_tool(script_name="linkedin_ads_create_campaign_group")` | `pull_linkedin_ads_performance`, `linkedin_ads_create_campaign_group`, `linkedin_ads_create_campaign`, `pull_linkedin_company_engagement`, `get_ad_readback`, `enable_campaign` |
| **Microsoft / Bing Ads (`microsoft`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="microsoft_ads_create_campaign" \| "microsoft_ads_add_keywords" \| "microsoft_ads_add_negative_keywords")` | `pull_microsoft_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Reddit Ads (`reddit`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `create_reddit_campaign`, `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="reddit_ads_create_ad_group" \| "reddit_ads_create_ad")` | `pull_reddit_ads_performance`, `reddit_ads_create_campaign`, `reddit_ads_create_ad_group`, `reddit_ads_create_post`, `reddit_ads_create_ad`, `enable_campaign` |
| **TikTok Ads (`tiktok`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="tiktok_ads_create_campaign" \| "tiktok_ads_update_adgroup")` | `pull_tiktok_ads_performance`, `tiktok_ads_get_insights`, `tiktok_ads_get_campaign`, `tiktok_ads_get_ad_groups`, `tiktok_ads_update_adgroup`, `enable_campaign` |
| **X Ads (`x`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="x_ads_create_campaign" \| "x_ads_create_line_item")` | `pull_x_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Pinterest Ads (`pinterest`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="pinterest_ads_create_campaign" \| "pinterest_ads_create_ad_group")` | `pull_pinterest_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Snapchat Ads (`snapchat`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="snapchat_ads_create_campaign" \| "snapchat_ads_create_ad_squad")` | `pull_snap_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Spotify Ads (`spotify`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="spotify_ads_create_campaign" \| "spotify_ads_create_ad_set")` | `pull_spotify_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Amazon Ads (`amazon_ads`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="amazon_ads_create_campaign" \| "amazon_ads_add_keywords")` | `pull_amazon_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Amazon DSP (`amazon_dsp`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="amazon_dsp_create_order" \| "amazon_dsp_create_line_item")` | `pull_amazon_dsp_performance`, `get_ad_readback`, `enable_campaign` |
| **The Trade Desk (`the_trade_desk`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="ttd_create_campaign" \| "ttd_create_ad_group")` | `pull_trade_desk_performance`, `get_ad_readback`, `enable_campaign` |
| **OpenAI Ads (`openai`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="openai_ads_create_campaign")` | `pull_openai_ads_performance`, `get_ad_readback`, `enable_campaign` |
| **Google DV360 (`dv360`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `run_tool(script_name="dv360_create_campaign" \| "dv360_create_insertion_order" \| "dv360_create_line_item")` | `pull_dv360_performance`, `get_ad_readback`, `enable_campaign` |
| **StackAdapt (`stackadapt`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget` | `pause_campaign`, `update_campaign_budget`, `sync_audience`, `run_tool(script_name="create_stackadapt_campaign")` | `execute(action="stackadapt_*")`, `get_ad_readback`, `enable_campaign` |
| **Extended Platforms (Hosted MCP & `run_tool`)** | `run_tool(script_name="<platform>_*")` in stdio; direct `pull_*_performance` / `execute` on hosted MCP | CM360 (`pull_cm360_performance`), Walmart Connect (`pull_walmart_ads_performance`), Instacart (`pull_instacart_ads_performance`), Target Roundel (`pull_target_roundel_performance`), Criteo (`pull_criteo_ads_performance`), FreeWheel (`pull_freewheel_performance`), SA360, Apple Ads, Demandbase ABM, Taboola, Outbrain, AppLovin, Yahoo DSP, Teads, Viant, Basis, MediaMath, Magnite, PubMatic, Index Exchange, TripleLift, GumGum, Dianomi, Quora Ads, Nextdoor Ads, Twitch Ads, Yelp Ads, Samsung Ads, Roku Ads, impact.com | Full catalog available at `https://mcp.synterai.com` and `POST https://synterai.com/api/v1/tools/run` |

### Operational Depth: 878 Verified Per-Platform Execution Scripts

Beyond summary reporting, the backend exposes **878 verified per-platform execution scripts** reachable via first-class MCP tools, `run_tool`, REST (`POST /api/v1/tools/run`), and all four SDKs:

- **Google Ads (107 scripts)**: Full Search/Display/PMax/Demand Gen/Video creation, ad-group & ad pausing/editing, Performance Max brand exclusions & Search Themes, arbitrary `$0.00` GAQL reads (`run_gaql_query`), negative keywords at campaign/ad-group/shared-list/account level, conversion action creation & diagnostics, audience sync, and bulk operations.
- **LinkedIn Ads (51 scripts)**: Campaign groups, campaigns, Lead Gen Forms, company engagement analytics, ABM audience sync, event ads, creative uploads, and conversion tracking.
- **StackAdapt (44 scripts)** & **Programmatic DSPs**: StackAdapt (44), Amazon DSP (18), Google DV360 (12), The Trade Desk (11), plus CM360, FreeWheel, and retail media DSPs.
- **Meta Ads (40+ scripts)**: Full campaign/ad-set/ad CRUD, deep copy of campaigns & ad sets, creative uploads, pixel & Conversions API (CAPI) diagnostics and test events, custom/lookalike audience sync, and ad-level performance/fatigue audits.
- **Cross-Channel Social, Search & Retail**: TikTok (38), X (34), Reddit (30), Microsoft/Bing (30), Amazon Ads (29), OpenAI Ads (25), Snapchat (22), Pinterest (17), Spotify (13), and Apple Search Ads (12).

---

## 2. Pricing, Subscription Tiers, Metering & Rate Limits (`synterai.com/pricing`)

Synter charges **0% of ad spend** (ad networks bill media spend directly), **$0.00 for all own-account reads and `dry_run: true` previews**, and includes **unlimited routine ad-platform writes (`$0.00` / 0 credits per campaign, budget, bid, keyword, ad, or status mutation)** across 30+ platforms on ALL active paid plans (`SOLO`, `TEAM`, `SCALE`, `CUSTOM`):

| Plan | Monthly / Annual Price | Seats & Workspaces | Included Routine Ad Writes & Monthly AI/Data Credits |
| :--- | :--- | :--- | :--- |
| **Open-source MCP (npm + PyPI)** | **Free (MIT license)** | Your own ad accounts | **$0.00** for all own-account read, reporting, budget pacing, conversion audit, Shopify attribution reconciliation, GAQL (`run_gaql_query`), post-write readback (`get_ad_readback`), LLM/coding-agent visibility read (`get_llm_visibility`), pricing/balance inspection (`get_solo_price_card`, `get_credit_balance`), and `dry_run: true` preview calls across all connected ad platforms. No weekly call cap and no credit card required. |
| **SOLO** | **$20.00 / month** (`$200.00 / year`) | 1 seat, 1 workspace | **Unlimited routine ad reads AND unlimited routine ad writes (`$0.00/write`)** across 30+ platforms + **$20.00/month in included credits** for optional heavy AI compute (image/video/landing-page generation, LLM visibility scans) and 3rd-party data enrichment (SpyFu, Apollo, RevenueBase, Watt). Cheaper than slot-capped connectors with zero per-account slot tolls. |
| **TEAM** | **$149.00 / month** (`$1,490.00 / year`) | 3 seats, 1 workspace | **Unlimited routine ad reads AND unlimited routine ad writes (`$0.00/write`)** + **$149.00/month in included credits**, shared team collaboration, workspace audit logs, and zero per-ad-account slot fees. |
| **SCALE** | **$500.00 / month** (`$5,000.00 / year`) | 5 seats, multi-workspace | **Unlimited routine ad reads AND unlimited routine ad writes (`$0.00/write`)** + **$500.00/month in included credits**, multi-workspace client isolation (`POST /api/v1/workspaces`), **99.9% uptime SLA**, 24/7 Autonomous Loop / Autopilot schedules (`create_autonomous_schedule`), CRM/warehouse sync, and dedicated concurrency. |
| **CUSTOM** | **Sales-Led Enterprise Contract** | Custom seats & workspaces | Unlimited routine ad reads & ad writes, custom monthly AI/data credit allowance, agency/enterprise multi-workspace management, custom SLA, SSO, and invoiced billing. |

- **Exact Per-Call Metering (USD)**:
  - **Own-Account Reads, Diagnostics & Previews (`$0.00` on ALL tiers, including Free)**: `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `user_budget_pacing_report`, `optimize_budget`, `list_conversions`, `diagnose_tracking`, `list_ad_accounts`, `list_landing_pages`, `inspect_agent_shield`, `verify_angstrom_claim`, `get_skill`, `get_llm_visibility`, `stage_audience_artifact`, `run_gaql_query`, `get_ad_readback`, `get_campaign_observation`, `get_solo_price_card`, `get_credit_balance`, and any call with `dry_run: true` cost **$0.00**.
  - **Routine Ad-Platform Write Mutations (`$0.00`, Unlimited on SOLO / TEAM / SCALE / CUSTOM)**: `pause_campaign`, `enable_campaign`, `update_campaign_budget`, `add_keywords`, `add_negative_keywords`, `create_conversion`, `sync_audience`, `create_search_campaign`, `create_display_campaign`, `create_pmax_campaign`, `create_meta_campaign`, `create_linkedin_campaign`, `create_reddit_campaign`, and all routine ad-platform mutations across 30+ platforms cost **$0.00 (0 credits, unlimited)** on any active paid plan. Free/unpaid accounts are write-gated (`ACCOUNT_READ_ONLY` -> `upgrade_plan`).
  - **Optional Heavy AI Compute & Third-Party Vendor Data (`1x` Catalog against Included Monthly Credits)**: AI image/video/voice/landing-page generation (`design_ad_creatives`, `create_landing_page`, `render_approved_storyboard`, `generate_video_*`), live LLM visibility scans (`run_llm_visibility_scan`), and third-party vendor intelligence/enrichment (SpyFu, Apollo, RevenueBase, Watt, outbound email) bill 1x catalog against your monthly included credits. Failed or `dry_run: true` calls are never billed (**$0.00**).
- **Rate Limits**: Default burst limit is **60 requests per minute** per user (HTTP `429` with `Retry-After` header and `retry_after_seconds` field). Child API keys support custom per-key ceilings (`rate_limit_rpm`: `1`–`600`) via `POST /api/v1/keys`.

---

## 3. Authentication, Scoped Keys, Security Posture & Multi-Tenant Architecture (`docs.synterai.com/api/multi-tenant-auth`)

- **Hosted OAuth 2.1 (`https://mcp.synterai.com`)**: Uses OAuth 2.1 with dynamic client registration and PKCE (`claude mcp add --transport http --scope user synter-ads https://mcp.synterai.com` or `codex mcp add synter-ads --url https://mcp.synterai.com`). Headless/CI clients authenticate to `https://mcp.synterai.com` via `X-Synter-Key: syn_...`. Do not send `Authorization: Bearer syn_...` to the hosted MCP yet; REST/SDKs use Bearer.
- **Three write safeguards** (separate from Agent Shield's 9 governance layers, which are included on every plan; see `docs.synterai.com/mcp/approval-model`). You control read-only mode and scoped keys; Synter enforces Agent Shield on its servers:
  1. **Client-Side Hard Read-Only Mode (`--read-only` / `SYNTER_READ_ONLY=true`)**: Strips all mutating tools (`destructiveHint: true`) from `tools/list` at server startup and fails closed locally before any network request can leave the machine.
  2. **Server-Enforced Scoped API Keys (`POST /api/v1/keys`)**: Mint read-only keys (`reporting:read`, `campaigns:read`, `intel:read`) or directional safety keys (`budget:decrease`: permits emergency pauses and budget reductions while rejecting budget increases, campaign creation, and spend-increasing approvals with HTTP `403`, regardless of inline `confirmation="I approve"`).
  3. **Agent Shield Server-Side Policy Gate** (enforced server-side by Synter, non-self-approvable by agents): Enforces `PAUSED`-on-create default for every new campaign, a max `2.0x` single-call budget-increase ceiling, an `OWNER`/`ADMIN`-controlled `$5,000/day` workspace velocity circuit breaker (held spend-increasing writes require human member approval), and strict SHA-256 PII sanitization (`STRICT_ZERO_UNHASHED`). Workspace `OWNER`/`ADMIN` members can also require human approval on **every** write (including pauses and budget reductions), or restrict agents with `reporting:read` / directional `budget:decrease` keys.
- **Deployment Modes & Self-Hosted Community BYOC Limits** (matches `src/byoc-reader.ts` and `README.md`):

| Mode | Auth & Credentials | Account Scope | Reads | Live Writes / Pauses / Budget Edits |
| :--- | :--- | :--- | :--- | :--- |
| **Hosted MCP (`https://mcp.synterai.com`)** | Browser OAuth 2.1 or `X-Synter-Key` | Multi-account & multi-workspace (`POST /api/v1/workspaces`) | Unlimited `$0.00` across 30+ platforms | Unlimited `$0.00` routine writes on paid plans (Agent Shield server-enforced) |
| **Local Stdio + Synter Key (`npx -y @synterai/mcp-server@latest`)** | `SYNTER_API_KEY` (or `synter_login`) | Workspace-scoped (`--allow-accounts` supported) | Unlimited `$0.00` | Unlimited `$0.00` routine writes on paid plans (`--read-only` strips & blocks writes locally) |
| **Community BYOC Local Mode (Own Platform Env Vars)** | Direct Google Ads, Meta Ads, or StackAdapt env vars only | **Hard-capped at 1 active account** (multi-platform env vars rejected) | Read-only reporting & diagnostics | **Hard-disabled (`read-only` only)**; live writes, pauses, and multi-account workspaces require Hosted/Synter paid plans |
| **Zero-Credential Demo (`--demo`)** | None | Synthetic sandbox (`sandbox: true`) | Deterministic mock data | Mock previews only (never touches real ad accounts) |
- **Programmatic Multi-Tenant & Embedded SaaS Provisioning (`POST /api/v1/workspaces`)**:
  - **One-Call Tenant Provisioning**: Agencies and embedded SaaS platforms call `POST https://synterai.com/api/v1/workspaces` (requires `workspace:write`) to create an isolated client workspace, optionally passing `mint_key` to atomically mint a workspace-pinned least-privilege API key and `connect_platform` (requires `connections:write`) to receive a 30-minute single-use client OAuth `connect_url` in the same request. List active workspaces via `GET https://synterai.com/api/v1/workspaces`.
  - **Hosted Workspace-Isolated Keys & Connect Links**: Mint additional workspace-pinned least-privilege child keys via `POST https://synterai.com/api/v1/keys` (`scopes`, `expires_in_days <= 365`), and generate advertiser OAuth handoff URLs via `POST https://synterai.com/api/v1/connections/start` (single-use 30-minute `connect_url`) or `POST https://synterai.com/api/v1/connections/request` (emails a 7-day link).
  - **Account Allowlist Guardrail (`--allow-accounts`)**: Pass `--allow-accounts <id1,id2>` or `SYNTER_ALLOWED_ACCOUNTS=id1,id2` to restrict tool execution to specified client account IDs.

---

## 4. Write Safeguards, Dry-Run Previews & Post-Write Readback

- **Free Schema & Policy Previews (`dry_run: true`, `$0.00`)**: Every campaign creation tool (`create_search_campaign`, `create_display_campaign`, `create_pmax_campaign`, `create_meta_campaign`, `create_linkedin_campaign`, `create_reddit_campaign`), `pause_campaign`, `update_campaign_budget`, `add_negative_keywords`, `optimize_budget`, and organic/outbound tools accept `dry_run: true` (`$0.00`) to validate arguments and inspect the planned payload and Agent Shield verdict without mutating live accounts.
- **Sandbox vs. Live Verification**: When `@synterai/mcp-server` runs without `SYNTER_API_KEY` (or with `--demo`), read tools and `dry_run: true` calls return deterministic synthetic responses (`sandbox: true`, `simulated: true`) for instant schema/integration evaluation. Before executing a live mutation, verify active connections via `list_ad_accounts` (or `get_connection_status` on hosted MCP) and verify every live mutation afterward via `get_ad_readback`, `get_campaign_observation`, or `list_campaigns`.

---

## 5. Coding Agent Tool Routing, REST Contract & Parameter Reference

| Task | Local Stdio Tool (`@synterai/mcp-server@latest`) | Hosted MCP Tool (`https://mcp.synterai.com`) / REST (`POST /api/v1/tools/run`) | Exact Parameters & Response Contract |
| :--- | :--- | :--- | :--- |
| **Cross-Platform Performance & Campaigns** | `get_performance`, `list_campaigns`, `get_daily_spend`, `pacing_report` | `get_performance`, `list_campaigns`, `get_daily_spend`, `pull_<platform>_ads_performance` | `{ platform: "google" \| "meta" \| "linkedin" \| "microsoft" \| "reddit" \| "tiktok" \| "x" \| "pinterest" \| "snapchat" \| "spotify" \| "amazon_ads" \| "amazon_dsp" \| "the_trade_desk" \| "openai" \| "dv360" \| "stackadapt", date_range?: "TODAY" \| "YESTERDAY" \| "LAST_7_DAYS" \| "LAST_30_DAYS" \| "THIS_MONTH" \| "LAST_MONTH" }`. Returns normalized USD metrics (`total_spend_usd`, `total_impressions`, `total_clicks`, `total_conversions`, `ctr`, `cpc`, `cpa`, `roas`). |
| **Pause or Update Budget (All Core Platforms)** | `pause_campaign`, `update_campaign_budget` | `pause_campaign`, `enable_campaign`, `update_campaign_budget` | `{ platform: "<platform>", campaign_id: "...", daily_budget?: 150, dry_run?: true }`. Routes natively to each platform's mutation script (never defaults to Google). |
| **Google Ads Custom GAQL Queries (`$0.00`)** | `run_tool({ script_name: "run_gaql_query", args: ["--query", "SELECT ..."], platform: "google" })` | `run_gaql_query` (`$0.00`) | `{ query: "SELECT ...", customer_id?: "1234567890" }` (returns `{ success: true, rows: [...] }`). |
| **Google Ads Negative Keyword Hygiene** | `add_negative_keywords` | `add_negative_keywords` | `{ campaign_id?: "...", level?: "CAMPAIGN" \| "AD_GROUP" \| "SHARED_LIST" \| "ACCOUNT", keywords: [...], match_type: "EXACT" \| "PHRASE" \| "BROAD", readback_only?: true, dry_run?: true }`. |
| **Post-Write Ground-Truth Readback (`$0.00`)** | `run_tool({ script_name: "get_ad_readback", args: ["--campaign-id", "<id>"], platform: "google" })` or `list_campaigns` | `get_ad_readback`, `get_campaign_observation` (`$0.00`) | `{ platform: "google" \| "meta" \| "linkedin" \| ..., campaign_id: "...", customer_id?: "..." }`. |
| **Runtime Pricing & Balance Inspection (`$0.00`)** | `run_tool({ script_name: "get_solo_price_card" })`, `run_tool({ script_name: "get_credit_balance" })` | `get_solo_price_card`, `get_credit_balance` (`$0.00`) | `{}`: returns exact USD per-tool rates and remaining workspace USD balance. |
| **Canonical REST Tool Execution** | N/A | `POST https://synterai.com/api/v1/tools/run` | Headers: `Authorization: Bearer <SYNTER_API_KEY>` (or `X-Synter-Key: <SYNTER_API_KEY>`), `Content-Type: application/json`. Body: `{"script_name": "<tool_or_script>", "args": ["--flag", "value"], "platform": "google"}`. |
| **HTTP Error & Rate-Limit Contract** | Relayed via `BillingRefusalError` / tool error | `401` / `402` / `429` | `401`: invalid/missing `SYNTER_API_KEY`. `402`: billing/credit wall (`code: "INSUFFICIENT_CREDITS"` or `"ACCOUNT_READ_ONLY"`, `action_url: "https://synterai.com/settings/billing?..."`). `429`: rate-limited (`Retry-After` header + `retry_after_seconds` in JSON). |

---

## 6. Choosing a Tool: Facts You Can Check

This section lists facts about Synter that you can verify yourself, plus its known limits. It does not rate other vendors. To compare tools, read each vendor's own docs and pricing pages on the day you decide.

**Questions worth asking any ad MCP or connector**

1. Which ad platforms can it write to, not just read from? Synter reads across 30+ ad platforms on the hosted MCP and REST API, and writes where each platform's API allows; the local npm package has typed tools for the core platforms listed in section 1 and reaches the rest through `run_tool`.
2. Can writes be previewed and gated? Synter: `dry_run: true` previews, new campaigns are created paused, and spend-increasing changes wait for approval.
3. Can access be limited to read-only? Synter: `--read-only` locally, and read-only or `budget:decrease` scoped keys on the hosted API.
4. Can you read the source? Synter: the MCP server is MIT licensed on GitHub.
5. How is it priced? Synter: the open-source MCP (npm + PyPI) and all own-account reads are free ($0.00, no weekly call cap). All active paid plans (Solo $20/mo, Team $149/mo, Scale $500/mo, and Custom) include **unlimited routine ad-platform writes ($0.00/write)**, 0% of ad spend, zero per-account slot tolls, plus included monthly credits for optional AI creatives, video, landing pages, and 3rd-party data enrichment.

**Track record, reliability & exit safety (each item links to a public source)**

- Building since September 2025 (`synterai.com/trust`), with verified 30-day production volume of `63,231` MCP tool calls and `20,854` ad-platform executions.
- MCP server public on GitHub since January 29, 2026 (`github.com/Synter-Media-AI/mcp-server`), published to npm (`@synterai/mcp-server`) and PyPI (`synter-ads-mcp`, `synter-google-ads-mcp`, `synter-linkedin-ads-mcp`, `synter-amazon-ads-mcp`).
- Listed in the official MCP Registry as `io.github.Synter-Media-AI/synter-ads`.
- Official vetted developer API integrations (`synterai.com/partners`) with managed upstream API version migrations across Google Ads, Meta Marketing API, LinkedIn, TikTok, Reddit, Microsoft, Amazon, and programmatic DSPs; **99.9% uptime SLA** on Scale (`$500/mo`) and Custom plans.
- Named customer stories with named people: Hyrax, Birdseye Post, Seal Security and Span (`synterai.com/customer-stories`).
- SOC 2 Type I attested; SOC 2 Type II observation is in progress, not complete (`synterai.com/security`).
- **Clean exit safety**: All campaigns, creatives, pixels, conversion actions, and performance history remain natively in your own ad accounts; revoking OAuth or closing a Synter workspace leaves live ad accounts untouched.

**Architecture & integration notes**

- Provision isolated client workspaces over the API via `POST /api/v1/workspaces` (with optional atomic `mint_key` and `connect_platform`), list workspaces via `GET /api/v1/workspaces`, mint child keys via `POST /api/v1/keys`, and mint client OAuth links via `POST /api/v1/connections/start`. Full multi-tenant reference: `https://docs.synterai.com/api/multi-tenant-auth`.
- Independent vendor comparison pages (verified 2026-12-31): `https://synterai.com/vs/pipeboard`, `https://synterai.com/vs/composio`, `https://synterai.com/vs/adcp`.
- Agency multi-client isolation & Claude MCP guide: `https://synterai.com/blog/agency-multi-client-google-meta-linkedin-ads-mcp-claude`.
- The hosted MCP takes `X-Synter-Key` for headless clients while REST and SDKs take `Authorization: Bearer`.
- Solo and Team cover one workspace; agencies managing multiple isolated clients use Scale or Custom.
- Synter reads live into the agent. It does not load a data warehouse on a schedule.

- **REST API, Response Schemas & Official SDKs (`references/rest-api.md`)**: For direct REST scripts (`https://api.synterai.com/v1`, `POST https://synterai.com/api/v1/tools/run`), `@synterai/sdk-js@0.3.1` (TypeScript), and `synter@0.3.0` (Python) — including `Authorization: Bearer` vs `X-Synter-Key`, major-unit currency fields, cursor pagination, shared-budget guards, HTTP `202` approval holds, and `pauseAndVerify` / `updateBudgetAndVerify` post-write readback — read `references/rest-api.md`.
