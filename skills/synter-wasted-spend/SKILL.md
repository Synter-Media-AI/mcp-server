---
name: synter-wasted-spend
description: Finds Google Ads (and cross-platform) spend going to keywords, campaigns, or placements with nothing to show for it. Isolates zero-conversion spend, proposes negative keywords and structure fixes as approval-ready drafts. Never enables or pauses anything by itself.
---

# Synter Skill: Wasted Spend Finder

Find the money going out with nothing coming back, and propose the smallest
change that stops it.

## Rules

1. Read-only analysis. Every fix is a DRAFT proposal. Mutations require an
   explicit human approval in this conversation, and a readback after.
2. No recommendation without a verified number behind it. Run
   `verify_angstrom_claim` on spend, clicks, and conversion figures before they
   support a recommendation.
3. Distinguish "no conversions yet" from "no conversions ever." A campaign with
   3 days of history is not wasted; one with 60 days and zero is.
4. State the window on every figure.

## Steps

1. **Scope.** `list_ad_accounts`, then `list_campaigns` per account. Paginate
   fully. Exclude paused/removed entities from spend analysis but list them so
   nothing is hidden.

2. **Rank by bleed.** `get_performance` per campaign, 30-day window. Compute:
   - spend with zero conversions
   - cost per conversion vs the account's stated target (ask if unknown; never
     invent a target)
   - share of total account spend each dead zone represents

3. **Attribute the waste.** `get_campaign_stats` per flagged campaign. Split the
   bleed into its causes before proposing fixes:
   - broad match collecting unrelated queries
   - a placement or network segment converting at 10x the account average
   - a landing page that receives spend and records nothing (pair with
     `diagnose_conversion_tracking` to rule out a broken pixel before blaming
     the campaign)
   - audiences or geo segments with meaningful spend and no output

4. **Propose, ranked by money recovered.** For each cause, one draft fix:
   - negative keyword lists (grouped by theme, with the evidence query and its
     spend next to each)
   - campaign or ad group restructure (what moves where, and why)
   - tracking repair (when the problem is the pixel, say so instead of touching
     the campaign)

5. **Verify and present.** `verify_angstrom_claim` on every figure in the final
   recommendation. Present as a table: waste source, verified spend, date range,
   proposed fix, approval status. Nothing leaves the draft column without an
   explicit yes.

## Anti-patterns

- Do not recommend pausing a campaign inside its learning window without
  flagging that the decision resets learning.
- Do not treat a low-volume, high-converting campaign as waste because its CPA
  looks high on a thin sample. Say when the sample is too small to decide.
- Do not propose more than five fixes at once. Humans approve short lists.
