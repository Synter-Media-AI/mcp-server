---
name: designing-conversion-signals
description: "Design conversion signal ladders from click IDs through CRM qualification, pipeline, and cash revenue to train ad-platform Smart Bidding. Use when the user asks to fix weak lead quality, select primary vs secondary bidding events, weight funnel stage values, or curb spam leads; do not use for basic pixel installation (use conversion-tracking) or post-hoc campaign ranking (use funnel-truth-validation)."
---

# Designing Conversion Signals

Ad-platform bidding algorithms optimize strictly toward the conversion label they receive. Feeding shallow, duplicated, flat-valued, delayed, or spam-polluted events trains Smart Bidding to buy low-quality clicks - even on exact-match keywords.

## Prerequisites & Inputs

1. **Connected telemetry**: Ad-platform conversion actions/goals, first-party analytics, and CRM/billing stage outcomes (`lead -> MQL -> SQL/opportunity -> customer -> cash revenue` + disqualifications/refunds).
2. **Unit economics & lag**: Target CAC/ROAS, stage-to-stage conversion rates, and median days from click to qualification/close. If CRM revenue or qualification data is missing, state the gap explicitly rather than assigning arbitrary static values.

---

## Execution Workflow

### Step 1: Audit Current Conversion Actions & Hygiene Gates
1. Enumerate all enabled conversion actions, categories, counting modes, value settings, and primary/secondary goal flags.
2. Flag structural poison: duplicate conversion twins, pageview-fired primary goals, flat placeholder values masquerading as revenue, primary engagement micro-events, dropped click IDs (`gclid`, `fbclid`, `li_fat_id`, `msclkid`, `rdt_cid`), low match rates, and timezone/currency mismatches.
3. Reconcile platform conversion counts against analytics, CRM, and billing by **both event date and cohort date**, surfacing attribution-window and offline-upload lag deltas.

### Step 2: Design the 7-Rung Signal Ladder
1. Capture click IDs and UTMs before any redirect or consent transition.
2. Persist anonymous/session identity cleanly through form submission or checkout.
3. Deduplicate browser and server CAPI events via deterministic shared `event_id`.
4. Join lead, contact, and company/account records in the CRM.
5. Track downstream lifecycle milestones: qualified lead, opportunity, new vs returning customer, and collected cash revenue (for calls: routing, duration, disposition, and new-customer status - never bare call-starts).
6. Select the **deepest reliable positive event that clears timely volume floors** as the primary bidding signal; keep shallower stages as secondary observation or stage-weighted value steps.
7. Configure retractions/restatements for spam, duplicate, disqualified, canceled, or refunded records where supported by the platform API.

### Step 3: Apply Lead-Quality Economic Rules & Build Dashboard
- Evaluate campaigns on `lead -> qualified -> customer` rates (a higher CPL with strong close rate beats cheap spam CPL; broad match scales only when the conversion signal is clean; separate new vs returning customers).
- Construct a **Signal Quality Dashboard** (`building-campaign-dashboards`) displaying:
  1. Platform event volume beside CRM/billing truth,
  2. Event-depth funnel and upload-lag distribution,
  3. Campaign/query/creative/page lead-quality table,
  4. Positive, negative/disqualified, duplicate, and unmatched click-ID counts,
  5. Recommended primary bidding event + approval-gated `change_proposal`.

---

## Safety Gates & Error Recovery

- **All mutations are approval-gated**: Never switch primary conversion goals, alter stage values, or modify bid strategies without explicit user approval AND end-to-end verification that the new signal is firing and matching cleanly.
- **Sparse deep-event fallback**: Never promote a rare closed-won purchase (`< 15-30` events/month) as the sole unassisted bidding signal if conversion lag starves the model; use a validated mid-funnel event (e.g. `SQL` or `Qualified Demo`) or empirically derived stage-value ladder (`MQL = close_rate * LTV`) with downstream guardrails.
- **Unreconciled sources**: If click-ID passback is missing (`0%` CRM match), emit a tracking-remediation `change_proposal` first before touching bidding goals.

## Outputs & Example

Deliverable: **Signal Audit & Ladder Proposal** (`current_primary_events`, `signal_defects`, `cohort_close_rates`, `proposed_primary_and_values`, `staged_change_proposal`).

**Example - B2B SaaS Flooded with Spam Form Leads:**
- **Audit**: Google Search optimizes to `Submit Lead Form` (`180/mo` at `$42` CPL), but CRM shows `68%` disqualified personal-email spam and `12%` MQL-to-SQL rate; `Qualified Demo Booked` records `38/mo` via `gclid` offline upload within 3 days of click.
- **Proposal**: Demote raw `Submit Lead Form` to secondary observation, promote `Qualified Demo Booked` (`UPLOAD_CLICKS`, 38/mo timely volume) to primary after verifying 14d upload health, and stage for user approval.
