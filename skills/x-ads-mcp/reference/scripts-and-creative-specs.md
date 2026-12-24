# X Ads Scripts Catalog, Creative Specs & `twclid` CAPI Reference

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

## Campaign, Targeting & Reporting Scripts

| Script | Purpose |
|--------|---------|
| `x_ads_list_accounts.py` | List accessible X Ads accounts (`X_ADS_ACCOUNT_ID`) |
| `x_ads_list_funding.py` | Inspect funding instruments (`able_to_fund`, `updated_at`, `reasons_not_able_to_fund`) |
| `x_ads_list_campaigns.py` | List campaigns and line items for live state sync |
| `x_ads_create_campaign.py` | Create paused campaign shell (`--budget-optimization LINE_ITEM --status PAUSED`) |
| `x_ads_update_campaign.py` | Update campaign status/budget (`--cascade` propagates status to child line items) |
| `x_ads_update_campaign_status.py` | Bulk-pause campaigns by name pattern or ID list |
| `x_ads_delete_campaign.py` | Delete test/canary campaigns after paginating all pages (X rejects active→`DRAFT`) |
| `x_ads_delete_promoted_tweet.py` | Stop ONE ad: remove a promoted tweet from its line item (`--promoted-tweet-id`, or `--tweet-id` + `--line-item-id`). Preview unless `--confirm`. X has no update/pause for a single promoted tweet; the tweet itself is kept and can be re-added with `x_ads_create_promoted_tweet.py` |
| `x_ads_create_line_item.py` | Create line item (`--objective WEBSITE_CLICKS`, `--daily-budget` in micros) |
| `x_ads_update_line_item.py` | Edit line item in place (`--bid-type`, `--daily-budget`, `--start-time`, `--end-time`, `--clear-primary-web-event-tag`) |
| `x_ads_manage_targeting` / `.py` | `--action add|list` per criterion (`BROAD_KEYWORD`, `LOCATION`, `LANGUAGE`, `SIMILAR_TO_FOLLOWERS_OF_USER`) |
| `x_ads_create_website_card.py` | Create JSON Website Card (`--card-uri`; note: there is **no** `x_ads_create_card`) |
| `x_ads_create_tweet.py` | Create nullcast or organic ad tweet with automated X policy validation |
| `x_ads_create_promoted_tweet.py` | Attach `tweet_id` to a specific `line_item_id` |
| `x_ads_get_organic_posts.py` / `get_organic_posts` | Fetch connected account's own posts ranked by engagement (`candidate_tweet_ids`) |
| `x_ads_validate_campaign_structure.py` | Mandatory 7-check structural gate before reporting launch readiness |
| `x_ads_diagnose_delivery.py` | Walk campaigns → line items → promoted tweets to surface structural blockers |
| `x_ads_get_analytics.py` | Authoritative entity metrics (`--entity LINE_ITEM --granularity DAY --metric-groups ENGAGEMENT,BILLING`) |
| `x_ads_manage_web_tag.py` | Configure X web event tags / conversion pixels |
| `x_ads_create_audience.py` / `x_ads_upload_audience.py` / `x_ads_list_audiences.py` | Manage Tailored Audiences (`EMAIL`, `TWITTER_HANDLE`, `TWITTER_ID`, `WEB_TAG`, `DEVICE_ID`, `MOBILE_AUDIENCE`) |
| `pull_x_ads.py` | Warehouse metric sync |

*(Adjacent organic research/scheduling utilities: `x_post_content.py`, `x_scheduled_post.py`, `x_search_trends.py`, `x_search_prospects.py`, `x_engagement_scanner.py`, `x_quote_retweet.py`, `x_tweet_lookup.py`, `x_get_followers.py` - for publishing unpromoted organic tweets/threads via runner, use skill `x-organic-content`.)*

## Reference CLI Invocations & Error Recovery

```bash
# Add one targeting criterion per call (never comma-separated keywords)
run_ppc_script x_ads_manage_targeting \
  --line-item-id <li_id> --action add \
  --targeting-type BROAD_KEYWORD --targeting-value "typescript"

# Create nullcast ad tweet bound to Website Card
run_ppc_script x_ads_create_tweet \
  --text "Ship cross-channel ad pipelines directly from your IDE" \
  --card-uri "card://<card_id>" \
  --nullcast

# Mandatory structural & delivery validation gate
run_ppc_script x_ads_validate_campaign_structure --campaign-id <campaign_id> --expected-status PAUSED
run_ppc_script x_ads_diagnose_delivery --days 7
```

