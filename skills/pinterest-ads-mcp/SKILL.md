---
name: pinterest-ads-mcp
description: "Manages Pinterest Ads campaigns, ad groups, promoted Pin ads, campaign budgets, competitor keyword isolation, and 30-day performance reports. Use when the user asks to create or pause Pinterest campaigns, build ad groups, promote Pins for web conversions, update Pinterest budgets, or pull Pinterest Ads metrics; do not use for organic Pinterest board management."
---

# Pinterest Ads MCP

Create, inspect, optimize, and pause Pinterest Ads campaigns (`Campaign → Ad Group → Ad`) through `run_ppc_script` with `platform="PINTEREST"`. Synter injects Nango OAuth credentials and the selected Pinterest ad account automatically.

## Inputs & Prerequisites

1. **Connected Pinterest Ad Account** - active Pinterest connection in `/settings/credentials`. Never hard-code account or campaign IDs; list existing inventory first.
2. **Existing Pin ID & UTM Destination** - Pinterest ads promote existing Pins; confirm or obtain the Pin ID before calling `pinterest_ads_create_ad`, and use a direct UTM-tagged destination URL (no cross-domain `go/` redirects or bare generic signup pages).
3. **Conversion Tracking** - for `SALES` or `LEADS`, verify Pinterest Tag/CAPI on external sites (Synter-hosted landing pages inject configured pixels automatically).

## Supported Scripts & Objectives

| Workflow | Scripts |
|---|---|
| Campaign management | `pinterest_ads_list_campaigns`, `pinterest_ads_create_campaign`, `pinterest_ads_pause_campaign`, `pinterest_ads_update_budget` |
| Ad groups | `pinterest_ads_list_ad_groups`, `pinterest_ads_create_ad_group` |
| Ads | `pinterest_ads_list_ads`, `pinterest_ads_create_ad` |
| Reporting | `pull_pinterest_ads` |

**Valid `--objective` values:** `AWARENESS`, `CONSIDERATION`, `VIDEO_COMPLETION`, `SALES`, `LEADS`.

Pinterest [objective simplification](https://developers.pinterest.com/docs/work-with-ads/try-out-campaign-objective-type-simplification/) replaces `WEB_CONVERSION` and `CATALOG_SALES` (new ones are refused from 2027-02-01 for catalog sales and checkout or add-to-cart conversions):

- `SALES` optimizes for `CHECKOUT` or `ADD_TO_CART`; `LEADS` for `SIGNUP` or `LEAD`. Pass `--conversion-event` (and a conversion tag) on the ad group.
- `--intended-promotion-type STANDARD_AD` (default, Pins) or `CATALOG` (`SALES`/`CONSIDERATION` only). Synter cannot create product group promotions.
- Reports and existing campaigns can still show `WEB_CONVERSION` and `CATALOG_SALES`.

## Mandatory Platform, Quality & Competitor Isolation Rules

- **Budget Exclusivity:** Most Pinterest objectives use campaign budget optimization; set budgets at the campaign level and **never set both daily and lifetime budget** in the same campaign update.
- **Pin Quality & Visual Relevance:** Pinterest ranks auctions using computer vision plus engagement signals (Saves, Close-ups, Outbound Clicks, Long Clicks). Clickbait or low-contrast Pins suffer higher CPMs and throttled feed delivery.
- **Strict Competitor Isolation:** Never mix multiple competitor brands or product queries in one ad group. Create one dedicated ad group per competitor (`AdGroup_Keywords_vs_[Competitor]`) paired with `2:3` visual comparison Pins and negative keywords (`free`, `login`, `jobs`, `diy`, `promo code`).

## Step-by-Step Build & Optimization Workflow

1. **Inspect Existing Inventory & Performance (Read-Only First)**
   - Run `pull_pinterest_ads --days 30` and `pinterest_ads_list_campaigns` (plus `pinterest_ads_list_ad_groups` and `pinterest_ads_list_ads`) to inspect live structure, CTR, CPC, outbound clicks, and conversions.
2. **Create Campaign (`PAUSED` by Default)**
   ```json
   {
     "script_name": "pinterest_ads_create_campaign",
     "platform": "PINTEREST",
     "args": ["--name", "Spring Sale", "--objective", "SALES", "--daily-budget", "100", "--status", "PAUSED"]
   }
   ```
3. **Create Isolated Ad Groups & Promoted Pin Ads**
   - Build ad groups via `pinterest_ads_create_ad_group` (isolating competitor clusters) and attach verified Pins via `pinterest_ads_create_ad`.
   - **Checkpoint:** Re-list campaigns, ad groups, and ads to confirm hierarchy, single budget mode (daily *or* lifetime), Pin attachment, and UTM destination URLs before requesting activation.
4. **Optimize Budgets & Statuses (Approval Required)**
   - Reallocate spend with `pinterest_ads_update_budget` or pause underperformers with `pinterest_ads_pause_campaign` after explicit user sign-off.
   - Use `pinterest_ads_pause_campaign --action archive` **only** for permanent cleanup of stale campaigns after listing the full account (archive is not a temporary pause).

## 2026 Creative Specs & Synthetic Disclosure

- **Video Specs:** `6-15s` duration; `9:16` or `2:3` standard (`1:1` / `16:9` max-width); `MP4`/`MOV`/`M4V` `≤2 GB`; design for **sound-off, mobile-first** viewing.
- **AI & Cloned-Voice Compliance:** Subject to NY synthetic-performer disclosure rules (effective Jun 9, 2026) and deceptive-ad policy. Embed C2PA content credentials and run `synthetic-media-disclosure` before shipping any AI-generated or cloned-voice creative.

## Safety Gates & Error Recovery

- **Approval Gate:** Keep newly created campaigns `PAUSED` until the user approves budget, targeting, and creative; require explicit confirmation before `pinterest_ads_update_budget` or `--action archive`.
- **Error Recovery:** On `401`/`403`, direct the user to reconnect Pinterest in `/settings/credentials`. On `400` budget errors, confirm daily and lifetime budgets are not both populated. On missing Pin IDs, stop and ask for the Pin rather than guessing an ID.

## Output Format

Perform native provider readback (`pinterest_ads_list_campaigns`, `pinterest_ads_list_ad_groups`, `pinterest_ads_list_ads`) and run Synter Ångström output verification (`angstrom_verify_output` with same-run `tool_results`) as the final step. Report verified live status (`PAUSED`/`ACTIVE`), exact entity IDs (`account_id`, `campaign_id`, `ad_group_id`, `ad_id`, `pin_id`), provider readback values (daily or lifetime budget, objective, UTM destination, Pinterest Tag readiness), and explicitly distinguish verified live results from staged or unverified items.
