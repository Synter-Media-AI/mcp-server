---
name: forecasting-paid-growth
description: "Model multi-stage paid growth forecasts and pacing scenarios from auction demand and spend through cohort lag, pipeline, and cash revenue. Use when the user asks to forecast paid media budgets, model base, upside, and downside scenarios, check monthly pacing, or find scale ceilings; do not use for root-cause funnel debugging (use diagnosing-marketing-funnels)."
---

# Forecasting Paid Growth

Forecast the complete unit-economic funnel - not merely spend and clicks - by separating **observed mature-cohort rates** from **explicit planning assumptions**, accounting for conversion lag and diminishing returns.

## Prerequisites & Inputs

1. Load `building-campaign-dashboards` and `budget-pacing` when rendering visual pacing/forecast surfaces.
2. Gather historical complete-day channel spend, impression share / reach ceilings, CPC/CPM, landing-page CVR, downstream CRM qualification/close rates (`MQL -> SQL -> Customer -> Cash`), median + p75 stage lag, and gross margin / sales capacity limits.
3. Whenever an input (e.g. gross margin or 60-day cohort close rate) is unavailable from connected sources, list it explicitly in an **Assumptions Table** rather than inventing silent constants.

---

## Execution Workflow

### Step 1: Build the 6-Layer Stage Model (Base, Upside, Downside)
For each channel/campaign and time period, model three scenarios (**Downside / Base / Upside**):
1. **Addressable demand / audience ceiling** & current impression share / frequency saturation.
2. **Auction cost & spend**: CPM or CPC curve (apply diminishing-return CPC/CPM inflation above `60-70%` Search impression share or `> 2.5` prospecting frequency).
3. **Traffic & on-site conversion**: Clicks/sessions -> landing-page lead/trial rate.
4. **Downstream funnel**: Lead -> MQL -> SQL/Opportunity -> New Customer -> Revenue.
5. **Cohort lag timing**: Shift expected SQLs, customers, and cash collections forward by median and percentile stage lag so Month-1 spend is not falsely promised as Month-1 closed cash on a 45-day sales cycle.
6. **Margin & capacity guardrails**: Net contribution after gross margin and SDR/AE or fulfillment capacity caps.

### Step 2: Backtest & Reconcile Live Pacing
- Backtest the model against at least one **mature** historical cohort and report forecast error (`MAPE` / variance %).
- Compare `Plan`, `Expected-to-Date`, `Actual-to-Date`, and `Projected End-of-Period`, diagnosing which constraint governs delivery:
  - *Not spending cap*: Demand ceiling, ad rank/eligibility, or overly tight `tCPA`/`tROAS` (**raising daily budget will not increase spend on an unconstrained cap**).
  - *Spending cap with weak pipeline*: Shallow proxy conversion inflation (validate via `funnel-truth-validation`), click/LP decay, or unmatured cohort lag.

### Step 3: Render the Forecast & Pacing Dashboard
Include: (1) Plan / Actual / Projection / Variance KPI row, (2) Actual-vs-Forecast time series, (3) Stage Assumption & Lag Source Table, (4) Base / Upside / Downside Scenario Matrix, and (5) Channel Saturation & Scale-Ceiling Insight.

---

## Safety Gates & Error Recovery

- **Read-only modeling (`approval: none`)**: Never execute budget or bid mutations inside a forecast pass. Include an approval-gated action queue **only** after `funnel-truth-validation` and sales-capacity checks pass and the user requests execution.
- **Immature cohort & missing-data fallback**: Exclude partial `"today"` data and censor immature recent cohorts when computing close rates (use mature 30-90d cohorts instead of treating recent unclosed leads as `0%` close rate).

## Outputs & Example

Deliverable: **Scenario Forecast Matrix (`Downside / Base / Upside`)**, **Explicit Observed vs Assumed Inputs Table**, **Lag-Adjusted Cash/Pipeline Schedule**, and **Scale Ceiling Verdict**.

**Example - Scaling B2B Google + LinkedIn Spend (`$40k -> $75k/mo` Proposal):**
- **Observed mature baseline (60d cohort)**: Google Non-Brand Search runs `$40k/mo` at `68%` Impression Share (`$125` CPL, `22%` SQL rate, `25%` close rate, `38d` median click-to-close lag).
- **Forecast verdict**: Google Search hits diminishing returns above `$52k/mo` (`+28%` marginal CPC projected near `85%` IS); allocate `$52k` to Google Search + `$23k` to LinkedIn ABM Tier-1/2 (`Base: 31 SQLs -> 7.8 new customers`, with `65%` of closed revenue landing in Month `t+1` due to `38d` lag).
