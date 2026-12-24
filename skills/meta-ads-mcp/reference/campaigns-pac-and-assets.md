# Meta Ads Campaigns, Placement Asset Customization (PAC) & Asset Ingestion Reference

## Core Tool & Script Surface

### High-Level Tool Signatures
- **`list_ad_accounts` / `get_campaigns`**: List accessible Meta ad accounts (`act_XXXXXXXXX`) and filter campaigns (`ACTIVE`, `PAUSED`, `ARCHIVED`; `date_preset`).
- **`create_campaign` / `update_campaign`**: Create/update ODAX campaigns (`OUTCOME_AWARENESS`, `OUTCOME_TRAFFIC`, `OUTCOME_ENGAGEMENT`, `OUTCOME_LEADS`, `OUTCOME_APP_PROMOTION`, `OUTCOME_SALES`; `daily_budget` in cents; optional `special_ad_categories`: `HOUSING`, `CREDIT`, `EMPLOYMENT`).
- **`create_ad_set` / `create_ad`**: Create ad sets (`campaign_id`, `targeting`, `daily_budget` in cents, `optimization_goal`, `billing_event`) and ads (`ad_set_id`, `creative_id`, `status` default `PAUSED`).
- **`list_custom_audiences` / `create_custom_audience` / `create_lookalike_audience`**: Manage `CUSTOM`, `WEBSITE`, `ENGAGEMENT`, and `0.01-0.20` lookalike audiences.
- **`get_insights`**: Pull `campaign` / `adset` / `ad` insights with `date_preset` and `breakdowns` (`age`, `gender`, `country`, `publisher_platform`, `platform_position`).

### Backend Scripts Reference (`platform="META"`)

| Script | Purpose & Key Flags |
|---|---|
| `meta_ads_list_accounts.py` | List ad accounts, `--action pages`, `get_account_pages`, `search_pages`, `list_businesses`, `ig_accounts`, `ig_media` |
| `meta_ads_create_campaign.py` | Create campaign (`--daily-budget` in cents, `--spend-cap` minor units, `--status PAUSED`) |
| `meta_ads_create_call_campaign.py` | Create paused phone-call hierarchy (`OUTCOME_LEADS` + `QUALITY_CALL` + `CALL_NOW`, `--phone-number` E.164, no LP needed) |
| `meta_ads_update_campaign.py` | Update status/budget/`--adset-budget-sharing true\|false` (CBO), `--cascade`, `--action archive` |
| `meta_ads_create_adset.py` | Create ad set (`--countries`, `--excluded-countries`, `--excluded-regions`, `--locales`, `--publisher-platforms`, `--advantage-audience`) |
| `meta_ads_update_adset.py` | Update targeting/status/budget/`--start-time`/`--end-time`/`--facebook-positions`/`--instagram-positions`/`--device-platforms desktop\|mobile`/`--advantage-audience`/`--add-custom-audience-ids`/`--remove-custom-audience-ids`/`--excluded-custom-audience-ids`/`--action archive` (`UK` auto-normalized to `GB`) |
| `meta_ads_set_ad_schedule.py` | Set 168-hour dayparting matrix on ad sets (distinct from calendar `--end-time`) |
| `meta_ads_create_ad.py` | Create ad (auto-resolves Page ID; supports `--image-hash`, `--gdrive-folder-url`, PAC per-placement flags) |
| `meta_ads_update_ad.py` | Update ad **status/name only** (`--action archive`); does **not** edit copy or CTA |
| `meta_ads_update_ad_copy.py` | **In-place CTA / body / headline / description / link edits** on standard or PAC `asset_feed_spec` ads (`--call-to-action`, `--clear-description`) |
| `meta_ads_upload_image.py` / `meta_ads_upload_video.py` | Server-side bytes upload returning `image_hash` or `video_id` (accepts Google Drive links) |
| `meta_ads_create_image_asset` | Mint signed local upload URL (`--request-upload-url --image-file ...`) for sandbox/local files up to 30 MB PNG/JPG (`250 MB` video) |
| `ingest_gdrive_assets` | Batch-ingest Google Drive folder (`--gdrive-url`, `--platform meta\|tiktok\|both`) |
| `meta_ads_create_audience.py` / `meta_ads_delete_audience.py` | Create custom/lookalike audiences or delete exact-ID audience on verified account |
| `meta_ads_update_audience_share.py` | Share/unshare Custom Audiences across BM ad accounts (`--share-with-ad-account-ids`, `--unshare-ad-account-ids`, `--list`) |
| `meta_ads_search_interests.py` / `meta_ads_exclude_location.py` | Search interest taxonomy IDs or exclude countries |
| `meta_ads_get_insights.py` / `pull_meta_ads.py` | Pull performance breakdowns or sync warehouse metrics |

