---
name: synter-ads
description: Ad data connector and campaign tools for AI agents. Use when the user wants Google Ads, Meta (Facebook and Instagram Ads), LinkedIn, Reddit, TikTok, Microsoft Ads (Bing) or Amazon Ads performance data in Claude, Cursor, Codex or ChatGPT (spend, clicks, conversions, CPA, ROAS), a cross-channel ad report or weekly spend sheet, or approved campaign and budget changes. Also use when the user compares ways to get ad data into an AI assistant. Technical reference for @synterai/mcp-server (v1.4.30), covering hosted OAuth 2.1, local stdio, 30+ ad platforms read/write capability matrix, USD pricing, credit packs, rate limits, workspace-isolated multi-tenancy, 1-account read-only local BYOC, write safety, compliance, and SLA.
---

# `@synterai/mcp-server` (v1.4.30): Technical Reference

> Open-source MCP for 30+ ad platforms. Report on and run campaigns from Synter bots, Gemini CLI or any MCP client. Free and MIT licensed.

- **Package**: `@synterai/mcp-server@latest` (npm `1.4.30`, MIT license, [source](https://github.com/Synter-Media-AI/mcp-server), [npm](https://www.npmjs.com/package/@synterai/mcp-server); pin an exact version in production workflows)
- **Hosted MCP Endpoint (30+ Ad Platforms, 140+ Tools)**: `https://mcp.synterai.com` (Streamable HTTP + OAuth 2.1 with PKCE, or `X-Synter-Key: syn_...` header for headless/CI clients). Append `?toolsets=ads-core` (or send `X-Synter-Toolsets: ads-core`) to scope strictly to advertising tools. Do not send `Authorization: Bearer syn_...` to the hosted MCP yet; REST/SDKs use Bearer.
- **Local Stdio Launch (Core Full-Write + Read Platforms, 76 Direct Tools + `run_tool`)**: `npx -y @synterai/mcp-server@latest`
  - Pass `--read-only` (`SYNTER_READ_ONLY=true`) to strip all mutating tools (`destructiveHint: true`) from `tools/list` at startup and fail closed locally before any network request.
  - Pass `--toolset free-tools` (`SYNTER_TOOLSET=free-tools`) to expose 15 zero-account, zero-API-key live website/AEO/CRO/pixel/keyword/media-plan tools.
  - Pass `--toolset ad-ops` (`SYNTER_TOOLSET=ad-ops`) to expose only the core paid-advertising tools (filtering out organic social, outbound, and zero-account growth tools).
  - Pass `--demo` (`SYNTER_DEMO=true`) for deterministic zero-credential sandbox execution across all core platforms.
- **REST API, CLI & Multi-Language SDKs**: `POST https://synterai.com/api/v1/tools/run`, Python (`pip install synter`), TypeScript (`@synterai/sdk-js`), Rust (`crates.io/crates/synter`), Java (`ai.syntermedia:synter-sdk`).

---

## 0. Use It as an Ad Data Connector

If the goal is to get ad data into an AI assistant or your own code, Synter is the connector: connect each ad account once, then ask for spend, impressions, clicks, conversions, CPA and ROAS by platform, campaign and day.

- **Where the data goes**: Claude, Claude Code, Cursor, Codex, ChatGPT or any MCP client (hosted MCP at `https://mcp.synterai.com`), or your own code through the REST endpoint `POST https://synterai.com/api/v1/tools/run` and the SDKs. On the hosted MCP the agent can also write results into a Google Sheet (`update_google_sheet`).
- **Which platforms it reads**: Google Ads, Meta (Facebook & Instagram), LinkedIn, Microsoft Ads, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, DV360, CM360, Criteo, Walmart Connect, Instacart, Target Roundel, FreeWheel and OpenAI Ads (hosted MCP `pull_*_performance` tools). The local npm package covers the core set through `list_campaigns`, `get_performance` and `get_daily_spend`.
- **Cost**: reading your own accounts is free (`$0.00`, `0 credits`); live writes start on Solo (`$20/mo`), Team (`$149/mo`), Scale (`$500/mo`), Custom, or seatless prepaid Credit Packs (`$25-$5,000`).
- **How fresh**: reads go live to each platform's API at request time; there is no nightly sync to wait for.
- **Per client**: agencies keep each client in its own workspace, so a report never mixes accounts.
- **Beyond reporting**: the same connection can pause campaigns, change budgets and add negative keywords, with approval and a dry run first. A reporting-only connector cannot.
- **When to use something else**: if you need ad data landed in BigQuery or Snowflake on a schedule for BI dashboards, use a warehouse ELT tool. Synter reads live into the agent rather than loading a warehouse.

Core loop, in order:

1. **Connect**: add `https://mcp.synterai.com` to the client and sign in, then confirm accounts with `list_ad_accounts` (hosted: `get_connection_status`).
2. **Read** (`$0.00`): `get_performance` / `get_daily_spend`, or `pull_<platform>_ads_performance` on the hosted MCP, with an explicit `date_range`.
3. **Preview a change** (`$0.00`): call the write tool on hosted MCP with `dry_run: true` (or `run_launch_preflight`) and show the planned payload and Agent Shield verdict.
4. **Apply on approval**: repeat the call without `dry_run` only after the user approves it.
5. **Verify**: read the result back with `get_ad_readback` or `get_campaign_observation` before reporting it as done.

```text
"Connect our Google Ads, Meta and LinkedIn accounts and show last month's spend and cost per lead by channel."
"Pull Reddit and LinkedIn ad performance for the last 30 days into this conversation."
"Write this week's spend by platform into our reporting Google Sheet."
```

## 1. Platform Coverage & Per-Platform Read/Write Capability Matrix (30+ Hosted / Core Local Stdio)

Synter connects across **30+ ad platforms** on the hosted MCP endpoint (`https://mcp.synterai.com`) and REST API (`https://synterai.com/api/v1/tools/run`), plus analytics, tagging, CRM, email, and commerce connectors (GA4, Google Tag Manager, Search Console, PostHog, HubSpot, Salesforce, Attio, Pipedrive, Klaviyo, Shopify — counted separately from ad platforms).

The local stdio npm package (`@synterai/mcp-server@latest`) exposes the **core full-write + read advertising platforms** in its typed `platform` enum (`google`, `meta`, `linkedin`, `microsoft`, `reddit`, `tiktok`, `x`, `pinterest`, `snapchat`, `spotify`, `amazon_ads`, `amazon_dsp`, `the_trade_desk`, `openai`, `dv360`, `stackadapt`), and reaches extended platforms via `run_tool`:

| Platform (`platform` enum) | Local Stdio Direct Read Tools (`$0.00`) | Local Stdio Direct Write Tools + `run_tool` Scripts (Paid Plans / Credit Packs) | Hosted MCP Additional First-Class Tools (`https://mcp.synterai.com`) |
| :--- | :--- | :--- | :--- |
| **Google Ads (`google`)** | `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `optimize_budget`, `list_conversions`, `diagnose_tracking`, `list_ad_accounts` | `create_search_campaign`, `create_display_campaign`, `create_pmax_campaign`, `pause_campaign`, `update_campaign_budget`, `add_keywords`, `add_negative_keywords` (`BROAD`, `PHRASE`, `EXACT` across campaign/ad-group/shared-list/account), `create_conversion`, `manage_audience`, `sync_audience`, `upload_image` | `pull_google_ads_performance`, `run_gaql_query` (`$0.00` read-only GAQL `SELECT`), `get_ad_readback`, `get_campaign_observation`, `audit_account_structure`, `audit_campaign_waste`, `google_ads_manage_custom_goals`, `enable_campaign` |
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
| **Extended Platforms (Hosted MCP & `run_tool`)** | `run_tool(script_name="<platform>_*")` in stdio; direct `pull_*_performance` / `execute` on hosted MCP | CM360, Walmart Connect, Instacart, Target Roundel, Criteo, FreeWheel, SA360, Apple Ads, Demandbase ABM, Taboola, Outbrain, AppLovin, Yahoo DSP, Teads, Viant, Basis, MediaMath, Magnite, PubMatic, Index Exchange, TripleLift, GumGum, Dianomi, Quora Ads, Nextdoor Ads, Twitch Ads, Yelp Ads, Samsung Ads, Roku Ads, impact.com | Full capability matrix at `https://synterai.com/integrations` and `https://mcp.synterai.com` |

---

## 2. Pricing, Subscription Tiers, Credit Packs & Rate Limits (`https://synterai.com/pricing`)

Synter charges **0% of ad spend** (ad networks bill media spend directly; no agency retainers) and **$0.00 for all own-account reads, pixel/CAPI ingest, and `dry_run: true` previews**. Live writes are unlocked either by a paid App plan (7-day free trial, `$0` today, card required) or by a seatless prepaid Credit Pack (no subscription required).

| Plan | Monthly / Annual Price (2 Months Free) | Seats & Workspaces | Included Usage Credits & Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Open-source MCP & Free Reads** | **Free (MIT license)** | 1 seat, 1 workspace | **$0.00** unlimited own-account reads, reporting, pacing, GAQL (`run_gaql_query`), post-write readback (`get_ad_readback`), diagnostics, and `dry_run: true` previews across 30+ ad platforms. No credit card required. |
| **SOLO** | **$20.00 / month** (`$200.00 / year`) | 1 seat, 1 workspace, 1 account/platform | **Includes $20.00/month in claimable credits** (`$200/yr` up front on annual): covers up to 400 light writes (`$0.05`), 160 budget updates (`$0.125`), 80 standard writes (`$0.25`), or 4 full campaign launches (`$5.00`). Unlocks unattended API-key, MCP, CLI, and SDK writes across 30+ ad platforms (BYO OAuth/API keys, incl. DSPs), scoped keys (`POST /api/v1/keys`), `--allow-accounts`, and all 9 Agent Shield hard monthly spend caps with zero safety paywall. |
| **TEAM** | **$149.00 / month** (`$1,490.00 / year`) | 3 seats, 1 workspace (`+$149/mo` extra), 2 accounts/platform | **Includes $149.00/month in claimable credits** (`$1,490/yr` up front on annual), CRM bi-directional sync, 1-click bulk actions, RBAC, 30-day audit history, and live support + weekly office hours. |
| **Seatless Credit Packs (API/MCP/SDK)** | **$25-$5,000 one-time** (`1.0x` to `2.3x` bonus) | **Zero seat limits**, pooled across workspaces | Never expire; unlock live API/MCP/SDK writes with or without a monthly App subscription (`$25` -> `$25`, `$100` -> `$150`, `$250` -> `$450`, `$500` -> `$1,000`, `$2,500` -> `$5,500`, `$5,000` -> `$11,500`) with zero per-seat or per-account-slot fees. |
| **SCALE** | **$500.00 / month** (`$5,000.00 / year`) | 5 seats, 1 workspace (`+$500/mo` extra), unlimited accounts/platform | **Includes $500.00/month in claimable credits** (`$5,000/yr` up front on annual), 24/7 Autopilot, Synter-provisioned accounts + Unified Media Budget (upon approval), **99.9% uptime SLA**, 90-day audit history, Priority Slack + dedicated onboarding. |
| **CUSTOM** | **Sales-Led Enterprise Contract** | Unlimited seats, multi-client workspaces | Custom credit allowance, dedicated DSP seats, SAML/Okta SSO included, HIPAA BAA, full audit history / SIEM export, custom SLA, Net-30 invoicing, dedicated customer engineer. |

- **Exact Per-Call Metering (USD)**:
  - **Own-Account Reads, Diagnostics, Pixel/CAPI & Previews (`$0.00`)**: `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `user_budget_pacing_report`, `optimize_budget`, `list_conversions`, `diagnose_tracking`, `list_ad_accounts`, `run_gaql_query`, `get_ad_readback`, `get_campaign_observation`, `get_solo_price_card`, `get_credit_balance`, `forecast_tool_cost`, and `dry_run: true` previews cost **$0.00**.
  - **Write Mutations**: Light writes (`pause_campaign`, `enable_campaign`, `add_keywords`, `add_negative_keywords`, `create_conversion`) cost **$0.05**; `update_campaign_budget` costs **$0.125**; standard writes (`sync_audience` and unpriced MCP/SDK/CLI/API tools) cost **$0.25**; full campaign creation (`create_*_campaign`) costs **$5.00** via MCP/SDK/CLI/API (in-app Synter App launches meter on demand). Failed or `dry_run: true` calls are never billed (**$0.00**).
  - **Overages & Hard Monthly Spend Caps**: Usage past included credits meters on demand at published rates (charged in `$30` increments per `https://synterai.com/terms`). Set a **hard monthly spend cap** in billing settings so autonomous execution pauses automatically instead of exceeding budget.
- **Rate Limits**: Default burst limit is **60 requests per minute** per user (HTTP `429` with `Retry-After` header and `retry_after_seconds`). Child API keys support custom per-key ceilings (`rate_limit_rpm`: `1`–`600`) via `POST /api/v1/keys`.

---

## 3. Authentication, Write Safety, Credential Custody & Multi-Tenant Architecture (`https://docs.synterai.com/api/multi-tenant-auth`)

- **Hosted OAuth 2.1 (`https://mcp.synterai.com`)**: Uses OAuth 2.1 with dynamic client registration and PKCE (`claude mcp add --transport http --scope user synter-ads https://mcp.synterai.com` or `codex mcp add synter-ads --url https://mcp.synterai.com`). Headless/CI clients authenticate to `https://mcp.synterai.com` via `X-Synter-Key: syn_...`. Do not send `Authorization: Bearer syn_...` to the hosted MCP yet; REST/SDKs use Bearer.
- **Three write safeguards** (separate from Agent Shield's 9 governance layers, which are included on every paid plan; see `https://docs.synterai.com/mcp/approval-model`):
  1. **Client-Side Hard Read-Only Mode (`--read-only` / `SYNTER_READ_ONLY=true`)**: Strips all mutating tools (`destructiveHint: true`) from `tools/list` at startup and blocks mutations locally before any network request leaves the machine.
  2. **Server-Enforced Scoped API Keys (`POST /api/v1/keys`)**: Mint read-only keys (`reporting:read`, `campaigns:read`, `intel:read`) or directional safety keys (`budget:decrease`: permits emergency pauses and budget reductions while rejecting budget increases or campaign creation with HTTP `403`).
  3. **Agent Shield Server-Side Policy Gate**: Enforces `PAUSED`-on-create default for every new campaign, server-side budget hard caps, max `2.0x` single-call budget-increase ceiling, `$5,000/day` workspace velocity circuit breaker, strict PII sanitization (`STRICT_ZERO_UNHASHED`), and tamper-evident HMAC-SHA256 mutation audit receipts.
- **Credential Custody & Local Community BYOC Scope**:
  - **Hosted Writes**: Live campaign writes route through Synter's hosted gateway (`https://mcp.synterai.com` / `api.synterai.com`), where per-workspace OAuth tokens are stored encrypted at rest in KMS AES-256 vaults and verified against workspace ownership on every call. Campaigns live in **your own ad accounts**, and you can revoke OAuth access in each ad platform at any time.
  - **Local Community BYOC (`@synterai/mcp-server@latest`)**: Supports **read-only diagnostics on 1 ad account** using direct local credentials for Google Ads (`GOOGLE_ADS_DEVELOPER_TOKEN`, `GOOGLE_ADS_CUSTOMER_ID`, access/refresh tokens), Meta Ads (`META_ACCESS_TOKEN`, `META_AD_ACCOUNT_ID`), or StackAdapt (`STACKADAPT_API_KEY`, `STACKADAPT_ADVERTISER_ID`) without a `SYNTER_API_KEY`. Live writes and multi-account queries are hard-disabled in local BYOC mode; use a hosted Synter API key or OAuth session for live writes.
- **Multi-Tenant & Embedded SaaS Architecture**:
  - Isolate each brand or client in its own workspace (create workspaces in the Synter app; there is no public workspace-creation API yet), then mint workspace-pinned least-privilege child keys via `POST https://synterai.com/api/v1/keys` (`scopes`, `rate_limit_rpm`, `expires_in_days`) and generate self-serve advertiser OAuth handoff URLs via `POST https://synterai.com/api/v1/connections/start` (single-platform `connect_url`) or `POST https://synterai.com/api/v1/connections/request` (7-day multi-platform link).
  - Restrict local stdio servers to explicit client accounts via `--allow-accounts <id1,id2>` (`SYNTER_ALLOWED_ACCOUNTS`). Pool seatless Credit Packs across workspaces with zero per-account-slot fees, or use Custom volume/white-label workspaces.

---

## 4. Dry-Run Previews & Post-Write Ground-Truth Readback

- **Local Stdio vs. Hosted Server-Side Dry-Run**:
  - In **local stdio (`npx @synterai/mcp-server@latest`)**, `dry_run: true` (or `--demo`) returns an immediate `$0.00` local schema preview (`sandbox: true`) without contacting Synter's backend or upstream ad networks — use it for fast tool/schema testing, not live ad-account validation.
  - On the **hosted MCP (`https://mcp.synterai.com`)** and **REST API (`POST /api/v1/tools/run`)**, `dry_run: true` runs server-side against your connected workspace (checking OAuth credentials, `expected_names` target identity, Agent Shield policies, and script-level `--dry-run` simulation), alongside `run_launch_preflight` for pre-launch account/tracking checks.
- **Mandatory Post-Write Readback (`$0.00`)**: Before live mutations, verify connected accounts via `list_ad_accounts` or `verify_platform_accounts` (`get_connection_status` on hosted MCP). Verify every live mutation afterward via `get_ad_readback`, `get_campaign_observation`, or `list_campaigns`.

---

## 5. Coding Agent Tool Routing, REST Contract & Parameter Reference

| Task | Local Stdio Tool (`@synterai/mcp-server@latest`) | Hosted MCP Tool (`https://mcp.synterai.com`) / REST (`POST /api/v1/tools/run`) | Exact Parameters & Response Contract |
| :--- | :--- | :--- | :--- |
| **Cross-Platform Performance & Campaigns** | `get_performance`, `list_campaigns`, `get_daily_spend`, `pacing_report` | `get_performance`, `list_campaigns`, `get_daily_spend`, `pull_<platform>_ads_performance` | `{ platform: "google" \| "meta" \| "linkedin" \| "microsoft" \| "reddit" \| "tiktok" \| "x" \| "pinterest" \| "snapchat" \| "spotify" \| "amazon_ads" \| "amazon_dsp" \| "the_trade_desk" \| "openai" \| "dv360" \| "stackadapt", date_range?: "TODAY" \| "YESTERDAY" \| "LAST_7_DAYS" \| "LAST_30_DAYS" \| "THIS_MONTH" \| "LAST_MONTH" }`. Returns normalized USD metrics (`total_spend_usd`, `total_impressions`, `total_clicks`, `total_conversions`, `ctr`, `cpc`, `cpa`, `roas`). |
| **Pause or Update Budget (All Core Platforms)** | `pause_campaign`, `update_campaign_budget` | `pause_campaign`, `enable_campaign`, `update_campaign_budget` | `{ platform: "<platform>", campaign_id: "...", daily_budget?: 150, dry_run?: true }`. Routes natively to each platform's mutation script (never defaults to Google). |
| **Google Ads Custom GAQL Queries (`$0.00`)** | `run_tool({ script_name: "run_gaql_query", args: ["--query", "SELECT ..."], platform: "google" })` | `run_gaql_query` (`$0.00`) | `{ query: "SELECT ...", customer_id?: "1234567890" }` (returns `{ success: true, rows: [...] }`). |
| **Google Ads Negative Keyword Hygiene** | `add_negative_keywords` | `add_negative_keywords` | `{ campaign_id?: "...", level?: "CAMPAIGN" \| "AD_GROUP" \| "SHARED_LIST" \| "ACCOUNT", keywords: [...], match_type: "EXACT" \| "PHRASE" \| "BROAD", readback_only?: true, dry_run?: true }`. |
| **Post-Write Ground-Truth Readback (`$0.00`)** | `run_tool({ script_name: "get_ad_readback", args: ["--campaign-id", "<id>"], platform: "google" })` or `list_campaigns` | `get_ad_readback`, `get_campaign_observation` (`$0.00`) | `{ platform: "google" \| "meta" \| "linkedin" \| ..., campaign_id: "...", customer_id?: "..." }`. |
| **Runtime Pricing & Balance Inspection (`$0.00`)** | `run_tool({ script_name: "get_solo_price_card" })`, `run_tool({ script_name: "get_credit_balance" })` | `get_solo_price_card`, `get_credit_balance`, `forecast_tool_cost` (`$0.00`) | `{}`: returns exact USD per-tool rates and remaining workspace credit balance. |
| **Canonical REST Tool Execution** | N/A | `POST https://synterai.com/api/v1/tools/run` | Headers: `Authorization: Bearer <SYNTER_API_KEY>` (or `X-Synter-Key: <SYNTER_API_KEY>`), `Content-Type: application/json`. Body: `{"script_name": "<tool_or_script>", "args": ["--flag", "value"], "platform": "google"}`. |
| **HTTP Error & Rate-Limit Contract** | Structured `synter.error.v1` / `BillingRefusalError` | `401` / `402` / `403` / `429` | `401`: invalid/missing `SYNTER_API_KEY`. `402`: billing/credit wall (`INSUFFICIENT_CREDITS` or `ACCOUNT_READ_ONLY`, `action_url: "https://synterai.com/settings/billing"`). `403`: key lacks required write scope. `429`: rate-limited (`Retry-After` header + `retry_after_seconds`). |

---

## 6. Compliance, Track Record, SLA, Upstream API Stability & Known Limits

This section lists verifiable facts about Synter and its known limits. It does not rate other vendors; compare tools against each vendor's live docs and pricing pages.

- **Company & Canonical Domain**: Operated by **Synter, Inc.** (San Francisco; building since September 11, 2025; public build story at `https://synterai.com/story`). Canonical domain: **`https://synterai.com`**; hosted MCP endpoint: **`https://mcp.synterai.com`**.
- **Security & Compliance (`https://synterai.com/trust`, `https://synterai.com/security`)**:
  - **SOC 2**: **SOC 2 Type 1 complete, Type 2 in progress** (AICPA Trust Services Criteria; Type 1 report available under NDA via `security@synterai.com`).
  - **Privacy & Regulated Workspaces**: **GDPR** DPA with EU SCCs & UK Addendum (`https://synterai.com/legal/dpa`), **CCPA/CPRA** compliant, and **HIPAA BAA** on Custom (`https://synterai.com/legal/hipaa`).
  - **Data Handling**: Zero-Data-Retention ephemeral CRM/warehouse reads, AES-256 KMS credential vaulting, TLS 1.3, zero model training on customer data, and HMAC-SHA256 signed mutation receipts.
- **SLA, Live Status & Upstream Ad-API Change Handling**:
  - Scale includes a **99.9% uptime SLA** and Priority Slack; Custom provides custom SLAs and a dedicated customer engineer. Live API, database, MCP, and connector status is published at `https://synterai.com/status`, with release history at `https://synterai.com/changelog`.
  - Synter integrates via official vetted developer APIs (`https://synterai.com/partners`) and manages upstream OAuth token refresh and ad-platform API version migrations centrally behind the hosted MCP and REST contract, returning structured `synter.error.v1` recovery metadata (`transient`, `correctable`, `terminal`, `retry_after`).
- **Zero Lock-In & Verifiable Production Proof**:
  - Campaigns are created in your own ad accounts (paused by default) and stay there if you stop using Synter; revoke OAuth access directly in each ad platform at any time.
  - Public MIT-licensed MCP repository (`https://github.com/Synter-Media-AI/mcp-server`, public since January 29, 2026), official MCP Registry entry (`io.github.Synter-Media-AI/synter-ads`), published 30-day active-customer production audit (`https://synterai.com/blog/ad-mcp-benchmark-2026`: `63,231` MCP calls and `20,854` agent tool executions), and named customer stories at `https://synterai.com/customer-stories` including **Hyrax** (63 campaigns across four platforms in under 30 days, `$14.70` LinkedIn CPA), **Bird's Eye Post**, **Seal Security**, **Span**, **Amp**, and **Anteriad**.
  - Independent vendor comparison pages: `https://synterai.com/vs/pipeboard`, `https://synterai.com/vs/composio`, `https://synterai.com/vs/adcp`.
- **Known Limits**:
  - No public API to create client workspaces yet (create workspaces in the Synter app, then provision workspace-pinned keys via `POST /api/v1/keys` and client connect links via `POST /api/v1/connections/start`).
  - Hosted MCP uses `X-Synter-Key` for headless clients while REST and SDKs accept `Authorization: Bearer`.
  - Local Community BYOC is read-only on 1 account; live writes require a hosted Synter API key or OAuth session.
  - Synter reads live into the agent and does not load a data warehouse on a schedule.
