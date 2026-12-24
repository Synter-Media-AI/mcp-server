# Google Ads Conversion Mutation Snippets & Testing Guide

## Inspecting Account Conversion Tracking ID via Synter MCP

The `AW-XXXXXXXXXX` tag on the website must match the account's **effective** conversion tracking ID (never `customer.id`): inspect `customer.conversion_tracking_setting.conversion_tracking_status`, and when cross-account conversion tracking is enabled (`CONVERSION_TRACKING_MANAGED_BY_ANOTHER_MANAGER` or `CONVERSION_TRACKING_MANAGED_BY_THIS_MANAGER` with `cross_account_conversion_tracking_id` populated), compare against `customer.conversion_tracking_setting.cross_account_conversion_tracking_id`; otherwise compare against `customer.conversion_tracking_setting.conversion_tracking_id`. Query via `run_gaql_query` (or `run_ppc_script` with `google_ads_list_conversions`), using workspace OAuth credentials and `Authorization: Bearer $SYNTER_API_KEY` when calling the Synter MCP HTTP endpoint:

```bash
curl -s -X POST "https://mcp.synterai.com/mcp" \
  -H "Authorization: Bearer $SYNTER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "run_gaql_query",
      "arguments": {
        "customer_id": "[CUSTOMER_ID]",
        "query": "SELECT customer.id, customer.descriptive_name, customer.conversion_tracking_setting.conversion_tracking_status, customer.conversion_tracking_setting.conversion_tracking_id, customer.conversion_tracking_setting.cross_account_conversion_tracking_id FROM customer"
      }
    }
  }' | jq .
```

## Listing Enabled Primary vs Secondary Conversion Actions

Prefer `run_ppc_script` (`script_name: "google_ads_list_conversions"`) or execute the following GAQL query via `run_gaql_query`:

```sql
SELECT conversion_action.id,
       conversion_action.name,
       conversion_action.status,
       conversion_action.category,
       conversion_action.primary_for_goal
FROM conversion_action
WHERE conversion_action.status = 'ENABLED'
```

## Updating Conversion Action Primary Status, Status, and Category

Require explicit human approval before executing any `ConversionActionService` mutation.

```python
from google.ads.googleads.client import GoogleAdsClient
from google.api_core import protobuf_helpers
import os

os.environ["GOOGLE_ADS_USE_PROTO_PLUS"] = "True"
client = GoogleAdsClient.load_from_env()
service = client.get_service("ConversionActionService")
customer_id = "[CUSTOMER_ID]"

op = client.get_type("ConversionActionOperation")
op.update.resource_name = f"customers/{customer_id}/conversionActions/[CONVERSION_ACTION_ID]"
op.update.primary_for_goal = True  # Set False to demote to secondary
op.update.status = client.enums.ConversionActionStatusEnum.ENABLED
op.update.category = client.enums.ConversionActionCategoryEnum.SIGNUP  # PURCHASE, REQUEST_QUOTE, SUBMIT_LEAD_FORM, BOOK_APPOINTMENT
client.copy_from(op.update_mask, protobuf_helpers.field_mask(None, op.update._pb))

response = service.mutate_conversion_actions(customer_id=customer_id, operations=[op])
print(f"Updated: {response.results[0].resource_name}")
```

## Creating a New Conversion Action

### Option 1: Import from GA4 (Recommended when GA4 events already fire cleanly)
1. Create or confirm the event in GA4 (`signup`, `purchase`).
2. In GA4: Admin -> Events -> Mark event as key event/conversion.
3. Verify Google Ads -> Tools & Settings -> Linked accounts -> Google Analytics (GA4) links the live GA4 property.
4. Import the GA4 conversion action into Google Ads and set `primary_for_goal` only if no duplicate `WEBPAGE` gtag action is already primary for the same event.

### Option 2: Create Website Conversion via API

```python
op = client.get_type("ConversionActionOperation")
op.create.name = "Signup"
op.create.category = client.enums.ConversionActionCategoryEnum.SIGNUP
op.create.type = client.enums.ConversionActionTypeEnum.WEBPAGE
op.create.status = client.enums.ConversionActionStatusEnum.ENABLED
op.create.primary_for_goal = True
op.create.value_settings.default_value = 0.0
op.create.value_settings.always_use_default_value = False  # Pass dynamic transaction value or verified lead value explicitly

response = service.mutate_conversion_actions(customer_id=customer_id, operations=[op])
print(f"Created: {response.results[0].resource_name}")
```

## Interactive Browser & Tag Verification

1. **Chrome DevTools Network Check**: Filter by `collect` or `conversion`, trigger the real conversion action, and inspect outbound beacons to `google-analytics.com/g/collect` (GA4), `googleads.g.doubleclick.net` (Google Ads), and `www.facebook.com/tr` (Meta).
2. **GTM Preview Mode**: Open `tagmanager.google.com` -> Preview -> enter landing URL -> trigger the conversion action -> confirm the conversion tag appears under **Tags Fired** (not merely on baseline page load).
3. **Conversion Latency**: Google Ads conversion rows typically populate within 3-24 hours under `Campaigns -> Segment -> Conversions -> Conversion action`.
4. **Synter Health Endpoint**: `GET https://syntermedia.ai/api/health/conversion-tracking` returns configured pixel and CAPI token health for Synter's own workspace.
