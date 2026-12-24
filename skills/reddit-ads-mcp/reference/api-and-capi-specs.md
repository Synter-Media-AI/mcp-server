# Reddit Ads API v3 Schemas, CAPI v3 & Creative Specifications

Reference documentation for Reddit Ads API v3 (`https://ads-api.reddit.com/api/v3`) tools, custom audiences, Conversions API v3, native creative generation, and OAuth/Nango plumbing.

## Script & Tool Catalog

| Script / Action | Purpose & Key Arguments |
|---|---|
| `reddit_ads_list_accounts` | List accessible Reddit Ads accounts (IDs, names, business info). |
| `reddit_ads_list_funding` | Inspect funding instruments (successful empty list = missing payment method; non-zero exit = unknown status). |
| `reddit_ads_create_campaign` | `--name`, `--objective` (`AWARENESS`, `TRAFFIC`, `CONVERSIONS`, `VIDEO_VIEWS`, `APP_INSTALLS`, `LEAD_GENERATION`, `CATALOG_SALES`), `[--daily-budget MICRO]`, `[--funding-instrument-id]`, `--status PAUSED` (default). |
| `reddit_ads_update_campaign` | Standalone `/campaigns/{id}` PATCH (`--campaign-id`, `--name`, `--status ACTIVE\|PAUSED --cascade`, `--action archive`). |
| `reddit_ads_create_ad_group` | `--campaign-id`, `--name`, `--bid-strategy` (`MAXIMIZE_VOLUME`, `MANUAL_BIDDING`, `BIDLESS`, `TARGET_CPX`; never stale `MAX_SPEND`/`FIXED`/`TARGET_CPA`/`TARGET_ROAS`), `--bid MICRO`, `--goal-value MICRO`, `--locations`, `--subreddits`, `--interests`, `--keywords`, `--audience-ids`, `--devices`. |
| `reddit_ads_update_ad_group` | Standalone `/ad_groups/{id}` PATCH (`--bid`, `--goal-value`, `--audience-ids`, `--status`, `--action archive`; no `--dry-run`; `optimization_goal` immutable). |
| `reddit_ads_create_post` | `--headline` (recommend `<=100` chars; API max 300), `--post-type TEXT\|IMAGE\|VIDEO`, `[--url]`, `[--thumbnail-url]`, `[--video-url]`, `[--call-to-action]` (`SHOP_NOW`, `SIGN_UP`, `DOWNLOAD`, `LEARN_MORE`, `GET_QUOTE`, `CONTACT_US`, `INSTALL`, `WATCH_MORE`, `ORDER_NOW`, `APPLY_NOW`, `BOOK_NOW`, `GET_SHOWTIMES`, `LISTEN_NOW`). |
| `reddit_ads_create_ad` | `--ad-group-id`, `--post-id`, `[--name]`. |
| `reddit_ads_create_campaign_hierarchy` | Atomic 4-step launch (`reddit_ads_activate_campaign.py`): creates campaign + ad group + post(s) + ad(s) with rollback on terminal failure (`--campaign-name`, `--daily-budget`, `--post-type` or repeatable `--creative`). |
| `reddit_ads_validate_campaign_structure` | Audit campaign -> ad group -> ad hierarchy, click paths, and `effective_status`. |
| `reddit_ads_fix_utms` | Audit (`--dry-run`) or batch-repair missing UTMs + `rdt_cid={{CLICK_ID}}` (replaces `TEXT` posts with `IMAGE` posts when needed). |
| `reddit_ads_update_geo_targeting` | Exclude or update countries across ad groups. |
| `reddit_ads_list_interests` | Fetch valid Reddit interest taxonomy slugs prior to setting `--interests`. |
| `reddit_ads_list_audiences` / `reddit_ads_create_audience` | List or create API-supported custom audiences (`CUSTOMER_LIST` or `LOOKALIKE` with `--source-audience-id`). |
| `reddit_ads_add_audience_users` | Upload SHA-256 hashed emails or MAIDs via top-level `PATCH /custom_audiences/{audienceId}/users` (one column type per call). |
| `reddit_ads_manage_pixel` | `--list`, `--pixel-id <id> --last-fired`, or `--pixel-id <id> --code`. |
| `reddit_ads_send_conversion` | Send CAPI v3 events (`--pixel-id`, `--event-type`, `--click-id`, `--conversion-id`, `--value`, `--currency`, `--test-id`). |
| `reddit_ads_get_reports` / `pull_reddit_ads` | Entity breakdown reports (`--entity-type CAMPAIGN\|AD_GROUP\|AD`, `--entity-ids`, `--start-date`, `--end-date`, `--breakdowns`) and DB metric sync (`--days N` or `--start-date`/`--end-date`). |
| `cleanup_reddit_empty_campaigns` | Backend script (`apps/ppc-backend/scripts/cleanup_reddit_empty_campaigns.py`): dry-run orphan shell detector (`--account-id`, `--connection-id`, `--org-id`, `--include-archived`, `--apply`). |

---

## Custom Audiences (API v3 Boundaries)

- **Creatable via API**:
  1. `CUSTOMER_LIST`: `POST /ad_accounts/{accountId}/custom_audiences` with `{"data": {"name": "...", "type": "CUSTOMER_LIST"}}`, followed by top-level `PATCH /custom_audiences/{audienceId}/users` (`{"data": {"action_type": "ADD", "column_order": ["EMAIL_SHA256"], "user_data": [[hash]]}}`). Requires `1,000+` consented rows (25 min for LiveRamp; use API above 1M UI cap). If no CRM/ABM seed is connected (`sync_audience` / `build_abm_audience`), state that no seed list is connected yet - never claim Reddit's API cannot upload customer lists.
  2. `LOOKALIKE`: Requires `--source-audience-id` (`1,000+` matched users on customer-list seed or `10,000+` on website retargeting seed).
