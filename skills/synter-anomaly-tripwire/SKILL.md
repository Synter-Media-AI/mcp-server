---
name: synter-anomaly-tripwire
description: Daily spend and metric anomaly detection across all connected ad accounts. Flags spikes, dead deliveries, and metric outliers against a 14-day baseline, with alert-only behavior. Never mutates anything; alerts carry the verified evidence.
---

# Synter Skill: Anomaly Tripwire

One job: notice the weird day before it becomes the weird month. Alert-only.
It never fixes, pauses, or spends anything.

## Rules

1. Compare against the account's OWN 14-day baseline, not a generic threshold.
2. Every alert carries: the metric, both windows, the verified delta, and the
   first diagnostic question to ask. An alert without evidence is noise.
3. Verify every delta with `verify_angstrom_claim` before alerting.
4. Silence is a feature. If nothing is anomalous, the run reports one line.

## Steps

1. **Baseline.** For every account: `get_daily_spend` for the trailing 14 days.
   Record the account's normal daily range and the day-of-week pattern.

2. **Today vs baseline.** Pull today's (or yesterday's completed) spend and
   `get_performance` headline metrics.

3. **Flag on these signatures.**
   - **Spend spike:** daily spend > 2x the 14-day same-weekday average, with no
     scheduled explanation.
   - **Spend collapse:** daily spend < 25% of the same-weekday average on an
     ENABLED account (dead delivery, disapproval, or payment issue).
   - **CPM step-change:** > 30% day-over-day on meaningful volume.
   - **Conversion cliff:** conversions drop to near zero while clicks hold,
     which usually means tracking, not performance. Run
     `diagnose_conversion_tracking` immediately.
   - **CTR outlier:** sudden CTR doubling often signals misconfigured targeting
     or an accidental broad audience, not a win.

4. **Verify, then alert.** Verified alerts only. Each alert states the
   confidence (high for spend, medium for rate metrics on thin volume) and the
   diagnostic next step.

5. **Quiet default.** No anomalies: report "All accounts nominal, <date range>."
   One line. Nothing else.

## Escalation behavior

- Spend spike + zero conversions + fresh tracking error = flag as urgent in the
  alert title. Money is leaving with nothing behind it.
- Anything involving a payment or billing error is reported, never "fixed."
