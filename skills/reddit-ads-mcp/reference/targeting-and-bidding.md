# Reddit Ads Targeting, Bidding & Consolidation Playbook

Operational targeting, bidding, auction quality, and account-consolidation rules for Reddit Ads API v3.

## Bidding, Budget Location & Delivery Mechanics

- **Budgets live on the AD GROUP, never the campaign**:
  - `list_campaigns` returns `daily_budget_micro: null` on Reddit campaigns - that is expected, not a missing budget.
  - Ad-group `goal_value` holds the budget in micro-units (`$1.00 = 1,000,000` micro-units; `$50.00/day = 50000000`). Pair with `goal_type` (`DAILY_SPEND` vs `LIFETIME_SPEND`).
- **`bid_value` is INERT under `bid_strategy: MAXIMIZE_VOLUME`**:
  - Under `MAXIMIZE_VOLUME`, `reddit_ads_create_ad_group` defaults `bid_value` to `500000` (`$0.50`), and subsequent bid edits read back without changing delivery when uncapped. Tell-tale sign: actual average CPC exceeds `bid_value`.
  - Always inspect `bid_strategy` before proposing a bid change. Never raise budgets on an ad group that is already underspending its current `goal_value` - diagnose narrow communities, `expand_targeting: false`, or `locations: ["FEED"]`-only placement constraints instead.
- **Right-Sizing Manual / Cap Bids ("Bid to Win, Not to Save")**:
  - `$0.50` manual defaults lose engineering/security subreddit auctions (`0` impressions). Use a **`$2.00+` (`2000000` micro-units) initial floor** to clear auctions on `CONVERSIONS` / `SIGN_UP` builds, then right-size the cap to **`3-4x` observed clearing CPC** (not `10x` headroom) once actual CPC reports arrive.
  - Fund ad-group `goal_value` for at least `100` clicks/day at the bid cap.
  - Diagnose non-serving ad groups strictly in order: **click path -> bid -> budget -> targeting -> objective -> tracking**.
- **`reddit_ads_update_ad_group` mutates live**: It has no `--dry-run`; pass `expected_names` when pinning identity through `execute`.

---

## Nine Mandatory Targeting Rules

1. **Rule 1 - Never Run Wide-Open "Everyone in North America"**:
   - Geo-only (`US` + `CA` = 145M-181M users) with empty `communities`, `interests`, `keywords`, and `custom_audience_ids` burns spend on low-intent meme traffic. Every ad group MUST populate at least one qualification signal:
     1. `--subreddits ExperiencedDevs,cto,softwareengineering,devops`
     2. `--keywords "DORA metrics,pull requests,AI technical debt,Copilot ROI"`
     3. `--interests` (verified via `reddit_ads_list_interests` - never pass unverified free-text slugs)
     4. `--audience-ids <REDDIT_CUSTOM_AUDIENCE_ID>` (`1,000+` matched users)
   - *High-intent B2B combo*: Layer **communities + keywords** in the same ad group so Reddit serves only when both match.

2. **Rule 2 - Bare, Lowercase Subreddit Names Only**:
   - Send `experienceddevs` or `cursor` - never `r/ExperiencedDevs` (`400: You cannot set invalid communities`). `reddit_ads_create_ad_group.py` and `reddit_ads_update_ad_group.py` normalize `(name[2:] if name.startswith("r/") else name).lower()`, while mis-formatted direct payloads show `audience size: 0`.

3. **Rule 3 - Every Ad Group Requires Both Active Ads AND Targeting**:
   - Pre-launch per-ad-group checklist:
     - [ ] Non-empty `communities`, `interests`, `keywords`, or `custom_audience_ids`
     - [ ] At least one non-archived `ACTIVE` ad
     - [ ] `rdt_cid={{CLICK_ID}}` in every IMAGE/VIDEO `click_url` (or literal `https://...` in `TEXT` post body)
     - [ ] Approved `goal_value` / target CPA in micro-units and `bid_value >= 2000000` (`$2.00`) for B2B conversions
     - [ ] `conversion_pixel_id` attached and `optimization_goal` set (`SIGN_UP` / `LEAD`, not default clicks)

4. **Rule 4 - Customer-Match Seeds Require 1,000+ Matched Users**:
   - Lists with 100-500 rows stall delivery. Below 1,000 matched users, pivot to 90-day Pixel retargeting (UI-created), Lookalike from your largest `1k+` customer seed (`10k+` for pixel seeds), or subreddit targeting.

5. **Rule 5 - Split US and CA into Separate Ad Groups**:
   - US CPMs run 3-5x CA CPMs; blended `US,CA` with manual/cost-cap bidding dumps budget into Canada unless split by geo or run on conversion-backed `MAXIMIZE_VOLUME`.

