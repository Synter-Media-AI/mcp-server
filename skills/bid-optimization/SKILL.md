---
name: bid-optimization
description: "Analyze conversion data to recommend Google Ads CPC, device, daypart, and audience bid modifiers plus Meta and DV360 levers. Use when tuning keyword bids, hour-of-day schedules, device modifiers, Meta cost caps, or DV360 line-item CPMs; do not use for cross-campaign budget pacing."
---

# Bid Optimization

Generates statistically grounded bid and schedule recommendations across **Google Ads**, **Meta**, and **DV360** while respecting each platform's real control surface. **Approval-gated (`approval: required`) and read-only by default**: never apply bid or schedule mutations without explicit operator approval and preview verification.

## Statistical Floors & Modifier Bounds

Before recommending any bid adjustment, verify data sufficiency:
- **Minimum Sample**: `>= 30 complete days` (excluding conversion-lagged days) and `>= 30 conversions` per segment at `>= 95%` confidence; apply shrinkage weighting to lower-volume segments.
- **Google Ads Safety Bounds**: Overall `-90%` (`0.1x`) to `+300%` (`4.0x`); Day-parting `-50%` to `+50%`; Device `-90%` to `+100%` (`-100%` opts out device).
- **Smart Bidding Compatibility**: On Google Target CPA / Target ROAS campaigns, manual CPC keyword bids and most device/hour multipliers are ignored by auction-time bidding (except `-100%` device opt-outs or tCPA modifier overrides) - adjust target CPA/ROAS or split campaigns instead of issuing no-op modifiers.

## Platform-Specific Control Surfaces

### 1. Google Ads Search
Supports keyword/ad-group max CPCs, portfolio/campaign tCPA & tROAS targets, hour-of-day ad schedule multipliers, device modifiers (Desktop, Mobile, Tablet), and observation audience bid modifiers (In-Market, Remarketing, Customer Match).

### 2. Meta Ads (Zero Bid Modifiers)
Meta has **no device, hour-of-day, or per-audience bid multipliers** - never recommend controls that do not exist on Meta:

| Valid Meta Lever | Level | Operational Rule |
|---|---|---|
| **Optimization Goal** | Ad Set | `OFFSITE_CONVERSIONS`, `LINK_CLICKS`, `QUALITY_CALL` (must match campaign objective) |
| **Bid Strategy** | Campaign / Ad Set | Start on **Lowest-Cost (no cap)** until exiting learning (`~50 events/week`) before adding Cost Cap, Bid Cap, or ROAS floor |
| **Dayparting Schedule** | Ad Set | `meta_ads_set_ad_schedule` is an **on/off schedule** (not a multiplier) and requires a **lifetime budget** |
| **Device / Audience Split** | Separate Ad Sets | Split mobile or high-LTV cohorts into dedicated ad sets with pinned budgets |

### 3. Display & Video 360 (DV360)
Bidding lives on the **Line Item** (`dv360_update_line_item`); Insertion Order budget changes are out of scope for bid tuning (delegate those to `budget-optimizer`):
- **Flags**: `--bid-type` (`fixed`, `performance_goal`, `maximize_spend`), `--bid-amount` (**CPM** in dollars, e.g. `4.50` = `$4.50 CPM`, never CPC), `--pacing-period` / `--pacing-type`, and `--frequency-cap-max-impressions` with `--time-unit` / `--time-unit-count`.
- **Gate 6 Rule**: Awareness/reach and cold prospecting flights with zero conversion history must start on **fixed CPM**, never conversion-bid; keep CTV CPM bands separate from standard display CPMs.

## Execution Workflow

### Step 1: Pull Live Platform Performance via Synter MCP
Query complete windows using `pull_google_ads_performance` / `run_gaql_query` (Google), `pull_meta_ads_performance` (Meta), or `pull_dv360_performance` (DV360). Verify any backend mutation script signature via `inspect_script` before proposing live API execution.
- *(Note: `analyze-bids.py` and `generate-script.py` are bundled local offline CSV/script helpers in this skill folder, not `run_ppc_script` cloud scripts.)*

### Step 2: Score Segments & Generate Safe Preview Scripts (Optional Local Helpers)
For offline CSV exports, run scripts/analyze-bids.py (`CPA > target * 1.3` -> bid cut; `ROAS > target * 1.2` -> bid lift) and render reviewable, `dryRun: true` Google Ads Scripts via scripts/generate-script.py (generated day-parting scripts require an explicit `includeCampaignNameContains` allowlist, default to `dryRun: true`, and operate strictly in **update-existing-schedules-only** mode with exact `HH:MM-HH:MM` minute matching - never adding partial windows that restrict 24/7 delivery or deleting existing schedules):

```bash
python3 scripts/analyze-bids.py --input "<campaign_export_csv>" --output "<recommendations_json>"
python3 scripts/generate-script.py --recommendations "<recommendations_json>" --template day-parting
```

### Step 3: Human Approval, Preview & Verification
- **Checkpoint**: Confirm every recommended lever exists natively on the target platform, clears the 30-conversion floor, and scopes strictly to approved campaign IDs/names.
- **Approval Gate (`approval: required`)**: Present expected spend/CPA impact and require explicit approval before running `dv360_update_line_item`, `meta_ads_set_ad_schedule`, or enabling any generated script in Google Ads -> Tools -> Scripts (**Preview** with `dryRun: true` first before scheduling). Verify persisted bid fields via native readback and `angstrom_verify_output`.

## Error Recovery

- **Sparse conversions (`< 30` per segment)**: Aggregate from hour-of-day up to weekday vs. weekend or campaign-level targets rather than overfitting noisy segments.
- **Learning-limited Meta ad set**: Remove premature cost/bid caps or consolidate fragmented ad sets before adjusting budgets.

## Recommendation Example

```markdown
### Bid Optimization - Google Search Campaign `<CAMPAIGN_ID>` (30d, 142 Conversions)
- **Mobile (`CPA $94` vs `$60` target, 48 conv)**: Recommend `-25%` device modifier (Manual CPC verified).
- **Tue-Thu 09:00-17:00 (`CPA $44`, 81 conv)**: Recommend `+15%` ad-schedule modifier via `day-parting` script preview (`dryRun: true`, explicitly scoped to `<CAMPAIGN_NAME>`).
```
