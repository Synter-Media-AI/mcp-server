# TikTok Ads Complete Script Catalog, Parameters & Auction Guardrails

## Quick Reference - All Registered TikTok Scripts

| Script | Category | Mode | Key Flags & Notes |
|---|---|---|---|
| `tiktok_ads_create_campaign` | Campaign | Write | `--name`, `--objective`, `--daily-budget` (min $50) OR `--lifetime-budget`, `--status` (`DISABLE` default), `--smart-plus`, `--is-search-campaign`, `--app-promotion-type`, `--sales-destination`, `--catalog-enabled`, `--special-industries`, `--request-id`, `--advertiser-id` |
| `tiktok_ads_create_shop_campaign` | Shop | Write | `--campaign-name`, `--daily-budget` (min $50) / `--lifetime-budget`, `--status` (`SHOP_PURCHASES`) |
| `tiktok_ads_update_campaign` | Campaign | Write | `--campaign-id`, `--daily-budget`, `--action` (`enable\|pause\|archive\|delete`), `--status` (`ACTIVE\|PAUSED\|DELETED`), `--name`, `--smart-plus`, `--cascade` |
| `tiktok_ads_pause_campaign` | Campaign | Write | `--campaign-id` (re-enable via `tiktok_ads_enable`) |
| `tiktok_ads_list_campaigns` | Campaign | Read ($0.00) | `--account-id`/`--advertiser-id`, `--smart-plus`, `--advertiser-info`, `--business-centers`, `--output json` (no server `--status` filter) |
| `tiktok_ads_get_campaign` | Campaign | Read ($0.00) | `--campaign-id`, `--smart-plus`, `--advertiser-info` |
| `tiktok_ads_create_adgroup` | Ad Group | Write | `--campaign-id`, `--name`, `--daily-budget` (min $20), `--location-ids` (comma-sep: `6252001`=US, `2635167`=UK, `2077456`=AU), `--optimization-goal`, `--billing-event`, `--age-groups`, `--gender`, `--bid-price`, `--pixel-id`, `--conversion-event`, `--targeting-json`, `--promotion-type`, `--promotion-website-type`, `--placement-type`, `--search-keywords`, `--automated-keywords-enabled`, `--smart-plus`, `--request-id` (`0`-`9223372036854775807`; pass explicit ID on first attempt and reuse on retries - omitted flag caches a random ID in a local temp file for 15m and clears on success, with best-effort deterministic fallback), `--status` |
| `tiktok_ads_create_shop_adgroup` | Shop | Write | `--campaign-id`, `--adgroup-name` (NOT `--name`), `--daily-budget` (min $20), `--catalog-id`, `--shopping-ads-type` (`VIDEO\|LIVE\|PRODUCT_SHOPPING`), `--location-ids`, `--optimization-goal`, `--billing-event`, `--product-set-id`, `--store-id`, `--status` |
| `tiktok_ads_update_adgroup` | Ad Group | Write | `--adgroup-id`, `--action`, `--status` (`ENABLE\|PAUSE\|DELETE`), `--budget`, `--locations` (space-sep), `--age-min`/`--age-max`, `--languages` (space-sep), `--audience-ids`, `--excluded-audience-ids`, `--interest-category-ids` (`""` clears), `--interest-keyword-ids`, `--search-keywords`, `--automated-keywords-enabled`, `--smart-plus`, `--bid` (pass `--smart-plus --optimization-goal CONVERT --bid <dollars>` together to send `conversion_bid_price`; every other flag combination sends `bid_price`, and omitting `--bid-type` sets `BID_TYPE_CUSTOM`), `--bid-type`, `--optimization-goal`, `--pixel-id`, `--conversion-event`, `--schedule-start-time`/`--schedule-end-time`, `--schedule-type` |
| `tiktok_ads_list_adgroups` | Ad Group | Read ($0.00) | `--campaign-id`, `--smart-plus` |
| `tiktok_ads_get_adgroup` | Ad Group | Read ($0.00) | `--adgroup-id`, `--smart-plus` |
| `tiktok_ads_create_ad` | Ad | Write | `--adgroup-id`, `--name`, `--ad-text` (NOT `--text`), `--video-id` OR `--image-ids` (no `--format`), `--call-to-action`, `--landing-page`, `--display-name`, `--identity-id`, `--identity-type` (`CUSTOMIZED_USER\|AUTH_CODE\|TT_USER`), `--smart-plus`, `--status` |
| `tiktok_ads_create_spark_ad` | Spark Ad | Write | `--adgroup-id`, `--tiktok-post-id`, `--identity-id`, `--auth-code`, `--landing-page`, `--call-to-action`, `--name`, `--status` |
| `tiktok_ads_create_catalog_ad` | Catalog | Write | `--adgroup-id` (`SHOP_PURCHASES`), `--ad-name`, `--catalog-id`, `--ad-text`, `--call-to-action`, `--identity-id`, `--identity-type`, `--product-set-id`, `--video-id`, `--status` |
| `tiktok_ads_update_ad` | Ad | Write | `--ad-id`, `--adgroup-id` (required), `--action`, `--status`, `--ad-text`, `--landing-url`, `--call-to-action`, `--ad-name`, `--smart-plus` |
| `tiktok_ads_list_ads` | Ad | Read ($0.00) | `--adgroup-id`, `--campaign-id`, `--smart-plus` |
| `tiktok_ads_enable` | Bulk Status | Write | `--type` (`campaign\|adgroup\|ad`), `--ids` (comma-sep), `--status` (`ENABLE\|DISABLE`) |
| `tiktok_ads_create_video_asset` / `tiktok_ads_upload_video` | Creative | Write | `--video-url` or `--gdrive-url`, `--use-file-upload` (computes MD5 `video_signature`), `--name` (never pass `--file-path` on MCP) |
| `tiktok_ads_upload_image` | Creative | Write | `--image-url`, `--image-file` (NOT `--file-path`), `--name`, `--use-file-upload` (default true), `--use-url-upload` |
| `tiktok_ads_list_videos` | Creative | Read ($0.00) | `--asset-type` (`video\|image\|music`), `--search` |
| `tiktok_ads_get_video_urls` | Creative | Read ($0.00) | `--video-ids` (comma-sep) |
| `tiktok_ads_create_identity` | Identity | Write | `--display-name`, `--image-uri`, `--list` |
| `tiktok_ads_list_identities` | Identity | Read ($0.00) | Lists identities on ad account |
| `tiktok_ads_create_pixel` | Pixel | Write | `--pixel-name` (NOT `--name`) |
| `tiktok_ads_list_pixels` | Pixel | Read ($0.00) | Lists account pixels |
| `tiktok_ads_test_event` | Pixel | Write | `--pixel-code` (NOT `--pixel-id`), `--event` (`CompletePayment`, `AddToCart`, `ViewContent`, `InitiateCheckout`, `PlaceAnOrder`, `CompleteRegistration`, `Subscribe`, `SubmitForm`, `Contact`, `Download`, `Search`, `AddToWishlist`, `ClickButton`), `--test-event-code`, `--url`, `--value`, `--currency` |
| `tiktok_ads_create_audience` | Audience | Write | `--name`, `--type` (`CRM_EMAIL\|CRM_PHONE\|CRM_DEVICE\|LOOKALIKE` ONLY), `--emails`, `--email-file`, `--emails-artifact-id`, `--pre-hashed`, `--source-audience-id`, `--audience-size` (`NARROW\|BALANCED\|BROAD`), `--location-ids`, `--include-source`, `--no-reuse-existing` |
| `tiktok_ads_upload_audience` | Audience | Write | `--audience-id`, `--emails`, `--email-file`, `--emails-url`, `--phones`, `--pre-hashed`, `--action` (`APPEND\|REMOVE\|REPLACE`) |
| `tiktok_ads_list_audiences` | Audience | Read ($0.00) | Lists custom audiences |
| `tiktok_ads_get_catalogs` | Catalog | Read ($0.00) | Lists connected catalogs |
| `tiktok_ads_list_catalog_products` | Catalog | Read ($0.00) | `--catalog-id` |
| `tiktok_ads_update_catalog` | Catalog | Write | `--catalog-id` (triggers feed sync) |
| `tiktok_ads_update_shop_link` | Shop | Write | `--shop-id` (omit to list shops) |
| `tiktok_ads_get_report` | Reporting | Read ($0.00) | `--level` (`AUCTION_ADVERTISER\|AUCTION_CAMPAIGN\|AUCTION_ADGROUP\|AUCTION_AD`), `--dimensions`, `--report-type` (`BASIC\|AUDIENCE\|PLAYABLE_MATERIAL\|CATALOG`), `--smart-plus-material-report`, `--days`, `--start-date`/`--end-date`, `--advertiser-id` |
| `tiktok_ads_validate_campaign_structure` | Validation | Read ($0.00) | `--campaign-id`, `--smart-plus`, `--include-advertiser-info`, `--quota-info`, `--recommend-bid` |
| `tiktok_creative_research` | Intelligence | Read ($0.00) | `--keywords`, `--industry`, `--country`, `--limit`, `--summarize` |
| `tiktok_get_audience_estimate` | Planning | Read ($0.00) | `--locations` (space-sep), `--age-groups`, `--gender`, `--placements`, `--objective`, `--interest-category-ids` |
| `tiktok_adjust_bids` | Optimization | Write | `--adgroup-ids` (comma-sep), `--bid` OR `--bid-multiplier`, `--bid-type` (`BID_TYPE_CUSTOM\|BID_TYPE_NO_BID`) |
| `tiktok_get_ad_preview` | Preview | Read ($0.00) | `--ad-id` OR `--adgroup-id`, `--device-type` (`MOBILE\|PC`), `--limit` |
| `tiktok_duplicate_entity` | Duplication | Write | `--type` (`campaign\|adgroup\|ad`), `--id`, `--name`, `--campaign-id`, `--adgroup-id` (copy created PAUSED) |
| `tiktok_search_targeting` | Targeting | Read ($0.00) | `--type` (`interest_keyword\|interest_category\|hashtag\|search_keyword\|carrier\|language`), `--query`, `--limit` |

