---
name: openai-ads-mcp
description: "Manages OpenAI Ads campaigns, ad groups, creative uploads, conversion events, impression or click billing configs, oCPC bids, and metrics. Use when the user asks to create or update ChatGPT Ads, upload OpenAI ad creatives, debug billing-event or 1000x bid unit mismatches, or pull OpenAI Ads performance; do not use for OpenAI chat completions or custom audiences."
---

# OpenAI Ads MCP

Create, inspect, optimize, and troubleshoot OpenAI Ads (ChatGPT Ads) campaigns via `run_ppc_script` with `platform="OPENAI_ADS"`. Synter injects the selected account's encrypted OpenAI Ads API key (`https://api.ads.openai.com/v1`; one key per ad account, connected at `/settings/credentials`).

## Inputs & Prerequisites

1. **Selected Ad Account** - resolve dynamically from session context or `list_platform_accounts`; never hard-code account or campaign IDs.
2. **Mandatory CAPI Launch Gate** - OpenAI Ads has no browser-pixel fallback; Synter's Conversion API (CAPI) is the only conversion path. Before creating or activating any campaign, confirm the connection has both `pixel_id` and `has_conversions_api_key: true` (inspect via `get_pixel_destinations`).
   - If either is missing, stop and surface: *"OpenAI Ads requires Synter's Conversion API (CAPI) to report conversions back to ChatGPT for campaign optimization. Add your pixel ID and Conversions API key at Settings → Credentials → OpenAI Ads."* Never attempt to bypass this gate.
3. **Creative Assets & Destination URL** - image source (`--image-url` or file path) and a direct UTM-tagged destination URL (no cross-domain redirects).

## Supported Scripts & Key Arguments

| Workflow | Scripts |
|---|---|
| Campaigns | `openai_ads_list_campaigns`, `openai_ads_create_campaign`, `openai_ads_update_campaign` |
| Ad groups | `openai_ads_list_ad_groups`, `openai_ads_create_ad_group`, `openai_ads_update_ad_group` |
| Ads | `openai_ads_list_ads`, `openai_ads_create_ad`, `openai_ads_update_ad` (in-place copy/status; do not recreate) |
| Creative upload | `openai_ads_upload_file` (`--image-url` or local file path → returns `file_id`) |
| Reporting | `openai_ads_pull_metrics` (aliases: `pull_openai_ads`, `pull_openai_ads_performance`) |
| Conversion events | `openai_ads_list_conversion_events`, `openai_ads_create_conversion_event` |

### Core Script Signatures
- **`openai_ads_create_campaign`**: `--name` (3-1000 chars), `--budget-usd` (lifetime spend limit in USD, min `$1.00` → `lifetime_spend_limit_micros`), `--status` (`active`|`paused`, default `paused`), `--start-time`, `--end-time`, `--countries`, `--excluded-countries` (comma-separated ISO codes resolved via geo lookup; never send retired `locations.countries`), `--description`, optional immutable `--bidding-type` (`impressions`|`clicks`|`conversions`) and `--conversion-event-setting-ids`.
  - For oCPC (`--bidding-type conversions`): requires *exactly one* standard (`is_standard: true`) `ces_...` ID from `openai_ads_list_conversion_events` or `openai_ads_create_conversion_event --name <name> --event-type <type> --source-id <cds_...>` (reusing `cds_...` from `get_pixel_destinations`). Both `--bidding-type` and `--conversion-event-setting-ids` are **immutable after creation**.
- **`openai_ads_create_ad_group`**: `--campaign-id`, `--name`, `--billing-event` (`inherit`|`impression`|`click`, default `inherit`), `--context-hint` (repeatable), `--status` (`active`|`paused`, default `paused`), and **exactly one** bid flag: `--max-bid-cpm-usd`, `--max-bid-cpc-usd`, `--max-bid-cpa-usd`, or `--max-bid-micros` (`1..100,000,000`).
- **`openai_ads_create_ad`**: `--ad-group-id`, `--name`, `--title` (3-50 chars), `--body` (≤100 chars), `--target-url`, `--file-id` (from `openai_ads_upload_file`), `--status` (default `paused`).
- **`openai_ads_update_campaign`**: `--campaign-id`, `--action` (`activate`/`enable`, `pause`, `archive`), optional `--name`, `--status` (`active`|`paused`|`archived`), budget fields.
- **`openai_ads_pull_metrics`**: optional `--campaign-id` / `--ad-group-id` / `--ad-id`, `--days` (or `--since` / `--until` `YYYY-MM-DD`), `--time-granularity` (`daily`|`none`), `--aggregation-level` (`ad_account`|`campaign`|`ad_group`|`ad`).

## Critical Billing-Event & 1000x Bid Unit Rules