| Symptom / Error | Root Cause | Recovery Action |
|-----------------|------------|-----------------|
| HTTP `500 INTERNAL_ERROR` on line item create | `--objective WEBSITE_CONVERSIONS` sent | Change to `--objective WEBSITE_CLICKS --goal WEBSITE_CONVERSIONS --primary-web-event-tag <tag_id>` |
| All promoted tweets `REJECTED` instantly | Unfunded stub card or unauthorized brand in card name/URL | Re-check funding (`x_ads_list_funding`) and audit card `name`, `title`, and destination URL |
| Circular `bid_amount_local_micro` error | `bid_type=AUTO` sent alongside `bid_strategy=AUTO` | Use `x_ads_update_line_item --bid-type AUTO` (omits `bid_type` and amount) |
| Transient `404` right after line item create | X eventual consistency lag | Wait for built-in backoff retry; never create duplicate campaigns/line items mid-retry |
| `0` impressions reported by `pull_x_ads` | UTC window truncation or narrow `PHRASE_KEYWORD` targeting | Cross-check `x_ads_get_analytics --granularity DAY`; if truly `0`, run the 6-step diagnosis in `api-quirks-and-delivery.md` |

## Objectives, Valid Goals & Placements

| Line-Item `objective` | Valid `goal` Values | `pay_by` | Notes |
|-----------------------|---------------------|----------|-------|
| `WEBSITE_CLICKS` | `LINK_CLICKS`, `SITE_VISITS`, `WEBSITE_CONVERSIONS` | `LINK_CLICK` | Required objective for traffic **and** conversions (attach `--primary-web-event-tag` for `WEBSITE_CONVERSIONS`) |
| `ENGAGEMENTS` | `ENGAGEMENT` | `ENGAGEMENT` | Likes, reposts, replies |
| `REACH` / `AWARENESS` | `MAX_REACH` | `IMPRESSION` | Top-of-funnel reach |
| `VIDEO_VIEWS` | `VIEW_15S`, `VIEW_3S_100PCT`, `VIEW_6S` | `IMPRESSION` | Video creative required |
| `FOLLOWERS` | `FOLLOW` | - | Uses `PROMOTED_ACCOUNT` product type |
| `APP_INSTALLS` | `APP_INSTALL`, `APP_CLICKS` | - | Mobile app promotion |

- **Placements**: `ALL_ON_TWITTER` (Timeline + Search + Profiles), `TWITTER_TIMELINE`, `TWITTER_SEARCH`, `TWITTER_PROFILE`, `PUBLISHER_NETWORK`.

## 2026 X Promoted Creative Specs & Policy Guardrails

### Copy & Policy Rules (Enforced on Promoted Ads Only)
- **Ad Tweet Text**: `<= 280` chars. **Zero URLs in text** (use `--card-uri` Website Card instead - raw URLs trigger instant rejection). **Zero hashtags** (`#tag`). **Max 1 emoji**, and **never `✅` (U+2705)**. **Zero unauthorized third-party brand names** (`Claude`, `ChatGPT`, `OpenAI`) in tweet text, card `name`, card `title`, or URL slug.
- **Website Card Copy**: Headline/Title `<= 70` chars (`<= 50` chars recommended to avoid feed truncation); Description `<= 200` chars.

### Media Dimensions & AI Disclosure
- **Website Card Image**: `800x418` (`1.91:1`) or `800x800` (`1:1`), PNG/JPEG `<= 5MB`. **Do NOT bake headlines or CTA buttons into Website Card images** - the card UI renders headline/CTA directly underneath (`--negative-prompt "no text overlays, no CTA buttons, no headlines, no logos, no watermarks, no brand names"`).
- **Direct Promoted Tweet Image**: `1200x675` (`16:9`), `1200x628` (`1.91:1`), or `1200x1200` (`1:1`), PNG/JPEG `<= 5MB`.
- **Promoted Video**: MP4/MOV H.264, `>= 720p`, `9:16` (feed), `16:9`, or `1:1` (Amplify), `<= 2m20s` (`<= 15s` sweet spot), `<= 1GB` (`<= 30MB` recommended), **burned-in captions mandatory** (muted autoplay).
- **Synthetic Media Policy**: Run `synthetic-media-disclosure` before promoting any substantially AI-generated visual or cloned voice.

## Conversion Tracking (`twclid` Measurement API / CAPI)

1. X appends `?twclid=...` on ad clicks; middleware stores `twclid` in a 90-day cookie.
2. Server dispatches OAuth 1.0a signed `POST https://ads-api.x.com/12/measurement/conversions/{X_PIXEL_ID}` (`Content-Type: application/json`) with a `conversions` array whose entries include `conversion_time` (ISO 8601), `event_id` (configured X Ads Manager conversion event tag ID, e.g., `tw-...`), `conversion_id` (unique per-conversion deduplication key), `identifiers` (`twclid` + lowercase SHA-256 `hashed_email`), `value`, and `price_currency`.
