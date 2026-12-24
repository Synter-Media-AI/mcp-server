# Platform Pixels, UTM Chokepoints & Pre-Launch Gate Reference

## Platform-Specific Tracking Requirements

### Google Ads
- Conversion Tracking ID format: `AW-XXXXXXXXXX` (read from `google_ads_list_conversions` or `send_to`, matching `cross_account_conversion_tracking_id` when cross-account tracking is enabled per `conversion_tracking_status` or `conversion_tracking_id` otherwise - never derived from `customer.id`).
- Supports GA4 imports, `WEBPAGE` gtag/GTM tags, and `UPLOAD_CLICKS` offline uploads.
- MCC accounts can share conversion actions across child sub-accounts when configured at the manager level.

### Meta Ads
- Pixel ID format: 15-16 digits; core events: `PageView`, `Lead`, `CompleteRegistration`, `Purchase`.
- Optional Conversions API (CAPI) pairs with browser `fbq` via shared `event_id` deduplication; verify delivery in Meta Events Manager.

### LinkedIn Ads
- Requires LinkedIn Insight Tag installed on the domain; conversions match via URL rules or event-specific triggers.

### Reddit Ads (v3 Conversions API)
- Pixel ID format: `a2_XXXXXXXXXXXX`; core events: `PageVisit`, `SignUp`, `Purchase`.
- Endpoint: `POST https://ads-api.reddit.com/api/v3/pixels/{pixel_id}/conversion_events`.
- Resolve `{pixel_id}` (`a2_...` form) from the connected account and live browser initialization; never copy a pixel ID across accounts or cast it to a numeric ID. Do not reject a pixel merely because the same `a2_...` identifier also matches the ad account ID.
- **Browser pixel and CAPI pixel must use the exact same ID** and shared `conversion_id` in `metadata` for deduplication (`type.tracking_type` in `UPPER_SNAKE_CASE`, `event_at` as int epoch ms, required `action_source`). See `reddit-ads-mcp` for full payload schema.

### StackAdapt
- Pixel ID format: numeric (e.g. `205303`) with `unique_key` string (e.g. `b5o0Zzg...`).
- Create via `run_ppc_script` with `stackadapt_create_pixel`.
- Snippet: `<script src="https://tags.srv.stackadapt.com/events.js" async></script>` with `saq('conv', '<unique_key>')`.
- **Page-load vs click binding**: Bare inline `saq('conv', ...)` fires on page load (use with `--url-contains` for thank-you pages). For button clicks, pass `--event-key` so the script emits a delegated listener that survives `<head>` placement and SPA hydration (never use `querySelector(...).addEventListener(...)` directly):
  ```html
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('YOUR_BUTTON_SELECTOR')) {
      saq('conv', '<unique_key>');
    }
  });
  ```
- **Revenue**: Omit `--revenue-type` for count-only conversions; pass `STATIC` + `--static-revenue` only when the conversion has a verified fixed value.
- **Campaign attach/detach**: Use `attach_stackadapt_campaign_pixel` and `remove_stackadapt_campaign_pixel` with exact `campaign_id` and `pixel_id` (never pass raw `primaryConversionTrackers` GraphQL fields or empty `conversion_pixel_ids` arrays). Verify pixel configuration in the StackAdapt UI because StackAdapt's API has no pixel read-back endpoint.

---

## Mandatory UTM Tagging on Website-Conversion Campaigns

| Campaign Type | Attribution Mechanism | UTM Requirement |
|---|---|---|
| **Website / website-conversion** (ad click -> landing page) | Landing-page form/pixel reads `utm_*` -> CRM + conversion APIs | **REQUIRED** (`utm_source=<platform>`) |
| **Native lead-gen forms** (LinkedIn/Meta on-platform forms) | In-platform click ID (`liFatId`/`fbc`) synced by lead-sync worker | **N/A** (no destination URL; pass `None`) |

Payload builders that write destination URLs enforce UTMs idempotently via `apps/ppc-backend/services/utm.py::append_utm_params`: `reddit_ads_create_post.py`, `reddit_ads_create_cbo_campaign.py`, `reddit_ads_create_ad.py`, `reddit_ads_activate_campaign.py`, `x_ads_create_website_card.py`, `linkedin_ads_create_image_ad.py`, `linkedin_ads_create_video_ad.py`, `linkedin_ads_create_image_ads_bulk.py`, `linkedin_ads_generate_campaign_bundle.py`, `linkedin_ads_update_creative.py`, `linkedin_ads_fix_utms.py`, and `_linkedin_dynamic_ads.py::build_spotlight_content` (plus campaign-activation helpers `meta_ads_activate_campaign.py`, `tiktok_ads_activate_campaign.py`, `pinterest_ads_activate_campaign.py`, `openai_ads_activate_campaign.py`, and `spotify_ads_create_audio_ad.py`). **Important**: because `append_utm_params` is a no-op whenever any `utm_source` parameter already exists on the URL, it can preserve a copy-pasted or stale `utm_source` for the **wrong platform** (e.g., `utm_source=google` on a LinkedIn or Reddit ad) - always validate that `utm_source` matches the target platform's canonical slug and overwrite/repair any mismatched `utm_source` before launch. Separately, `google_ads_set_url_suffix.py` writes the caller-supplied `final_url_suffix` directly on Google Ads campaigns, and `reddit_ads_fix_utms.py` constructs repaired URLs through `build_utm_url`.

---

## Platform-Aware Runtime Pre-Launch Gate

Do not launch a conversion campaign on platform X unless platform X's **own** pixel is verified on the landing page (GA4/GTM or another network's pixel does not count).

- `apps/ppc-backend/scripts/campaign_validator.py::_check_conversion_tracking` emits a **WARNING** (soft gate, overridable) when the target platform key (`google->google_ads`, `meta->meta_pixel`, `linkedin->linkedin`, `reddit->reddit_pixel`, `tiktok->tiktok_pixel`) is missing. Pass `skip_tracking_gate=true` only for pure awareness/reach flights. Always surface warnings to the customer before proceeding.
- **Runtime-first detection**: Static HTML regex misses tags injected by GTM, consent managers, or SPA hydration. `check_url_tracking_runtime(url)` launches headless Chromium (Playwright) to observe live pixel network beacons on the wire, falling back gracefully to static HTML inspection if Chromium is unavailable.

## Gap Remediation Recipes (`conversion-tracking-verifier`)

Run `conversion-tracking-verifier` before and after applying fixes on the live published container:

- **Gap A - Base pixel/linker present, no conversion event tag**: Ensure the conversion action exists in the ad account (`create_google_ads_conversion` if missing) to get the verified ID + label, wire the GTM conversion tag to the real business-action trigger (never All Pages), publish, and re-verify.
- **Gap B - Duplicate pixel initialization (`Duplicate Pixel ID`)**: Remove the redundant second init (typically a site-builder native pixel field in Framer/Webflow/Shopify colliding with GTM) so exactly one init remains, keeping the GTM container that owns conversion triggers.
- **Gap C - Conversion firing on baseline page load**: Repoint the GTM trigger from All Pages / pageview to the actual form-submit event or confirmation URL. If caused by an imported GA4 pageview key event, unmark/remove it as a conversion in GA4 and Google Ads, then re-verify.