Ad groups MUST match the parent campaign's `billing_event_type` (omitting/mismatching triggers `Campaign billing_event_type=click requires bidding_config.billing_event_type=click`). Leave `--billing-event inherit` so the script reads the parent campaign automatically.

| Campaign `bidding_type` | Ad Group `billing_event_type` | Bid Flag to Use | Micros Formula (`max_bid_micros`) |
|---|---|---|---|
| `impressions` (default) | `impression` | `--max-bid-cpm-usd` | **CPM cap**: `$60 CPM` = `$0.06/imp` = `60,000` micros (`usd * 1_000`) |
| `clicks` | `click` | `--max-bid-cpc-usd` | **CPC cap**: `$45 CPC` = `45,000,000` micros (`usd * 1_000_000`) |
| `conversions` (oCPC) | `click` | `--max-bid-cpa-usd` | **CPA target** (billed per click): `$45 CPA` = `45,000,000` micros (`usd * 1_000_000`) |

> **1000x Bid Trap:** Passing a CPM formula on a click-billed ad group turns `$45` into `45,000` micros (`$0.045`), which the API accepts without error while winning zero auctions. Always match the bid flag to the billing event, and never describe an oCPC `--max-bid-cpa-usd` target to customers as a "CPC cap."

## Conversational Relevance & Competitor Isolation (Mandatory)

- OpenAI Ads matches placements via conversational prompt vectors and `--context-hint`. Generic or clickbait copy gets suppressed or penalized with higher CPMs.
- **Strict Competitor Isolation:** Never mix multiple competitors in one ad group. Build one dedicated ad group per competitor (`AdGroup_Prompt_vs_[Competitor]`) with single-competitor hints (`--context-hint "alternatives to [Competitor]"` `--context-hint "migration from [Competitor]"`) and objective, solution-oriented copy (≤100 chars).

## Numbered Build, Verification & Optimization Workflow

1. **Inspect Account & CAPI Readiness** - confirm account via `list_platform_accounts`, verify CAPI (`pixel_id` + `has_conversions_api_key`), and run `openai_ads_list_campaigns`.
2. **Create Campaign (`paused`)** - run `openai_ads_create_campaign` with `--status paused`, lifetime `--budget-usd`, ISO `--countries`, and verified `--bidding-type`.
3. **Upload Creative** - run `openai_ads_upload_file` and capture the returned `file_id`.
4. **Create Ad Group (`paused`)** - run `openai_ads_create_ad_group` with `--billing-event inherit`, the matching USD bid flag, and focused `--context-hint` values.
5. **Create Ad (`paused`)** - run `openai_ads_create_ad` with `--file-id`, `--title` (3-50 chars), `--body` (≤100 chars), and UTM-tagged `--target-url`.
6. **Readback Verification Checkpoint** - re-list campaigns, ad groups (by `--campaign-id`), and ads (by `--ad-group-id`). Verify stored budget, geo, `billing_event_type`, `max_bid_micros`, URL, `file_id`, `configured_status`, and review status (HTTP 200 on create does not prove review approval).
7. **Approval-Gated Activation** - only after human sign-off, CAPI gate pass, and campaign preflight, activate and re-pull every child entity to confirm nothing remains paused or rejected.
8. **Ongoing Optimization** - run `openai_ads_pull_metrics --days 30`, list active hierarchy, diagnose CTR/CPM/context-fit, and adjust via `openai_ads_update_campaign` or `openai_ads_update_ad_group`.

## Safety, Disclosures & Error Recovery

- **Approval & Archive Gate:** Keep new builds `paused` until approved. Prefer `pause` over `archive` (treat `archive` as irreversible). Run `synthetic-media-disclosure` before shipping any AI-generated or cloned-voice creative.
- **Credential Isolation:** Never extract raw `OPENAI_ADS_API_KEY` values from `platform_connections` into a shell; always execute via `run_ppc_script`.
- **Rate Limits & Partial Failures:** Respect 600 req/min per endpoint and 1,200 req/min overall. Back off on transient `429` responses (billing `429` requires account funding, not retries). On partial/timeout errors, re-list and reconcile returned IDs before retrying to prevent duplicate hierarchy.

## Output Format & Example

Report exact entity IDs, billing/bid readback in both USD and micros, CAPI status, and review state:

```json
{
  "script_name": "openai_ads_create_campaign",
  "platform": "OPENAI_ADS",
  "args": ["--name", "Spring Launch", "--budget-usd", "500", "--status", "paused", "--countries", "US,CA"]
}
```

## Progressive Reference

- **Capability Boundary & Live Validation SOP** - Unsupported OpenAI Ads endpoints (Custom Audiences, Bulk API, Feeds) and the two-phase zero-spend/paid validation runbook for Synter-owned test accounts.
