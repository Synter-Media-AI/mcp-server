# LinkedIn Ads Creative Specs, Rest.li Auth & Error Reference

## Creative Specifications & AI Disclosure

Verify current format limits against live LinkedIn Marketing Solutions spec docs before shipping:

### Image & Video Formats

| Format | Dimensions / Aspect | Max Size / Duration | Key Rules |
|---|---|---|---|
| Single Image Ad | `1200×628` (`1.91:1`) or `1200×1200` (`1:1`) | `5 MB` (`JPG`, `PNG`, `GIF`) | Upload with **organization** URN owner; no baked-in CTA buttons |
| Carousel Card | `1080×1080` (`1:1`), `2-10` cards | `10 MB` (`PNG`, `JPEG`) | Consistent palette/lighting across cards |
| Sponsored Video / In-Stream / CTV | `1:1` or `4:5` recommended | `<= 500 MB` `MP4`, `3s-30m` (`15-30s` sweet spot) | Sound-off default → ship burned-in captions / SRT + corner brand watermark |

### Copy Character Limits

| Element | Limit | Notes |
|---|---|---|
| Ad Name | `255 chars` | Internal label |
| Headline | `70 chars` recommended | Longer headlines truncate on mobile/single-image |
| Introductory Text | `150 chars` recommended | Up to `600` allowed on some formats; truncates ~`150` (`...see more`) |
| Description | `70 chars` | Required only when LinkedIn Audience Network is enabled |
| Message Ad | Subject `60`, Body `1500`, CTA `20` | - |
| Conversation Ad | Body `8000`, up to `5` CTAs | Optional `300×250` desktop banner |

### Creative Generation Prompts (`generate_image` / `generate_video_ad.py`)

```json
{
  "script_name": "generate_image",
  "platform": "LINKEDIN",
  "args": [
    "--prompt", "Professional B2B SaaS dashboard showing cross-platform advertising analytics, clean modern UI design, corporate blue color palette, clean negative space in the bottom-third for headline overlay",
    "--size", "linkedin-sponsored",
    "--name", "LinkedIn Sponsored - Dashboard",
    "--negative-prompt", "no text, no headlines, no CTA buttons, no watermarks, no logos, no casual or consumer imagery"
  ]
}
```
- Sizes: `linkedin-sponsored` (`1200×628`) or `linkedin-square` (`1080×1080`).
- **EU political-ad consent:** Never blanket-set `politicalIntent` (`POLITICAL`, `NOT_POLITICAL`, `NOT_DECLARED`) on EU-targeted ads without explicit advertiser confirmation.
- **Synthetic-media policy:** Run `synthetic-media-disclosure` before shipping AI-generated visuals or cloned-voice audio.

---

## Versioned API, Auth, Rest.li 2.0 & Deprecated Patterns

- **Auto-injected env vars (`platform="LINKEDIN"`):** `LINKEDIN_ACCESS_TOKEN`, `LINKEDIN_REFRESH_TOKEN`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_AD_ACCOUNT_ID`.
- **Required Nango scopes (separate chips):** `r_ads`, `rw_ads`, `r_organization_social`, `w_organization_social`, `r_ads_reporting`, `openid`, `profile`, `email`. On `403 FORBIDDEN` post creation, read `missing_scopes` from `get_organic_publishing_readiness` first. Only when a required scope is really missing, render `get_connect_link(platform, action="update")` in the product; never ask by email or Slack.
- **Versioned `/rest/*` headers & deprecated endpoints:** Pass `X-Restli-Protocol-Version: 2.0.0` and the shared runtime `LinkedIn-Version` constant (pinned at `202601` in legacy scripts; update when sunset causes `NONEXISTENT_VERSION`). Legacy unversioned `/v2/adCreativesV2` endpoints are deprecated in favor of `/rest/adAccounts/{adAccountId}/creatives`.
- **Rest.li 2.0 manual query encoding** (never pass complex types via `params=dict` to avoid double-encoding):
  - `dateRange=(start:(year:2026,month:1,day:1),end:(year:2026,month:1,day:31))`
  - `accounts=List(urn%3Ali%3AsponsoredAccount%3A<account_id>)` (URL-encode URNs inside `List()`).
- **Rate limits:** `500 req/min` per app, `100 req/min` per member token; use bulk scripts and exponential backoff on `429`.

---

## Error Reference

| Error / Code | Root Cause | Resolution |
|---|---|---|
| `401` | Expired / invalid OAuth token | Re-authenticate LinkedIn via `/settings/credentials` |
| `403` (`w_organization_social`) | Missing org social scope for DSC post | Reconnect LinkedIn in Nango with `w_organization_social` |
| `403` (`partnerApiDmpSegments`) | Account lacks private streaming DMP scope | Switch immediately to `linkedin_ads_upload_audience_csv` (`LIST_UPLOAD`) |
| `404 NOT_FOUND` on post create | Async image upload still processing | Wait `2s` and retry once |
| `429` / `CircuitBreakerOpen` (`503`) | Per-token rate limit or open breaker | Wait `retry_after_seconds` (~60s), retry once; never spray `call_http_api` |
| `NONEXISTENT_VERSION` | Sunset `Linkedin-Version` | Update shared runtime version constant |
| `QUERY_PARAM_NOT_ALLOWED` | Unsupported `sortBy` / `search.campaignGroup` | Use `linkedin_ads_list_campaigns --no-analytics` and filter client-side |
| `ILLEGAL_ARGUMENT` | Unencoded URN in `List()` or `--audience-id` slow fallback | URL-encode URNs; pass resolved `--segment-urn` |
| `CTA_REQUIRED_FOR_LEAD_GEN` | Used `callToAction` on `LEAD_GENERATION` | Use `leadgenCallToAction` + `urn:li:adForm:{id}` |
| `Content not owned by author` | Image uploaded with `sponsoredAccount` owner | Upload image with `urn:li:organization:<ORG_ID>` owner |
| `422 dscAdType` | Sent read-only field in `adContext` | Pass only `adContext.dscAdAccount` |
