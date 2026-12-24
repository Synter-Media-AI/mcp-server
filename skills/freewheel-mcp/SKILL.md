---
name: freewheel-mcp
description: "Pull and persist FreeWheel Buyer Cloud CTV performance reports via Synter MCP and audit Video Completion Rate and pod isolation. Use when the user asks to pull FreeWheel CTV metrics, inspect Comcast or NBCU delivery, or audit VCR and household frequency caps; do not use to create or edit FreeWheel campaigns or line items (reporting-only surface)."
---

# FreeWheel MCP

Pull FreeWheel Buyer Cloud programmatic CTV and premium video metrics through Synter's connected `FREEWHEEL` integration.

## Prerequisites & Reporting-Only Boundary

1. **Connected `FREEWHEEL` account**: Synter injects credentials automatically - never ask the user to paste API keys in chat. If disconnected, direct the user to `/settings/credentials`.
2. **Strict reporting-only surface**: Although FreeWheel Buyer Cloud publishes a v2.0 OpenAPI spec (`https://api-docs.freewheel.tv/advertiser/v2.0/docs/openapi-downloads`), Synter currently registers **only** `freewheel_pull_metrics`. Never claim or invent campaign, IO, line-item, bid, or creative mutation calls; state the read-only boundary clearly and provide actionable line-item recommendations for manual execution in FreeWheel Buyer Cloud.

---

## Execution Workflow

### Step 1: Inspect Contract & Pull FreeWheel Metrics
Inspect the script or pull and persist the requested date window via `run_ppc_script`:

```json
{"script_name":"freewheel_pull_metrics"}
{"script_name":"freewheel_pull_metrics","platform":"FREEWHEEL","args":["--days","30"]}
```

- **Supported flags (exact set)**: `--start-date YYYY-MM-DD`, `--end-date YYYY-MM-DD`, `--days N`, `--advertiser-id ID`, `--user-id ID`, and `--dry-run`.
- **Persistence rule**: Omit `--dry-run` whenever the user wants metrics ingested/persisted; `--dry-run` skips metric persistence on this read workflow.

### Step 2: Audit CTV Delivery Quality & Flight Isolation
Evaluate returned FreeWheel delivery metrics against CTV auction standards:
1. **Video Completion Rate (VCR) & VAST Hygiene**: Non-skippable premium CTV inventory (Comcast, NBCUniversal, programmer networks) should maintain **`VCR >= 92%`** and low Invalid Traffic (IVT). Flag line items below `92%` VCR for VAST tag certification and creative transcode inspection to prevent pod throttling.
2. **Competitor Conquesting & Network Isolation**: Recommend separating competitor dayparting and competitor-affinity CTV audiences into dedicated insertion orders / line items rather than blending them into broad reach flights.
3. **Household Frequency Capping**: Recommend enforcing **`1-2` impressions per household per 12 hours** to prevent living-room ad fatigue.

---

## Error Recovery & Fallback

- **`401` / `403` auth or advertiser-ID mismatch**: Report as `connection_unavailable` (never `$0` spend or `0` impressions) and guide the user to reconnect at `/settings/credentials` or verify `--advertiser-id`.
- **`429` rate limit or report timeout**: Narrow `--start-date` / `--end-date` and retry with backoff.
- **Downstream warehouse sync failure**: If `freewheel_pull_metrics` returns live provider rows with `sync_success: false`, deliver the live metrics immediately with a non-fatal sync note.

## Outputs & Example

Deliverable: (1) Advertiser ID & Date Range, (2) Spend, Impressions, Completed Views, VCR %, and CPM summary, and (3) Pod/VCR & Competitor Line-Item Isolation Recommendations.

**Example - 14-Day FreeWheel CTV Health Pull:**
```json
{"script_name":"freewheel_pull_metrics","platform":"FREEWHEEL","args":["--start-date","2026-09-01","--end-date","2026-09-14"]}
```
- **Deliverable**: Report `$18,400` spend, `613,333` impressions (`$30.00` CPM), and `94.6%` overall VCR - flagging one line item at `86.1%` VCR for VAST creative check and confirming competitor dayparting sits in its own IO.
