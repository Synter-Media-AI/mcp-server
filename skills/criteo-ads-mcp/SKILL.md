---
name: criteo-ads-mcp
description: "Pull and persist Criteo Commerce Media campaign performance reports via Synter MCP using the pinned 2026-01 API and catalog hygiene rules. Use when the user asks to pull Criteo Ads metrics, inspect Criteo date-range spend, or audit Criteo retargeting vs conquest structure; do not use for creating or mutating Criteo campaigns, bids, or budgets (reporting-only surface)."
---

# Criteo Ads MCP

Pull Criteo Commerce Media performance analytics through Synter's `CRITEO` integration pinned to the supported Criteo `2026-01` API contract.

## Prerequisites & Inputs

1. **Connected `CRITEO` workspace account**: Synter injects OAuth credentials and the default advertiser identifier automatically. If the workspace has no active Criteo connection, direct the user to `/settings/credentials` - never ask for client secrets in chat.
2. **Optional parameters**: Lookback window (`--days N` or `--start-date YYYY-MM-DD` + `--end-date YYYY-MM-DD`), explicit `--advertiser-id ID` when multiple advertisers exist, `--user-id ID` when required by internal runner context, and `--dry-run` only when skipping database persistence.

## Capability & Safety Boundary (Reporting-Only)

- **Strict read-only surface**: Synter's Criteo MCP currently exposes `pull_criteo_ads` for reporting only.
- **Never claim write execution**: Do not invent or claim campaign, ad set, budget, bid, audience, or creative mutation scripts for Criteo. When the user requests structural changes (e.g., splitting blended audiences), deliver concrete line-item architecture recommendations for execution in Criteo Management Center.

---

## Execution Workflow

### Step 1: Pull Criteo Performance Metrics
Execute `pull_criteo_ads` via `run_ppc_script`:

```json
{"script_name":"pull_criteo_ads","platform":"CRITEO","args":["--days","30"]}
```

- **Supported flags (exact set)**: `--days N`, `--start-date YYYY-MM-DD`, `--end-date YYYY-MM-DD`, `--advertiser-id ID`, `--user-id ID`, and `--dry-run`.
- **Persistence behavior**: Omit `--dry-run` whenever the user wants metrics ingested/persisted into Synter reporting; pass `--dry-run` only to preview connection/read output without writing rows.

### Step 2: Audit Commerce AI & Audience Isolation
Evaluate returned ad-set / campaign rows against Criteo Commerce AI best practices:
1. **Strict Audience & Conquesting Isolation (Mandatory)**: Never blend competitor conquesting, dynamic retargeting, and category prospecting inside a single campaign or ad set. Recommend isolating into dedicated line items:
   - `Criteo_Competitor_Conquest` (shoppers viewing competitor retail PDPs)
   - `Criteo_Dynamic_Retargeting` (visitors who engaged with the advertiser's own SKUs)
   - `Criteo_Commerce_Prospecting` (in-market category intent from the Criteo Shopper Graph)
2. **Catalog Feed Hygiene**: Flag high-bounce or elevated-CPC line items for SKU catalog verification - product IDs, stock availability, and pricing in the Criteo feed must match live landing-page metadata to protect Product Affinity Score and DCO predictive CTR/CR.

---

## Error Recovery & Fallback

- **401 / 403 authentication or advertiser-access failure**: Classify as `connection_unavailable` and prompt reconnection at `/settings/credentials` or verification of `--advertiser-id`; never report failed API reads as `$0` spend or `0` conversions.
- **429 rate limit or transient 5xx**: Retry with backoff using a bounded date range (`--start-date` / `--end-date`).
- **Warehouse sync warning**: If native Criteo rows return with `sync_success: false`, still present the live provider metrics to the user and note the non-fatal persistence warning.

## Outputs & Example

Return: (1) Advertiser ID & Exact Date Window, (2) Spend, Displays/Impressions, Clicks, Conversions, Revenue, CPC, and ROAS summary, and (3) Line-Item Isolation & Catalog Feed Recommendations.

**Example - Pulling Q3 Criteo Performance (`2026-09-01` to `2026-09-30`):**
```json
{"script_name":"pull_criteo_ads","platform":"CRITEO","args":["--start-date","2026-09-01","--end-date","2026-09-30"]}
```
- **Deliverable**: Summarize delivered spend, clicks, attributed sales, and ROAS across `Criteo_Dynamic_Retargeting` vs `Criteo_Commerce_Prospecting`, flag any blended retargeting+conquest ad set for manual split in Criteo Management Center, and cite Criteo's `2026-01` analytics contract (`https://developers.criteo.com/marketing-solutions/docs/analytics`).
