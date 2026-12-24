# OpenAI Ads Capability Boundary & Live Validation SOP

## Capability Boundary - Unimplemented Surface

Synter implements ~26 of the ~48 documented OpenAI Ads endpoints. Do not promise or improvise raw REST calls for the surfaces below; check `https://developers.openai.com/ads/llms-full.txt` for current API documentation and state plainly when an endpoint is not yet built.

| Area | Status in Synter |
|---|---|
| Custom Audiences (create / add / remove / replace / merge / list) | **Not implemented.** OpenAI Ads is not yet an audience sync destination. |
| Conversion pixels & API keys (`POST /conversions/pixels`, `/conversions/api_keys`) | **Not implemented as scripts.** Provisioned via Settings → Credentials. |
| Bulk API (`/bulk_mutation_jobs`) | Not implemented. |
| Ad preview (`POST /ads/{id}/preview`) | Not implemented. |
| Retrieve-single (`GET /ad_groups/{id}`, `GET /ads/{id}`, `GET /ad_account`) | Not implemented; use the list scripts instead. |
| Product / Delta Feeds (`PATCH /feeds/{id}/products`) | Not implemented. |

---

## Live Validation SOP (Synter-Owned Test Account Only)

Use this procedure to validate script changes end-to-end. **Run only against Synter's own test ad account - never a customer's.**

### Phase 1 - Zero-Spend Contract Validation (`paused`)
Payload and billing-event contracts validate at create time with `$0` spend while `paused`:

1. Call `openai_ads_list_conversion_events` and capture one **standard** (`is_standard: true`) `ces_...` ID.
2. Create three `$1.00` minimum lifetime-budget campaigns (`paused`), one per `--bidding-type`: `impressions`, `clicks`, and `conversions` (passing the single standard `ces_...` ID).
3. Under each campaign, create an ad group with `--billing-event inherit` and its matching bid flag (`--max-bid-cpm-usd`, `--max-bid-cpc-usd`, `--max-bid-cpa-usd`).
4. Run negative guard tests (each must be refused fast, never silently converted):
   - `--max-bid-cpm-usd` against the `conversions` campaign
   - `--billing-event impression` against the `conversions` campaign
   - Bid exceeding `$100`
5. Run `openai_ads_upload_file` → `file_id` → `openai_ads_create_ad` under each ad group.
6. Re-list every level and diff stored budget, geo, `bidding_type`, `billing_event_type`, `max_bid_micros`, URL, `file_id`, `configured_status`, and review status.
7. Archive all three test campaigns.

### Phase 2 - Paid Delivery Validation (Explicit Sign-Off Required)
Only after Phase 1 passes and with explicit owner approval on the exact dollar cap: activate **one** test campaign at a `$1-$5` lifetime cap, verify impressions/clicks via `openai_ads_pull_metrics`, fire a test CAPI conversion and verify attribution, then archive immediately and set a reminder to confirm archival.

### Testing Uncommitted Script Changes
MCP calls hit the deployed backend, not local files. Validate in order:
1. Run local unit tests first (covers billing-event, provenance, and bid-unit logic offline):
   ```bash
   cd apps/ppc-backend
   /usr/bin/python3 -m pytest tests/ -k openai -q
   ```
2. Deploy to staging and test via `run_ppc_script` / MCP against a Doppler-backed Synter test account. Never export a customer `OPENAI_ADS_API_KEY` from `platform_connections` into a local shell.
