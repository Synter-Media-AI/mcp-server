# LinkedIn Ads Targeting, Matched Audiences & Conversions Reference

> **Script names below are illustrative.** Resolve the real name and its exact arguments with `list_available_scripts` and `inspect_script` before calling - several examples in this file name scripts that are not in the public catalog.

## Objectives, Bidding & Targeting Caveats

| Objective | Primary Use | Targeting Notes |
|---|---|---|
| `BRAND_AWARENESS` | Reach & impressions | All B2B facets supported |
| `WEBSITE_VISIT` | Website traffic (`contentLandingPage` required) | All B2B facets supported |
| `ENGAGEMENT` | Post engagement | All B2B facets supported |
| `VIDEO_VIEW` | Video views | Often restricted to `locations` + `interfaceLocales` on create; PATCH facets after create or use `BRAND_AWARENESS` when rich facets are required |
| `LEAD_GENERATION` | Native Lead Gen Forms | All B2B facets supported (requires Lead Gen Form) |
| `WEBSITE_CONVERSION` | Website / CAPI conversions | Requires linked enabled conversion rule |

Bidding strategies: `AUTO_BID` (recommended), `COST_CAP`, `BID_CAP`, `MANUAL_CPC`, `MANUAL_CPM`.

- **`staffCountRanges` caveat:** If `urn:li:adTargetingFacet:staffCountRanges` rejects on create (`422`), create with `locations` + `interfaceLocales` first and PATCH `seniorities`, `jobFunctions`, and company size afterward (or set in Campaign Manager).
- **Job Function Exclusions (`--exclude-job-functions`):** Valid strictly on LinkedIn Ads. Pass on `linkedin_ads_update_campaign`, `linkedin_ads_set_targeting`, `linkedin_ads_resolve_targeting --build-criteria`, or bulk spec `exclude_job_functions` (`targetingCriteria.exclude.or.urn:li:adTargetingFacet:jobFunctions`).

```json
{
  "script_name": "linkedin_ads_resolve_targeting",
  "platform": "LINKEDIN",
  "args": [
    "--job-titles", "software engineer,data scientist",
    "--skills", "python,machine learning",
    "--industries", "software,technology",
    "--companies", "google,microsoft",
    "--exclude-job-functions", "Human Resources,Support",
    "--build-criteria"
  ]
}
```

---

## Matched Audiences & `LIST_UPLOAD` CSV Fallback

Supported types: `EMAIL` (SHA-256), `COMPANY` (names/domains), `WEBSITE` (Insight Tag), `ENGAGEMENT`, `LOOKALIKE`, `VIDEO`, `LEAD_GEN_FORM`. Minimum serving floor: **300 matched active members** after all facets are AND'd (24-48h build latency).

### 1. Resolving `partnerApiDmpSegments` 403 Errors (`ACTION_REQUIRED_CSV_UPLOAD`)
Most standard `rw_ads` accounts lack LinkedIn's private `partnerApiDmpSegments` streaming scope, causing `linkedin_ads_add_audience_members` to return `error: "ACTION_REQUIRED_CSV_UPLOAD"`.
- **Preferred automated fix:** Call `linkedin_ads_upload_audience_csv`, which uses standard `rw_ads` `LIST_UPLOAD` endpoints (`POST /rest/dmpSegments?action=generateUploadUrl` + `listUploads`) to create a fresh `COMPANY_LIST_UPLOAD` or `USER_LIST_UPLOAD` segment and upload up to 300,000 rows (recommended `>=1,000` companies or `>=10,000` contacts):
  ```json
  {
    "script_name": "linkedin_ads_upload_audience_csv",
    "platform": "LINKEDIN",
    "args": [
      "--account-id", "<ACCOUNT_ID>",
      "--name", "ABM Q2 - Tech ICP",
      "--kind", "company",
      "--company-names", "Stripe,Datadog,Cloudflare",
      "--company-domains", "stripe.com,datadog.com,cloudflare.com"
    ]
  }
  ```
- Note: A streaming segment created by `linkedin_ads_create_matched_audience` cannot accept list uploads; `linkedin_ads_upload_audience_csv` creates a separate segment. Fall back to manual `csv_fallback.csv_text` upload in Campaign Manager only if the automated upload fails or `csv_fallback.csv_too_large` exceeds ~20 KB.

### 2. Attaching Audiences: Always Pass `--segment-urn` (Not `--audience-id`)
Passing `--audience-id` can hit `ILLEGAL_ARGUMENT` if the slow `/rest/dmpSegments?q=account` fallback triggers. Resolve `destinations[0].destinationSegmentId` (`urn:li:adSegment:XXXXX`) from `GET /rest/dmpSegments/{AUDIENCE_ID}` first, then pass `--segment-urn`:
```json
{
  "script_name": "linkedin_ads_set_campaign_audience",
  "platform": "LINKEDIN",
  "args": [
    "--campaign-id", "<YOUR_CAMPAIGN_ID>",
    "--segment-urn", "<YOUR_SEGMENT_URN>",
    "--account-id", "<ACCOUNT_ID>",
    "--mode", "add"
  ]
}
```
Use `audienceMatchingSegments` for `COMPANY`/`EMAIL` and `dynamicSegments` for `WEBSITE`.

### 3. Safe Exclusion `PARTIAL_UPDATE` (Preserve `include` Block!)
LinkedIn `PARTIAL_UPDATE` replaces the **entire** `targetingCriteria` object. Always `GET /rest/adAccounts/{account_id}/adCampaigns/{campaign_id}` first, merge exclusion URNs into `current_tc["exclude"]["or"]["urn:li:adTargetingFacet:audienceMatchingSegments"]`, and `POST` with `X-RestLi-Method: PARTIAL_UPDATE` carrying the complete `include` + `exclude` object so job-title/function/location targeting is never wiped.

---

## Conversion Rules, CAPI & Lead Gen Form Schemas

### Associating Conversion Rules
```json
{
  "script_name": "linkedin_ads_create_conversion",
  "platform": "LINKEDIN",
  "args": ["--conversion-id", "<CONVERSION_ID>", "--campaign-ids", "<CAMPAIGN_ID>", "--account-id", "<ACCOUNT_ID>"]
}
```

### Conversions API (CAPI) Events & Payload
Supported events: `PURCHASE`, `LEAD`, `SIGNUP`, `KEY_PAGE_VIEW`, `ADD_TO_CART`, `DOWNLOAD`, `INSTALL`, `JOB_APPLY`.
```json
{
  "conversion": "urn:lla:llaPartnerConversion:<conversion_rule_id>",
  "conversionHappenedAt": 1705330800000,
  "conversionValue": {"currencyCode": "USD", "amount": "99.99"},
  "user": {
    "userIds": [
      {"idType": "SHA256_EMAIL", "idValue": "hashed_email"},
      {"idType": "LINKEDIN_FIRST_PARTY_ADS_TRACKING_UUID", "idValue": "uuid"}
    ]
  }
}
```

### Lead Gen Form Fields
- **Auto-filled standard fields:** `FIRST_NAME`, `LAST_NAME`, `EMAIL`, `PHONE_NUMBER`, `COMPANY`, `JOB_TITLE`, `CITY`, `STATE`, `COUNTRY`, `POSTAL_CODE`, `WORK_EMAIL`, `WORK_PHONE` (up to 12 fields + 3 custom questions).
- **Custom question types:** `SINGLE_LINE_TEXT`, `PARAGRAPH_TEXT`, `SINGLE_SELECT`, `MULTIPLE_SELECT`, `HIDDEN`.