---

## Asset Uploads & Google Drive Ingestion

1. **Always upload images as bytes (`meta_ads_upload_image`):** Meta's `/adimages` URL parameter often throws Error `3` on valid URLs. Upload first to get `image_hash`, then pass `--image-hash` to `meta_ads_create_ad`.
2. **Local client / sandbox files (`meta_ads_create_image_asset`):** Request `--request-upload-url --image-file /path/to/file.png`, stream via the returned `curl --upload-file` command (never paste signed URLs into shared messages), verify `image_hash` + `qa_pass_bindings`, and finish with `get_ad_readback` + Ångström verification.
3. **Google Drive creative ingestion (`ingest_gdrive_assets` / `--gdrive-folder-url`):**
   - Accepts file view links, `open?id=`, `uc?id=`, folder links, or bare IDs shared as *Anyone with the link → Viewer* (ZIP archives and nested subfolders are **not** supported).
   - **Single file vs. folder formats:** Single-file links accept `.png .jpg .jpeg .webp .gif .bmp .heic` and `.mp4 .mov .avi .m4v .webm .mkv .flv`. Folder scraping matches **only** `.png .jpg .jpeg .webp .gif` and `.mp4 .mov .avi .m4v` (recommend `.jpg`/`.png`/`.mp4`/`.mov`).
   - **Verify count & filename preservation:** Large folders do not paginate, and failed scrapes rename items `gdrive_asset_<id>` (destroying filename placement hints - switch to explicit per-placement flags if seen).

---

## Placement Asset Customization (PAC) & Hard Graph API Rules

Assign distinct assets per surface on a single ad via `--gdrive-folder-url` filename keywords (`reel`/`reels`/`short`/`tiktok` → Reels; `story`/`stories`/`9x16`/`vertical` → Stories; `feed`/`1x1`/`4x5`/`square`/`post`/`main` → Feed; `landscape`/`16x9`/`banner`/`desktop` → Landscape; first match wins) or explicit flags:
- **Feed:** `--feed-image-hash` · `--feed-image-url` · `--feed-video-id`
- **Stories:** `--story-image-hash` · `--story-image-url` · `--story-video-id`
- **Reels:** `--reel-image-hash` · `--reel-image-url` · `--reel-video-id` (or `--placement-assets-json`)

### Three Mandatory Graph API Rejections (Check Before Calling)
1. **Never mix image and video in one PAC ad (`100 / 1885374`):** Split mixed folders into **two ads on the same ad set** - one all-image PAC ad and one all-video PAC ad.
2. **PAC requires `>= 2` placement rules (`100 / 1885896` & `1487390`):** A single-placement asset cannot use PAC; create a plain single-asset ad instead.
3. **Plain single-asset video ads require a thumbnail (`100 / 1443226`):** Always pass `image_hash` or `image_url` alongside single-asset video ads.

**Build verification rule:** Verify paused builds with `meta_ads_get_creative --campaign-id <id>` (`is_placement_customized: true`) and `meta_ads_get_adset --campaign-id <id>` - **never** use `meta_ads_get_insights` to verify a `PAUSED` build (`count: 0` simply means zero delivery).

---

## Exclusions, Languages & Spend Caps

- **Geo exclusions:** On creation (`meta_ads_create_adset.py`), pass region names via `--excluded-regions "New York"` (scoped by `--excluded-regions-country`, default `US`; fails closed on ambiguous names like `"Georgia"` - pass numeric key if ambiguous) and `--excluded-countries CA,MX`. On updates (`meta_ads_update_adset.py`), region names are rejected - always pass **numeric Meta region keys** to `--excluded-regions`.
- **Language targeting:** `--locales English` (omitting targets **every** language).
- **Campaign lifetime cap:** `meta_ads_create_campaign --spend-cap <minor-units>` after verifying ad account currency and offset (`$500` = `50000` on USD 100-offset accounts).
- **Retired Detailed Targeting Exclusions (`100 / 3858492`):** Meta permanently retired interest/behavior/demographic exclusions across API and Ads Manager (`meta_ads_create_adset` refuses `--excluded-interests` up front). **Protocol:** (1) Tell the operator first naming dropped interests, (2) obtain explicit approval **before** creating the ad set without them (if denied, stop), and (3) offer `--excluded-audiences` only when a real first-party Custom Audience exists.
- **Page ID auto-discovery (`meta_ads_create_ad`):** Resolves `--page-id` → connected workspace page binding → `GET /{ad_account_id}/promote_pages` → `GET /me/accounts` (assign a Page in Business Manager if none linked).
