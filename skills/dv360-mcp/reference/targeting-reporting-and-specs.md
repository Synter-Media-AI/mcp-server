# DV360 Targeting, DBM Reporting, CTV Isolation & Creative Specs

## Line Item Types & Bid Strategies

### Line Item Types (`--line-item-type`)
Match `--line-item-type` to the creative format at creation time (a display line item cannot serve video):
- `LINE_ITEM_TYPE_DISPLAY_DEFAULT`: Standard display/banner prospecting (script default).
- `LINE_ITEM_TYPE_DISPLAY_MOBILE_APP_INSTALL`: App-install display.
- `LINE_ITEM_TYPE_VIDEO_DEFAULT`: In-stream / CTV video (Hulu, Disney+, YouTube, OLV).
- `LINE_ITEM_TYPE_VIDEO_MOBILE_APP_INSTALL`: App-install video.
- `LINE_ITEM_TYPE_AUDIO_DEFAULT`: Programmatic audio.

### Bid Strategies (`--bid-type`)
- `fixed`: Fixed CPM via `--bid-amount` (`4.50` = `$4.50` CPM) **or** `--bid-amount-micros` (never pass both). Default for PG/PMP deals, awareness/reach flights, and new line items without conversion history (**never conversion-bid awareness line items**).
- `performance_goal`: Auto-bid toward line-item `--performance-goal-type` and `--performance-goal-amount-micros` once verified signal exists.
- `maximize_spend`: Auto-bid to pace full flight budget against `--performance-goal-type`.

---

## Targeting Types & Hulu / Disney+ DRAX CTV Setup

| Targeting Type | Purpose |
|----------------|---------|
| `TARGETING_TYPE_GEO_REGION` | Country, state, city, DMA |
| `TARGETING_TYPE_DEVICE_TYPE` | `DEVICE_TYPE_CONNECTED_TV`, mobile, desktop, tablet |
| `TARGETING_TYPE_EXCHANGE` | Exchange selection (include **Disney DRAX** for Hulu, Disney+, ESPN+, ABC, Freeform, FX, NatGeo) |
| `TARGETING_TYPE_CONTENT_GENRE` | Comedy, drama, live sports (prefer genre targeting over narrow show lists on CTV) |
| `TARGETING_TYPE_AUDIENCE_GROUP` | First-party and third-party audience segments |
| `TARGETING_TYPE_CHANNEL` / `URL` / `KEYWORD` | Publisher channels, domain allow/blocklists, contextual keywords |
| `TARGETING_TYPE_VIEWABILITY` | Active View minimum viewability floor (keep predicted Active View `>= 70%`) |

### Mandatory Competitor Line-Item Isolation
Never blend competitor search intent, competitor domain affinity, and broad category audiences inside one Line Item. Split under the parent IO into dedicated line items:
1. `LineItem_Competitor_Search_Intent` (Google Search competitor query intent)
2. `LineItem_Competitor_Website_Affinity` (competitor domain/app affinity)
3. `LineItem_InMarket_Category` (broad category segments + strict brand/domain exclusion lists)

---

## Async DBM Reporting (`pull_dv360`) & Rate Limits

- **Async DBM v2 flow**: Submits query -> polls `queryId` (5-60s) -> reads CSV from GCS.
- **Core metrics**: `METRIC_IMPRESSIONS`, `METRIC_CLICKS`, `METRIC_MEDIA_COST_ADVERTISER`, `METRIC_REVENUE_ADVERTISER`, `METRIC_ACTIVE_VIEW_VIEWABLE_IMPRESSIONS`.
- **Dimensions**: `FILTER_ADVERTISER`, `FILTER_INSERTION_ORDER`, `FILTER_LINE_ITEM`.
- **Quotas**: DV360 REST API `10 QPS/project`; DBM Reporting `200 queries/min` (use `dv360-sdf-bulk-ops` for 1,000+ entity edits).

---

## 2026 CTV / Video Creative Specs & AI Disclosure

| Field | Programmatic CTV / Video Baseline |
|---|---|
| Format & Aspect | MP4 (H.264), `16:9`, `1080p` ready-to-serve (`<= 1 GB`), `:15` or `:30` non-skippable |
| Serving Tag & Audio | VAST 2.0 (no VPAID); `48 kHz >= 192 kbps` sound-on |
| Frequency Cap | 3-5 exposures/week set at the IO level |

**Synthetic-voice & AI policy**: Comply with NY synthetic-performer disclosure law (effective Jun 9, 2026), embed C2PA content credentials on generated assets, never clone real third-party voices, and run `synthetic-media-disclosure` before trafficking AI-generated creative.
