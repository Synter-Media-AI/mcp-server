---
name: unified-conversion-sync
description: "Map, hash, deduplicate, and upload server-side and offline conversion events across Google, Meta, X, Reddit, and TikTok conversion APIs. Use when the user asks to send server-to-server conversions, bulk-import CRM closed-won deals, configure cross-platform event mappings, or check offline sync health; do not use for client-side browser pixel installation (use conversion-tracking)."
---

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

# Unified Conversion Sync

Synchronize server-side (CAPI/S2S) and offline CRM conversion events across Google Ads, Meta, X, Reddit, and TikTok with SHA-256 PII hashing and `event_id` deduplication.

## Prerequisites & Inputs

1. **Tool Resolution**: Run `list_available_scripts` and `inspect_script` first to confirm the certified conversion upload script and flags in the active workspace.
2. **Connected Destinations**: Verify active OAuth / CAPI credentials and destination conversion actions or pixel IDs for each target platform (`google`, `meta`, `x`, `reddit`, `tiktok`).
3. **Required Event Fields**:
   - `event_name` (mapped internal event such as `purchase`, `lead`, `signup`)
   - `event_id` (deterministic unique ID, e.g., CRM deal ID or order ID, for deduplication)
   - `timestamp` (ISO 8601 UTC, within platform lookback windows - max 90 days for Google `gclid`)
   - At least one match key: click ID (`gclid`, `fbclid`, `twclid`, `rdt_cid`, `ttclid`) and/or consent-cleared PII (`email`, E.164 `phone`).

## Supported Platforms & Registered `run_ppc_script` Coverage

Use **only** registered `run_ppc_script` scripts (verified via `list_available_scripts` / `inspect_script`). If a target platform or mode (test vs live) has no registered `run_ppc_script` equivalent, **stop `run_ppc_script` syncing for that platform** and route continuous server-to-server forwarding through `pixel-destinations` instead - never invoke unregistered scripts.

| Platform | Server-Side API | Registered `run_ppc_script` Equivalent | Supported `run_ppc_script` Modes |
|----------|-----------------|----------------------------------------|----------------------------------|
| Google Ads | Offline Conversion Import API | `google_ads_upload_offline_conversions`, `google_ads_create_conversion`, `google_ads_list_conversions`, `google_ads_get_conversion_tracking` | **Dry-run / Validate** (`--dry-run`, `--validate-only`) + **Live CSV/CRM Import** (`--csv-file`, `--csv-url`, `--csv-data`) |
| Reddit | Conversions API v3 | `reddit_ads_create_conversion`, `reddit_ads_create_test_event` | **Test** (`--test-mode` / `--test-id` or `reddit_ads_create_test_event`) + **Live Single Event** (`reddit_ads_create_conversion`) |
| Meta | Conversions API (CAPI) | `meta_ads_create_test_event`, `meta_ads_update_conversion_event` | **Test Only** (`--test-event-code` always set on `meta_ads_create_test_event`). *No registered live S2S/CSV upload script - stop `run_ppc_script` live sync and use `pixel-destinations`.* |
| TikTok | Events API | `tiktok_ads_create_test_event` | **Test Verification Only** (`--test-event-code`). *No registered live CRM batch backfill script - stop `run_ppc_script` live sync and use `pixel-destinations`.* |
| X | Conversion API (S2S) | `x_ads_create_conversion`, `x_ads_manage_web_tag` *(tag/action config only)* | **None for event upload** - *stop `run_ppc_script` event sync for X and route `twclid` Measurement API delivery via `pixel-destinations`.* |

## Execution Workflow

### Step 1: Resolve Registered Actions & Cross-Platform Mapping

Inspect destination actions and build the event mapping against the canonical schema in `references/platform-mappings-and-csv.md` (creating missing conversion actions where supported):

```bash
run_ppc_script google_ads_list_conversions
run_ppc_script x_ads_manage_web_tag --action list
```

### Step 2: Validate Delivery in Registered Test / Dry-Run Mode

Before sending any live conversion data, validate payloads using each platform's registered test or dry-run script (and **stop** `run_ppc_script` dispatch for platforms like X that have no registered event-upload script):

```bash
# Google Ads: dry-run / validate-only check on an offline CRM CSV batch
run_ppc_script google_ads_upload_offline_conversions \
  --csv-file conversions.csv \
  --conversion-action-name "CRM Purchase" \
  --validate-only \
  --dry-run

# Reddit Ads: single-event schema & hashing check in test mode
run_ppc_script reddit_ads_create_conversion \
  --pixel-id "pixel_123" \
  --event-type "Lead" \
  --external-id "lead_12345" \
  --email "prospect@company.com" \
  --test-mode \
  --test-id "TEST_SYNTER"

# Meta & TikTok: safe Events Manager test-tab verification only
run_ppc_script meta_ads_create_test_event \
  --pixel-id "1234567890" \
  --event-name "Lead" \
  --email "prospect@company.com" \
  --test-event-code "TEST_SYNTER"

run_ppc_script tiktok_ads_create_test_event \
  --pixel-code "PIXEL_123" \
  --event "SubmitForm" \
  --test-event-code "TEST_SYNTER"
```

### Step 3: Dispatch Live Events Only on Platforms with Registered Upload Scripts

