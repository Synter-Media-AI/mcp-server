---
name: auditing-performance-max
description: "Audits Google Performance Max channel mix, search term brand cannibalization, asset groups, conversion quality, and lead spam leaks. Use when diagnosing PMax hidden spend, Search overlap, zombie asset groups, URL expansion waste, or spam leads; do not use for standard Search-only audits."
---

# Auditing Performance Max

Treats Google Performance Max (PMax) as a multi-channel portfolio rather than an opaque single campaign row - auditing channel spend splits, brand vs. non-brand search cannibalization, asset group coverage, URL expansion, and CRM-verified lead/revenue quality.

## Inputs & Prerequisites

- **Companion Skills**: Pair with `google-ads-mcp` (GAQL queries), `campaign-analysis-grounding` (complete windows & attribution lag), and `building-campaign-dashboards` (interactive PMax Transparency artifact).
- **Required Scope**: Active Google Ads customer ID, PMax campaign IDs, primary conversion goals, brand term list, and CRM/billing outcome counts (if lead-gen).

## Sequenced Audit Workflow

### Step 1: Pull Lag-Adjusted Comparison Windows
Query complete 7-day, 30-day, and prior-period comparison windows on **complete UTC/account days**, accounting for conversion lag before judging ROAS/CPA shifts.

### Step 2: Audit Conversion Hygiene & Customer Acquisition Mode
Inspect `conversion_action` settings on every PMax campaign:
- Flag non-revenue micro-conversions (pageviews, scroll depth, static `$1` placeholder values), duplicate tag/GA4 imports, negative conversion adjustments, and whether New Customer Acquisition (`NCA`) mode is active or inflated by returning buyers.
- **Checkpoint**: Never declare PMax efficient if primary conversions include unverified form submits or static synthetic values.

### Step 3: Decompose Channel Mix Over Time
Break out PMax spend, clicks, and conversions across **Search, Shopping, YouTube, Display, Discover/Gmail, Maps, and Search Partners** using Shopping/asset/placement difference queries where native channel tables apply. Chart daily/weekly mix shifts rather than a single static pie chart.

### Step 4: Inspect Search Categories, Brand Overlap & Controls
Audit `campaign_search_term_insight`, brand exclusions, Final URL Expansion (`url_expansion_opt_out`), landing-page relevance, asset-group creative completeness (text, square/landscape/portrait images, native video vs. auto-generated slideshow video), placement exclusions, and geo settings (`PRESENCE` vs `PRESENCE_OR_INTEREST`).
- **Checkpoint**: Compare PMax vs. Standard Search on the **same mature cohort and outcome** to quantify brand cannibalization; promote proven non-brand PMax themes into controlled Search campaigns deliberately rather than blind query copying.

### Step 5: Run the Spam-Lead Diagnostic Ladder (When Lead Quality Drops)
Diagnose and fix **only the first verified root cause** - do not narrow every lever simultaneously:
1. Duplicate/pageview conversion firing -> 2. Form validation / bot honeypot / call duration floor -> 3. Search term & mobile-app/parked-domain placement intent -> 4. `PRESENCE_OR_INTEREST` geo leak -> 5. Unchecked Final URL Expansion -> 6. Missing brand/audience exclusions -> 7. Missing offline CRM qualified-lead feedback (`GCLID` upload).

### Step 6: Deliver PMax Transparency Dashboard & Approval-Gated Fixes
Build a source-bound PMax Transparency view containing: (1) Spend vs. CRM-verified outcome KPI row, (2) Channel mix trend over time, (3) Search category brand/non-brand split, (4) Asset-group & landing-page table (flagging auto-generated videos), (5) New vs. returning & qualified funnel, (6) Conversion-signal reconciliation, and (7) One prioritized fix per verified issue.
- **Approval, Readback & Ångström Verification Gate**: Require explicit human approval before mutating assets, Final URL exclusions, brand lists, audience signals, budgets, bids, or campaign status, followed by native GAQL readback. As the mandatory final step before presenting the audit readout, run `angstrom_verify_output` against the audit findings and raw GAQL/CRM outputs, and report concrete verification proof (verified campaign IDs, channel spend/conversion totals, brand vs. non-brand split, and `angstrom_verify_output` pass status).

## Error Recovery & Fallbacks

- **Restricted `campaign_search_term_insight` rows**: When low-volume campaigns omit category breakdowns due to Google privacy thresholds, report exact covered vs. unattributed impressions rather than fabricating zero Search share.
- **Missing CRM linkage**: Label platform CPA as *Unverified Platform Lead CPA* and stage offline conversion import before recommending budget increases.

## Audit Readout Example

```markdown
### PMax Audit - Campaign `<CAMPAIGN_ID>` (30d Complete Window)
- **Channel Mix**: 58% Brand Search, 24% Display/Auto-Video, 18% Non-Brand Search (0 native YouTube videos uploaded -> Google serving auto-generated slideshows).
- **Root Leak**: No Brand Exclusion list attached + `PRESENCE_OR_INTEREST` geo setting driving 21% out-of-market spam leads.
- **Staged Fixes (Approval Required)**: Attach Brand List, switch geo to `PRESENCE`, disable Final URL Expansion on `/blog/*`.
```
