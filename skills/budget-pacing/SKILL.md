---
name: budget-pacing
description: "Reconciles planned campaign budgets from BigQuery synter_pacing_plan or Google Sheets against live spend to flag over or under-pacing. Use when checking monthly or flight pacing, projecting end-of-period spend, or proposing daily budget adjustments to hit plan; recommend-only by default."
---

# Budget Pacing

Reconciles **planned period budgets** against **live cross-platform spend**, computes end-of-period projections, and recommends bounded daily budget adjustments so every flight lands on plan. **Recommend-only by default** (`approval: required`); scheduled instances start paused until an admin explicitly resumes them.

> **Google Scope Invariant**: Never request restricted `drive` or `drive.readonly` scopes. Prefer read-only dataset-allowlisted **BigQuery** (`synter_pacing_plan`); use `drive.file` Picker-attached Google Sheets strictly as the legacy fallback when no warehouse is connected.

## Execution Workflow

### Step 1: Load the Authoritative Pacing Plan
#### Path A - BigQuery First (Preferred)
1. Call `describe_bigquery_schema` (no args) to inspect allowlisted datasets, then verify columns via `describe_bigquery_schema(dataset=..., table="synter_pacing_plan")`.
2. Run `query_bigquery` with **`dry_run=true`** first to verify scanned bytes, then execute:
   ```sql
   SELECT period_start, period_end, platform, account_id, campaign_id,
          campaign_name, planned_budget, currency
   FROM `<project>.<dataset>.synter_pacing_plan`
   WHERE CURRENT_DATE() BETWEEN period_start AND period_end
   ORDER BY platform, account_id, campaign_name
   ```
- **Missing View Recovery**: Never guess arbitrary customer warehouse tables. Provide this contract view template instead:
  ```sql
  CREATE VIEW `<project>.<dataset>.synter_pacing_plan` AS
  SELECT DATE '2026-10-01' AS period_start, DATE '2026-10-31' AS period_end,
         'google' AS platform, '123456789' AS account_id, '<CAMPAIGN_ID>' AS campaign_id,
         'US_Brand_Search' AS campaign_name, NUMERIC '15000.00' AS planned_budget, 'USD' AS currency;
  ```

#### Path B - Picker-Attached Google Sheet (Legacy Fallback Only)
When no BigQuery connection exists, call `list_google_drive_files` and `read_google_drive_file(file_id=...)`. Map columns by case-insensitive header text (never hard-coded column letters) across `platform`, `account`, `campaign`, `planned_budget`, `actual_spend`, and `period`; skip blank/subtotal rows and ask the user to confirm any ambiguous column mapping before computing pace.

### Step 2: Pull Live Period-to-Date Actuals
Query period-to-date spend via connected `pull_*_ads_performance` tools and cross-check coverage against `query_ad_metrics`.
- **Join & Non-Fabrication Checkpoint**: Join on `platform + account_id + campaign_id` (fall back to unique `campaign_name` only with explicit disclosure). Verify `currency` matches before comparing numbers. If a planned platform is disconnected, report **`actuals unavailable - platform not connected`** - never fabricate `$0.00` spend.

### Step 3: Compute Pacing Index & Bounded Recommendations
```text
elapsed_fraction = days_elapsed / days_in_period
expected_spend   = planned_budget * elapsed_fraction
pace_index       = actual_spend / expected_spend      # 1.00 = on pace
projected_eop    = actual_spend / elapsed_fraction
```

| `pace_index` | State | Action |
|---|---|---|
| `>= 1.20` | Over-pacing | Trim daily budget so `projected_eop ≈ planned_budget` |
| `>= 1.05 and < 1.20` | Slightly hot | Trim daily budget proportionally |
| `>= 0.95 and < 1.05` | On pace | Hold current daily budget |
| `>= 0.80 and < 0.95` | Slightly soft | Lift daily budget within `kill-scale-rules` step cap |
| `< 0.80` | Under-pacing | Lift daily budget up to step cap; flag if full recovery is unreachable |

### Step 4: Approval Gate & Post-Update Readback
Surface the pacing table in-thread (and Slack when `notify_channels` is configured). Only after explicit user approval (or an explicitly relaxed schedule mode), apply changes via `update_campaign_budget` / `optimize_budget` honoring `kill-scale-rules` max-step caps (for CPA-driven cuts, use `budget-optimizer`), then re-read campaign budgets to confirm persistence.

## Pacing Report Example

| Platform | Campaign | Planned | Expected | Actual | Pace Index | Projected EOP | Recommended Daily Budget |
|---|---|---|---|---|---|---|---|
| Google | `US_Brand_Search` | $15,000 | $7,500 | $9,300 | `1.24` (Over) | $18,600 | `$490 -> $380/day` (Requires approval) |
| LinkedIn | `Enterprise_ABM` | $10,000 | $5,000 | - | Unavailable | - | Reconnect LinkedIn account |
