# Platform Conversion Mappings, CSV Schema & Requirements

> **Script names below are illustrative.** Resolve the real name and its
> exact arguments with `list_available_scripts` and `inspect_script` before
> calling - several examples in this file name scripts that are not in the
> public catalog.

## Bulk Import CSV Schema

```csv
event_id,event_name,timestamp,value,currency,email,phone,gclid,fbclid,twclid,rdt_cid,ttclid
order_001,purchase,2026-01-15T10:30:00Z,199.99,USD,user1@example.com,+14155551111,abc123,,,,
order_002,purchase,2026-01-15T11:45:00Z,49.99,USD,user2@example.com,,def456,ghi789,,,
lead_001,lead,2026-01-15T14:00:00Z,0,USD,prospect@company.com,+14155552222,,,,jkl012,
```

| Column | Required | Description |
|--------|----------|-------------|
| `event_id` | Yes | Unique identifier for cross-platform deduplication |
| `event_name` | Yes | Internal event name present in `mapping.json` |
| `timestamp` | Yes | ISO 8601 event timestamp (`YYYY-MM-DDTHH:MM:SSZ`) |
| `value` | No | Conversion value (default `0`) |
| `currency` | No | ISO 4217 currency code (default `USD`) |
| `email` | No | Normalized lowercase email (SHA-256 hashed before dispatch) |
| `phone` | No | E.164 phone number (SHA-256 hashed before dispatch) |
| `gclid` / `fbclid` / `twclid` / `rdt_cid` / `ttclid` | No | Platform click identifiers captured on landing |

## Enhanced Matching Support Matrix

All PII fields are normalized (trimmed, lowercased) and SHA-256 hashed before transmission:

| Data Type | Google | Meta | X | Reddit | TikTok |
|-----------|--------|------|---|--------|--------|
| Email | Yes | Yes | Yes | Yes | Yes |
| Phone | Yes | Yes | Yes | No | Yes |
| First / Last Name | Yes | Yes | No | No | Yes |
| IP Address | No | Yes | Yes | Yes | Yes |
| User Agent | No | Yes | Yes | Yes | Yes |
| Click ID | `gclid` | `fbclid` | `twclid` | `rdt_cid` | `ttclid` |

## Default Cross-Platform Event Mapping

```json
{
  "purchase": {
    "google": "purchase",
    "meta": "Purchase",
    "x": "purchase",
    "reddit": "Purchase",
    "tiktok": "CompletePayment"
  },
  "lead": {
    "google": "submit_lead_form",
    "meta": "Lead",
    "x": "signup",
    "reddit": "Lead",
    "tiktok": "SubmitForm"
  },
  "signup": {
    "google": "sign_up",
    "meta": "CompleteRegistration",
    "x": "signup",
    "reddit": "SignUp",
    "tiktok": "CompleteRegistration"
  },
  "add_to_cart": {
    "google": "add_to_cart",
    "meta": "AddToCart",
    "x": "add_to_cart",
    "reddit": "AddToCart",
    "tiktok": "AddToCart"
  },
  "begin_checkout": {
    "google": "begin_checkout",
    "meta": "InitiateCheckout",
    "x": "checkout_initiated",
    "reddit": "InitiateCheckout",
    "tiktok": "InitiateCheckout"
  }
}
```

## Platform-Specific Requirements & Credentials

All credentials are managed in Doppler / Nango and injected server-side:

- **Google Ads (Offline Conversion Import API v18)**: Requires `conversion_action_id` per event type and `gclid` within the 90-day click window (`GOOGLE_ADS_CUSTOMER_ID`, `GOOGLE_ADS_LOGIN_CUSTOMER_ID`, `GOOGLE_ADS_DEVELOPER_TOKEN`). Create missing actions first:
  ```bash
  run_ppc_script google_ads_create_conversion --name "CRM Purchase" --value 100
  ```
- **Meta (Conversions API)**: Requires `META_PIXEL_ID` (e.g., `1234567890`) and `META_CAPI_ACCESS_TOKEN`. Deduplicates browser + server events sharing `event_id`.
- **X (Conversion API)**: Requires `X_PIXEL_ID` and `twclid` or hashed email/phone.
- **Reddit (Conversions API v3)**: Requires `REDDIT_PIXEL_ID` and `REDDIT_USER_AGENT` header (`rdt_cid` attribution).
- **TikTok (Events API)**: Requires `TIKTOK_PIXEL_CODE` and `TIKTOK_ADVERTISER_ID` (`ttclid` attribution).

## Deduplication Receipt Schema

Each event stores per-platform delivery status so retries reuse the identical `event_id`:

```json
{
  "event_id": "order_12345",
  "sent_to": {
    "google": {"status": "success", "timestamp": "2026-01-18T12:00:01Z"},
    "meta": {"status": "success", "timestamp": "2026-01-18T12:00:02Z"},
    "x": {"status": "failed", "error": "rate_limited", "retry_at": "2026-01-18T12:01:00Z"},
    "reddit": {"status": "success", "timestamp": "2026-01-18T12:00:03Z"},
    "tiktok": {"status": "success", "timestamp": "2026-01-18T12:00:04Z"}
  }
}
```
