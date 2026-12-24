---
name: amazon-dsp-mcp
description: "Manages Amazon DSP programmatic orders, line items, domain targeting, and asynchronous campaign, inventory, and audience reports. Use when listing or updating Amazon DSP advertisers, orders, streaming TV or display line items, or pulling DSP metrics; do not use for Sponsored Products."
---

# Amazon DSP MCP

Manages programmatic Amazon Demand Side Platform (DSP) profiles, advertisers, orders (campaigns), line items (ad groups), domain exclusions, and asynchronous reporting through Synter's PPC backend (`platform="AMAZON_DSP"`). For keyword-based Sponsored Products, Sponsored Brands, or Sponsored Display self-serve ads, use `amazon-ads-mcp` instead.

See references/dsp-specs-and-reporting.md for OAuth scopes, async report dimension matrices, and Streaming TV / Audio creative specifications.

## Critical DSP Guardrails

1. **Lifetime Order Budgets (Not Daily)**: Amazon DSP order `--budget` values represent **total flight lifetime budget** in the advertiser's currency, not daily spend. Always verify `--start-date`, `--end-date`, and flight math before creating or updating an order budget.
2. **Dual Scope (`profile_id` + `advertiser_id`)**: Always discover live IDs via `amazon_dsp_list_profiles` → `amazon_dsp_list_advertisers` rather than guessing or hard-coding IDs.
3. **Mandatory Line-Item Audience Isolation & Viewability**:
   - **Never** blend competitor brand searchers, competitor ASIN product-view retargeting, and broad in-market audiences inside one Line Item. Separate into distinct line items (`LineItem_Competitor_Brand_Searchers`, `LineItem_Competitor_ASIN_Views`, `LineItem_InMarket_Category`) with strict frequency caps (`2-3` impressions / 24h) on conquesting.
   - Monitor viewability (`viewableImpressions / measurableImpressions`): keep standard Display `>= 70%` and Video/STV `>= 80%` to preserve supply-path access on Prime Video, Fire TV, and Twitch.
4. **Approval & Inactive-First Gate (`_ensure_campaign_active` Caveat)**: Stage new orders inactive/paused and run `amazon_dsp_get_campaign_structure` readback before requesting explicit human sign-off to resume live programmatic delivery. **Critical**: `amazon_dsp_create_line_item` calls `_ensure_campaign_active` on `--campaign-id` / `--order-id`, which activates a paused parent order to satisfy Amazon DSP's active-parent ad-group creation requirement. **Require explicit human approval before calling `amazon_dsp_create_line_item` on a paused order** - do **not** rely on a pre-approval create-then-re-pause workaround; pre-approval line-item creation is permitted only through a path verified to keep the parent order `INACTIVE`/`PAUSED` throughout execution.

## Script Catalog (`run_ppc_script` with `platform="AMAZON_DSP"`)

| Operation | `script_name` | Key `args` |
|---|---|---|
| List profiles | `amazon_dsp_list_profiles` | *(none)* |
| List advertisers | `amazon_dsp_list_advertisers` | `--profile-id <PROFILE_ID>` |
| List orders | `amazon_dsp_list_orders` | `--advertiser-id <ADV_ID>` |
| List line items | `amazon_dsp_list_line_items` | `--advertiser-id <ADV_ID> --campaign-id <ORDER_ID>` |
| Read full build (GET-only) | `amazon_dsp_get_campaign_structure` | `--advertiser-id <ADV_ID> --campaign-id <ORDER_ID>` |
| Create order | `amazon_dsp_create_order` | `--advertiser-id`, `--name`, `--budget` *(lifetime)*, `--start-date`, `--end-date`, `--goal` |
| Create line item | `amazon_dsp_create_line_item` | `--campaign-id`, `--advertiser-id`, `--name`, `--budget`, `--start-date`, `--end-date`, `--bid`, `--inventory-type` |
| Pause / resume order | `amazon_dsp_pause_order` | `--campaign-id`, `--advertiser-id`, `--action pause\|resume` |
| Pause / resume line items | `amazon_dsp_update_line_items_state` | `--advertiser-id`, `--line-item-id <ID>` *(repeatable)*, `--action pause\|resume` |
| Update order budget / end | `amazon_dsp_update_order_budget` / `amazon_dsp_update_order_end_date` | `--campaign-id`, `--advertiser-id`, `--budget` or `--end-date` |
| Update line item / flight | `amazon_dsp_update_line_item` | `--line-item-id`, `--action update-flight --start-date --end-date` |
| Inspect / edit domain lists | `amazon_dsp_list_domain_targets` / `amazon_dsp_manage_domain_targets` | `--advertiser-id`, `--ad-group-id` (or `--list-domain-lists`), `--action add\|remove`, `--domains`, `--exclude`\|`--include` |
| Pull async metrics | `amazon_dsp_pull_metrics` | `--advertiser-id`, `--days`, `--report-type`, `--dimensions` |