---

## Specialized Workflows

### Spark Ads (Boosting Organic Creator Posts)
1. Obtain the creator's organic `tiktok-post-id` and authorization `auth_code` from TikTok Creator Marketplace or direct share.
2. Create or select a target ad group and identity (`tiktok_ads_list_identities`).
3. Call `tiktok_ads_create_spark_ad` with `--adgroup-id`, `--tiktok-post-id`, `--identity-id`, `--auth-code`, `--landing-page`, and `--status DISABLE`.

### TikTok Shop & Catalog Dynamic Showcase Ads (DSA)
1. Link shop via Business Center: `tiktok_ads_update_shop_link --shop-id <SHOP_ID>` (or omit `--shop-id` to list available shops).
2. Inspect catalogs and products: `tiktok_ads_get_catalogs` → `tiktok_ads_list_catalog_products --catalog-id <ID>`.
3. Create `SHOP_PURCHASES` campaign (`tiktok_ads_create_shop_campaign --campaign-name ... --daily-budget 50 --status DISABLE`).
4. Create Shop ad group (`tiktok_ads_create_shop_adgroup` - uses `--adgroup-name` and `--catalog-id`).
5. Attach dynamic catalog ad (`tiktok_ads_create_catalog_ad` with `--ad-name`, `--catalog-id`, `--call-to-action SHOP_NOW`).

