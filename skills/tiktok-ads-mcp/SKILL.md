---
name: tiktok-ads-mcp
description: "Create, update, validate, and report on TikTok standard, Smart+, Search, Spark, and Shop campaigns, ad groups, assets, pixels, and audiences. Use when the user asks to launch or pause TikTok ads, configure targeting or search keywords, boost Spark Ads, link TikTok Shop catalogs, test pixels, or pull TikTok reports; do not use for generating raw AI video clips (use video-ads-mcp)."
---

# TikTok Ads MCP

Manage TikTok standard, Upgraded Smart+ (`--smart-plus`), TikTok Search Ads (`--is-search-campaign`), Spark Ads, and TikTok Shop campaigns via `run_ppc_script` with `"platform": "TIKTOK"`. OAuth credentials and `TIKTOK_ADVERTISER_ID` are injected automatically from the workspace's connected TikTok account.

> **Mandatory Preflight Rule:** Call `inspect_script(script_name)` before every `run_ppc_script` call to verify exact CLI flags.

## Prerequisites & Inputs

- **Connected Account:** Active `TIKTOK` connection in Synter (override advertiser with `--advertiser-id` only when targeting a secondary Business Center account).
- **Minimum Budgets & Required Assets:**
  - Campaign `--daily-budget` ≥ **$50** (or `--lifetime-budget`; set one, never both).
  - Ad group `--daily-budget` ≥ **$20**, `--location-ids` (`6252001`=US, `2635167`=UK, `2077456`=AU), and `--promotion-type WEBSITE` for `WEB_CONVERSIONS`.
  - Ad identity (`tiktok_ads_list_identities` / `tiktok_ads_create_identity`) plus uploaded `--video-id` or `--image-ids` (or creator `--auth-code` + `--tiktok-post-id` for Spark Ads).

## High-Risk Flag & Schema Rules

| Operation | Exact Flag / Value | Common Mistake to Avoid |
|---|---|---|
| Conversion objective | `--objective WEB_CONVERSIONS` (`PRODUCT_SALES`, `TRAFFIC`, `LEAD_GENERATION`, `VIDEO_VIEWS`, `REACH`, `ENGAGEMENT`, `APP_PROMOTION`) | Passing `CONVERSIONS` or non-existent `--budget-mode` |
| Create vs update ad group | Create: `--location-ids "6252001,2635167"` + `--targeting-json`; Update (`tiktok_ads_update_adgroup`): `--locations 6252001 2635167`, `--budget`, `--age-min`/`--age-max`, `--interest-category-ids`, `--audience-ids` | Recreating entities just to edit dates/budget/targeting, or mixing create/update geo flags |
| Smart+ `--request-id` idempotency | Pass an explicit decimal `--request-id` (`0`-`9223372036854775807`) on the first attempt and reuse that exact ID on every retry; use a distinct ID for new builds | Relying on omitted-flag 15m local temp-file fallback across workers or retrying without checking `tiktok_ads_list_adgroups` |
| Smart+ `--bid` field selection (`tiktok_ads_update_adgroup`) | Pass `--smart-plus --optimization-goal CONVERT --bid <dollars>` together to send `conversion_bid_price` (sets `bid_type=BID_TYPE_CUSTOM` if `--bid-type` omitted) | Passing `--bid` without `--optimization-goal CONVERT` on a Smart+ conversion ad group (sends `bid_price` instead, since current goal is not read) |
| Create ad & upload video | Ad: `--ad-text` + `--video-id`/`--image-ids`; Upload: `tiktok_ads_create_video_asset` (`tiktok_ads_upload_video`) with `--video-url` or `--gdrive-url` (`--use-file-upload` computes MD5 `video_signature`) | Passing `--text`, `--format`, or local `--file-path` on remote MCP |
| Pixel create & test | `tiktok_ads_create_pixel --pixel-name`; `tiktok_ads_test_event --pixel-code` | Using `--name` on create or `--pixel-id` on test event |
| Complete inventory | Run `tiktok_ads_list_campaigns` **and** `tiktok_ads_list_campaigns --smart-plus` | Listing standard campaigns only and missing Smart+ flights |

