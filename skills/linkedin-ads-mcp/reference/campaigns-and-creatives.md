# LinkedIn Ads Campaigns, Bulk Operations & Creatives Reference

> **Script names below are illustrative.** Resolve the real name and its exact arguments with `list_available_scripts` and `inspect_script` before calling - several examples in this file name scripts that are not in the public catalog.

## Entity Hierarchy & Execution Surfaces

Mirror user requests in LinkedIn terms before mutating (`"1 Campaign Group, 3 Campaigns, and 6 Creatives - confirm?"`):

| Logical Role | LinkedIn Entity | API Resource / URN | Google / Meta Equivalent |
|---|---|---|---|
| Folder, run dates & total budget | **Campaign Group** | `adCampaignGroups` (`urn:li:sponsoredCampaignGroup:{id}`) | Google / Meta **Campaign** |
| Targeting, daily budget, bid & objective | **Campaign** | `adCampaigns` (`urn:li:sponsoredCampaign:{id}`) | Google **Ad Group** / Meta **Ad Set** |
| Served ad unit | **Creative** | `/rest/adAccounts/{id}/creatives` (`urn:li:sponsoredCreative:{id}`) | Google / Meta **Ad** |

- **Invariants:** Every Campaign requires a parent `campaignGroup`; Creatives attach to Campaigns. Budgets are in **cents** (`$50.00/day = 5000`; `$10.00` / `1000`-cent daily floor). Isolate each competitor brand into its own child Campaign (`ABM_Competitor_[Brand]`) with title/seniority + exclusion filters to protect eCPM relevance (CTR `<0.35%` inflates bids 2-5x).
- **Bundled `scripts/*.py` CLI vs. Hosted `run_ppc_script` (`platform="LINKEDIN"`):** Local bundle ships `linkedin_ads_list_accounts.py`, `linkedin_ads_create_campaign_group.py`, `linkedin_ads_create_campaign.py`, `linkedin_ads_update_campaign.py`, `linkedin_ads_create_creative.py`, `linkedin_ads_create_matched_audience.py`, `linkedin_ads_add_audience_members.py`, `linkedin_ads_create_lead_gen_form.py`, `pull_linkedin_ads.py`, plus facet, lead-response, CAPI, and analytics modules. Hosted runner adds `linkedin_ads_list_campaigns`, `linkedin_ads_create_campaigns_bulk`, `linkedin_ads_update_campaign_group`, `linkedin_ads_update_creative`, `linkedin_ads_set_campaign_audience`, `linkedin_ads_upload_audience_csv`, and `linkedin_ads_validate_campaign_structure`.
- **Served Creative Replacement Edits (`linkedin_ads_update_creative`):** Creates a new creative in the selected campaign from explicitly supplied fields, then attempts to pause the original. It does not read or copy omitted fields from the old creative, so pass every field the replacement must retain. Returns both IDs plus boolean `old_creative_paused` (if pausing fails, returns a partial failure with the new creative ID and retry command).

## Tool & Script Reference

### Core Tool Surface
- **`list_accounts`**: List accessible LinkedIn Ad Accounts (IDs, names, org reference).
- **`get_campaigns`**: Retrieve campaigns for `account_id` (`status`: `ACTIVE`, `PAUSED`, `ARCHIVED`, `DRAFT`).
- **`create_campaign_group`**: Create parent Campaign Group (`account_id`, `name`, optional `status` default `PAUSED`, `total_budget` in cents, `start_date`, `end_date` `YYYY-MM-DD`).
- **`create_campaign`**: Create one Campaign under `campaign_group_id` (`account_id`, `name`, `objective` in `WEBSITE_VISIT`, `WEBSITE_CONVERSION`, `LEAD_GENERATION`, `BRAND_AWARENESS`, `ENGAGEMENT`, `VIDEO_VIEW` - singular choices on `linkedin_ads_create_campaign_complete`; optional `daily_budget`/`total_budget` in cents, `--target-functions`, `--exclude-job-functions`, `status` default `PAUSED`, `start_date`, `end_date`).
- **`update_campaign`**: Update `name`, `status`, `daily_budget`, `--job-functions` (replaces included functions), or `--exclude-job-functions` (merges excluded functions while preserving includes).
- **`create_lead_gen_form` / `get_lead_gen_form_responses`**: Manage Lead Gen Forms (`name`, `headline`, `description`, `privacy_policy_url`, optional `thank_you_message`, `questions`, `hidden_fields`) and pull responses (`form_id`, `start_date`, `end_date`).
- **`create_matched_audience` / `add_audience_members` / `upload_audience_csv`**: Build `EMAIL`, `COMPANY`, `WEBSITE`, `LOOKALIKE`, or `ENGAGEMENT` matched audiences and upload hashed emails or company lists.
- **`get_analytics` / `send_conversion_event`**: Pull `DAILY`/`MONTHLY`/`ALL` metrics (`CAMPAIGN`, `CAMPAIGN_GROUP`, `CREATIVE`) or send CAPI events (`conversion_rule_id`, `event_type`, `email` SHA256, `linkedin_id`, `value`, `currency`).

