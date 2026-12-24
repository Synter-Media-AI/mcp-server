---
name: operating-paid-growth
description: "Orchestrates end-to-end paid growth audits from account enumeration and signal validation through funnel diagnosis, forecasts, and experiments. Use when the user asks to run a full paid media audit, build an operating growth plan, diagnose multi-stage funnel breaks, or sequence approval-gated optimizations; do not use for single-platform API mutations in isolation."
---

# Operating Paid Growth

Orchestrate a full-stack paid-growth investigation from live account enumeration and measurement verification through funnel diagnosis, specialist routing, decision dashboards, and approval-gated execution.

## Inputs & Prerequisites

1. **Connected Ad & Analytics Accounts** - active workspace connections for paid media platforms, attribution, and CRM/pipeline where applicable.
2. **Business Objective & Unit Economics** - target business outcome (qualified pipeline, revenue, CAC, or payback window). If missing, ask for target unit economics or report break-even assumptions explicitly rather than inventing targets.
3. **Disconnected Source Handling** - if no accounts are connected, stop and direct the user to `/settings/credentials` rather than generating speculative benchmarks.

## End-to-End Operating Workflow

```mermaid
flowchart TD
    A["1. Enumerate accounts and live data"] --> B["2. Validate measurement & lag"]
    B --> C["3. Diagnose first funnel break"]
    C --> D["4. Route to specialist / forecast / experiment"]
    D --> E["5. Build decision dashboard"]
    E --> F["6. Propose approval-gated action"]
    F --> G["7. Execute, read back, and learn"]
```

1. **Enumerate Live Evidence (`campaign-analysis-grounding`)**
   - Enumerate every connected account and exhaust pagination across 7-day, 30-day, and extended (`60`, `90`, `180`, up to `730`-day) windows via TimescaleDB (`query_ad_metrics`, `get_pipeline_performance`, `get_top_creatives`, `get_top_landing_pages`, `get_signup_attribution` with `conversion_window_days`).
2. **Validate Conversion Signals & Lag (`designing-conversion-signals`)**
   - Verify event quality, CRM join integrity, spam/call quality, and bidding feedback. Inspect lag cohorts (`within7Days`, `days8To30`, `days31To60`, `days61Plus`) via `get_pipeline_performance` to quantify conversions missed by 7-day platform windows.
   - **Checkpoint:** If primary conversion tracking is broken or mixed-value, prioritize signal repair before reallocating budget.
3. **Locate First Material Funnel Break (`diagnosing-marketing-funnels`)**
   - Trace Forecast vs Actual across spend → clicks → landing page (`get_top_landing_pages`) → signups (`get_signup_attribution`) → MQL/SQL/Closed-Won pipeline (`get_pipeline_performance`).
4. **Model Scale & Causal Proof**
   - Load `forecasting-paid-growth` for budgets, marginal ceilings, or missed targets; load `running-growth-experiments` when causal holdout/A-B proof is needed; load `auditing-performance-max` for PMax channel opacity or lead quality.
5. **Dispatch Constraint Specialist**
   - `competitor-analysis`: auction presence, offers, and landing-page patterns as test hypotheses (never assets to copy).
   - `google-wasted-spend-finder`: full search-term mining with cross-campaign conflict and overblocking checks.
   - `campaign-structure-auditor` & `campaign-preflight`: goals, networks, geo, URL, and hierarchy hygiene.
   - `ad-policy-compliance`: healthcare, addiction treatment, or sensitive-category claims/privacy verification.
   - `creative-testing`: Creative Hit Rate (`hitRatePct`), Cost Per Hit (`costPerHit`), and paired Creative × Landing Page (`destinationUrl`) cells via `get_top_creatives` and `get_top_landing_pages`.
6. **Build Decision Views (`building-campaign-dashboards`)**
   - Produce source-bound Dashboard, Journey, Experiments, and Runbook views where every chart states denominator, window, lag caveat, and next action.
7. **Propose, Approve, Execute, Read Back & Verify with Synter Ångström**
   - Propose the smallest high-leverage change (one material variable at a time unless resolving an outage). Execute only after explicit operator approval, verify live provider readback, and run Synter Ångström verification (`angstrom_verify_output` with same-run `tool_results`) as the final step. If verification is blocked, report that condition explicitly instead of claiming verified completion.

## Operating Principles & Safety Gates

- **Approval Gate (`approval: required`):** Never mutate budgets, bids, goals, or campaign statuses without explicit human sign-off on the `change_proposal`.
- **Outcome Depth:** Optimize for the deepest trustworthy conversion event with usable volume; pair Creative + Landing Page as a single test cell.
- **Error Recovery & Non-Fabrication:** When a downstream warehouse or CRM source fails or lacks history, surface `unavailable` / `stale` explicitly and preserve native provider reads - never fabricate zeros or copy case-study numbers as account truth.

## Output Format & Example

Deliver an **Account Audit + Operating Plan** ending with Synter Ångström verification proof: (1) Measurement & Lag Verdict, (2) First Funnel Break Table, (3) Prioritized `change_proposal` Queue (owner, checkpoint, approval state), and (4) Concrete Verification Proof (live status, entity IDs, and provider readback values, or explicit blocked-verification notice).

```markdown
### Operating Paid Growth Audit - 30d & 90d Cohort Read
1. **Signal Verdict:** `ACTION_REQUIRED` - 38% of Closed-Won revenue lands in `days31To60`; Search tCPA (`campaign_id: 123456789`, `status: ENABLED`) currently optimizes on raw `SIGNUP`.
2. **First Funnel Break:** Click-to-signup holds at 6.4%, but Signup-to-SQL dropped from 18% to 7% on `/lp/generic-trial` (`get_top_landing_pages`).
3. **Proposed Action #1 (Awaiting Approval):** Demote `SIGNUP` to secondary, promote `demo_booked` + offline Stripe `PURCHASE` as primary goals; hold budgets flat for 14-day learning check.
4. **Ångström Verification:** `angstrom_verify_output` passed against live `query_ad_metrics`, `get_pipeline_performance`, and `get_top_landing_pages` readbacks (Account `123456789`; live mutation readback pending approval).
```

## Corpus Provenance

See `reference/source-map.json` for the mapping of all 76 audited public operational sources (62 blog pages, 6 newsletter posts, 8 case studies) to Synter specialist skills and testable methods.