## Step-by-Step Workflow

### 1. Inventory Account, Pixels & Targeting IDs (Free Reads)
1. List standard and Upgraded Smart+ campaigns (`tiktok_ads_list_campaigns` and `tiktok_ads_list_campaigns --smart-plus` with `--advertiser-info`).
2. Discover verified targeting IDs or search keywords with `tiktok_search_targeting` (`--type interest_category|interest_keyword|hashtag|search_keyword --query "..."`) and size reach with `tiktok_get_audience_estimate`.
3. Confirm active pixels (`tiktok_ads_list_pixels`) and identities (`tiktok_ads_list_identities`).

### 2. Stage Campaign Shell (Paused per Safety Gates)
```json
{"script_name": "tiktok_ads_create_campaign", "platform": "TIKTOK", "args": ["--name", "Example Brand Q3 Conversions", "--objective", "WEB_CONVERSIONS", "--daily-budget", "100", "--status", "DISABLE"]}
```
*(Add `--smart-plus` for Upgraded Smart+ or `--is-search-campaign` for Search Ads. Pass an explicit decimal `--request-id` on the first Smart+ attempt and reuse it on retries; when an attempt's outcome is uncertain, check the platform before retrying.)*

### 3. Create Isolated Ad Group(s)
Isolate each competitor hashtag/interest ecosystem into its own dedicated ad group (`AdGroup_Competitor_[BrandName]`) and exclude converted customers:
```json
{"script_name": "tiktok_ads_create_adgroup", "platform": "TIKTOK", "args": ["--campaign-id", "<CAMPAIGN_ID>", "--name", "US_25_44_SaaS_Intent", "--daily-budget", "30", "--location-ids", "6252001", "--promotion-type", "WEBSITE", "--optimization-goal", "CONVERT", "--billing-event", "OCPM", "--pixel-id", "<PIXEL_ID>", "--conversion-event", "COMPLETE_PAYMENT", "--targeting-json", "{\"interest_category_ids\":[\"15001\"]}", "--status", "DISABLE"]}
```

### 4. Upload Creative & Create Ad
Upload video via `tiktok_ads_create_video_asset` (`--video-url` or `--gdrive-url`), capture `video_id`, and create the ad via `tiktok_ads_create_ad` (`--adgroup-id`, `--name`, `--ad-text`, `--video-id`, `--landing-page`, `--call-to-action LEARN_MORE`, `--identity-id`, `--status DISABLE`) - or `tiktok_ads_create_spark_ad` for creator Spark Ads.

### 5. Validate, Preview & Enable After Approval
1. Run `tiktok_ads_validate_campaign_structure --campaign-id <CAMPAIGN_ID> --include-advertiser-info --quota-info --recommend-bid` and generate a review link via `tiktok_get_ad_preview --adgroup-id <AD_GROUP_ID>`.
2. Present structure, daily budgets, targeting, and preview URL for explicit user approval.
3. Upon approval, apply cascade activation (see Safety & Approval Gates) and monitor via `pull_tiktok_ads_performance`, `tiktok_ads_get_insights`, or `tiktok_ads_get_report`.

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
  summary="Create TikTok ad group 'US Web Visits' in campaign 1800000000001 for advertiser 7123456789, $40/day, $1.20 bid, US, disabled.",
  action="tiktok_ads_create_adgroup",
  args=["--advertiser-id=7123456789", "--campaign-id=1800000000001", "--name=US Web Visits", "--daily-budget=40", "--bid-price=1.2", "--location-ids=6252001", "--promotion-type=WEBSITE", "--status=DISABLE"],
)
```

## Safety & Approval Gates

- **Disabled-by-Default & Cascade Rule:** Always stage new campaigns, ad groups, and ads with `--status DISABLE` (`tiktok_duplicate_entity` copies also start PAUSED). When enabling or pausing after user approval, always pass `--cascade` (`tiktok_ads_update_campaign --campaign-id <ID> --action enable --cascade` or `tiktok_ads_enable`) and re-list `tiktok_ads_list_adgroups` + `tiktok_ads_list_ads` to confirm child statuses match.
- **Destructive Action Gate:** `--action archive` and `--action delete` on `tiktok_ads_update_campaign` / `tiktok_ads_update_adgroup` / `tiktok_ads_update_ad` map to TikTok's **permanent `DELETE`** status - require explicit confirmation before running.
- **Policy & Disclosure Gates:** TikTok globally prohibits political/election ads (`ISSUES_ELECTIONS_POLITICS` is an API enum, not self-serve permission). Run `synthetic-media-disclosure` and set TikTok's permanent **AIGC** toggle whenever creative uses AI video or synthetic voice.

## Error Recovery & Fallbacks

- **TikTok `40002` on video upload:** Missing `video_signature` or unfetchable Google Drive URL. Use `tiktok_ads_create_video_asset` with `--gdrive-url` or `--use-file-upload` so Synter downloads bytes and posts MD5 `video_signature`.
- **Campaign `ENABLE` with 0 impressions:** Child ad groups or ads remained `DISABLE`. Apply the `--cascade` rule above (adding `--smart-plus` if Smart+) and verify child statuses.
- **Pixel retargeting audience requested via script:** `tiktok_ads_create_audience` supports `CRM_EMAIL`, `CRM_PHONE`, `CRM_DEVICE`, and `LOOKALIKE` only - instruct the user to create website/pixel retargeting lists in TikTok Ads Manager UI before attaching their IDs via `tiktok_ads_update_adgroup --audience-ids`.

## Output Contract & Concrete Example

Perform native provider readback (`tiktok_ads_list_campaigns`, `tiktok_ads_list_adgroups`, `tiktok_ads_list_ads`, or `tiktok_ads_get_adgroup`) and run Synter Ångström output verification (`angstrom_verify_output` with same-run `tool_results`) as the final step. Report verified live status across parent and child levels, exact entity IDs (`advertiser_id`, `campaign_id`, `adgroup_id`, `ad_id`), and provider readback values (budget, bid/optimization goal, targeting, preview URL, validation check status), explicitly distinguishing verified live state from staged or unverified items.

**Example - Update Targeting & Budget on a Live Ad Group Without Recreating:**
1. Call `inspect_script("tiktok_ads_update_adgroup")` and confirm proposed age (`28-44`), geo (`US`, `UK`), and budget (`$45/day`) with the user.
2. Execute: `{"script_name": "tiktok_ads_update_adgroup", "platform": "TIKTOK", "args": ["--adgroup-id", "<AD_GROUP_ID>", "--budget", "45", "--age-min", "28", "--age-max", "44", "--interest-category-ids", "15001,15002", "--locations", "6252001", "2635167"]}`
3. Read back via `tiktok_ads_get_adgroup --adgroup-id <AD_GROUP_ID>` and run `angstrom_verify_output` against the readback output to confirm verified live status, `adgroup_id`, targeting, and `$45/day` budget.

## Reference Files

- Read references/scripts-and-specs.md for the complete 41-script lookup table, Smart+ `--request-id` / `--bid` mechanics, Spark Ads, TikTok Shop & Catalog DSA workflows, Audience/Pixel/Identity flag details, `tiktok_creative_research`, and TikTok auction hook-rate / competitor-isolation guardrails.
- Bundled CLI scripts: scripts/tiktok_ads_create_campaign.py, scripts/tiktok_ads_create_adgroup.py, scripts/tiktok_ads_create_ad.py, scripts/tiktok_ads_upload_video.py, and scripts/tiktok_ads_update_campaign.py (plus runner reporting script `tiktok_ads_get_report`).
```text
inspect_script: tiktok_ads_create_ad, tiktok_ads_create_audience, tiktok_ads_create_identity, tiktok_ads_create_pixel, tiktok_ads_create_spark_ad, tiktok_ads_create_video_asset, tiktok_ads_enable, tiktok_ads_get_adgroup, tiktok_ads_get_insights, tiktok_ads_update_campaign
```
