---
name: spotify-ads-mcp
description: "Create, target, pace, and report on Spotify Ads v3 audio, video, and podcast campaigns, ad sets, and creative assets via Synter MCP. Use when the user asks to list Spotify ad accounts, launch or pause Spotify campaigns, set genre or podcast targeting, update ad set budgets, or pull listener metrics; do not use for generating voiceover scripts or mixing audio files (use spotify-audio-ad)."
---

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

# Spotify Ads MCP

Create, manage, target, and analyze Spotify audio and podcast advertising campaigns on Spotify Ads API v3 (`https://api-partner.spotify.com/ads/v3`). For scripting, voiceover synthesis, and −16 LUFS mastering before upload, run `spotify-audio-ad` first.

## Prerequisites & Inputs

- **Workspace Connection:** Active `SPOTIFY` OAuth connection in Synter (`run_ppc_script` with `"platform": "SPOTIFY"` injects Nango OAuth tokens automatically).
- **Required Launch Inputs:**
  - Verified `--ad-account-id` and v3 `--delivery-goal-group` (`AWARENESS`, `WEBSITE_TRAFFIC`, `APP_PROMOTION`, `ENGAGEMENT_ON_SPOTIFY`, `LEAD_GEN`).
  - Ad-set `--daily-budget` (budget lives on the **Ad Set**, never the Campaign), ISO 8601 `--start-time`, `--placements` (`MUSIC`, `PODCAST`, or both), and a verified v3 `--category` ID (queried via `--list-categories <keyword>`).
  - Three v3 creative assets: 15s/30s audio (`--audio-file` or `--audio-url`), 640×640 companion image (`--companion-image` or `--companion-url`), and square brand logo (`--logo-image` or `--logo-url`), plus `--advertiser-name` (2-25 chars), `--tagline` (2-40 chars), `--clickthrough-url`, and `--cta`.

## Available Scripts

| Script | Purpose |
|---|---|
| `spotify_ads_list_accounts.py` | List businesses and ad accounts |
| `spotify_ads_list_campaigns.py` | List campaigns for an ad account |
| `spotify_ads_get_geo_targets.py` | Discover geo target IDs (regions, DMAs, cities) |
| `spotify_ads_create_campaign.py` | Create campaign shell with v3 delivery goal group |
| `spotify_ads_create_ad_set.py` | Create ad set with budget, schedule, category, and targeting |
| `spotify_ads_create_audio_ad.py` | Upload audio, companion image, and logo, then create ad |
| `spotify_ads_pause_campaign.py` | Pause or resume a campaign (`--action pause`) |
| `spotify_ads_update_budget.py` | Update ad-set daily budget |
| `spotify_ads_pull_metrics.py` | Pull daily or hourly performance metrics |

## Step-by-Step Workflow

### Step 1: Resolve Ad Account and Verify Script Schema
Inspect exact arguments via `list_available_scripts` and `inspect_script`, then list accessible accounts:
```json
{
  "script_name": "spotify_ads_list_accounts",
  "platform": "SPOTIFY",
  "args": []
}
```

### Step 2: Create Campaign Shell
Use `--delivery-goal-group` (`--objective` is deprecated in v3):
```bash
run_ppc_script spotify_ads_create_campaign \
  --ad-account-id ACC_123 \
  --name "Brand | Audio | Awareness | Q3" \
  --delivery-goal-group AWARENESS
```

### Step 3: Create Ad Set with Isolated Targeting & Budget
Verify the advertiser's v3 `--category` explicitly (never reuse an unverified default) and isolate competitor podcast, competitor interest, and broad genre targeting into separate ad sets:
```bash
run_ppc_script spotify_ads_create_ad_set \
  --ad-account-id ACC_123 \
  --campaign-id CAMP_456 \
  --name "Millennials - US - Pop Music" \
  --daily-budget 50.00 \
  --start-time 2026-02-01T00:00:00Z \
  --category ADV_32_267 \
  --placements MUSIC PODCAST \
  --countries US \
  --age-min 25 --age-max 44 \
  --genders MALE FEMALE \
  --genres pop hip-hop
```
**v3 rules:** `--placements` is mandatory; `--start-time` requires ISO 8601 datetime; age uses `--age-min` / `--age-max`; internal API budgets are micro-amounts while CLI `--daily-budget` takes standard dollars.

