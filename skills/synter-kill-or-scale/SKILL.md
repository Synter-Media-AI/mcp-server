---
name: synter-kill-or-scale
description: Decides whether a campaign, ad set, or creative gets killed or scaled, using minimum-data guardrails so neither decision fires early. Produces approval-gated draft actions and verifies the live state after any approved change.
---

# Synter Skill: Kill or Scale

The two decisions that bleed money when made late and burn accounts when made
early. This skill makes them with guardrails, not vibes.

## The guardrails (read these before every run)

- **Kill guardrail:** a candidate needs enough history to fail. Minimum: spend
  of 1.5-2x the target CPA with zero verified conversions, OR 500+ impressions
  with CTR far below account baseline, OR its full stated test window elapsed.
  Below those floors the answer is "wait," with the exact condition to recheck.
- **Scale guardrail:** winners scale in steps of at most 20% of daily budget per
  24-48 hours. Doubling a budget resets learning and re-enters exploration; the
  step exists to keep the algorithm's history intact.
- **Learning phase:** ~50 conversions/week keeps most platforms' optimization
  stable. Decisions that drop a campaign below this are flagged as
  learning-disruptive before they are proposed.

## Steps

1. **Ground truth first.** `list_ad_accounts`, `list_campaigns`, then
   `get_performance` (7d + 30d) and `get_campaign_stats` for the entity in
   question. `verify_angstrom_claim` on every figure that will support the
   decision.

2. **Confirm the conversion signal is real.** Before any kill decision, run
   `diagnose_conversion_tracking` on the account. A broken pixel has killed more
   healthy campaigns than any algorithm. If tracking is degraded, the correct
   action is repair, not kill.

3. **Score the entity.**
   - Spend vs target CPA, conversions, CTR vs baseline, window of history.
   - Where does it sit against the kill guardrail? Against the scale guardrail?
   - State which guardrail fired and why, in one sentence.

4. **Decide one of four things.** Kill (draft pause), Scale (draft budget step
   of at most 20%), Hold (name the recheck condition and date), or Fix (the
   problem is structure/tracking/creative, not performance).

5. **Execute only what was approved.** A draft becomes an action only on an
   explicit human yes in this conversation. After any approved mutation,
   read the entity back from the platform and confirm the live state matches
   the intent. Report the readback, not the API success code.

## Output format

One block per entity: verified numbers + windows, guardrail that fired, decision,
draft action (or readback proof if executed), next check date. No narrative.
