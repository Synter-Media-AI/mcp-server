# Spotify Ads v3 Setup, Specifications & Quality Guardrails

## Campaign Hierarchy & Objectives

- **Hierarchy:** `Business` → `Ad Account` → `Campaign` (objective, schedule) → `Ad Set` (budget, targeting) → `Ad` (audio + companion image + logo) → `Assets`.
- **Key difference:** Budget is configured at the **ad set** level (`--daily-budget`), not the campaign level.

### Legacy Objective Reference vs v3 Delivery Goal Groups

| v3 `--delivery-goal-group` | Legacy Objective | Description / Bid Strategy |
|---|---|---|
| `AWARENESS` | `REACH` / `IMPRESSIONS` | Maximize unique listeners or impressions (CPM) |
| `WEBSITE_TRAFFIC` | `CLICKS` / `WEB_TRAFFIC` | Drive website visits (CPC, CPM, or COST_PER_RESULT) |
| `APP_PROMOTION` | `APP_INSTALLS` | Optimize for mobile app installs (COST_PER_RESULT) |
| `ENGAGEMENT_ON_SPOTIFY` | - | Drive streams and artist follows |
| `LEAD_GEN` | - | Capture lead generation actions |

---

## Ad Categories (Required on Ad Set)

The `category` field is mandatory for ad approval. Discover the advertiser's actual v3 category via `GET /ad_categories?q=<keyword>` or `--list-categories <keyword>` and preserve the returned ID with the campaign brief.

| Example Category ID | Name | Use For |
|---|---|---|
| `ADV_32_267` | Technology - Computer Software | SaaS, software tools |
| `ADV_32_266` | Technology - Apps | Mobile apps |
| `ADV_32_271` | Technology - Web Hosting and Cloud Computing | Cloud/hosting platforms |
| `ADV_32_272` | Technology - Website Design and Management Services | Web services |
| `ADV_4_25` | Business to Business - Advertising and Marketing | Ad tech, marketing tools |
| `ADV_4_27` | Business to Business - Business Software | B2B software |
| `ADV_21_187` | Media and Entertainment - Music | Music industry |
| `ADV_15_140` | Food and Drink - Food | CPG, food brands |

---

## Asset, Copy & CTA Specifications (v3)

| Asset / Field | Format / Limit | Notes |
|---|---|---|
| Audio Ad | MP3, OGG, WAV; 15s or 30s; max 1MB | `asset_subtype: USER_UPLOADED_AUDIO` |
| Video Ad | Video + companion image; 15s or 30s | Supported on video placements |
| Companion Image | PNG, JPG; 640×640 px (square); max 200KB | Displayed alongside audio ad |
| Logo | PNG, JPG; square | **Required in v3** (`--logo-image` or `--logo-url`) |
| `advertiser_name` | 2-25 characters | Displayed on player card |
| `tagline` | 2-40 characters | Displayed in CTA card |
| `name` | 2-200 characters | Internal entity name |

**Allowed v3 CTA Enum Values:**
`APPLY_NOW`, `BOOK_NOW`, `BUY_NOW`, `BUY_TICKETS`, `CLICK_NOW`, `DOWNLOAD`, `FIND_STORES`, `GET_COUPON`, `GET_INFO`, `GET_OFFER`, `INSTALL_NOW`, `LEARN_MORE`, `LISTEN_NOW`, `MORE_INFO`, `ORDER_NOW`, `PRE_SAVE`, `SAVE_NOW`, `SHARE`, `SHOP_NOW`, `SIGN_UP`, `SUBSCRIBE`, `VISIT_PROFILE`, `VISIT_SITE`, `WATCH_NOW`.

---

## Targeting Endpoints & Metrics Reference

### Targeting Dimensions

| Category | API Endpoint | Notes |
|---|---|---|
| Genres | `GET /targets/genres` | Pop, Hip-Hop, Rock, Electronic (`--genres`) |
| Artists | `GET /targets/artists` | Listener affinity to specific artists |
| Playlists | `GET /targets/playlists` | Contextual playlist targeting |
| Interests | `GET /targets/interests` | Listener interest segments |
| Languages | `GET /targets/languages` | Listener language |
| Geo | `GET /targets/geo` | Country (`--countries`), region, DMA, city via `spotify_ads_get_geo_targets.py` |
| Demographics | Built-in | `--age-min` / `--age-max` (18-24, 25-34, 35-44, 45-54, 55+), `--genders MALE FEMALE` |
| Podcast Topics | `GET /targets/episode_topics` | Episode contextual topics |

### Reporting Metrics

| Field | Description |
|---|---|
| `IMPRESSIONS` | Total ad impressions |
| `CLICKS` | Total companion clicks |
| `SPEND` | Total spend in **standard currency units** (e.g. `1800.31` = $1,800.31, NOT micros) |
| `REACH` | Unique listeners reached |
| `FREQUENCY` | Average impressions per listener |
| `CTR` | Companion click-through rate |
| `LISTENS` | Audio ad completions |
| `COMPLETION_RATE` | Percentage of ads played to completion |

---

## Spotify Ads Quality Score & Competitor Isolation (MANDATORY)

- **Audio Quality Mechanics:**
  - Spotify scores audio ads on **Listen-Through Rate (LTR / Completion Rate)** and **Companion Banner CTR**.
  - Ads with jarring transitions, poor normalization (outside −14 dBFS), or low completion rates (<85%) lose auction efficiency in premium playlist and podcast inventory.
  - State the core differentiator within the first 5 seconds to maximize recall before drop-off.
- **Competitor Podcast & Contextual Isolation:**
  - **NEVER blend competitor brand podcast sponsorships, competitor audience segments, and broad genre clusters in one Ad Set.**
  - Split into dedicated Ad Sets by intent:
    1. `AdSet_Competitor_Podcasts` - specific industry podcasts where competitors sponsor
    2. `AdSet_Competitor_Audience_Interests` - listener interest segments aligned with competitor products
    3. `AdSet_Contextual_Genres` - broad genre awareness flights

---

## Environment Variables & Nango OAuth Setup

**Base URL:** `https://api-partner.spotify.com/ads/v3` (OAuth 2.0 Bearer token; handle HTTP `429` using `Retry-After`).

Injected automatically via `platform="SPOTIFY"`:
- `SPOTIFY_ADS_ACCESS_TOKEN`
- `SPOTIFY_ADS_REFRESH_TOKEN`
- `SPOTIFY_ADS_CLIENT_ID`
- `SPOTIFY_ADS_CLIENT_SECRET`

### Nango Onboarding Steps
1. Create an OAuth app at `https://developer.spotify.com/dashboard` and select **Ads API**.
2. Register redirect URI `https://connect.syntermedia.ai/oauth/callback`.
3. Accept Ads API Terms at `https://adsmanager.spotify.com/api-terms` (allow up to 1 hour to activate).
4. Configure Nango provider `spotify` (`spotify-ads`, OAuth2: `https://accounts.spotify.com/authorize` and `https://accounts.spotify.com/api/token`).
5. Persist the active workspace connection in `platform_connections` (`platform = 'SPOTIFY'`, `provider_account_id = 'spotify:acc_123'`, `status = 'ACTIVE'`).
