---
name: meta-draft-campaign-builder
description: "Build complete Meta campaign, ad set, and ad hierarchies strictly in PAUSED state by merging Google Sheets templates with Google Drive creatives. Use when a media buyer asks to assemble a paused Meta draft campaign from constant, variable, and ad-element spreadsheets plus a Drive creative folder; do not use to activate live ad spend or launch multi-platform campaigns."
---

# Meta Draft Campaign Builder

Assemble a media buyer's standing **Constant inputs** Google Sheet, per-campaign **Variable inputs** Google Sheet, **Ad elements** Google Sheet, and **Google Drive creative folder** into a complete, verified **PAUSED** Meta campaign → ad set → ad tree ready for native Ads Manager review.

## Non-Negotiable Hard Rule: Nothing Goes Live

- Pass **`--status PAUSED`** explicitly on **every** level created (campaign, ad set, **and** ad). Meta has no API UI-draft object - this skill creates real paused objects visible in Ads Manager under `Filter: Off` (state this clearly on first build).
- **NEVER call** `meta_ads_enable`, `enable_campaign`, `meta_ads_activate_campaign`, or set `status=ACTIVE` on any entity - even if the user says `"publish the campaign"` (here, "publish" means create paused entities; live activation requires a separate explicit instruction through `campaign-creation-protocol`).

## Inputs & Four Required Sources

| # | Source | Scope | Contents |
|---|---|---|---|
| `0` | **Constant inputs** GSheet | Standing workspace template (check memory first; if absent, ask once and save) | House objective, optimization goal, billing event, bid strategy, age/gender, placements, pixel + conversion event, naming, UTM policy |
| `1` | **Variable inputs** GSheet | Per-campaign | Campaign name, budget, flight dates, geo, audiences |
| `2` | **Ad elements** GSheet | Per-campaign | Primary text, headlines, descriptions, CTA, landing page URL |
| `3` | **Google Drive folder / file** | Per-campaign | Creative images / videos (ingested server-side; never download manually) |

If Source `0` is unreachable or any required field (budget, conversion event, landing URL) is missing across all sheets, **STOP** - never substitute platform defaults silently.

## Execution Workflow

1. **Confirm Target Ad Account First:** Call `list_connected_accounts()` and confirm exact `account_id` + account name with the user before reading or building.
2. **Read & Merge All Three Sheets (`variable > ad elements > constant`):**
   - Call `read_google_sheet(url="...")` on Sources `0`, `1`, and `2` (case-insensitive synonym header mapping; normalize `$`/`,` budgets, ISO 8601 dates, geo/audience lists, and ODAX objective enums: `OUTCOME_AWARENESS`, `OUTCOME_TRAFFIC`, `OUTCOME_ENGAGEMENT`, `OUTCOME_LEADS`, `OUTCOME_APP_PROMOTION`, `OUTCOME_SALES`; bid strategies: `LOWEST_COST_WITHOUT_CAP`, `LOWEST_COST_WITH_BID_CAP`, `COST_CAP`, `LOWEST_COST_WITH_MIN_ROAS`; billing: `IMPRESSIONS`, `LINK_CLICKS`).
   - Display the **Merged Spec Table** (`Field | Value | Source | Override Note`) surfacing every override explicitly, and check `special_ad_categories` (`HOUSING`, `CREDIT`, `EMPLOYMENT`).
3. **Run Mandatory Pre-Build Gates:** Call `inspect_script` on target scripts and load `campaign-creation-protocol`, `meta-ads-mcp`, and `ad-policy-compliance`. Obtain explicit build approval (`approval: required`).
4. **Build Strictly `PAUSED`:**
   - **Path A (single creative, 1 ad):** `execute(script="meta_ads_create_campaign_hierarchy", args=["--campaign-name", ..., "--objective", ..., "--daily-budget", ..., "--optimization-goal", ..., "--billing-event", ..., "--countries", ..., "--age-min", ..., "--age-max", ..., "--pixel-id", ..., "--conversion-event", ..., "--start-time", ..., "--end-time", ..., "--page-id", ..., "--message", ..., "--headline", ..., "--description", ..., "--link", ..., "--call-to-action", ..., "--image-url", "<Drive file URL>", "--status", "PAUSED", "--account-id", "<confirmed account>"])`.
   - **Path B (multi-creative or Drive folder PAC):** Run `meta_ads_create_campaign --status PAUSED`, `meta_ads_create_adset --campaign-id <id> --status PAUSED`, and `meta_ads_create_ad --adset-id <id> --status PAUSED --gdrive-folder-url "<Drive folder URL>"` (warn user that filenames route `feed`/`stories`/`reels`/`landscape`/`general`, subfolders are skipped, and surface all `warnings` + `skipped` items verbatim).
5. **Read Back & Prove `PAUSED` State:** Call `get_ad_readback(...)` / `meta_ads_get_adset` / `meta_ads_get_creative` to verify `PAUSED` at all 3 levels, non-null creative hash/video ID, exact landing URL, and UTM tags. If anything returned `ACTIVE`, pause it immediately and disclose that it happened.
6. **Hand Off & Stop:** Deliver entity IDs + `PAUSED` statuses, Ads Manager deep link, merged-spec table, Drive `warnings`/`skipped`, and pending items - never prompt `"ready to go live?"`. Apply post-review edits in place (`meta_ads_update_campaign`, `meta_ads_update_adset`, `meta_ads_update_ad`, `meta_ads_update_ad_copy`) keeping `PAUSED`.

## Error Recovery

- **Google Drive disconnected:** Direct user to `https://syntermedia.ai/settings/credentials`.
- **Null creative on created ad or invalid objective/goal pair:** Keep paused, surface exact cause (`meta-ads-mcp`), and re-attach - never guess enums by trial and error.

## Output Deliverable

Return the verified `media_plan` handoff: 3-level `PAUSED` ID table, Ads Manager review URL, source-attributed merged spec, and verbatim Drive ingestion logs.