- **UI-Only (NEVER retry via API)**:
  - Website retargeting (`PIXEL_EVENTS`, `50+` users, 1-90d lookback) and Engagement retargeting (`ENGAGEMENT`, `POST_ENGAGEMENT`, `CRM_EMAIL`, `CRM_MAID`) return `400 Bad Request` on `POST /custom_audiences`. Direct the user to create website retargeting audiences in Reddit Ads Manager (`Audience Manager -> New Audience -> Custom audience -> Website retargeting`).

---

## Conversions API (CAPI v3) & `rdt_cid` Persistence

- **Endpoint**: `POST https://ads-api.reddit.com/api/v3/pixels/{pixel_id}/conversion_events` (uses `REDDIT_CONVERSION_ACCESS_TOKEN`, falling back to `REDDIT_ACCESS_TOKEN`, plus a unique `User-Agent: <org>:<app>:<version> (by /u/<reddit-username>)`). Resolve the account's `a2_...` pixel ID dynamically at runtime.
- **Event `tracking_type` Mapping**: `PageVisit -> PAGE_VISIT`, `ViewContent -> VIEW_CONTENT`, `Search -> SEARCH`, `AddToCart -> ADD_TO_CART`, `AddToWishlist -> ADD_TO_WISHLIST`, `Purchase -> PURCHASE`, `Lead -> LEAD`, `SignUp -> SIGN_UP`, `Custom -> CUSTOM` (with `type.custom_event_name`).
- **Rate Limits**: Up to 1,000 events/request, 1,000 requests/sec, and 10,000 events/sec (check `RateLimit-Policy` / `RateLimit` headers on standard Ads API endpoints).

```json
{
  "data": {
    "test_id": "<REDDIT_EVENTS_TEST_ID>",
    "events": [
      {
        "click_id": "<REDDIT_CLICK_ID>",
        "event_at": 1768488000000,
        "action_source": "WEBSITE",
        "event_source_url": "https://example.com/checkout?rdt_cid=<REDDIT_CLICK_ID>",
        "type": { "tracking_type": "PURCHASE" },
        "metadata": {
          "conversion_id": "<REDDIT_CONVERSION_EVENT_ID>",
          "currency": "USD",
          "value": 99.99
        },
        "user": {
          "email": "<CONSENTED_SHA256_EMAIL>",
          "uuid": "<_rdt_uuid>",
          "ip_address": "<CONSENTED_IP>",
          "user_agent": "<BROWSER_USER_AGENT>"
        }
      }
    ]
  }
}
```

Persist `rdt_cid` on landing pages (`new URLSearchParams(window.location.search).get('rdt_cid')`) in a first-party cookie (`SameSite=Lax; Secure; Path=/` for same-host handlers; when checkout or API handlers live on a sibling subdomain such as `checkout.example.com` or `api.example.com`, set `Domain=.example.com; SameSite=None; Secure; Path=/`, send cross-origin `fetch` requests with `credentials: 'include'` or `XMLHttpRequest` calls with `xhr.withCredentials = true`, and configure the sibling API - including `OPTIONS` preflight responses for checkout requests - to allow the exact landing-page origin via `Access-Control-Allow-Origin: https://<landing-origin>` rather than `*` alongside `Access-Control-Allow-Credentials: true`). Whenever requests target a different root domain or `rdt_cid` is stored in `localStorage`, explicitly forward `rdt_cid` as a URL parameter, hidden form field, or JSON request body property on checkout and lead submissions so server-side handlers receive the stored value and attach it as `click_id`.

---

## Creative Specs (2026) & Native Generation Rules

- **Image Specs**: `1200x628+` (`1.91:1` / `16:9`), `1200x1200` (`1:1`), or `1200x1500` (`4:5` mobile-first); JPG/PNG `<=20MB`. Carousel: 2-6 consistent cards (`<=20MB` static, `<=3MB` GIF). Thumbnails: `400x300` recommended (`<=500KB`).
- **Video Specs**: `720p-1080p` (`1:1`, `4:5`, `16:9`, `4:3`), MP4/MOV (no ProRes), `<=1GB`, `<=30fps`, `5-30s` sweet spot (up to 15 min standard), **burned-in captions mandatory** for sound-off feeds.
- **Copy Limits**: Headline `<=100` chars recommended (`<=80` for free-form); free-form body up to `40,000` chars; destination URL `<=268` chars; display URL `<=100` chars matching destination domain.
- **Native Aesthetic & AI Disclosure**:
  - Do NOT bake headlines, CTA buttons, logos, or glossy corporate watermarks into Reddit images (`--negative-prompt "no text overlays, no CTA buttons, no logos, no watermarks, no corporate branding, no stock photo feel"`). Use authentic UI screenshots, diagrams, or casual 15-30s product walkthroughs.
  - Run `synthetic-media-disclosure` before shipping any substantially AI-generated visual or synthetic voice (depicting real people without disclosure is prohibited).

---

## Environment & Nango OAuth Reference

- Auto-injected env vars (`platform="REDDIT"`): `REDDIT_ACCESS_TOKEN`, `REDDIT_REFRESH_TOKEN`, `REDDIT_CLIENT_ID`, `REDDIT_CLIENT_SECRET`, `REDDIT_AD_ACCOUNT_ID`, `REDDIT_PIXEL_ID`.
- Required Nango `reddit` scopes (with `duration=permanent` refresh enabled): `identity`, `adsread`, `adsedit`, `adsconversions`, `history`, `read` (`read` is required for creating promoted posts).
