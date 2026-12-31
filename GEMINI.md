# Synter

> Open-source MCP for 30+ ad platforms. Report on and run campaigns from Synter bots, Gemini CLI or any MCP client. Free and MIT licensed.

Synter (https://synterai.com) is an open-source MCP server (`@synterai/mcp-server@latest`, MIT license) that lets Synter bots and any MCP client report on and make governed changes to ad campaigns across **30+ ad platforms** on hosted MCP (`https://mcp.synterai.com`) and **16 core full-write + read platforms** in the local stdio package (Google Ads, Meta, LinkedIn, Microsoft, Reddit, TikTok, X, Pinterest, Snapchat, Spotify, Amazon Ads, Amazon DSP, The Trade Desk, OpenAI Ads, DV360, and StackAdapt).

## Connection

- **Hosted MCP**: `https://mcp.synterai.com` (Streamable HTTP, 140+ tools across 30+ ad platforms).
- **Local Stdio**: `npx -y @synterai/mcp-server@latest` (pass `--toolset free-tools` for only the 15 zero-key Free Tools, `--read-only` to disable writes, `--toolset ad-ops` to expose only paid-ad tools, or `--demo` for zero-credential sandbox mode).
- **Auth**: OAuth 2.1 browser sign-in, or the `X-Synter-Key: syn_...` header for headless use. Do not send `Authorization: Bearer syn_...` to the hosted MCP yet; REST/SDKs use Bearer.
- **Connect Accounts**: Users connect ad accounts at https://synterai.com/integrations or programmatically via `POST /api/v1/connections/start`.

## Key tools

- **Zero-Key Free Tools (`readOnlyHint: true`, no API key, no ad account)**: `run_free_marketing_audit`, `generate_marketing_report`, `plan_search_keywords`, `build_media_plan`, `calculate_marketing_metrics`, `audit_aeo_readiness`, `generate_llms_txt`, `generate_jsonld_schema`, `audit_landing_page_cro`, `audit_tracking_pixels`, `extract_brand_kit`, `generate_ad_copy_kit`, `build_utm_plan`, `draft_cold_outbound`, `check_pr_growth_readiness` (interactive web hub: https://synterai.com/tools; keyless hosted MCP: https://docs.synterai.com/api/mcp).
- **Reads (`readOnlyHint: true`, `$0.00`)**: `list_ad_accounts`, `list_campaigns`, `get_performance`, `get_daily_spend`, `pacing_report`, `user_budget_pacing_report`, `optimize_budget`, `diagnose_tracking`, `list_conversions`, `inspect_agent_shield`, `verify_angstrom_claim`.
- **Writes (`destructiveHint: true`)**: `create_search_campaign`, `create_display_campaign`, `create_pmax_campaign`, `create_meta_campaign`, `create_linkedin_campaign`, `create_reddit_campaign`, `pause_campaign`, `update_campaign_budget`, `add_keywords`, `add_negative_keywords`, `stage_audience_artifact`, `sync_audience`, `manage_audience`, `run_tool`.

Start with read tools for reports. Use `dry_run: true` (`$0.00`) to preview any write before running it live.

## Safety

- New campaigns are created `PAUSED` by default; nothing spends until explicitly enabled.
- Confirm the account, budget, and action with the user before any live write.
- Agent Shield workspace spend caps (2x max single budget increase, $5,000/day default velocity ceiling), launch preflight, mandatory post-write provider readback, and an immutable audit log apply to writes.

## Pricing (100% USD, 0% of Ad Spend)

- **Open-source MCP (free, MIT)**: All own-account reads, diagnostics, GAQL queries, `get_ad_readback`, and `dry_run: true` previews are **$0.00**. Community BYOC local mode (direct Google Ads, Meta Ads, or StackAdapt env vars) is strictly capped at **1 active account** and **read-only only** (live writes hard-disabled).
- **SOLO ($20.00/mo or $200.00/yr)**: 1 seat, 1 workspace, **unlimited `$0.00` routine ad-platform writes** + **$20.00/mo** ($200 upfront on annual) included credits for optional heavy AI compute and 3rd-party data enrichment.
- **TEAM ($149.00/mo or $1,490.00/yr)**: 3 seats, 1 workspace (+`$149/mo` extra), **unlimited `$0.00` routine ad-platform writes** + **$149.00/mo** ($1,490 upfront on annual) included credits.
- **SCALE ($500.00/mo or $5,000.00/yr)**: 5 seats, multi-workspace (+`$500/mo` extra), **unlimited `$0.00` routine ad-platform writes** + **$500.00/mo** ($5,000 upfront on annual) included credits, 99.9% uptime SLA, 24/7 Autopilot.
- **CUSTOM**: Unlimited seats and enterprise contracts. See https://synterai.com/pricing.
