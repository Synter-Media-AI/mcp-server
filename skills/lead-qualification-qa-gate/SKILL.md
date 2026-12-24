---
name: lead-qualification-qa-gate
description: "Audit raw CRM lead records across UTM attribution, corporate identity, hard form-submit events, and budget qualification before scaling ad spend. Use when the user asks to verify lead quality before increasing budgets, check if platform conversions are real ICP pipeline, or filter spam and test leads; do not use as a substitute for pixel installation or ad copywriting."
---

# Lead Qualification QA Gate (Anti-False-Positive Protocol)

Run a mandatory **4-Point Forensic Lead Audit** against raw CRM contact records before unpausing, reallocating, or scaling paid media budgets - preventing spend expansion on spam, internal test fills, misattributed organic signups, or soft page-view proxies.

## Inputs & Prerequisites

1. **Connected ad account + CRM source of truth:** Active campaign metrics alongside raw contact access in HubSpot, Attio, or Salesforce (or landing-page submission logs).
2. **Audit window & target campaign UTMs:** Campaign flight dates and expected `utm_source` / `utm_medium` / `utm_campaign` values.
3. **ICP qualification bar:** Corporate domain requirement, minimum budget tier, company size, or downstream booking event.

If CRM read access is unavailable, **halt budget scaling** and state that raw lead verification cannot be completed from ad-platform counters alone.

## Execution Workflow

```mermaid
flowchart TD
    Start["Ad Platform Reports Conversions"] --> C1{"1. Matching CRM UTMs?"}
    C1 -->|No / Null| F1["ATTRIBUTION LEAK - Do Not Scale"]
    C1 -->|Yes| C2{"2. Real Corporate / ICP Identity?"}
    C2 -->|Test / Spam / >50% Generic Webmail| F2["FALSE POSITIVE - Block Scale & Gate Form"]
    C2 -->|Pass| C3{"3. Hard Form Submit Event?"}
    C3 -->|Soft Page-View / Click Proxy| F3["PROXY INFLATION - Rebind Primary Conversion"]
    C3 -->|Pass| C4{"4. Qualified Budget / Sales Step?"}
    C4 -->|Unqualified| F4["LOW INTENT - Tighten Targeting & Form Fields"]
    C4 -->|Pass| Pass["VERIFIED SIGNAL - Eligible for +20-30% Scale"]
```

1. **Query Last 10-20 Raw CRM Contacts in the Campaign Window:**
   - Inspect `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `first_referrer`, `first_conversion_url`, and HubSpot equivalents (`hs_analytics_source`, `hs_analytics_source_data_1`, `hs_analytics_source_data_2`).
   - If `utm_campaign` is `null` or direct/organic, classify the lead as non-paid - never credit or scale the ad on unattributed leads.
2. **Filter Internal Tests, Spam & Generic Webmail:**
   - Exclude `@syntermedia.ai`, `@synterai.com`, `@clientdomain.com`, `test*` aliases, and repeat internal IP/founder tests.
   - Separate corporate B2B domains (`name@company.com`) from consumer webmail (`@gmail.com`, `@yahoo.com`, `@hotmail.com`, `@icloud.com`). Flag targeting/form friction if B2B webmail exceeds `50%` with no company URL.
3. **Verify Hard Submit Truth vs. Soft Proxy Events:**
   - Confirm primary bidding optimizes on completed payload webhooks (`generate_lead`, `Lead`, `CompleteRegistration`, `BookMeeting`), **not** `/thank-you` page loads, button clicks, or dwell-time triggers. Demote page-view proxies before any budget edit.
4. **Check Revenue & Capacity Qualification:**
   - Inspect captured budget dropdowns (`<$2k`, `$2k-$10k`, `$10k-$50k`, `$50k+`), company headcount/domain, valid phone, or booked calendar meeting.

## Verdict Matrix, Safety Gates & Error Recovery

| Audit Finding | Verdict | Required Action (Approval-Gated on Writes) |
|---|---|---|
| UTM-matched + corporate ICP + hard submit | `VERIFIED SIGNAL` | Eligible to propose `+20%` to `+30%` budget step every `48-72h` via `kill-scale-rules` (requires `scale-actions` approval) |
| Real B2B leads, `utm_campaign` null/direct | `ATTRIBUTION LEAK` | Hold spend; standardize ad `final_url` UTMs on hosted landing page |
| High platform count, CRM holds tests/spam | `FALSE POSITIVE` | Block scaling; add work-email validation + qualifying budget dropdown |
| High clicks, `0` hard CRM submissions | `CONVERSION LEAK` | Pause broad/competitor waste, cap CPCs, and inspect form webhook delivery |

- **Never fabricate CRM verification:** If custom UTM properties are unpopulated in CRM, check landing-page submission logs and report the exact schema gap rather than assuming platform conversions are valid.

## Output Deliverable & Example

Return a forensic audit summary naming: sample size inspected, raw platform conversions vs. verified ICP leads, disqualification breakdown, verdict enum, and approval-gated next steps.

### Example QA Audit Summary

- **Window:** Last 7 days · **Platform Reported:** `18 Leads` · **CRM Verified ICP:** `3 Qualified` (`4` internal tests, `6` null-UTM organic, `5` `$0`-budget personal Gmail) → **Verdict:** `FALSE POSITIVE` (Block budget increase; enforce work-email + budget qualifier on form).
