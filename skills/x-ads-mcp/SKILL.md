---
name: x-ads-mcp
description: "Create, target, validate, and optimize X Ads v12 campaigns, line items, website cards, promoted posts, and twclid CAPI tags. Use when launching or pausing X/Twitter ad campaigns, boosting organic posts, configuring broad keyword or handle targeting, verifying funding, or pulling X analytics; do not use for unpromoted organic X threads (use x-organic-content)."
---

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

# X (Twitter) Ads MCP

Manage X Ads API v12 (`https://ads-api.x.com/12/`) campaigns, line items, Website Cards, promoted posts, Tailored Audiences, and `twclid` CAPI via Synter's `platform="X"` scripts.

## Critical Operating Invariants

1. **Delivery Readback**: Do not rely on `pull_x_ads_performance` alone (UTC truncation). Query `x_ads_get_analytics --entity LINE_ITEM --granularity DAY --metric-groups ENGAGEMENT,BILLING`.
2. **Cascade Status (`--cascade`)**: Line items default to `PAUSED`. Pass `--cascade` on `x_ads_update_campaign` and re-list line items to confirm serving.
3. **Organic Discovery & Auth**: Fetch posts via `x_ads_get_organic_posts` (`sort="engagements"`, read `candidate_tweet_ids`; never ask for URLs). Keep OAuth 1.0a `X_ADS_*` separate from organic v2 auth; resolve IDs at runtime.

## Build & Validation Workflow

1. **Verify Funding** (`x_ads_list_funding`): Confirm `able_to_fund: true`, empty `reasons_not_able_to_fund`, and `created_at != updated_at` on `CREDIT_CARD`.
2. **Paused Shell** (`x_ads_create_campaign`): `--budget-optimization LINE_ITEM --status PAUSED` on verified `funding_instrument_id` (omit campaign `--daily-budget`).
3. **Line Item Micros** (`x_ads_create_line_item`): `$1 = 1,000,000` micros; always `--objective WEBSITE_CLICKS` (pair `--goal WEBSITE_CONVERSIONS --primary-web-event-tag <id>` for conversions; `WEBSITE_CONVERSIONS` as objective HTTP `500`s); omit `--bid-amount` on `AUTO`; 1 `@competitor` handle max.
4. **Targeting** (`x_ads_manage_targeting`): 1 criterion per call (`>= 1` hex `LOCATION`, `>= 1 LANGUAGE`, `10-20 BROAD_KEYWORD` terms or audience); verify via `--action list`.
5. **Card & Copy** (`x_ads_create_website_card`, `x_ads_create_tweet`): Clean `800x418`/`800x800` visual (no text/CTA overlays), `https://synterai.com` (or customer) URL + UTMs, copy `<= 280` chars (0 URLs, 0 hashtags, `<= 1` emoji, no `✅`, 0 competitor brand names). Apply `synthetic-media-disclosure` for AI media.
6. **Promote & Gate** (`x_ads_create_promoted_tweet`, `x_ads_validate_campaign_structure`): Attach tweet to **every** active line item, verify `ACCEPTED`, and obtain human approval before `--cascade` enable.

## Output & References

Run `angstrom_verify_output` first; separate verified readback (`Account`, `Funding`, `Campaign`, `Line Item` micros, criteria, `Card`/`Tweet` status) from staged `PAUSED` items. Details: references/api-quirks-and-delivery.md and references/scripts-and-creative-specs.md.

## Approval card: send `summary` first on every write

The client shows the user a permission card built from the raw arguments. A
top-level string is one labeled row; each `args` element is one bullet. So on
every `execute` / `run_tool` / `run_action` write:

1. Send `summary` FIRST: one plain sentence with the action, platform,
   account, entity name, budget and bid with units, schedule, geo, audience,
   and whether it is draft, paused or live.
2. Write each flag and its value as ONE element, `--daily-budget=15`, so the
   card shows one line per setting. `--flag value` pairs still work.
3. The server derives the same sentence from the args (budget units from the
   script: cents, micros or dollars). If your summary states a different
   amount, account or ID, status or date, the call is refused with
   `SUMMARY_MISMATCH` and `canonical_summary`; nothing runs. Fix the args, or
   re-send with the canonical sentence. Successful writes return
   `approval_summary`.

```
execute(
  summary="Create X ad group 'Site Clicks US' in campaign 1a2b3c for ad account YOUR_X_ACCOUNT_ID, $50/day (50000000 micros), $2.50 max bid, paused.",
  action="x_ads_create_line_item",
  args=["--account-id=YOUR_X_ACCOUNT_ID", "--campaign-id=1a2b3c", "--name=Site Clicks US", "--product-type=PROMOTED_TWEETS", "--objective=WEBSITE_CLICKS", "--placements=ALL_ON_TWITTER", "--daily-budget=50000000", "--bid-type=MAX", "--bid-amount=2500000", "--status=PAUSED"],
)
```
