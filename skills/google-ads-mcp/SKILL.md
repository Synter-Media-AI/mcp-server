---
name: google-ads-mcp
description: "Query, create, and optimize Google Ads campaigns, keywords, audiences, budgets, and custom conversion goals via Synter GAQL and PPC scripts. Use when the user asks to run GAQL, pull Google Ads spend, CPC, or ROAS, edit Search, PMax, or Demand Gen, add negative keywords, or audit Quality Score; do not use for GA4 reports (use google-analytics-mcp) or multi-channel launches (use cross-platform-launcher)."
---

# Google Ads MCP

Query, diagnose, and manage Google Ads accounts through Synter's MCP tools (`run_gaql_query`, `pull_google_ads_performance`, `list_campaigns`) and `run_ppc_script` execution layer (remote MCP endpoint `https://mcp.synterai.com` or Campaign IDE, with Nango OAuth and Google Ads API client versions managed automatically).

## Prerequisites & Inputs

1. **Verify connection & account selection**: Call `get_connection_status` first, then `list_connected_accounts` when multiple Google Ads accounts or MCC sub-accounts exist. If disconnected, send the user to `/settings/credentials`.
2. **Customer ID vs Tag ID (strict contract)**:
   - **Customer / Account ID**: 10-digit Google Ads account number (`1234567890` or `123-456-7890`). For MCC setups, pass the **sub-account ID** where campaigns live (`login-customer-id` is injected automatically).
   - **Tag / Conversion ID**: Starts with `AW-`, `G-`, or `GT-` (tracking containers, **never** valid as `account_id` or `customer_id`).
3. **Never call `call_http_api` or hard-code API versions**: Direct REST calls to `googleads.googleapis.com` lack Nango OAuth and `login-customer-id` headers and fail with `UNAUTHENTICATED` / `USER_PERMISSION_DENIED`. Always use `run_gaql_query` or `run_ppc_script`.

---

## Hard Grounding & Structural Rules

1. **Never mix `pull_google_ads_performance` and GAQL date windows**: `pull_google_ads_performance(date_range="last_30_days")` **includes today** (partial day), whereas GAQL `DURING LAST_30_DAYS` **excludes today**. Pick one source per claim and evaluate spend/CPA on complete days only.
2. **Audit `conversion_action` before diagnosing "0 conversions"**: Campaign `conversions` counts only `primary_for_goal: true` actions. Before pausing "0-conversion" campaigns or promoting high-volume tags (watch for >60% cold click-to-conversion page-load misfires or synthetic `always_use_default_value: true` ROAS), inspect:
   ```sql
   SELECT conversion_action.name, conversion_action.status,
          conversion_action.primary_for_goal,
          conversion_action.value_settings.default_value,
          conversion_action.value_settings.always_use_default_value
   FROM conversion_action WHERE conversion_action.status = 'ENABLED'
   ```
3. **Automated bidding requires explicit caps**: Never create or switch to `TARGET_CPA`, `TARGET_ROAS`, or `MAXIMIZE_CONVERSIONS` without an explicit `target_cpa_micros` / non-zero CPA or ROAS guardrail.
4. **Isolate competitor brands into dedicated STAGs/campaigns**: Never blend multiple competitor brand keywords in one ad group (causes 1-2/10 Quality Score and up to +400% CPC penalties). Give each competitor its own STAG/campaign, comparison RSA, `/vs/[competitor]` URL, and negative sculpting.
5. **Edit live entities in place**: Never recreate a campaign to change copy, budget, or status.

---

## Execution Workflow

### Step 1: Discover Accounts & Inspect Live State (Read-Only)
- Use `get_connection_status`, `list_connected_accounts`, `list_campaigns` (`platform: "GOOGLE"`), or `pull_google_ads_performance` (`days: 30`).
- Run custom GAQL via `run_gaql_query` (always include `LIMIT` on exploratory queries):
  ```json
  {
    "query": "SELECT campaign.id, campaign.name, campaign.status, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign WHERE segments.date DURING LAST_30_DAYS ORDER BY metrics.cost_micros DESC LIMIT 25",
    "account_id": "1234567890"
  }
  ```
  *(If invoking via generic `execute`, pass `"action": "run_gaql"`, `"platform": "GOOGLE"`, `"args": ["--query", "SELECT ..."]`.)*

### Step 2: Diagnose Quality Score, Placements, or Audience State
Query `keyword_view` (`ad_group_criterion.quality_info.*`) for Quality Score components and `detail_placement_view` (`placement`, `target_url`, `metrics.cost_micros`) for Display/PMax/YouTube placement leaks using the full GAQL templates in Bidding, GAQL Audits & Custom Goals Runbook.

### Step 3: Stage & Execute In-Place Updates (Approval-Gated)