### Step 4: Upload Assets & Create Audio Ad
v3 requires **all three assets** (audio + 640×640 companion + square logo) via file paths or public URLs (`--audio-url`, `--companion-url`, `--logo-url`):
```bash
run_ppc_script spotify_ads_create_audio_ad \
  --ad-account-id ACC_123 \
  --ad-set-id ADSET_789 \
  --name "Brand | Warm Voice | CA" \
  --advertiser-name "Example Brand" \
  --tagline "Make every workday simpler" \
  --audio-file /path/to/audio.mp3 \
  --companion-image /path/to/companion-640x640.png \
  --logo-image /path/to/logo-square.png \
  --clickthrough-url "https://www.example.com/get-started" \
  --cta LEARN_MORE
```

### Step 5: Pull Performance Metrics or Adjust Budget/State
Spotify reports `SPEND` in **standard currency units** (e.g. `1800.31` = $1,800.31, NOT micros). Archive-by-status is removed in v3; use pause/resume only:
```json
{
  "script_name": "spotify_ads_pull_metrics",
  "platform": "SPOTIFY",
  "args": ["--ad-account-id", "ACC_123", "--start-date", "2026-01-01", "--end-date", "2026-01-31", "--granularity", "DAY", "--entity-type", "CAMPAIGN"]
}
```

## Safety & Approval Gates

- **Draft/Paused First:** Create campaigns and ad sets in a paused/scheduled state and present the account ID, ad-set daily budget, targeting summary, category ID, and clickthrough URL for explicit user approval before enabling live spend.
- **Budget Edits:** Confirm whether the user is updating a specific `--ad-set-id` daily budget (`spotify_ads_update_budget`) before mutating spend.
- **Category & Policy Gate:** Never guess an ad category; mismatched `--category` causes ad rejection. Run `synthetic-media-disclosure` if any voiceover uses AI/cloned audio.

## Error Recovery & Fallbacks

| Error / Symptom | Cause | Recovery Action |
|---|---|---|
| `401` Unauthorized | Expired or revoked OAuth token | Trigger workspace re-authentication via Nango; do not ask for raw tokens in chat |
| `403` Forbidden | Missing Ads API scope or unaccepted terms | Verify Spotify Ads API terms acceptance (takes up to 1h after accepting) and selected `--ad-account-id` |
| `400` Invalid Request | Legacy v2 flag/ID, missing logo, or bad datetime | Re-check `inspect_script`, confirm v3 `ADV_*` category ID, ISO 8601 `--start-time`, and square `--logo-url` |
| `404` Not Found | Wrong account, campaign, or ad-set ID | Re-run `spotify_ads_list_accounts` / `spotify_ads_list_campaigns` to resolve exact IDs |
| `429` Rate Limited | Per-account rate cap reached | Respect the `Retry-After` header before retrying; do not loop tight retries |
| Empty metrics rows | Campaign paused or outside active flight dates | Check `spotify_ads_list_campaigns` status and widen `--start-date` / `--end-date` |

## Output Contract & Concrete Example

Return the resolved `ad_account_id`, created/updated `campaign_id`, `ad_set_id`, `ad_id`, configured state (paused vs active), daily budget in standard currency, or metric summary (`SPEND`, `IMPRESSIONS`, `REACH`, `LISTENS`, `COMPLETION_RATE`, `CTR`).

**Example - Pause a campaign and raise an ad set's budget after approval:**
1. Pause underperforming campaign:
   `{"script_name": "spotify_ads_pause_campaign", "platform": "SPOTIFY", "args": ["--ad-account-id", "ACC_123", "--campaign-id", "CAMP_456", "--action", "pause"]}`
2. Update winning ad set daily budget after user approval:
   `{"script_name": "spotify_ads_update_budget", "platform": "SPOTIFY", "args": ["--ad-account-id", "ACC_123", "--ad-set-id", "ADSET_789", "--daily-budget", "75.00"]}`
3. Read back `spotify_ads_list_campaigns` to confirm status and budget match.

## Reference Files

- Read references/setup-and-specs.md when looking up v3 ad category IDs, complete CTA enums, audio/companion asset specs, quality-score/competitor-isolation rules, or Nango OAuth setup.
- Companion skills: `spotify-audio-ad`, `budget-optimizer`, `campaign-health-monitoring`, `multi-channel-reporting`, `cross-platform-launcher`.