### Backend Scripts Table

| Script | Purpose |
|---|---|
| `linkedin_ads_list_accounts.py` | List accessible ad accounts |
| `linkedin_ads_list_campaign_groups` | List Campaign Groups for `--account-id` |
| `linkedin_ads_list_campaigns` | List Campaigns (`--account-id`, `--campaign-group-id`, `--no-analytics`, `--limit`) |
| `linkedin_ads_create_campaign_group.py` | Create Campaign Group (`--status PAUSED`) |
| `linkedin_ads_create_campaign.py` | Create **one** Campaign (never loop for 2+ campaigns) |
| `linkedin_ads_create_campaigns_bulk.py` | Bulk-create N Campaigns in parallel under `--group-id` (`--concurrency 3`, hard cap `4`) |
| `linkedin_ads_generate_campaign_bundle` | Orchestrate group → campaign → forms → ads from `--spec-json` |
| `linkedin_ads_update_campaign.py` | Update campaign status/budget/targeting/flight (`--start-date`, `--end-date`, `--action archive`) |
| `linkedin_ads_update_campaign_group.py` | Pause, enable, `--action archive`, rename, budget, or flight dates on Campaign Group |
| `linkedin_ads_update_creative.py` | Replacement edit on served creatives + pause original (`--no-utm` supported) |
| `linkedin_ads_update_creative_utms` | Retroactive UTM updates on existing website creatives |
| `linkedin_ads_create_lead_gen_form.py` / `linkedin_ads_list_lead_forms.py` / `linkedin_ads_pull_leads.py` | Create/list Lead Gen Forms and pull leads |
| `linkedin_ads_create_leadgen_image_ad` / `linkedin_ads_create_leadgen_creative` | Attach Lead Gen Form (`--form-id`) + image/creative to `LEAD_GENERATION` campaign |
| `linkedin_ads_create_image_ad.py` | Single image ad workflow: upload (org owner) → 2s wait → DSC post → creative |
| `linkedin_ads_create_image_ads_bulk` | Parallel multi-variant / multi-campaign image ad creation (`--variants-json`) |
| `linkedin_ads_create_creative.py` / `linkedin_ads_upload_image.py` | Create creative via `/rest/adAccounts/{adAccountId}/creatives` or upload asset |
| `linkedin_ads_create_matched_audience.py` / `linkedin_ads_add_audience_members.py` / `linkedin_ads_upload_audience_csv` | Create/populate Matched Audiences |
| `linkedin_ads_set_campaign_audience.py` | Attach `--segment-urn` (`audienceMatchingSegments` or `dynamicSegments`, `--mode add`) |
| `linkedin_ads_resolve_targeting.py` | Resolve human labels to URNs (invoked as `linkedin_ads_get_targeting_urns`; no `linkedin_ads_get_targeting_facets` exists) |
| `linkedin_ads_create_conversion.py` | Create URL-match conversion rules and associate with `--campaign-ids` |
| `linkedin_ads_validate_campaign_structure` | Fail-closed Launch MVP check before enabling |
| `pull_linkedin_ads.py` | Pull analytics and sync metrics to DB (`--days` or `--start-date` / `--end-date`) |

---

## Bulk Campaign Creation (`linkedin_ads_create_campaigns_bulk`)

Never loop `linkedin_ads_create_campaign` sequentially - each call's verify-retry takes 30-60s and exceeds chat timeouts at 6+ campaigns. Always use `linkedin_ads_create_campaigns_bulk` for 2+ campaigns:

```json
{
  "script_name": "linkedin_ads_create_campaigns_bulk",
  "platform": "LINKEDIN",
  "args": [
    "--group-id", "<CAMPAIGN_GROUP_ID>",
    "--account-id", "<ACCOUNT_ID>",
    "--concurrency", "3",
    "--specs-json", "[{\"name\":\"Engineers - US\",\"objective\":\"WEBSITE_VISIT\",\"daily_budget\":150,\"target_locations\":[\"US\"],\"target_seniorities\":[\"senior\",\"director\"],\"target_functions\":[\"engineering\"]},{\"name\":\"Engineers - UK\",\"objective\":\"WEBSITE_VISIT\",\"daily_budget\":100,\"target_locations\":[\"UK\"],\"target_seniorities\":[\"senior\",\"director\"],\"target_functions\":[\"engineering\"]}]"
  ]
}
```

