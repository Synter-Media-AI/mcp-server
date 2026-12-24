---
name: target-roundel-mcp
description: "Pull Target Roundel advertiser performance reports via Synter MCP and apply guest-relevance and competitor flight isolation guardrails. Use when the user asks to pull Target Roundel metrics, inspect date-bounded Roundel spend and ROAS, run a dry-run Roundel report check, or structure competitor conquesting flights; do not use for unsupported live Roundel campaign or bid mutations."
---

# Target Roundel MCP

Pull Target Roundel retail media performance reports through Synter MCP using the workspace's connected `TARGET_ROUNDEL` account (`https://roundel.com/`), and apply Target Guest relevance and flight-isolation rules during media planning and analysis.

## Prerequisites & Inputs

- **Workspace Connection:** Active `TARGET_ROUNDEL` connection in Synter. Partner credentials and default advertiser mapping are injected server-side - never request partner keys or tokens in chat.
- **Supported `pull_target_roundel_ads` Flags Only:**
  - `--days N` (lookback window)
  - `--start-date YYYY-MM-DD` and `--end-date YYYY-MM-DD` (explicit date bounds)
  - `--advertiser-id ID` (optional override; defaults to connection's mapped advertiser)
  - `--user-id ID` (optional local runner context)
  - `--dry-run` (validates request parameters without persisting rows)

## Step-by-Step Workflow

### 1. Validate Reporting Parameters (Optional Dry-Run)
When testing a new `TARGET_ROUNDEL` connection or verifying date/advertiser arguments without writing to the reporting warehouse, pass `--dry-run`:
```json
{"script_name":"pull_target_roundel_ads","platform":"TARGET_ROUNDEL","args":["--days","30","--dry-run"]}
```

### 2. Pull & Persist Target Roundel Metrics
Omit `--dry-run` when the user wants live results fetched and persisted:
```json
{"script_name":"pull_target_roundel_ads","platform":"TARGET_ROUNDEL","args":["--days","30"]}
```
Or query an explicit calendar window:
```json
{"script_name":"pull_target_roundel_ads","platform":"TARGET_ROUNDEL","args":["--start-date","2026-09-01","--end-date","2026-09-30"]}
```

### 3. Audit Flight Structure & Omnichannel ROAS
Evaluate campaign rows against Target Roundel's **Guest Relevance & Competitor Flight Isolation** rules:
- **Guest Propensity & Quality Mechanics:** Target.com Product Listing Ads, Bullseye Marketplace, and off-site Roundel Media Studio placements score ad relevance using first-party Target RedCard / Target Circle loyalty history, purchase propensity, and low product return rates.
- **Mandatory Flight Isolation:** Never blend competitor conquesting with brand defense or broad category discovery in the same flight. Keep campaigns segmented into:
  1. `Roundel_Competitor_Conquest_[Brand]` - competitor lapsed buyers and in-aisle searchers
  2. `Roundel_Brand_Defense` - Target Circle repeat-purchase defense
  3. `Roundel_Category_Acquisition` - adjacent category browsers
- **Omnichannel Attribution:** Compare in-store vs digital ROAS so competitor conquesting flights are judged on net-new guest trial rather than cannibalized repeat buyers.

## Mutation Boundary & Safety Gates

- **Reporting-Only Registration:** Synter currently registers **reporting only** (`pull_target_roundel_ads`) for Target Roundel. Roundel does not publish a complete public self-serve advertiser mutation contract.
- **Zero Invented Endpoints or Scripts:** Never guess, fabricate, or invoke campaign creation, budget, bid, keyword, audience, or creative write scripts for `TARGET_ROUNDEL`. When a user asks to mutate a Roundel campaign, pull the current metrics via `pull_target_roundel_ads` and deliver a structured operator action table for Roundel Media Studio / partner execution.

## Error Recovery & Fallbacks

- **Missing or Unauthorized `TARGET_ROUNDEL` Connection:** Do not ask for raw credentials; instruct the user to verify their `TARGET_ROUNDEL` partner connection and advertiser mapping in Synter Settings → Connections.
- **Empty Report Rows:** Confirm `--advertiser-id` matches the active Roundel advertiser and widen `--start-date` / `--end-date` (retail media attribution windows can lag 24-72 hours for in-store RedCard/Circle reconciliation).
- **Warehouse Sync Warning (`sync_success: false`):** Surface the returned provider performance rows directly to the user with a non-fatal persistence note rather than aborting the readout.

## Output Contract & Concrete Example

Return: advertiser ID, exact date window, campaign-level metrics (`spend`, `impressions`, `clicks`, digital/in-store `ROAS`), and flight-isolation recommendations.

**Example - Monthly Roundel Readout + Budget Recommendation:**
1. Call `{"script_name":"pull_target_roundel_ads","platform":"TARGET_ROUNDEL","args":["--days","30"]}`.
2. Group returned campaigns into `Brand_Defense`, `Category_Acquisition`, and `Competitor_Conquest`, highlight digital + in-store ROAS, and provide a Roundel Media Studio action table for any requested budget shifts (clearly noting live Roundel writes are partner-executed).
