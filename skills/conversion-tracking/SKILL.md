---
name: conversion-tracking
description: "Configure, verify, and troubleshoot conversion pixels, GTM/GA4 tags, and primary conversion goals across Google, Meta, LinkedIn, Microsoft, and Reddit. Use when the user asks to set up conversion tracking, diagnose 0 conversions or conversions not recording, check if a pixel is firing, or fix primary goals; do not use for measurement-gap audits (use tracking-leak-detector) or CRM uploads (use unified-conversion-sync)."
---

# Conversion Tracking Setup & Verification

Verify, diagnose, and configure conversion tracking across four distinct layers:
`business action -> browser event emitted -> GTM/pixel listener fires -> Synter server delivery -> ad platform counts it`.
A break at any single layer produces `0 conversions`; never collapse all four into "GTM is installed" or "GA4 is connected".

## Prerequisites & Inputs

Before diagnosing or modifying tracking, confirm:
1. **Connected accounts**: Active ad platform connection(s), plus GA4/GTM/PostHog where connected. If an account is missing or expired, direct the user to `/settings/credentials` rather than guessing IDs.
2. **Target landing URL & business action**: Exact URL (e.g. `/signup`, `/thank-you`) and target outcome (`SIGNUP`, `PURCHASE`, `BOOK_APPOINTMENT`, `SUBMIT_LEAD_FORM`). If setting up a new booking conversion and no confirmation URL is known, ask **one** question: `"What URL does someone land on after booking?"`
3. **Identifier disambiguation**:
   - **Customer ID**: 10-digit Google Ads account ID (`customer.id`).
   - **Conversion Tracking ID**: Separate effective ID used in `AW-XXXXXXXXXX` (`customer.conversion_tracking_setting.cross_account_conversion_tracking_id` when cross-account tracking is enabled per `conversion_tracking_status`, otherwise `customer.conversion_tracking_setting.conversion_tracking_id`).
   - **GA4 Measurement ID / GTM Container**: `G-XXXXXXXXXX` / `GTM-XXXXXXX`.

## Policy: Pixel-First, CAPI-Optional

Synter is **pixel-first**: a working client-side tag (inline `gtag`, GTM tag with `triggerCount > 0`, GA4 key-event import, Meta Pixel, LinkedIn Insight Tag, Microsoft UET, or Reddit Pixel) satisfies launch preflight (`applyPreLaunchVerdict`). Server-side CAPI (`SYNTER_CAPI_TAG_TYPE`) is an optional enhancement - never block a customer launch because CAPI is unconfigured, **except for `OPENAI_ADS` (`MANAGED_SERVICE_CAPI_PLATFORMS`)**, which has no browser pixel.

**Recommendation order:**
1. **Synter-hosted landing page** (fastest, end-to-end controlled event emission + tags) or **client-side pixel/GTM tag** on the customer's site.
2. **GA4 key-event import** for Google Ads (only when no duplicate `awct` tag fires on the same event).
3. **Server-side CAPI** as an optional match-rate enhancement (or mandatory for OpenAI Ads).

**Customer-safe phrasing** (never expose internal labels like `"Synter Pixel -> CAPI (verified)"`; follow `client-communications`):
- Internal `"Synter Pixel -> CAPI (verified)"` -> say `"Conversions for <Platform> are tracked and verified."`
- Internal `"CAPI not configured"` (non-OpenAI) -> omit; the page pixel already covers tracking.

---

## Execution Workflow

### Step 1: Reconcile Across All Connections First (Self-Serve Truth)
Never trust a single reporting surface in isolation:
1. **Product truth (PostHog / Synter DB)**: Count actual 7d and 30d business events (`checkout_completed`, `subscription_activated`, `plan_purchased`, `trial_started`, `user_signed_up`, `demo_requested`).
2. **Ad-platform reported conversions**: Pull 7d/30d conversions across Google, Meta, LinkedIn, Reddit, Microsoft, and TikTok.
3. **Classify discrepancy**: Real product checkouts with ~0 platform conversions = **attribution/goal-mapping gap**, not broken site events.
4. **Live runtime firing check**: Run `verify_website_tracking` via `run_ppc_script` (and `conversion-tracking-verifier` for headless runtime network beacons) because static HTML scraping misses tags injected by GTM or SPAs:
   ```json
   {
     "name": "run_ppc_script",
     "input": {
       "script_name": "verify_website_tracking",
       "args": ["--url", "https://example.com", "--expected-google", "AW-XXXXXXXXXX"]
     }
   }
   ```
5. **GA4 stream sanity**: Verify the linked GA4 property owns the live site's `G-XXXXXXXXXX` measurement stream.

### Step 2: Verify Google Ads Conversion Tracking ID Matches Account