After dry-run/test validation passes and user approval is confirmed for bulk backfills, execute live uploads **only** on platforms with a registered live upload script (`Google Ads` CSV import and `Reddit` CAPI). For `Meta`, `TikTok`, and `X`, stop `run_ppc_script` live dispatch and report that continuous live S2S forwarding runs through `pixel-destinations`:

```bash
# Live Google Ads CRM closed-won CSV upload (after --dry-run + user approval)
run_ppc_script google_ads_upload_offline_conversions \
  --csv-file salesforce_closed_won.csv \
  --conversion-action-name "CRM Purchase" \
  --default-currency "USD"

# Live single conversion to Reddit CAPI v3 (omit --test-mode)
run_ppc_script reddit_ads_create_conversion \
  --pixel-id "pixel_123" \
  --event-type "Purchase" \
  --external-id "order_12345" \
  --email "user@example.com" \
  --click-id "rdt_abc123" \
  --value 99.99 \
  --currency "USD"
```

### Step 4: Audit Post-Upload Conversion Health

Verify conversion action status and destination health using registered diagnostic scripts and `verify_pixel_destinations` (when `pixel-destinations` is active):

```bash
run_ppc_script google_ads_get_conversion_tracking
run_ppc_script google_ads_list_conversions
```

## Safety & Approval Gates

- **Consent & Privacy Gate**: Only transmit PII for users with valid tracking/marketing consent. Normalize (trim, lowercase) and SHA-256 hash all PII before upload; never log raw emails or phone numbers in reports.
- **Deduplication Gate**: Never generate random UUIDs on retry. Preserve the original `event_id` on platforms and pipelines that transmit a stable per-conversion deduplication key (such as Google Ads order/click-timestamp imports and `pixel-destinations` CAPI forwarding). Note: `reddit_ads_create_conversion` maps `--external-id` to `user.external_id` (user match key) and does **not** currently emit a stable `metadata.conversion_id`, so retries of `reddit_ads_create_conversion` and browser Reddit Pixel events are **not** deduplicated - do not claim Reddit event deduplication on `run_ppc_script` calls or re-send live Reddit events blindly.
- **Bulk Backfill & Unsupported-Platform Gate**: Require explicit user confirmation of row count, total conversion value, date range, and target platforms after `--dry-run` before running a live `google_ads_upload_offline_conversions` import, and stop `run_ppc_script` syncing for any platform lacking a registered live upload script.

## Error Recovery & Fallbacks

| Error Code | Root Cause | Recovery Action |
|------------|------------|-----------------|
| `MISSING_CLICK_ID` | Click ID absent on CRM record | Fall back to enhanced matching (`--email` and E.164 `--phone`) where supported |
| `INVALID_TIMESTAMP` | Event older than lookback window (>90d) | Filter expired rows out of CSV backfill and report excluded count |
| `DUPLICATE_EVENT` | `event_id` already accepted by platform | Treat as idempotent success; do not re-emit with a mutated ID |
| `RATE_LIMITED` | Provider API quota burst | Retry failed platform targets with exponential backoff using the same `event_id` |
| `INVALID_HASH` | Malformed PII digest | Trim whitespace, lowercase, ensure E.164 `+` prefix on phone, re-hash with SHA-256 |
| `TOKEN_EXPIRED` | OAuth grant stale or missing scope | Refresh via Nango or run `ad-connection-triage` before retrying |

## Output Contract & Concrete Example

Return a structured sync receipt containing:
- **Mapping & Scope**: Internal event name, mapped platform actions, date range, registered script used (or explicit stop/handoff notice where no registered `run_ppc_script` upload exists), and mode (`test-mode`, `dry-run`, or `live`).
- **Delivery Totals**: Events attempted, accepted, deduplicated, skipped (expired/unmatched/unsupported via `run_ppc_script`), and verified via post-upload readback (`angstrom_verify_output`).

**Example - Qualified Lead Sync Request Across Google, Reddit, and Meta:**
1. Run `google_ads_upload_offline_conversions --csv-file leads.csv --conversion-action-name "Qualified Lead" --validate-only --dry-run`, `reddit_ads_create_conversion --pixel-id "pixel_123" --event-type "Lead" --external-id "lead_12345" --email "prospect@company.com" --test-mode`, and `meta_ads_create_test_event --pixel-id "1234567890" --event-name "Lead" --email "prospect@company.com" --test-event-code "TEST_SYNTER"` to verify schema and hashing.
2. After user approval, execute live `google_ads_upload_offline_conversions` (without `--dry-run` / `--validate-only`) and live `reddit_ads_create_conversion` (without `--test-mode`), stop `run_ppc_script` live dispatch for Meta (routing live Meta CAPI forwarding to `pixel-destinations`), and confirm Google tracking status via `google_ads_get_conversion_tracking`.

## Reference Files

- references/platform-mappings-and-csv.md - Bulk CSV schema, enhanced matching matrix, default event mapping JSON, per-platform credentials, and deduplication receipt format.
- Bundled standalone CLI modules (`scripts/` folder, offline reference only - do not pass to `run_ppc_script`): `bulk_import.py`, `check_sync_status.py`, `configure_mapping.py`, `generate_sync_report.py`, `platform_conversion_adapters.py`, `send_conversion.py`.
