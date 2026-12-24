---
name: walmart-connect-mcp
description: "Validate signed Walmart Connect workspace access, pull snapshot performance reports, and run approval-gated pause, enable, or budget updates. Use when the user asks to pull Walmart Connect ad metrics, dry-run Walmart report parameters, pause or enable a Walmart campaign, or update daily budgets; do not use for creating new Walmart campaigns, editing keywords, or uploading creatives."
---

# Walmart Connect MCP

Operate Walmart Connect snapshot reporting (`pull_walmart_ads`) and bounded campaign status/daily-budget updates (`retail_media_update_campaign`) under strict RSA-signed access verification and approval gates.

## Prerequisites & Signed Access Gate

1. **Mandatory Triage Skills**: Load `improvisation-protocol` before calling `run_ppc_script`, and load `ad-connection-triage` before diagnosing any auth-looking error. Never default to asking the user to reconnect before verifying account selection, gateway URL, clock skew, and Walmart partner entitlements.
2. **Authorized Workspace & Encrypted Signing Material**:
   - Require an explicitly selected `WALMART_CONNECT` workspace connection containing `signing_private_key_encrypted` (supported encrypted envelope only), `consumer_id`, `key_version`, `api_base_url`, bearer token, and numeric `advertiser_id`.
   - Plaintext private keys, cached signatures/timestamps, or signing material inside tool args, logs, or ordinary metadata are strictly rejected (fails closed).
   - An `ACTIVE` connection row or registered script does **not** prove agency partner approval, write entitlement, public-key registration with Walmart, or live ad delivery.
3. **Strict Capability Boundary**: Campaign creation, keyword/bid mutations, and creative uploads are **not** registered in Synter. Never imply full Walmart API write parity.

## Registered Scripts

| Script | Operation Type | Supported Flags |
|--------|----------------|-----------------|
| `pull_walmart_ads` | Snapshot report job + Synter ingestion | `--days N`, `--start-date YYYY-MM-DD`, `--end-date YYYY-MM-DD`, `--advertiser-id ID`, `--user-id ID`, `--dry-run` |
| `retail_media_update_campaign` | Approval-gated pause, enable, or daily budget update | `--platform walmart_connect`, `--advertiser-id ID`, `--campaign-id ID`, `--action pause\|enable`, `--daily-budget AMOUNT`, `--dry-run` |

## Execution Workflow

### Step 1: Validate Parameters via Dry-Run First

Validate date windows (`1-61` inclusive days ending before today; default `end-date` is yesterday and `start-date` is `30` inclusive days prior) and positive integer IDs before executing live provider requests:

```sh
# Local offline request validation (builds payload without reading secrets, opening HTTP, or hitting DB)
python apps/ppc-backend/client-tools/pull_walmart_ads.py --advertiser-id 123 --days 1 --dry-run
```

> **Note**: Running `--dry-run` through the MCP runner still resolves workspace connections first - do not describe MCP dry-runs as end-to-end offline, and never treat dry-run or mocked test output as proof of live Walmart signing or entitlement.

### Step 2: Pull Snapshot Performance Reports (`pull_walmart_ads`)

Confirm workspace authorization (a live pull creates a provider-side snapshot job, polls to completion, downloads compressed CSV, and persists campaign/day rows in Synter):

```json
{
  "script_name": "pull_walmart_ads",
  "platform": "WALMART_CONNECT",
  "args": ["--days", "30"]
}
```

### Step 3: Stage & Disclose Campaign Updates (`retail_media_update_campaign`)

Always execute `--dry-run` first and present the exact mutation impact to the user:

```json
{
  "script_name": "retail_media_update_campaign",
  "platform": "WALMART_CONNECT",
  "args": [
    "--platform", "walmart_connect",
    "--advertiser-id", "123",
    "--campaign-id", "456",
    "--action", "pause",
    "--dry-run"
  ]
}
```

### Step 4: Execute Approved Mutation & Verify Per-Item Response

Only after explicit user approval (including total-budget cap removal disclosure when `--daily-budget` is set), re-run without `--dry-run` and verify per-item success and matching `campaign_id` in the Walmart response.

## Safety & Approval Gates

- **Total-Budget Cap Removal Disclosure (Mandatory)**: Setting Walmart `dailyBudget` via `--daily-budget AMOUNT` **removes any existing total-budget cap** on that campaign (payload omits `budgetType`). Disclose this explicitly and obtain user confirmation before removing `--dry-run`.
- **Write Approval Gate**: Never execute `retail_media_update_campaign` without `--dry-run` unless the user has approved the exact `advertiser_id`, `campaign_id`, action (`pause`/`enable`), and finite positive `--daily-budget`.
- **Zero Credential Exposure**: Never echo RSA keys, consumer tokens, or invented key-onboarding URLs. Secure key provisioning and Walmart public-key registration must be verified out-of-band.

## Error Recovery & Fallbacks

- **Missing / Unencrypted Signing Config**: Connection resolution fails closed (and the legacy web adapter fails closed directing callers to the backend). Report the exact missing metadata field (`signing_private_key_encrypted`, `consumer_id`, `key_version`, or `api_base_url`) rather than fabricating zeroes or prompting blind OAuth reconnects.
- **Invalid Date Window (`>61` days or includes today)**: Clamp `end-date` to yesterday (`YYYY-MM-DD`) and split historical backfills into `<= 61`-day windows.
- **401 / 403 Partner Entitlement Rejection**: Distinguish between RSA signature/clock mismatch (`ad-connection-triage`) and missing Walmart partner write entitlement (read-only partner tier); report exact HTTP status and stop.
- **Unsupported Mutation Requested (Create / Keywords / Bids)**: Refuse cleanly, state that only reporting, `pause`/`enable`, and `dailyBudget` updates are registered, and offer a readback report instead.

## Output Contract & Concrete Example

Return:
1. **Execution Mode**: `offline-cli-dry-run`, `mcp-dry-run` (unverified entitlement), or `live-signed-response`.
2. **Verified Metrics or Mutation Receipt**: Advertiser ID, date window or campaign ID, aggregated spend/sales/ROAS rows (or per-item mutation status), and any persistence warnings.

**Example - Pausing Campaign `456` Under Advertiser `123`:**
1. Run `retail_media_update_campaign` with `["--platform", "walmart_connect", "--advertiser-id", "123", "--campaign-id", "456", "--action", "pause", "--dry-run"]`.
2. Present validated payload to the user; after explicit `"Approved"`, run without `--dry-run` and confirm per-item success for campaign `456`.

## Official References

- [Walmart Partner Types & API Access Matrix](https://developer.walmart.com/advertising-partners-search/docs/partner-types-and-api-access)
- [Walmart Advertising Signing & Reporting Docs](https://developer.walmart.com/advertising-partners-search/docs/)
