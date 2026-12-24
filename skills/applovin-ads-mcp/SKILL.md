---
name: applovin-ads-mcp
description: "Lists authorized AppLovin Axon and AppDiscovery advertiser campaigns and pulls 45-day daily or cohort performance reports via Synter. Use when auditing AppLovin mobile app campaigns, spend, installs, or cohort ROAS with grounded verification; do not use for campaign write mutations."
---

# AppLovin Ads MCP (Read-Only)

Reads authorized AppLovin Axon / AppDiscovery advertiser campaigns and daily or cohort performance metrics through Synter's managed credential store, paired with mandatory Ångström numeric verification.

## Inputs & Prerequisites

1. **Connected Account**: Resolve the workspace's connected `APPLOVIN` account via `list_platform_accounts`. Synter injects the authorized AppLovin report key from workspace credentials - **never ask the user to paste an API key into chat**.
2. **Explicit Account Selector**: Every script call requires `--account-id` set to the selected APP advertiser account ID.
3. **Date Window Constraint**: AppLovin reporting covers the **latest 45 UTC days** (`YYYY-MM-DD`). Exclude incomplete UTC today when calculating CPA/ROAS efficiency.

## Execution Workflow

### Step 1: List Authorized AppLovin Campaigns
Fetch campaign inventory via `run_ppc_script` with `applovin_get_campaigns`:

```json
{
  "script_name": "applovin_get_campaigns",
  "platform": "APPLOVIN",
  "args": ["--account-id", "app_12345", "--max-pages", "10"]
}
```

- **Accepted Flags**:
  - `--account-id` (required): Selected APP advertiser account ID.
  - `--max-pages` (optional, int, default `10`): Maximum pagination pages to fetch.

### Step 2: Pull Daily Activity or Cohort Performance Reports
Derive `--start-date` and `--end-date` dynamically from current UTC date so they always stay within AppLovin's trailing 45-UTC-calendar-day window (`UTC_TODAY - 44 days` through `UTC_TODAY`; `applovin_get_report` validates strict `YYYY-MM-DD` ISO dates via `date.fromisoformat` and rejects literal relative tokens). Run `applovin_get_report` for standard daily spend/installs/clicks, or append `--cohort` for install-cohort ROAS and retention attribution:

```bash
# Compute fresh ISO YYYY-MM-DD bounds inside the 45-day UTC window (e.g. trailing 30 complete days):
START_DATE="$(python3 -c 'from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc).date() - timedelta(days=30)).isoformat())')"
END_DATE="$(python3 -c 'from datetime import datetime, timedelta, timezone; print((datetime.now(timezone.utc).date() - timedelta(days=1)).isoformat())')"

python3 apps/ppc-backend/client-tools/applovin_get_report.py \
  --account-id app_12345 --start-date "$START_DATE" --end-date "$END_DATE" --max-pages 10

python3 apps/ppc-backend/client-tools/applovin_get_report.py \
  --account-id app_12345 --start-date "$START_DATE" --end-date "$END_DATE" --cohort
```

When calling via `run_ppc_script`, pass those resolved `YYYY-MM-DD` strings in `args`:

```json
{
  "script_name": "applovin_get_report",
  "platform": "APPLOVIN",
  "args": ["--account-id", "app_12345", "--start-date", "<YYYY-MM-DD: UTC_TODAY-30d>", "--end-date", "<YYYY-MM-DD: UTC_TODAY-1d>", "--max-pages", "10"]
}
```

```json
{
  "script_name": "applovin_get_report",
  "platform": "APPLOVIN",
  "args": ["--account-id", "app_12345", "--start-date", "<YYYY-MM-DD: UTC_TODAY-30d>", "--end-date", "<YYYY-MM-DD: UTC_TODAY-1d>", "--cohort"]
}
```

- **Accepted Flags**:
  - `--account-id` (required): Selected APP advertiser account ID.
  - `--start-date` / `--end-date` (required): `YYYY-MM-DD` dates within the trailing 45 UTC days.
  - `--cohort` (optional flag): Switch from daily activity metrics to cohort-attributed metrics.
  - `--max-pages` (optional, int, default `10`): Page ceiling; incomplete reads **fail closed** rather than silently truncating rows.

### Step 3: Grounded Verification via Ångström
Before presenting any metrics to the user, pass your draft readout and raw tool output into `angstrom_verify_output`:
- **Checkpoint**: Confirm every reported `spend`, `impressions`, `clicks`, `installs`, `roas`, and campaign ID matches same-run ground truth with zero fabricated zeros or mixed daily-vs-cohort totals.

## Safety Boundary & Error Recovery

- **Read-Only Surface**: AppLovin Axon campaign creation, bid edits, and budget mutations are not exposed via Synter MCP; state clearly that live edits must be applied in the AppLovin Axon dashboard.
- **Pagination ceiling hit (`--max-pages` fail-closed error)**: Either increase `--max-pages` (e.g., `"25"`) or split `--start-date` / `--end-date` into narrower 14-day chunks - never report partial pages as full totals. Because `applovin_get_report` returns `day`, `campaign`, `campaign_id_external`, `impressions`, `clicks`, `conversions` (installs), and `cost` (without cohort revenue or retained-user columns), for `--cohort` reports report summed `cost` and `conversions` across compatible verified slices and explicitly state that cohort ROAS and retention are **unavailable** from this read surface.
- **Date outside 45-day UTC window**: Clamp `--start-date` to `UTC_TODAY - 44 days` (45 inclusive UTC calendar days) and explicitly note the 45-day API horizon in your readout.
- **Missing `APPLOVIN` credential**: Direct the user to connect their AppLovin report key in Workspace Settings -> Credentials.

## Verified Readout Example

```markdown
### AppLovin Performance - Account `app_12345` (Trailing 30 Complete UTC Days)
- **Mode**: Standard Daily Activity + Cohort Attribution (`angstrom_verify_output`: PASS)
- **Active Campaigns**: 4 | **Spend (`cost`)**: $18,420.50 | **Installs (`conversions`)**: 6,140 ($3.00 CPI) | **Cohort ROAS / Retention**: Unavailable (not returned by `applovin_get_report`)
- **Note**: Read-only audit; apply bid/goal adjustments directly in AppLovin Axon UI.
```