### Audience Creation Limits
`tiktok_ads_create_audience` builds **CRM-list (`CRM_EMAIL`, `CRM_PHONE`, `CRM_DEVICE`) and `LOOKALIKE` audiences only**. It does **not** accept `--pixel-id`, `--retention-days`, `CUSTOMER_FILE`, `WEBSITE_TRAFFIC`, `APP_ACTIVITY`, `ENGAGEMENT_*`, or `LEAD_GENERATION`. Pixel-based retargeting audiences must be created in the TikTok Ads Manager UI and can then be referenced by ID in `--targeting-json` or `tiktok_ads_update_adgroup --audience-ids`.

---

## TikTok Auction Quality Score & Competitor Isolation (MANDATORY)

- **Auction Ranking Equation:**
  $$\text{eCPM} = \text{Bid} \times \text{eCTR} \times \text{eCVR} \times \text{Quality Score Factor (2s/6s Hook Rate, Watch Time, Completion Rate, Negative Signals)}$$
- **Creative Fatigue Thresholds:** When 2-second hook rate drops below `25%` or completion rate drops below `10%`, TikTok throttles delivery and raises clearing CPMs up to 300%. Refresh 9:16 vertical hooks proactively and keep essential text outside the top 14% / bottom 20% UI overlays.
- **Strict Competitor Conquesting Isolation:**
  - **NEVER mix multiple competitor hashtags, creator audiences, or competitor interest segments in a single Ad Group.**
  - Create one dedicated Ad Group per competitor ecosystem (`AdGroup_Competitor_[BrandName]`) paired with native 9:16 comparison creative, and exclude existing customers via `--excluded-audience-ids`.