| Change | Script | Key Notes |
|--------|--------|-----------|
| Campaign pause / enable / archive | `google_ads_update_campaign` / `google_ads_pause_campaign` | `--action archive` maps to Google `REMOVED` |
| Campaign budget / URL expansion | `google_ads_update_campaign_settings` / `update_campaign_budget` | Do **not** use `update_campaign_budget --unshare` (confirmed non-functional live) |
| Shared -> dedicated budget migration | `google_ads_migrate_dedicated_budget` | Fixes `BIDDING_STRATEGY_TYPE_INCOMPATIBLE_WITH_SHARED_BUDGET`; run `--dry-run` first; refuses if `reference_count > 1` |
| Ad group status / bid / CPA | `google_ads_update_ad_group` | `--action archive` removes stale ad groups |
| Keyword status / bid | `google_ads_update_keywords` | |
| RSA / PMax / Final URLs / Ad status | `google_ads_manage_rsa_assets`, `google_ads_update_pmax_assets`, `google_ads_update_final_urls`, `google_ads_update_ad_status` | In-place asset mutations |
| Demand Gen audience swap | `google_ads_attach_custom_audience` | Pass `--replace` (`--ad-group-id`, `--user-list-id`, `--audience-name`) to atomically swap `ONE_AUDIENCE_ALLOWED_PER_AD_GROUP` |
| Call assets & call conversions | `google_ads_create_call_asset`, `google_ads_create_conversion` | Attach call assets (`--phone-number`, `--country-code`, `--campaign-id`) + `CLICK_TO_CALL` / `PHONE_CALL_LEAD` |
| Custom conversion goals | `google_ads_manage_custom_goals` | `--list-goals`, `--create-name`, `--assign-goal` with `--dry-run` first; see Bidding, GAQL Audits & Custom Goals Runbook |

### Step 4: Readback & Ångström Output Verification
After native provider readback, call `angstrom_verify_output` with the final answer and same-run tool outputs to check numeric and entity claims. Correct or withhold unsupported claims, retain native write readbacks separately, and never pass tokens or credentials as evidence.

---

## Deprecated Patterns (Avoid)

- **Campaign start/end dates**: Do not invent an `--end-time` flag; schedule flights via `google_ads_update_ad_schedule` or explicit pause actions.
- **Standalone Call-Only Ads & `google_ads_set_demand_gen_audience`**: Attach call assets to RSAs (`google_ads_create_call_asset`) instead of legacy Call-Only ads, and use `google_ads_attach_custom_audience --replace` instead of add-only `google_ads_set_demand_gen_audience`.

## Approval card: send `summary` first on every write

The client shows the user a permission card built from the raw arguments. A
top-level string is one labeled row; each `args` element is one bullet. So on
every `execute` / `run_tool` / `run_action` write:

1. Send `summary` FIRST: one plain sentence with the action, platform,
   account, entity name, budget and bid with units, schedule, geo, audience,
   and whether it is draft, paused or live.
2. Write each flag and its value as ONE element, `--daily-budget=15`, so the
   card shows one line per setting. `--flag value` pairs still work.
3. The server derives the same sentence from the args (budget units from the
   script: cents, micros or dollars). If your summary states a different
   amount, account or ID, status or date, the call is refused with
   `SUMMARY_MISMATCH` and `canonical_summary`; nothing runs. Fix the args, or
   re-send with the canonical sentence. Successful writes return
   `approval_summary`.

```
execute(
  summary="Create Google Ads search campaign 'Brand US' in customer 1234567890, $30/day, target CPA $40, starts 2026-12-04, paused.",
  action="google_ads_create_search_campaign",
  args=["--customer-id=1234567890", "--campaign-name=Brand US", "--daily-budget=30", "--target-cpa=40", "--status=PAUSED"],
)
```

## Safety, Approval Gates & Error Recovery

- **Approval gates**: Preview mutations with `--dry-run` where supported (`google_ads_migrate_dedicated_budget`, `google_ads_manage_custom_goals`) and require explicit user confirmation before changing budgets, bid strategies, active statuses, or archiving (`REMOVED` is permanent in Google Ads).
- **Disambiguate errors vs empty rows**: `[]` means zero matching rows for that filter/window. Exceptions (`PERMISSION_DENIED`, `DEVELOPER_TOKEN_PROHIBITED`, `INVALID_CUSTOMER_ID`) are API errors - never narrate an exception as `"Account has 0 campaigns"`. Load `ad-connection-triage` on auth/permission errors.
- **Ambiguous write recovery**: Re-query the entity via `run_gaql_query` before retrying any timed-out or unconfirmed mutation.

## Outputs & Example

Return: (1) Account & Exact Date Window (`cost_micros / 1,000,000` converted to currency), (2) Conversion Action Hygiene Status, (3) Findings / Proposed Mutation Diff, and (4) Readback Receipt.

**Example - Unblocking Smart Bidding on a campaign stuck on an unshared `explicitly_shared: true` budget:**
1. Inspect budget and `reference_count` via `run_gaql_query`.
2. Preview migration:
   ```json
   {
     "script_name": "google_ads_migrate_dedicated_budget",
     "platform": "GOOGLE",
     "account_id": "1234567890",
     "args": ["--campaign-id", "123456789", "--bid-strategy", "maximize_conversions", "--dry-run"]
   }
   ```
3. Present old/new budget plan for user approval, re-run without `--dry-run` + explicit CPA cap once approved, read back `campaign.bidding_strategy_type`, and verify final claims via `angstrom_verify_output`.

## Reference Documentation

- Bidding, GAQL Audits & Custom Conversion Goals Runbook
- Creative Specifications & Generation Guide
```text
inspect_script: google_ads_add_geo_exclusions, google_ads_add_keywords, google_ads_add_negative_keywords, google_ads_add_pmax_audience_signals, google_ads_add_pmax_search_themes, google_ads_attach_custom_audience, google_ads_create_ad_group, google_ads_create_call_asset, google_ads_create_conversion, google_ads_create_demand_gen_campaign, google_ads_manage_custom_goals, google_ads_update_campaign
```
