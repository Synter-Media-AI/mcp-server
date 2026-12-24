---
name: trade-desk-mcp
description: "Manage The Trade Desk partners, advertisers, Kokai campaigns, ad groups, budgets, and delta-synced programmatic performance reporting. Use when the user asks to list Trade Desk advertisers or campaigns, create or pause TTD campaigns, update campaign budgets in micros, or pull programmatic delivery metrics; do not use for StackAdapt or DV360 DSP campaign management."
---

# The Trade Desk MCP

Manage The Trade Desk (TTD) programmatic advertising hierarchy (`Partner → Advertiser → Campaign → Ad Group → Creative`) across `Display`, `Video`, `Native`, `Audio`, and `CTV` via `run_ppc_script` with `"platform": "TRADE_DESK"`.

## Prerequisites & Inputs

- **Authentication & Connection:** Active `TRADE_DESK` connection in `platform_connections` (`provider_account_id`: `ttd:{advertiser_id}`, injecting `TTD_AUTH_TOKEN` as header `TTD-Auth: <token>`, `TTD_ENVIRONMENT` `sandbox`|`prod`, and optional `TTD_PARTNER_ID`). Endpoints: REST `ext-api.sb.thetradedesk.com` / `api.thetradedesk.com` and GraphQL `desk.thetradedesk.com/graphql`.
- **Mandatory Platform Conventions:**
  - **Budgets:** API stores campaign budgets in **micros** (`$100 = 100_000_000` micros, default currency `USD`), while CLI `--budget` accepts dollar amounts per script contract.
  - **Campaign Version:** Always create modern `Version: "Kokai"` campaigns with required EU disclosure default `DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING` (unless genuinely political).
  - **Channels & Goals:** Channels: `Display`, `Video`, `Native`, `Audio`, `CTV`. Goals: `MaximizeReach`, `MaximizeClicks`, `MaximizeConversions`, `ViewableImpressions`.

## Registered Scripts

| Script | Mode | Key Arguments & Purpose |
|---|---|---|
| `trade_desk_list_advertisers.py` | Read | `[--partner-id]` - list accessible advertisers |
| `trade_desk_list_campaigns.py` | Read | `--advertiser-id` - list campaigns (uses `changeTrackingVersion` `delta_cursor` for incremental sync) |
| `trade_desk_pull_metrics.py` | Read | `--advertiser-id`, `--days` or `--start-date` / `--end-date` - pull delivery metrics |
| `trade_desk_create_campaign.py` | Write | `--advertiser-id`, `--name`, `--budget`, `--start-date`, `--channel`, `--goal` |
| `trade_desk_create_ad_group.py` | Write | `--campaign-id`, `--name` - create isolated ad groups |
| `trade_desk_pause_campaign.py` | Write | `--campaign-id`, `[--action pause\|resume\|archive]` |
| `trade_desk_update_campaign_budget.py` | Write | `--campaign-id`, `--budget` |

## Step-by-Step Workflow

### 1. Discover Advertiser & Existing Campaigns (Read First)
```json
{"script_name": "trade_desk_list_advertisers", "platform": "TRADE_DESK"}
{"script_name": "trade_desk_list_campaigns", "platform": "TRADE_DESK", "args": ["--advertiser-id", "abc123"]}
```

### 2. Create Kokai Campaign & Isolated Ad Groups (Gated Write)
Never merge 1st-party uploads, 3rd-party intent/CRM segments, and broad contextual reach in a single Ad Group - Koa AI penalizes low viewability (<70%) and mixed-signal bidding. Split into dedicated Ad Groups:
1. `AdGroup_Competitor_Bombora_Intent` (surging B2B intent)
2. `AdGroup_Competitor_Audience_Targeting` (LiveRamp / UID2 segments)
3. `AdGroup_Contextual_Industry_Keywords` (curated publisher/domain lists with supply vendor sculpting)

```json
{
  "script_name": "trade_desk_create_campaign",
  "platform": "TRADE_DESK",
  "args": ["--advertiser-id", "abc123", "--name", "Q1 Display Campaign", "--budget", "100", "--start-date", "2026-02-01", "--channel", "Display", "--goal", "MaximizeReach"]
}
```
Follow with `trade_desk_create_ad_group` (`--campaign-id`, `--name`) for each isolated segment.

### 3. Validate Creative Specs & Synthetic Disclosure
Confirm Video/CTV (`16:9`, VAST 2.0, H.264 MP4) and Audio (`:15/:30/:60`) specs and run `synthetic-media-disclosure` for any AI voice/video per references/creative-specs-and-errors.md.

### 4. Pull Metrics & Manage Pacing / State
```json
{"script_name": "trade_desk_pull_metrics", "platform": "TRADE_DESK", "args": ["--advertiser-id", "abc123", "--start-date", "2026-01-01", "--end-date", "2026-01-30"]}
```
Update budgets via `trade_desk_update_campaign_budget` or pause/resume/archive via `trade_desk_pause_campaign` (confirming updated state via `trade_desk_list_campaigns` readback).

## Safety Gates & Error Recovery

- **Explicit Approval Before Writes:** Present `--advertiser-id`, campaign/ad-group names, dollar budget (and micro equivalent), start date, channel, and goal before creating campaigns, resuming delivery (`--action resume`), archiving (`--action archive`), or raising budgets.
- **Error Recovery (`INVALID_TOKEN`, `ADVERTISER_NOT_FOUND`, `429`):** Verify `TTD_ENVIRONMENT` via `trade_desk_list_advertisers`, back off exponentially on HTTP `429` (100 req/s cap), and consult references/creative-specs-and-errors.md before retrying writes.

## Output Contract & Concrete Example

Return: `advertiser_id`, `campaign_id`, isolated `ad_group_id`s, configured budget, state, or date-bounded performance table.

**Example - Rebalance TTD Spend After 30-Day Review:**
1. Pull metrics: `{"script_name": "trade_desk_pull_metrics", "platform": "TRADE_DESK", "args": ["--advertiser-id", "abc123", "--days", "30"]}`.
2. Present proposed pause on low-viewability campaign `camp_low` and budget increase to `$150` on `camp123`.
3. After approval, execute `trade_desk_pause_campaign` (`--campaign-id camp_low`) and `trade_desk_update_campaign_budget` (`--campaign-id camp123 --budget 150`), then read back `trade_desk_list_campaigns` to confirm.
