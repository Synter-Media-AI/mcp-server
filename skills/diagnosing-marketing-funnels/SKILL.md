---
name: diagnosing-marketing-funnels
description: "Locate the earliest material break in a paid-growth funnel by comparing stage forecasts, actuals, and extended conversion lag cohorts. Use when the user asks why CAC spiked, why pipeline or revenue missed plan, or where traffic drops off post-click; do not use for pixel installation (use conversion-tracking) or forward budget scenarios (use forecasting-paid-growth)."
---

# Diagnosing Marketing Funnels

Locate the **first material break** in a paid-growth funnel before changing media budgets or creative. Rising CAC is a downstream symptom whose root cause can sit in eligible demand, auction rank, click intent, landing-page routing, lead qualification, sales velocity, or broken measurement.

## Prerequisites & Grounding Setup

1. Load `campaign-analysis-grounding` and `building-campaign-dashboards` first.
2. Confirm target business outcome, cohort window, and connected data sources across ad platforms, analytics, and TimescaleDB (`get_pipeline_performance`, `get_top_creatives`, `get_top_landing_pages`, `get_signup_attribution`).
3. Pull complete-day `7-day`, `30-day`, and extended conversion-lag windows (`60-180+` days via `conversion_window_days` up to `730`) so B2B sales cycles are not misjudged on immature cohorts.

---

## Execution Workflow

### Step 1: Construct Mutually Exclusive Funnel Stages
Default B2B stage sequence:
`eligible demand -> impression -> click -> qualified session -> lead -> qualified lead (MQL) -> opportunity (SQL) -> customer -> received revenue`.
Never evaluate on a shallow event when a trustworthy deeper stage clears volume floors.

### Step 2: Populate Forecast vs Actuals & Lag Distribution
For every stage, record: `forecast`, `actual`, `variance`, `denominator`, `source`, `event_definition`, and conversion-lag buckets (`within7Days`, `days8To30`, `days31To60`, `days61Plus` from `get_pipeline_performance`).

### Step 3: Isolate the First Material Break (Top-Down)
Inspect stages sequentially; the **earliest large, trustworthy negative variance** is the primary bottleneck (downstream misses are often cascading effects):

| Earliest Stage Break | Primary Root-Cause Class |
|---|---|
| Healthy conversion rates, low total volume | Eligible demand ceiling, geo/keyword coverage, or budget pacing |
| Impression miss despite available demand | Ad eligibility, Quality Score / rank, budget cap, or bid floor |
| Click miss (CTR drop) | Offer-to-query/audience fit or auction placement shift (not automatically weak visuals) |
| Session miss after clicks (`clicks >> sessions`) | Redirect stripping, slow LCP, consent banner drop, bot clicks, or tag loss |
| Session-to-lead CVR miss | Message mismatch, weak offer, form friction, or mobile layout break |
| Lead-to-MQL/SQL miss | Broad/unqualified audience targeting or shallow primary bidding signal |
| SQL-to-customer / revenue miss | Sales follow-up, conversion lag, pricing, capacity, or CRM attribution gap |

### Step 4: Segment Only at the Broken Stage & Define One Test Contract
- Slice the broken stage across platform, campaign, query, audience, creative (`get_top_creatives`), landing page (`get_top_landing_pages`), device, geo, and cohort.
- Propose **one** targeted intervention on the broken stage while holding upstream/downstream controls constant, specifying primary KPI, downstream guardrails, minimum sample size, and decision checkpoint date.
- Render the **Funnel Diagnosis Dashboard** (KPI row -> forecast-vs-actual stage funnel -> variance + lag table -> segmented bottleneck table -> single diagnosis insight + test contract).

---

## Safety Gates & Error Recovery

- **Read-only diagnosis**: Include an approval queue **only** if the user explicitly asks to execute the recommended intervention; never mutate bids, budgets, or landing pages during diagnosis.
- **Measurement-blocked fallback**: If stage event definitions, attribution windows, or platform-vs-CRM sources cannot be reconciled, return verdict `measurement blocked` with the exact missing join - never fabricate a performance root cause on broken telemetry.

## Outputs & Example

Return: (1) **First Funnel Break**, (2) **Quantified Evidence & Lag Profile**, (3) **Excluded Alternatives**, (4) **Single Intervention & Guardrails**, and (5) **Next Checkpoint Date**.

**Example - `"B2B Search CAC doubled from $900 to $1,850 MoM"`:**
- Stages 1-5 (`impression -> click -> session -> lead`) match forecast (`CTR 4.1%`, `LP CVR 6.2%`, `$110` CPL unchanged).
- Break sits at **Stage 6 (`lead -> MQL`)**: dropped `38% -> 17%` isolated via `get_top_landing_pages` and query segmentation to a single broad-match ad group routing generic informational queries to `/ebook`.
- **Intervention**: Isolate informational queries with phrase negatives and route commercial-intent queries to `/demo`; hold for 14 complete days (`>= 40` leads) while guarding `within7Days` SQL rate.