> ## ⛔ THE CONVERSION ID IS NOT THE CUSTOMER ID
>
> `AW-<conversion id>` uses the account's **effective** conversion tracking ID - `customer.conversion_tracking_setting.cross_account_conversion_tracking_id` when cross-account tracking is enabled (check `customer.conversion_tracking_setting.conversion_tracking_status`), otherwise `customer.conversion_tracking_setting.conversion_tracking_id` - which is a **different number** from `customer.id`:
> ```text
> customer.id                                                               = 8518000000
> customer.conversion_tracking_setting.conversion_tracking_id               = 18163400000
> customer.conversion_tracking_setting.cross_account_conversion_tracking_id = 987654321  # effective when cross-account tracking is enabled
> ```
> Writing `AW-<GOOGLE_ADS_CUSTOMER_ID>` into GTM sends every ping to a non-existent conversion target (silent 0 conversions), while pausing `AW-<CONVERSION_TRACKING_ID>` kills live tracking.
>
> **NEVER construct an `AW-` ID manually.** Read `conversion_id` + `conversion_label` together from:
> 1. `google_ads_list_conversions` (**preferred** - parses the live snippet), or
> 2. The gtag event snippet's `send_to: 'AW-<conversion id>/<label>'`.
>
> If you cannot read the pair, **STOP**. `gtm_create_conversion_tag` rejects customer-ID substitution with `reason_code: CONVERSION_ID_IS_CUSTOMER_ID`.

### Step 3: Audit Conversion Action Status, Volume, and `primary_for_goal`

Always query `conversion_action` **without** filtering out `REMOVED` so historical removed actions are not misdiagnosed as live bugs:

```sql
SELECT conversion_action.id, conversion_action.name,
       conversion_action.status,
       conversion_action.type,
       conversion_action.category,
       conversion_action.primary_for_goal,
       conversion_action.include_in_conversions_metric
FROM conversion_action
```

> ### ⛔ NEVER PAUSE OR DEMOTE A TAG ON CONFIGURATION ALONE
>
> Before pausing a tag, demoting an action, or calling it a duplicate, pull daily conversion volume:
> ```sql
> SELECT segments.date, conversion_action.name, metrics.all_conversions
> FROM conversion_action WHERE segments.date DURING LAST_30_DAYS
> ```
> An action with real recent volume is load-bearing; a zero-volume tag with cleaner settings is not a substitute. `gtm_update_tag --pause` refuses on a conversion tag unless `--i-checked-conversion-volume` is passed.

**`primary_for_goal` bidding hygiene:**

| Keep PRIMARY | Make secondary |
|---|---|
| Verified purchase / revenue action | Engagement (video views, subscribes, scroll, time-on-site) |
| The single signup/lead/booking action you buy | Duplicate signup twins (GA4 import + gtag firing on the same event), soft milestones, and all `PAGE_VIEW` actions |

### Step 4: Enforce Booking & Category Standards
- **Schedule a Meeting / Book a Demo**: Default immediately to `category = BOOK_APPOINTMENT`, `type = WEBPAGE`, `primary_for_goal = true`, `default_value = 0` (Cal.com `/booking/confirmed`, Calendly `calendly.com/*/confirmed` or redirect, HubSpot `/meetings-booked` or `/thank-you`).
- **Hard rule on `PAGE_VIEW`**: `PAGE_VIEW` counts page loads, not business outcomes, and poisons Smart Bidding. If an action named `"Book a Demo"`, `"Meeting Booked"`, or `"Lead Submitted"` uses `PAGE_VIEW` as primary, demote it to secondary and create a replacement with `BOOK_APPOINTMENT` or `SUBMIT_LEAD_FORM`.

### Step 5: Verify Code Emission, UTMs, and Pre-Launch Gate
1. Confirm the app's real success handler emits the event once (no double-fire).
2. Ensure website-conversion campaigns carry `utm_source=<platform>` (enforced via `append_utm_params`; native lead-gen forms have no destination URL and are exempt).
3. Before launching on platform X, verify platform X's own pixel fires at runtime. Remediate Gap A (missing event tag), Gap B (`Duplicate Pixel ID`), or Gap C (baseline page-load firing) using Platform Pixels, UTM Chokepoints & Pre-Launch Gate.

