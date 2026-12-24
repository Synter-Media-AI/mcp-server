---
name: google-wasted-spend-finder
description: "Scan Google Ads search terms and low-Quality-Score keywords via GAQL to isolate zero-conversion spend leaks and propose negatives. Use when the user asks to find wasted Google Ads spend, audit non-converting search terms, generate negative keyword lists, or fix 1-2/10 Quality Score leaks; do not use for cross-channel audits (use cross-platform-account-audit)."
---

# Google Ads Wasted Spend Finder

Audit Google Search campaigns via GAQL (`run_gaql_query`) to surface high-spend zero-conversion search terms, broad-match intent drift, and `1-2/10` Quality Score CPC penalties - producing an approval-gated negative keyword and structural remediation plan.

## Prerequisites & Tracking Sanity Gate

1. **Account & target CPA**: Resolve the connected Google Ads `account_id` (`google-ads-mcp`) and confirm target CPA to compute `<TWO_X_TARGET_CPA_MICROS> = round(2 * target_cpa * 1_000_000)` (falling back to `20000000` / `$20` only when target CPA is `$10` or unspecified).
2. **Mandatory tracking check before flagging "0-conversion" waste**: Confirm the account has `>= 1` `ENABLED` `primary_for_goal` conversion action recording volume over `LAST_30_DAYS`. If account-wide conversions are `0` due to broken tracking (`conversion-tracking`), **STOP** - never add negative keywords based on an untracked account.

---

## Execution Workflow

### Step 1: Pull Zero-Conversion Search Terms Matching Rule 1 (`LAST_30_DAYS` Complete Days)
Because GAQL `WHERE` clauses support `AND` only (not `OR`), execute **both** Rule 1 candidate queries via `run_gaql_query` using `<TWO_X_TARGET_CPA_MICROS>` (`2 * target_cpa * 1_000_000`, fallback `20000000`) without row caps (`LIMIT`), paginating all returned rows, and union/deduplicate rows by `(campaign.id, ad_group.id, search_term_view.search_term)` so every **reported** search term with `cost_micros >= <TWO_X_TARGET_CPA_MICROS>` **OR** `clicks >= 30` and `0` conversions is captured. **Privacy-threshold coverage caveat**: Google Ads omits low-volume/privacy-thresholded queries ("Other search terms") from `search_term_view`, and pagination cannot recover unreported queries - always scope completeness and recoverable-spend claims strictly to **Google-reported search terms** and disclose this coverage gap (and if an API/tool wrapper ever truncates rows, disclose truncation and do not present the waste total or negative-keyword plan as complete):

**Query 1a - Zero-conversion terms at `>= 2x Target CPA` spend:**
```sql
SELECT
  search_term_view.search_term,
  campaign.id,
  campaign.name,
  ad_group.id,
  ad_group.name,
  metrics.cost_micros,
  metrics.clicks,
  metrics.conversions
FROM search_term_view
WHERE metrics.cost_micros >= <TWO_X_TARGET_CPA_MICROS>
  AND metrics.conversions = 0
  AND segments.date DURING LAST_30_DAYS
ORDER BY metrics.cost_micros DESC
```

**Query 1b - Zero-conversion terms at `>= 30` clicks (catches low-CPC click bleed below `2x Target CPA`):**
```sql
SELECT
  search_term_view.search_term,
  campaign.id,
  campaign.name,
  ad_group.id,
  ad_group.name,
  metrics.cost_micros,
  metrics.clicks,
  metrics.conversions
FROM search_term_view
WHERE metrics.clicks >= 30
  AND metrics.conversions = 0
  AND segments.date DURING LAST_30_DAYS
ORDER BY metrics.clicks DESC
```

### Step 2: Classify Waste & Select Negative Match Types (`EXACT` / `PHRASE` / `BROAD`)
Flag search terms against two rules while protecting converting core queries from collateral blocking:
1. **Economic Waste**: `Spend >= 2x Target CPA` or `>= 30 clicks` with `0` conversions (accounting for B2B conversion lag on recent clicks) -> propose **`EXACT`** negative `[search term]` so adjacent converting variations are not accidentally blocked.
2. **Irrelevant Intent**: Job seekers (`careers`, `jobs`, `salary`), freebies (`free`, `template`, `pdf`, `torrent`), support/login (`login`, `customer service`), or out-of-geo tokens -> propose **`PHRASE`** negative `"token"` at campaign/account level.

### Step 3: Detect `1-2/10` Quality Score & Lumped Competitor Penalties
Keywords at `Quality Score <= 2/10` pay a **`+200%` to `+400%` CPC tax**:
```sql
SELECT
  campaign.name,
  ad_group.name,
  ad_group_criterion.keyword.text,
  ad_group_criterion.quality_info.quality_score,
  metrics.cost_micros,
  metrics.average_cpc,
  metrics.conversions
FROM keyword_view
WHERE ad_group_criterion.quality_info.quality_score <= 2
  AND metrics.cost_micros > 0
  AND segments.date DURING LAST_30_DAYS
ORDER BY metrics.cost_micros DESC
```
- **Lumped competitor keywords**: Propose isolating each competitor into its own Single Theme Ad Group (STAG) or campaign with dedicated comparison RSAs and `/vs/[competitor]` landing URLs.
- **Generic low-QS keywords**: Propose tightening RSA headline-to-keyword match or pausing chronic non-converters.

### Step 4: Present Approval-Gated Negative Keyword & QS Plan
Present the exact negative keyword table (`term`, `match_type`, `scope`, `30d_spend`, `clicks`, `reason`) and **wait for explicit user approval** before mutating keywords (`add_negative_keywords` / `google_ads_update_keywords`).

---

## Safety Gates & Error Recovery

- **Never auto-apply negatives without approval (`approval: required`)**: Broad or careless phrase negatives can silently block a customer's highest-converting brand or product terms; cross-check proposed phrase tokens against top converting search terms first.
- **Empty `[]` vs API errors**: `[]` across both Rule 1 queries means zero **Google-reported** search terms breached the `>= 2x Target CPA` or `>= 30 clicks` zero-conversion thresholds - it does **not** establish clean account-wide search hygiene because Google omits privacy-thresholded ("Other") search terms from `search_term_view` (compare `campaign.metrics.cost_micros` against `sum(search_term_view.metrics.cost_micros)` to disclose unreported spend); `PERMISSION_DENIED` / `INVALID_CUSTOMER_ID` is an API error - route to `ad-connection-triage`.

## Outputs & Example

Deliverable: (1) **30-Day Recoverable Spend Total (Google-Reported Wasted Search Terms Only)** plus **Unclassified Privacy-Omitted `"Other Search Terms"` Spend Reported Separately** (explicitly excluded from recoverable savings), (2) **Proposed Negative Keyword Table (`EXACT` / `PHRASE`)**, and (3) **Low-QS / Competitor STAG Split Recommendations**.

**Example Finding:**
- Query `"marketing coordinator salary"` in `NB | Search | Automation`: `$184.20` (`41` clicks, `0` conv) -> Stage campaign-level `PHRASE` negative `"salary"` (`+$184/mo` saved).
- Competitor terms `"hubspot"`, `"marketo"`, `"pardot"` blended in one ad group at `QS = 2/10` (`$19.40` avg CPC) -> Stage split into 3 dedicated competitor STAGs with `/vs/hubspot`, `/vs/marketo`, `/vs/pardot` pages.
