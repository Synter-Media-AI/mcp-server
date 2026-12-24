---
name: sa360-mcp
description: "Inventories and verifies Search Ads 360 campaign reporting states in read-only mode across Google Ads and external engine accounts via SA360. Use when the user asks to list SA360 campaigns, filter SA360 inventory by status, or verify paused engine campaigns appear in SA360 reporting; do not use to create, edit, pause, enable, or change budgets on any campaign."
---

# Search Ads 360 (SA360) MCP - Read-Only Reporting & Verification

Query Google Search Ads 360 (`SA360`) reporting inventory and verify cross-engine campaign propagation. SA360 is Google's search-management and reporting layer - distinct from StackAdapt and Display & Video 360 (`DV360`).

> **Read-only boundary**: Google's public SA360 Reporting API does not create, edit, pause, enable, or re-budget campaigns, and no `sa360_update_*` script exists. Execute Search/PMax/RSA edits via `google_ads_update_*` or `google_ads_manage_rsa_assets`, and DV360 flight edits via `dv360_update_insertion_order`. Use SA360 strictly for inventory reads and delayed post-write reporting verification.

## Inputs & Prerequisites

1. **Connected Nango `sa360` Account (`doubleclicksearch` OAuth scope)**: No separate API key is needed. The user must complete OAuth and explicitly select a reporting SA360 customer in the Connections UI.
2. **Manager vs Reporting Customer ID Separation**:
   - The **selected reporting customer ID** scopes every query (`customer_id` / `account_id`); Synter resolves the **manager login customer** automatically from connection metadata.
   - Never swap manager and reporting IDs, guess IDs, rely on an unverified workspace default on external MCP calls, or query another customer's account (such as Verizon) without explicit authorization for that exact account.
3. **Engine Verification Inputs (When Running `sa360_get_campaign_verification`)**: Exact campaign `--name`, and - when matching by engine ID - both `--engine-campaign-id` and `--engine-type` (`google_ads` or `external`).

## Workflow

### Path A - Synter Campaign IDE (`run_ppc_script`)
1. **List SA360 Campaign Inventory**
   Pull all campaigns or filter by status (`PAUSED`, `ENABLED`, etc.):
   ```json
   {
     "script_name": "sa360_get_campaigns",
     "platform": "SA360",
     "customer_id": "<selected-sa360-customer-id>",
     "args": ["--status", "PAUSED"]
   }
   ```
   *(Pass `"args": []` to list all statuses.)*

2. **Verify Delayed Engine Propagation**
   After creating a paused campaign in Google Ads (or an external search engine), verify SA360 reporting visibility:
   ```json
   {
     "script_name": "sa360_get_campaign_verification",
     "platform": "SA360",
     "customer_id": "<selected-sa360-customer-id>",
     "args": [
       "--name", "Paused Search Test",
       "--engine-campaign-id", "123456789",
       "--engine-type", "google_ads"
     ]
   }
   ```
   *(Use `--engine-type external` for non-Google engines exposing `engine_id`. Whenever `--engine-campaign-id` is passed, `--engine-type` is mandatory.)*

### Path B - External Public Synter MCP (`execute`)
1. Discover scripts if needed with `list_available_scripts()`, verify authorized accounts via `verify_platform_accounts(platform="SA360")`, inspect exact flags via `inspect_script`, and pass the chosen reporting customer explicitly as `account_id`:
   ```text
   verify_platform_accounts(platform="SA360")
   inspect_script(script_name="sa360_get_campaigns")
   execute(action="sa360_get_campaigns", platform="SA360", account_id="<selected-sa360-customer-id>", args=["--status", "PAUSED"])
   ```
   ```text
   verify_platform_accounts(platform="SA360")
   inspect_script(script_name="sa360_get_campaign_verification")
   execute(
     action="sa360_get_campaign_verification",
     platform="SA360",
     account_id="<selected-sa360-customer-id>",
     args=["--name", "Paused Search Test", "--engine-campaign-id", "123456789", "--engine-type", "google_ads"]
   )
   ```

## Interpreting Results & Error Recovery

| State / Error | Meaning | Required Next Step |
|---|---|---|
| `sa360_get_campaigns` returns `total: 0` | Selected customer has zero matching rows | Report empty inventory cleanly - do NOT diagnose OAuth failure from an empty HTTP 200 list. |
| Verification: `verified` | Single matching campaign is visible and `PAUSED` | Confirm readback success (do NOT claim the campaign is serving). |
| Verification: `pending` | Engine ID not yet synced to SA360 or status != `PAUSED` | Allow SA360 reporting sync lag before re-checking, or pause the campaign in its native engine. |
| Verification: `not_found` | No exact `--name` match under selected customer | Confirm `customer_id` matches the parent SA360 sub-manager/advertiser and allow sync lag. |
| Verification: `ambiguous` | Multiple rows share `--name` or `--engine-campaign-id` | Pass `--engine-campaign-id` + `--engine-type` to disambiguate; never guess. |
| `"Select an SA360 account"` | OAuth exists, no reporting customer chosen | Direct user to Connections UI to pick the reporting customer (never ask for an API key). |
| HTTP `401` / `403` | Wrong selected customer or expired OAuth grant | Verify selected `customer_id` first before requesting user OAuth reconnect; never ask the customer to grant access to a Synter-owned email. |

## Output Verification & Example

Run Synter Ångström output verification (`angstrom_verify_output` with same-run `sa360_get_campaigns` / `sa360_get_campaign_verification` tool outputs) as the final step. Report verified live status, exact entity IDs (`customer_id`, `campaign_id`, `engine_campaign_id`), and SA360 provider readback values, explicitly distinguishing `verified` rows from `pending`, `not_found`, `ambiguous`, or unverified results:

```markdown
### SA360 Reporting Verification - Customer `123456789`
- **Verification Verdict**: `verified` (Ångström output check passed)
- **Entity IDs & Live Readback**: `Paused Search Test` (SA360 Customer: `123456789`, Engine: `google_ads`, Engine Campaign ID: `123456789`, Live Status: `PAUSED`, Serving Status: `PAUSED`, Spend: `$0.00`)
- **Unverified / Pending Items**: None (`0` campaigns awaiting sync lag)
- **Read-Only Note**: Verified in SA360 reporting; any future copy, bid, or status edits must run through Google Ads tools (`google_ads_update_*`).
```
