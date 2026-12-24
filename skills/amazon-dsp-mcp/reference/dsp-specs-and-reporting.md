# Amazon DSP Authentication, Reporting Dimensions & Creative Specifications

Reference guide for Amazon DSP OAuth scopes, regional endpoints, asynchronous report dimensions, connection metadata, and Streaming TV / Audio creative specifications.

---

## 1. Authentication, Scopes & Regions

Amazon DSP uses OAuth 2.0 (`https://advertising.amazon.com/ap/oa`, token endpoint `https://api.amazon.com/auth/o2/token`) managed via Nango in Synter (`AMAZON_DSP_CLIENT_ID`, `AMAZON_DSP_CLIENT_SECRET`, `AMAZON_DSP_REFRESH_TOKEN`, `AMAZON_DSP_REGION`).

### Required OAuth Scopes
- `dsp:profile:read` - List profiles and advertisers
- `dsp:campaigns:read` / `dsp:campaigns:write` - Read, create, and update orders
- `dsp:line-items:read` / `dsp:line-items:write` - Read, create, and update line items
- `dsp:reporting:read` - Request and download async DSP reports
- `dsp:audience:read` - Inspect Amazon in-market, lifestyle, and remarketing segments

### Regional Configuration & Connection Format
| Region | Marketplaces | `provider_account_id` Format |
|---|---|---|
| `na` | US, CA, MX, BR | `amzn_dsp:<PROFILE_ID>:<ADVERTISER_ID>` |
| `eu` | UK, DE, FR, IT, ES | `amzn_dsp:<PROFILE_ID>:<ADVERTISER_ID>` |
| `fe` | JP, AU, SG | `amzn_dsp:<PROFILE_ID>:<ADVERTISER_ID>` |

Always supply both context layers: `profile_id` scopes authentication (`Amazon-Advertising-API-Scope`), and `advertiser_id` scopes order/line-item/reporting operations.

---

## 2. Asynchronous Reporting Reference (`amazon_dsp_pull_metrics`)

Amazon DSP reporting runs asynchronously (`POST /dsp/reports` → poll `GET /dsp/reports/{reportId}` until `status: COMPLETED` → download CSV). `amazon_dsp_pull_metrics` handles exponential backoff automatically (up to 30 attempts, 60s max interval).

| `--report-type` | Supported `--dimensions` | Primary Diagnostic Use |
|---|---|---|
| `CAMPAIGN` *(default)* | `ORDER`, `LINE_ITEM`, `CREATIVE` | Delivery, eCPM, CTR, purchases, ROAS |
| `INVENTORY` | `ORDER`, `LINE_ITEM`, `SITE`, `SUPPLY`, `DEAL` | Supply-path & domain exclusion hygiene |
| `TECHNOLOGY` | `ORDER`, `LINE_ITEM`, `DEVICE_TYPE`, `OPERATING_SYSTEM`, `BROWSER_TYPE`, `ENVIRONMENT_TYPE` | Connected TV vs desktop/mobile/app split |
| `GEOGRAPHY` | `ORDER`, `LINE_ITEM`, `COUNTRY`, `STATE_COUNTY_REGION`, `CITY`, `DMA`, `POSTAL_CODE` | Regional/DMA performance |
| `AUDIENCE` | `ORDER`, `LINE_ITEM` | In-market vs ASIN-view vs conquest segment performance |
| `PRODUCTS` | `ORDER`, `LINE_ITEM` | Promoted vs halo ASIN attribution |
| `CONVERSION_SOURCE` | `ORDER`, `LINE_ITEM`, `CREATIVE` | Off-Amazon pixel vs Amazon retail conversion split |

**Core Metrics**: `impressions`, `viewableImpressions`, `measurableImpressions`, `clicks`, `cost`, `dpv` (detail page views), `atc` (add to cart), `totalPurchases`, `totalSales`.

---

## 3. Order Goals, Line Item Types & Creative Specs

- **Order Goals**: `AWARENESS`, `CONSIDERATION`, `CONVERSION`, `REMARKETING`.
- **Line Item Inventory Types**: `DISPLAY`, `VIDEO`, `OTT` / `STREAMING_TV`, `AUDIO`.
- **Streaming TV / Video (Prime Video, Fire TV, Twitch)**:
  - Duration: `15s`, `30s`, `45s`, or `60s`
  - Format: `16:9`, MP4/MOV (H.264/H.265), `>= 1080p`, `<= 500 MB`, **sound-on** required
- **Audio (Alexa / Amazon Music)**:
  - Duration: `10-30s`, WAV/MP3/OGG `>= 192 kbps` (`-14 dBFS RMS`), `<= 3 MB`, plus `1024x1024` companion image (`<= 750 KB`) with compliant Alexa CTA.
- **AI / Synthetic Media**: Run `synthetic-media-disclosure` and `ad-policy-compliance` before trafficking AI-generated video or voice assets.