### Step 6: Dual-Track Customer GTM Pixel Handoff (Synter MCP + Manual GTM + Mandatory QA)
Whenever a customer asks *"where is the tag/pixel?"* or *"how do I add this pixel to Google Tag Manager?"* (especially for Synter-managed ad seats like StackAdapt where the customer has no direct UI login):
1. **Resolve the Exact Live Pixel Identifier First (Zero Placeholders):** Look up the customer's advertiser and conversion pixel (`stackadapt_list_pixels`, `google_ads_list_conversions`, etc.) or mint a standalone count-only pixel first so you hand the customer the **exact** `uniqueKey` / `AW-` ID - never tell them to log into a Synter-managed seat they cannot access.
2. **Inspect the Live Landing Page & Published `GTM-XXXXXXX` Container First:** Check the target URL's HTML and `googletagmanager.com/gtm.js?id=GTM-XXXXXXX` for existing form embeds (e.g. HubSpot `hbspt.forms.create` `formId`), existing `dataLayer` listeners (e.g. `hubspot-form-success` + `hs-form-id`), and consent categories (e.g. OneTrust `C0004` / `ad_storage`).
3. **Deliver Both Options + Mandatory Manual QA:**
   - **Option A (Synter MCP Staging Prompt):** Provide a copy-paste Claude Code / Claude Desktop prompt that inspects `GTM-XXXXXXX` (`gtm_get_resources`), creates the exact `custom_event` / `click` trigger (`gtm_create_trigger`), creates the Custom HTML tag (`gtm_create_custom_tag`) with the resolved pixel key, and **leaves the GTM workspace UNPUBLISHED** for review.
   - **Option B (Manual GTM Step-by-Step):** Provide exact variable, trigger (including scoping filters when multiple forms share `hubspot-form-success`), and queue-safe Custom HTML tag steps (`!function(s,a,e,v,n,t,z){if(s.saq)return;...}` stub for StackAdapt - never bare `<script async>` + immediate `saq('conv', ...)` which throws `ReferenceError: saq is not defined`).
   - **Mandatory Manual Verification Checklist (Required Even After MCP Staging):** Instruct the customer to open **GTM Preview (Tag Assistant)** on the target URL, verify the conversion tag is under **Tags Not Fired** on initial page load, submit a real synthetic test conversion, verify the tag moves to **Tags Fired** on the conversion event, and confirm `HTTP 200` on the outbound pixel beacon in DevTools Network (`tags.srv.stackadapt.com/conv?cid=<uniqueKey>...` for StackAdapt) before clicking **Submit -> Publish**.

---

## Safety & Approval Gates

- **Read-only diagnosis first**: Complete Steps 1-3 before proposing any tag, GTM container, or conversion-action mutation.
- **Explicit approval required**: Obtain user confirmation before creating/editing conversion actions, changing `primary_for_goal` on volume-bearing actions, or publishing GTM containers (except demoting a clearly broken `PAGE_VIEW` primary action per Step 4).
- **Never fabricate workarounds**: Fix GTM triggers and conversion actions cleanly (`create_google_ads_conversion`, GTM tag/trigger tools) and re-verify on the live published container.

## Error Recovery & False-Negative Guardrails

- **401 / 403 / empty API reads != 0 conversions**: Classify GA4 Data API or ad-platform auth/permission failures as `unavailable` / read-access issues, never as broken tracking. Cross-check PostHog/DB and runtime beacons.
- **Google-managed `YOUTUBE_HOSTED` & `MUTATE_NOT_ALLOWED`**: Actions with `origin: YOUTUBE_HOSTED` return `type: UNKNOWN` and reject `ConversionActionService` writes with `MUTATE_NOT_ALLOWED`. Update goal biddability via `google_ads_update_conversion_goals` (`--biddable` / `--non-biddable`) instead. `MUTATE_NOT_ALLOWED` is a Google Ads resource-ownership or immutability error, not a Synter billing, subscription, credits, or payment-method problem. Never recommend adding a Synter payment method or provisioning a dedicated Google Ads account from this error. Payment-method guidance is allowed only on an explicit structured Synter billing signal (`PAYMENT_METHOD_REQUIRED` or `HTTP 402`).
- **Attribution & macro checks**:
  - Enabled `UPLOAD_CLICKS` actions with conversions prove server-side tracking is working even when browser `WEBPAGE` actions read `0`.
  - Fractional conversions (e.g. `188.945`) reflect data-driven attribution, and `allConversions > conversions` is normal (view-through/cross-device).
  - `utm_campaign={campaignname}` is valid Google Ads ValueTrack; `utm_campaign={campaign}` is broken (Microsoft macro).

## Outputs & Example

Return a structured **Conversion Tracking Verdict** containing: (1) Layer-by-layer status (Product Truth, Runtime Pixel/GTM, Server Delivery, Platform Counted), (2) Primary Goal Table (`id`, `name`, `category`, `status`, `30d all_conversions`), and (3) Staged Fixes.

**Example - Diagnosing `"Google Ads spent $1,400 with 0 conversions"`:**
1. PostHog shows 34 `trial_started` events in 30d (product truth healthy).
2. `verify_website_tracking` finds `AW-8518000000` on `https://acme.example/signup`.
3. `google_ads_list_conversions` shows `customer.id = 8518000000`, while the live Signup snippet uses `send_to: 'AW-18163400000/AbCdEfGhIjK'`.
4. **Deliverable**: Report exact ID mismatch (`AW-8518000000` customer ID wired instead of `AW-18163400000` conversion tracking ID), stage GTM tag update to `AW-18163400000/AbCdEfGhIjK` for user approval, publish after confirmation, and re-run `conversion-tracking-verifier`.

## Reference Documentation

- Google Ads Conversion Mutation Snippets & Testing Guide
- Platform Pixels, UTM Chokepoints & Pre-Launch Gate Reference
- Related skills: `conversion-tracking-verifier`, `google-ads-mcp`, `campaign-preflight`, `tracking-leak-detector`, `unified-conversion-sync`
