# Amazon Ads API Regions, Reporting v3, Targeting & Creative Specs

Technical reference for Amazon Advertising API regional endpoints, required headers, Reporting v3 async polling, targeting/bidding schemas, and 2026 Sponsored Brands video/audio specifications.

---

## 1. Regional Endpoints & Injected Environment Variables

When running via `run_ppc_script` with `platform="AMAZON"`, Synter injects LWA credentials from Nango (`AMAZON_ADS_ACCESS_TOKEN`, `AMAZON_ADS_REFRESH_TOKEN`, `AMAZON_ADS_CLIENT_ID`, `AMAZON_ADS_CLIENT_SECRET`, `AMAZON_ADS_PROFILE_ID`, `AMAZON_ADS_REGION`). Direct REST calls outside `run_ppc_script` must supply explicit `Amazon-Advertising-API-ClientId` (from verified workspace connection / Doppler metadata) and `Amazon-Advertising-API-Scope` (`profileId` from `amazon_ads_list_profiles`) headers because generic OAuth HTTP wrappers inject `Authorization` only. Never hard-code tokens, secrets, or live profile IDs.

| Region Code | Marketplaces | Base Endpoint |
|---|---|---|
| `NA` | US, CA, MX, BR | `https://advertising-api.amazon.com` |
| `EU` | UK, DE, FR, IT, ES, NL, AE, IN, etc. | `https://advertising-api-eu.amazon.com` |
| `FE` | JP, AU, SG | `https://advertising-api-fe.amazon.com` |

### Required HTTP Headers
- **Entity / Campaign APIs**:
  - `Authorization: Bearer <LWA_ACCESS_TOKEN>`
  - `Amazon-Advertising-API-ClientId: <AMAZON_ADS_CLIENT_ID>`
  - `Amazon-Advertising-API-Scope: <AMAZON_ADS_PROFILE_ID>`
- **Reporting v3 (`POST /reporting/reports`)**:
  - `Authorization: Bearer <LWA_ACCESS_TOKEN>`
  - `Amazon-Advertising-API-ClientId: <AMAZON_ADS_CLIENT_ID>`
  - `Amazon-Advertising-API-Scope: <AMAZON_ADS_PROFILE_ID>`
  - `Amazon-Ads-AccountId: <AMAZON_ADS_ACCOUNT_ID>`
  - `Content-Type: application/vnd.createasyncreportrequest.v3+json`

---

## 2. Reporting v3 Asynchronous Flow & Attribution Windows

1. **Create Report**: `POST /reporting/reports` specifying `configuration.adProduct` (`SPONSORED_PRODUCTS`, `SPONSORED_BRANDS`, `SPONSORED_DISPLAY`), `groupBy`, `columns`, `reportTypeId`, `timeUnit`, and `format: "GZIP_JSON"`.
2. **Poll Status**: Poll `GET /reporting/reports/{reportId}` with exponential backoff (never tight-loop; honor `429` + `Retry-After`) until `status == "COMPLETED"` or terminal failure.
3. **Download & Parse**: Download the pre-signed `url` before expiry and check official v3 column names (e.g., `cost`, windowed `purchases7d` / `sales14d` rather than assuming legacy v2 field names).

### Attribution Windows & Report Types
- **Sponsored Products (SP)**: Supports `1d`, `7d`, `14d`, and `30d` purchase/sales columns across `campaigns`, `adGroups`, `keywords`, `targets`, `productAds`, and `searchTerm` reports.
- **Sponsored Brands (SB)**: 14-day attribution across `campaigns`, `keywords`, and `searchTerm`.
- **Sponsored Display (SD)**: 14-day attribution across `campaigns`, `adGroups`, `productAds`, and `targets`.
- **Core Calculated Ratios**: `ACoS = spend / attributed_sales`; `ROAS = attributed_sales / spend`; `DPV` = detail page views.

---

## 3. Targeting, Bidding & Placement Schemas

### Ad Product Capabilities
| Capability | Sponsored Products (SP) | Sponsored Brands (SB) | Sponsored Display (SD) |
|---|---|---|---|
| Keyword targeting (`BROAD`, `PHRASE`, `EXACT`) | Yes (`AUTO` or `MANUAL`) | Yes | No |
| Product / Category ASIN targeting (PAT) | Yes | Yes | Yes |
| Audience / Views remarketing (`T00020`, `T00030`) | No | No | Yes |
| Custom brand logo + headline / Store landing | No | Yes | No |

### Product Attribute Targeting (PAT) Expressions
`asinSameAs`, `asinCategorySameAs`, `asinBrandSameAs`, `asinPriceLessThan`, `asinPriceGreaterThan`, `asinReviewRatingLessThan`, `asinReviewRatingGreaterThan`.

### Bidding Strategies & Placement Multipliers
- **Strategies**: `LEGACY_FOR_SALES` (dynamic down-only - safest default for new builds), `AUTO_FOR_SALES` (dynamic up & down), `MANUAL` (fixed bids), `RULE_BASED`.
- **Placement Bid Adjustments**:
  ```json
  {
    "placementBidding": [
      {"placement": "PLACEMENT_TOP", "percentage": 50},
      {"placement": "PLACEMENT_PRODUCT_PAGE", "percentage": 25}
    ]
  }
  ```

---

## 4. Creative Specifications & AI Policy

- **Sponsored Brands Video**: `6-45s` (`<= 20s` recommended), `16:9`, MP4/MOV (H.264/H.265), `>= 1080p`, `<= 500 MB`, designed for muted autoplay (captions/clear visual hook required).
- **Audio (Alexa / Amazon Music)**: `10-30s`, WAV/MP3/OGG `>= 192 kbps` at `-14 dBFS RMS`, `<= 3 MB`, `1024x1024` companion image (`<= 750 KB`), approved Alexa CTAs only.
- **AI / Synthetic Media**: Run `synthetic-media-disclosure` and `ad-policy-compliance` before uploading any AI-generated visual or voice asset; Amazon moderation enforces marketplace policy on deceptive or unsubstantiated product depictions.
