# Meta Ads Creative Specs, ABO Auction Mechanics & Error Reference

## API Version & Deprecated Patterns

- **Current Graph API target:** Synter's Meta runner targets the current supported Meta Marketing Graph API (pinned at `v25.0` in runner headers; verify live Meta Marketing API release notes when upgrading).
- **Deprecated / retired flags:** `--excluded-interests` was retired by Meta (`100 / 3858492`); legacy non-ODAX objectives (`LINK_CLICKS`, `CONVERSIONS`, `LEAD_GENERATION`) are replaced by ODAX `OUTCOME_*` objectives (`OUTCOME_TRAFFIC`, `OUTCOME_SALES`, `OUTCOME_LEADS`).

## Creative Specifications & AI Generation Rules

Verify current format limits against live Meta Ads Guide specs at build time:

| Format | Dimensions / Aspect | Max Size / Duration | Rules |
|---|---|---|---|
| Feed Square / Carousel (`2-10` cards) | `1080×1080` (`1:1`) | `30 MB` `PNG`/`JPG` | Minimal overlay text; Meta renders CTA/headline below |
| Feed Vertical | `1080×1350` (`4:5`) | `30 MB` `PNG`/`JPG` | High mobile feed share |
| Feed Landscape | `1200×628` (`1.91:1`) | `30 MB` `PNG`/`JPG` | Right column / in-article |
| Stories / Reels Static | `1080×1920` (`9:16`) | `30 MB` `PNG`/`JPG` | Full-bleed vertical; no baked-in CTA button |
| Reels / Stories / Feed Video | `9:16` (Reels/Stories), `4:5` (Feed), `16:9` (In-Stream) | `<= 4 GB` `MP4`/`MOV` H.264 + AAC (`>= 1080p`, `5-15s` sweet spot) | `0-2s` visual hook text + burned-in captions + final `2s` brand/CTA |

Copy limits: **Headline** `40 chars` recommended · **Primary Text** `125 chars` recommended · **Description** `30 chars`.

### Creative Generation (`generate_image` / `generate_video_ad.py`)
```json
{
  "script_name": "generate_image",
  "platform": "META",
  "args": [
    "--prompt", "Diverse marketing team celebrating campaign results on a large monitor showing upward graphs, bright modern office, warm natural lighting, photorealistic",
    "--size", "meta-feed",
    "--name", "Meta Feed - Team Success",
    "--negative-prompt", "no text overlays, no headlines, no CTA buttons, no watermarks, no logos, no captions"
  ]
}
```
Size presets: `meta-feed` (`1080×1080`), `meta-landscape` (`1200×628`), `meta-story` (`1080×1920`). Run `synthetic-media-disclosure` before shipping AI-generated or cloned-voice assets, and always declare `special_ad_categories` on housing, credit, or employment ads.

---

## ABO Testing, Auction Relevance & Competitor Isolation

```mermaid
flowchart TD
    S1["Testing Budget (<$10k/mo or <$300/day)"] --> S2["ABO: Equal Daily Budget per Ad Set"]
    S2 --> S3["1 Ad Set = 1 Creative Concept (Broad Geo/Demo)"]
    S3 --> S4["Day 3-5 Evaluation Window"]
    S4 -->|"0 Conv & Spend >1.5x CPA"| K["Kill Ad Set & Launch Fresh Concept"]
    S4 -->|"Profitable CPA"| SC["Scale <=20% per 24-48h (Preserve 50-Conv Learning)"]
    S4 -->|"High CTR (>1.5%) & 0 Conv"| F["Fix Landing Page / Offer / CAPI (Keep Ad)"]
```

- **Total Value equation:** $\text{Total Value} = (\text{Bid} \times e\text{CTR} \times e\text{CVR}) + \text{User Value}$. Landing in `BOTTOM_10%` / `20%` / `35%` on `quality_ranking`, `engagement_rate_ranking`, or `conversion_rate_ranking` inflates CPMs `150-300%`.
- **Competitor Conquesting Isolation:** Never combine multiple competitor interest/lookalike targets in one ad set. Build one dedicated Ad Set per competitor with specific comparison copy (`"Why teams switch from [Competitor] to [Brand]"`) to prevent negative feedback (`Hide Ad`) from crushing Quality Ranking. Graduate to CBO only above `$300-$500/day` on proven winners.

---

## API Versioning, Auth & Error Codes

- **Graph/Marketing API:** `https://graph.facebook.com/v25.0/` (latest GA as of Feb 2026); managed server-side through Synter workspace connections (`/settings/credentials`, scopes `ads_management`, `ads_read`, `business_management` - never read or pass raw tokens locally). Monitor `X-App-Usage` / `X-Ad-Account-Usage` headers (batch up to 50 calls).

| Error / Subcode | Cause | Action |
|---|---|---|
| `31` / `3858385` | **Meta Account Checkpoint** (identity/payment hold) | Direct user to Meta Ads Manager verification - **never** prompt OAuth reconnect |
| `100` / `200` | Invalid parameter, missing field, or object permission | Fix request field/object access; do **not** claim OAuth token expired |
| `190` | Expired OAuth access token | Reconnect Meta via `/settings/credentials` |
| `3` (`/adimages`) | Unreachable image URL | Upload bytes via `meta_ads_upload_image` first |
| `3` (creative) | Facebook Page not linked to ad account | Assign Page in Business Manager → Ad Accounts |
| `1885737` | Sent `--bid-strategy` without campaign budget (ABO) | Omit `--bid-strategy` on ABO or set campaign `--daily-budget` |
| `3858258` | Text-only creative on `OFFSITE_CONVERSIONS` | Attach uploaded `image_hash` or `video_id` |
| `1815857` | Missing `destination_type` / `bid_strategy` | Use current Synter create scripts |
| `17` / `368` / `80004` | Rate limit or temporary block | Back off and retry after usage header window resets |
| `2635` | Disabled ad account | Escalate to Meta Business Support |
