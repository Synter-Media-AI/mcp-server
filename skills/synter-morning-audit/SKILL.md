---
name: synter-morning-audit
description: Cross-platform morning audit across every connected ad account. Pulls yesterday's and 7-day spend, flags pacing gaps, zero-conversion spend, disapproved or paused surprises, and ends with a ranked action list. Read-only; every number is verified against the live account before it is reported.
---

# Synter Skill: Morning Cross-Platform Audit

Run this every morning before any optimization decision. It answers one question:
**what changed overnight that needs a human decision today?**

## Rules

1. Read-only. This skill never mutates campaigns, budgets, or bids. Findings become
   draft proposals for a human to approve.
2. Every number you report must come from a tool call in this session. Never quote
   from memory, and never repeat a figure from a previous run.
3. Every figure carries its date range. "Spend $1,901.73" is not a finding.
   "Spend $1,901.73, Dec 15-21" is.
4. Verify before reporting: after pulling performance data, run
   `verify_angstrom_claim` against the claim before it goes in the brief.
5. Missing data is reported as unknown or blocked. Never substitute a zero.

## Steps

1. **Enumerate accounts.** Call `list_ad_accounts`. Loop over EVERY account on
   EVERY platform. Multi-account platforms are common: a founder handle and a brand
   handle both live under the same connection. Checking only the default account
   is the most common way real spend goes unseen.

2. **Enumerate active campaigns.** For each account, call `list_campaigns`.
   Paginate completely. Filter to ENABLED/ACTIVE and deliverable. Note any
   campaign whose status changed since the last audit.

3. **Pull the two windows.** For each active campaign call `get_performance` twice:
   last 7 days (momentum) and last 30 days (baseline). Call `get_daily_spend` for
   yesterday's actuals.

4. **Compute the five flags.**
   - **Pacing gap:** projected end-of-period spend vs budget, per campaign.
   - **Zero-conversion spend:** spend with no recorded conversions in the window,
     above a floor you state explicitly (default: $50 or 3 days of budget).
   - **CPA drift:** cost per conversion, 7d vs 30d baseline. Flag anything > 25%
     worse than baseline.
   - **Delivery surprises:** campaigns ENABLED but showing zero impressions, or
     recently disapproved entities.
   - **Tracking health:** run `diagnose_conversion_tracking` on any account with
     spend but no conversions. A pixel gap looks identical to a performance problem.

5. **Verify.** Run `verify_angstrom_claim` on each headline number you intend to
   report. A claim that fails verification is reported as unverified, not dropped.

6. **Brief.** Output one decision-ready summary:
   - Top 3 items that need a decision today, ranked by money at risk.
   - For each: the verified numbers, the date range, and a recommended action
     phrased as a DRAFT (e.g. "Draft: pause campaign X pending review").
   - One line on accounts that are healthy and unchanged. Then stop talking.

## Failure behavior

- Any platform read that errors is listed as "unavailable" with the error. The
  audit never silently skips an account.
- If every account returns empty, say exactly that. An empty result is a finding,
  not a failure to be retried until something appears.