### `WEBSITE_CONVERSION` Auto-Downgrade Protection
LinkedIn rejects `WEBSITE_CONVERSION` when no Insight Tag + active conversion rule is linked. `linkedin_ads_create_campaigns_bulk` auto-downgrades `WEBSITE_CONVERSION` → `WEBSITE_VISIT` (and emits `warnings`) unless `"allow_conversion_objective": true` is passed. Always surface `warnings` to the user. To run true `WEBSITE_CONVERSION`:
1. Confirm or create an active conversion rule via `linkedin_ads_create_conversion`.
2. Pass `"allow_conversion_objective": true` in the spec.

---

## Sponsored Image Ads & Bulk Ad Creation

### Single Image Ad (`linkedin_ads_create_image_ad`)
```json
{
  "script_name": "linkedin_ads_create_image_ad",
  "platform": "LINKEDIN",
  "args": [
    "--campaign-id", "<CAMPAIGN_ID>",
    "--image-url", "https://cdn.example.com/creatives/linkedin/image-v1.png",
    "--headline", "See the workflow in action",
    "--description", "Example Brand helps teams simplify repetitive work.",
    "--landing-url", "https://www.example.com/signup?utm_source=linkedin&utm_medium=cpc&utm_campaign=q3-demo",
    "--account-id", "<ACCOUNT_ID>",
    "--org-id", "<ORG_ID>"
  ]
}
```
- **Local vs. remote files:** `--image-file` works on local stdio MCP (`mcp_server.py` pre-uploads via `POST /api/mcp/creative-assets/upload`, 10 MB cap). On remote HTTP execution, pass `--image-url` (preferred for remote execution) or call `upload_creative` first.
- **UTM preservation (`--no-utm`):** Scripts append Synter UTMs only when missing (never overwriting existing `utm_medium`/`utm_campaign`/`utm_term`/`utm_content`, aside from canonicalizing aliased `utm_source` in rewrite mode). Pass `--no-utm` on `linkedin_ads_create_image_ad`, `linkedin_ads_create_image_ads_bulk`, `linkedin_ads_generate_campaign_bundle`, or `linkedin_ads_update_creative` to preserve `--landing-url` byte-for-byte.

### Bulk Image Ads Across One or Many Campaigns (`linkedin_ads_create_image_ads_bulk`)
Omit `--campaign-id` and place `campaign_id` inside each item of `--variants-json` to fan creatives across multiple campaigns in one call:
```json
{
  "script_name": "linkedin_ads_create_image_ads_bulk",
  "platform": "LINKEDIN",
  "args": [
    "--account-id", "<ACCOUNT_ID>",
    "--org-id", "<ORG_ID>",
    "--concurrency", "6",
    "--variants-json", "[{\"campaign_id\":\"<CAMPAIGN_ID>\",\"image_url\":\"https://cdn.example.com/v1.png\",\"headline\":\"Version A\",\"landing_url\":\"https://www.example.com/a\"},{\"campaign_id\":\"<CAMPAIGN_ID_2>\",\"image_url\":\"https://cdn.example.com/v2.png\",\"headline\":\"Version B\",\"landing_url\":\"https://www.example.com/b\"}]"
  ]
}
```

### Underlying 4-Step Direct Sponsored Content (DSC) Flow
1. **Upload image owned by Organization (`urn:li:organization:<ORG_ID>`):** `POST /rest/images?action=initializeUpload` (resolved from `GET /rest/adAccounts/{account_id}` → `reference`). Using `urn:li:sponsoredAccount:<id>` fails with `"Content not owned by author"`.
2. **Wait ~2 seconds** for async image processing so post creation does not 404.
3. **Create DSC post (`POST /rest/posts`):** `feedDistribution: "NONE"`, `adContext: {"dscAdAccount": "urn:li:sponsoredAccount:<account_id>"}` (never pass read-only `dscAdType` or `isDsc` - causes 422), `contentLandingPage` (required for `WEBSITE_VISIT`), `contentCallToActionLabel`.
4. **Create Creative (`POST /rest/adAccounts/{adAccountId}/creatives`):** Official versioned replacement for legacy `/v2/adCreativesV2`.

---

## Lead Gen Campaigns (`LEAD_GENERATION`)

`LEAD_GENERATION` campaigns **only** accept creatives referencing a Lead Gen Form (website-click DSC ads are rejected; objectives cannot change post-creation):
1. `linkedin_ads_list_lead_forms` or `linkedin_ads_create_lead_gen_form` (`--name`, `--headline`, `--description`, `--privacy-policy-url`, `--thank-you-message`, `--questions`).
2. `linkedin_ads_create_leadgen_image_ad` (or `linkedin_ads_create_leadgen_creative`) with `--campaign-id` and `--form-id`.
3. Pull raw leads via `linkedin_ads_pull_leads --account-id <ACCOUNT_ID>`.

Versioned Creatives API payload uses `leadgenCallToAction` (not `callToAction`), `label` (not `labelType`), and `destination: "urn:li:adForm:{form_id}"` (not `adFormTemplate`).
