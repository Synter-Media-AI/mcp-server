---
name: synter-creative-fatigue
description: Detects ad creative fatigue early using CTR velocity, frequency creep, and CPM inflation against each creative's own baseline. Triggers modular refresh proposals with the evidence attached. Read-only; refresh briefs are drafts.
---

# Synter Skill: Creative Fatigue Detector

Fatigue shows up in the data before it shows up in the results. This skill
catches the signature: CTR decaying while frequency climbs and CPM inflates.

## Rules

1. Every creative is compared to its OWN history, not to account averages.
2. Every metric carries its window. Velocity claims need two windows minimum.
3. All numbers verified via `verify_angstrom_claim` before they support a call.
4. Output is a refresh proposal. Nothing is edited, paused, or uploaded.

## Steps

1. **Inventory.** `list_ad_accounts`, `list_campaigns`, then pull creative-level
   performance via `get_performance` / `get_campaign_stats` for each active
   campaign, in three windows: 7d, 30d, and the creative's full lifetime.

2. **Compute the three fatigue signals per creative.**
   - **CTR velocity:** CTR, last 7d vs previous 7d, and vs lifetime. A decline
     of >20% week-over-week on meaningful impressions is a signal.
   - **Frequency creep:** average frequency trend. Rising frequency with flat or
     falling CTR is the classic saturation pair.
   - **CPM inflation:** CPM, last 7d vs baseline. The auction charges more for
     creatives audiences have stopped responding to.

3. **Classify each creative.**
   - **Fresh:** signals stable or improving. Leave alone.
   - **Tiring:** one signal tripped. Prepare a variant brief, watch closely.
   - **Fatigued:** two or three signals tripped, on sufficient sample. Propose
     rotation now.
   - **Undecided:** sample too thin. Say so and set the revisit condition
     (e.g. "recheck at 10,000 impressions").

4. **Propose refreshes as modular briefs.** For each fatigued creative: keep the
   targeting and structure, swap the variable that decayed (hook, first frame,
   opening line). One variable per refresh so the result is readable.

5. **Verify and hand over.** Verified table: creative, signals tripped, windows,
   recommendation. Refresh briefs stay drafts until a human approves.

## Honesty rules

- Frequency and CTR interact with auction seasonality. Note calendar effects
  (weekends, holidays, sale periods) before declaring fatigue.
- A creative with 400 impressions and a falling CTR is noise, not a trend.
  Samples below the stated floor are classified "undecided," always.