6. **Rule 6 - Match CTA Enum to Funnel Commitment**:
   - `TRAFFIC`: `LEARN_MORE`, `READ_MORE` (avoid `BUY_NOW`).
   - `CONVERSIONS` (Lead/Demo): `CONTACT_US`, `GET_QUOTE`, `SIGN_UP`, `BOOK_NOW` (avoid `LEARN_MORE`, which trains on low-intent browsers).

7. **Rule 7 - Never Pair `MANUAL_BIDDING` + `COST_CAP` with Broad Targeting**:
   - Add qualification constraints (Rule 1) first, then default B2B lead gen to `MAXIMIZE_VOLUME` + daily budget unless live conversion volume justifies cost caps.

8. **Rule 8 - Subreddit Existence != Ad-Eligibility**:
   - Reddit Ads restricts targeting to an ad-eligible catalog:
     - **Confirmed NOT ad-eligible**: `EngineeringManagement` (substitute `programming` or `sre`).
     - **Confirmed ad-eligible engineering subs**: `ExperiencedDevs`, `cto`, `softwareengineering`, `devops`, `aws`, `programming`, `sre`, `cursor`, `ChatGPTCoding`, `LocalLLaMA`, `MachineLearning`, `AIEngineer`.
   - `reddit_ads_create_ad_group` and `reddit_ads_create_campaign_hierarchy` pre-validate `--subreddits`: partial drops populate `communities_requested`, `communities_used`, `communities_unavailable`, and `warnings`; 100% drops hard-fail with `REDDIT_NO_VALID_COMMUNITIES` unless `--allow-community-fallback` / `allow_community_fallback` is explicitly passed.

9. **Rule 9 - `optimization_goal` and `bid_strategy` Are Immutable After Create**:
   - Calling `reddit_ads_update_ad_group --optimization-goal ...` fails fast with `REDDIT_OPTIMIZATION_GOAL_IMMUTABLE` (Reddit v3 rejects the PATCH). To switch from clicks to conversions, create a paused replacement ad group via `reddit_ads_create_ad_group`, recreate/attach ads, verify, and propose pausing the old ad group. Never bypass safe scripts via raw `call_http_api` PATCHes.

---

## Auction Quality Score & Competitor Isolation (MANDATORY)

- **Effective Bid Formula**: $\text{Effective Bid} = \text{Bid} \times \text{eCTR} \times \text{Post Quality / Engagement Factor}$. High downvote/report ratios double clearing CPCs or throttle impressions.
- **Strict Competitor Isolation**: NEVER group multiple competitor subreddits or competitor keyword clusters in one ad group. Build dedicated `AdGroup_r_[CompetitorSubreddit]` / `AdGroup_Keywords_[CompetitorName]` groups with transparent, subreddit-native copy, negative subreddits for hostile communities, and active comment moderation (or disabled comments).
- **Developer Format Benchmark Prior**: On technical audiences, free-form `TEXT` (`CLICKS` objective) has outperformed `IMAGE` (`3.27%` CTR at `$0.25` CPC vs `1.21%` CTR at `$3.13` CPC). Note Reddit blocks `TEXT` ads inside `CONVERSIONS` campaigns - pair `TEXT` ads with `CLICKS`/`TRAFFIC`.

---

## Pre-Launch B2B Template & Consolidation Framework

### Standard Consolidation Architecture
1. Pause fragmented micro-campaigns and competing shells.
2. Run 1 consolidated campaign (`US` isolated from `CA`) with 2-3 focused ad groups:
   - **Ad Group 1 - High-Intent Communities & Conversations (`$100-$150/day`)**: Ad-eligible subreddits (`ExperiencedDevs,cto,softwareengineering,devops,aws,programming,sre` or `ChatGPTCoding,cursor,LocalLLaMA,MachineLearning,AIEngineer`), `expand_targeting: true`, Conversation + Feed placements, `MAXIMIZE_VOLUME` (`bid_value >= 2000000`), `SIGN_UP`/`LEAD` goal, CTA `CONTACT_US` or `GET_QUOTE`.
   - **Ad Group 2 - 90-Day Site Visitor Retargeting (`$50/day`)**: UI-created 90d Pixel audience, CTA `BOOK_NOW` / `GET_QUOTE`, manual bid at `1.5x` suggested.
3. Verify Reddit Pixel fires on the **initial landing page** (not only thank-you pages), track mid-funnel downloads as secondary events, and use completed form submits as the primary conversion.

### Reddit Max Campaigns
- Require Reddit to link each connected ad account's `T2` ID to Synter's Reddit OAuth client ID (separate from standard OAuth scopes `identity`, `adsread`, `adsedit`, `adsconversions`, `history`, `read`). Treat Max as an experiment rather than a guaranteed lift.
