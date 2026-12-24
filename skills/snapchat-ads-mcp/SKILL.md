---
name: snapchat-ads-mcp
description: "Manages Snapchat Ads campaigns, cascading ad squad statuses, 9:16 media uploads, creatives, Snap Pixels, test events, and performance reports. Use when the user asks to create, pause, or enable Snapchat campaigns, build isolated ad squads, upload vertical ad media, verify Snap Pixels, or pull Snapchat reports; do not use for organic Snapchat Story posting."
---

# Snapchat Ads MCP

Create, manage, verify, and optimize Snapchat Ads (`campaign -> ad squad -> ad`) via `run_ppc_script` (`platform: "SNAPCHAT"`). Nango automatically injects `SNAPCHAT_ACCESS_TOKEN` and the selected `SNAPCHAT_AD_ACCOUNT_ID`.

## Inputs & Prerequisites

1. **Connected Snapchat Ad Account**: Selected `SNAPCHAT_AD_ACCOUNT_ID` in workspace Connections.
2. **Snap Pixel Readiness (Mandatory for Conversion Bidding)**: Goals such as `PIXEL_PURCHASE` require an active pixel ID verified via `snap_ads_list_pixels` (or created via `snap_ads_create_pixel` + verified with `snap_ads_test_event`).
3. **2026 Creative & Synthetic-Media Specs**:
   - **Video**: `9:16` (`1080x1920`), `3-6s` sweet spot (first 6s non-skip), `MP4`/`MOV` (`H.264`, `<=1 GB`), **sound-on** native pacing.
   - **Synthetic Media Gate**: Run `synthetic-media-disclosure` before shipping any AI-generated visual or cloned voice, and embed C2PA content credentials (NY synthetic-performer law effective Jun 9, 2026 + deceptive-ad rules).

## Supported Scripts & Objective Mapping

| Workflow Stage | Certified Scripts |
|---|---|
| **Campaigns** | `snap_ads_list_campaigns`, `snap_ads_create_campaign`, `snap_ads_update_campaign`, `snap_ads_pause_campaign` |
| **Ad Squads** | `snap_ads_create_adsquad`, `snap_ads_list_adsquads` |
| **Media & Creatives** | `snap_ads_upload_media`, `snap_ads_create_creative`, `snap_ads_create_ad`, `snap_ads_list_ads` |
| **Pixels & Measurement** | `snap_ads_create_pixel`, `snap_ads_list_pixels`, `snap_ads_test_event` |
| **Reporting** | `snap_ads_get_report` |

- **Canonical Objectives**: `WEB_CONVERSION` (traffic & web conversions), `BRAND_AWARENESS`, `VIDEO_VIEW`, `LEAD_GENERATION`, `CATALOG_SALES`, `ENGAGEMENT`.

## Execution & Optimization Workflow

1. **Audit Baseline Performance & Pixel Health**
   Pull `snap_ads_get_report --days 30 --level campaign` and `snap_ads_list_adsquads`, reviewing spend, swipes, swipe-up rate (`<0.40%` triggers eCPM penalties), 2s view rate, screen time (`<1.5s` instant skips starve delivery), and pixel events (`snap_ads_list_pixels`).

2. **Stage Campaign, Isolated Ad Squads & 9:16 Creatives (`PAUSED`)**
   - Default new builds to `--status PAUSED` and automatic `placement_v2` unless explicit placement restrictions are requested:
     ```json
     {
       "script_name": "snap_ads_create_campaign",
       "platform": "SNAPCHAT",
       "args": ["--name", "Q2 Web Conversions", "--objective", "WEB_CONVERSION", "--daily-budget", "100", "--status", "PAUSED"]
     }
     ```
     *(Snapchat's raw API uses micro-currency, while certified Synter scripts accept dollar amounts where documented.)*
   - **Mandatory eCPM Quality & Competitor Isolation**:
     $$\text{eCPM} = \text{Bid} \times \text{eSwipe / eCVR} \times \text{Quality Factor (Screen Time, 2s View Rate, Positive vs. Skip Actions)}$$
     NEVER blend multiple competitor lifestyle categories, lookalikes, or competitor custom audiences in one ad squad. Create dedicated `AdSquad_Competitor_[Brand]` squads with tight age/geo filters and tailored 3-6s `9:16` hooks.
   - Upload media via `snap_ads_upload_media`, assemble `snap_ads_create_creative`, and attach via `snap_ads_create_ad`.

3. **Obtain Approval & Cascade Enable/Pause Across Child Ad Squads**
   - **CRITICAL Cascade Rule**: Snapchat ad squads default to `PAUSED` - flipping a campaign `ACTIVE` alone will **not** serve while child ad squads stay `PAUSED`. Use `snap_ads_update_campaign` with `--cascade` (passed automatically by Web Agent enable/pause routing) or `snap_ads_pause_campaign --action pause|enable` after explicit user sign-off.
   - Always use certified Synter update scripts (`snap_ads_update_campaign --daily-budget ...`), which fetch-and-merge full entity objects before `PUT` (raw partial `PUT` payloads wipe unspecified Snapchat fields).

4. **Re-Pull Child Ad Squad Status Post-Write**
   Re-run `snap_ads_list_adsquads` and `snap_ads_list_ads` after enabling to verify children transitioned out of `PAUSED` - never rely on campaign-level status alone.

## Safety & Irreversible Delete Gate

- **Destructive Cleanup Warning (`--action delete` / `--action archive`)**: Snapchat implements cleanup as an irreversible **DELETE** rather than a revivable archive. Never pass `--action archive` or `--action delete` to `snap_ads_pause_campaign` unless the user explicitly asks to permanently remove the campaign; use `--action pause` for reversible stops.

## Error Recovery & Fallback

| Symptom / Error | Cause | Resolution |
|---|---|---|
| Campaign `ACTIVE` with `0` impressions | Child ad squads still `PAUSED` or swipe rate `<0.40%` | Run `snap_ads_list_adsquads`; cascade enable to child squads or refresh the first-2-second `9:16` hook. |
| `PIXEL_PURCHASE` rejected on ad squad | Missing or unverified Snap Pixel | Verify pixel ID via `snap_ads_list_pixels` and fire `snap_ads_test_event` before attaching conversion goal. |
| Partial `PUT` field loss error | Raw API call omitted full Snapchat entity | Route all edits strictly through `snap_ads_update_campaign` (fetch-merge-PUT). |

## Output Example

```markdown
### Snapchat Campaign Staged - Account `SNAPCHAT_AD_ACCOUNT_ID`
- **Campaign**: `Q2 Web Conversions` (`WEB_CONVERSION`, `$100/day`, `PAUSED`)
- **Ad Squad**: `AdSquad_Core_US_25_44` (`placement_v2`, `PIXEL_PURCHASE` verified)
- **Creative**: `9:16` (`1080x1920`, `5.2s`, C2PA credentials embedded)
- **Next Step**: Reply to approve `--cascade` activation across campaign and child ad squad.
```