## Sequenced Workflow

### Step 1: Discover Profile, Advertiser & Existing Orders
```json
{"script_name": "amazon_dsp_list_profiles", "platform": "AMAZON_DSP"}
```
Then list advertisers (`--profile-id <PROFILE_ID>`) and existing orders (`amazon_dsp_list_orders --advertiser-id <ADV_ID>`) to verify currency, active flights, and prevent duplicate orders.

### Step 2: Stage Inactive Parent Order & Obtain Human Approval Before Line-Item Creation
1. Create the parent order in `INACTIVE`/`PAUSED` state via `amazon_dsp_create_order` (`--advertiser-id <ADV_ID> --name "<ORDER_NAME>" --budget "<LIFETIME_BUDGET>" --start-date "<YYYY-MM-DD>" --end-date "<YYYY-MM-DD>" --goal AWARENESS|CONSIDERATION|CONVERSION|REMARKETING`), and run `amazon_dsp_get_campaign_structure` (GET-only; never enables delivery) to verify the staged order remains `PAUSED`/inactive with accurate lifetime budget and flight dates.
2. **Human Approval Gate (Before `amazon_dsp_create_line_item`)**: Because `amazon_dsp_create_line_item` calls `_ensure_campaign_active` on `--campaign-id` / `--order-id`, **do NOT call `amazon_dsp_create_line_item` on a paused order before Step 3 obtains explicit human approval** (unless using an execution path verified to keep the parent order `INACTIVE`/`PAUSED` throughout execution). Present the staged order readback together with the proposed isolated line-item specs (`name`, `budget`, `start-date`, `end-date`, `bid`, `inventory-type`, frequency caps) and supply-hygiene domain exclusions for explicit operator sign-off.

### Step 3: Create Approved Line Items, Apply Domain Exclusions & Verify Delivery State
1. Only **after explicit human approval**, create the approved isolated line items and attach supply-hygiene domain exclusions:
   ```json
   {
     "script_name": "amazon_dsp_create_line_item",
     "platform": "AMAZON_DSP",
     "args": [
       "--campaign-id", "<ORDER_ID>",
       "--advertiser-id", "<ADV_ID>",
       "--name", "STV_InMarket_Category",
       "--budget", "1500",
       "--start-date", "2026-02-01",
       "--end-date", "2026-03-31",
       "--bid", "2.50",
       "--inventory-type", "STREAMING_TV"
     ]
   }
   ```
   Apply domain exclusions where approved via `amazon_dsp_manage_domain_targets` (`--action add --domains "lowquality.example,parked.example" --exclude`).
2. **Post-Build Readback & Delivery Control**:
   - If the operator approved live launch, verify the parent order is active (`amazon_dsp_pause_order --campaign-id <ORDER_ID> --advertiser-id <ADV_ID> --action resume --no-cascade-ad-groups`), resume the approved child line items via `amazon_dsp_update_line_items_state` (`--advertiser-id <ADV_ID> --line-item-id <LINE_ITEM_ID_1> --action resume`), and re-verify both order and line-item states via `amazon_dsp_get_campaign_structure`.
   - If the operator approved line-item build only (holding launch), immediately pause the parent order via `amazon_dsp_pause_order --campaign-id <ORDER_ID> --advertiser-id <ADV_ID> --action pause` and confirm `PAUSED`/inactive state across the order and line items via `amazon_dsp_get_campaign_structure`.

### Step 4: Pull Async Reports & Supply Hygiene Audit
```json
{
  "script_name": "amazon_dsp_pull_metrics",
  "platform": "AMAZON_DSP",
  "args": ["--advertiser-id", "<ADV_ID>", "--days", "30", "--report-type", "INVENTORY", "--dimensions", "ORDER,LINE_ITEM,SITE,SUPPLY"]
}
```
Inspect `SITE`/`SUPPLY` viewability and DPV/purchase efficiency before proposing domain exclusions or bid adjustments.

## Error Recovery

- **`REPORT_FAILED` or Report Timeout**: Async `INVENTORY` or high-cardinality `GEOGRAPHY` reports over 30+ days can time out in regional queues - retry with `--days 7` or fewer dimensions.
- **`ADVERTISER_NOT_FOUND` / `PROFILE_NOT_FOUND`**: Re-run `amazon_dsp_list_profiles` and `amazon_dsp_list_advertisers` to confirm the `profile_id` → `advertiser_id` pairing rather than asking the user to reconnect (`ad-connection-triage`).
- **`ORDER_NOT_ACTIVE` on Line-Item Resume**: Check parent order flight dates (`--end-date` in the past) and order state via `amazon_dsp_list_orders` before resuming child line items.
