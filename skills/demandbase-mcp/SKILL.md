---
name: demandbase-mcp
description: "List Demandbase ABM campaigns and export asynchronous campaign, account, and creative performance reports through Synter's read-only MCP. Use when the user asks to pull Demandbase campaign summaries, account engagement rollups, or creative metrics, or resume a pending export job; do not use for creating, editing, or pausing Demandbase campaigns (read-only integration)."
---

# Demandbase MCP (Read-Only)

Query Demandbase ABM campaign summaries and account/creative performance exports using the workspace's connected `DEMANDBASE` API Key Set (client ID + secret stored in Synter, which mints bearer tokens automatically).

## Prerequisites & Capability Boundary

1. **Connected `DEMANDBASE` credentials**: If the workspace has no active Demandbase connection, direct the user to `/settings/credentials` (early access) - **never** ask the user to paste client IDs or secrets into chat.
2. **Strict read-only scope**: Only `demandbase_get_campaigns` and `demandbase_get_performance` exist. Nothing in Synter creates, edits, pauses, or updates budgets on Demandbase campaigns; state this explicitly if asked to mutate campaigns.
3. **Dynamic schema rule**: Column names are returned directly from Demandbase's `/v1/fields` catalog per report type - inspect actual returned column headers rather than assuming `spend` or `clicks` keys exist. (Note: both tools are report pulls: 2 credits, `api_call`.)

---

## Execution Workflow

Demandbase has no synchronous reporting endpoint; every call launches an asynchronous Data Export job, polls up to `--max-wait` seconds (default `120`), and downloads finished files.

### Step 1: List Campaigns via `campaign_summary` Export
```json
{"script_name":"demandbase_get_campaigns","platform":"DEMANDBASE","args":["--source","all"]}
```
- `--source`: `all` (default), `demandbase`, `linkedin`, or `google` (returns one summary row per campaign).

### Step 2: Pull Campaign, Account, or Creative Performance
```json
{
  "script_name": "demandbase_get_performance",
  "platform": "DEMANDBASE",
  "args": [
    "--report-type", "campaign_performance_rollup",
    "--start-date", "2026-09-01",
    "--end-date", "2026-09-23"
  ]
}
```
- **Supported `--report-type` values**:
  - Daily rollups (require `--start-date` and `--end-date`): `campaign_performance_rollup` (default), `campaign_account_rollup`, `creative_performance_rollup`.
  - Lifetime / summary (ignore date range): `campaign_account_lifetime`, `creative_performance_lifetime`, `campaign_summary`.
  - Every report type except `campaign_summary` accepts `--source demandbase` only.
- **Optional narrowing flags**: `--fields` (comma-separated Demandbase column names) and repeatable `--campaign-id` (`campaignId In` filter; if rejected by the tenant, drop `--campaign-id` and filter returned `rows` client-side).

### Step 3: Handle Async Job Status Properly

| `status` | Meaning & Mandatory Next Action |
| -------- | ------------------------------- |
| `ok` | Export completed; read `rows` / `campaigns` and inspect returned column names. |
| `pending` | Export job is still running (**zero rows read yet**). Re-run with `["--job-id", "<job_id>"]` - **never** report `"0 campaigns"` or `"no data"` from `pending`, and never start a duplicate export job. |
| `failed` | Job failed, returned empty file metadata, or Demandbase rejected the request (`401`, `403`, `429`). |

Resume a `pending` export:
```json
{"script_name":"demandbase_get_performance","platform":"DEMANDBASE","args":["--job-id","<job_id>"]}
```

---

## Error Recovery & Fallback

- **`429` rate/concurrency limit**: Demandbase enforces concurrent export-job and rolling export-size quotas. Wait for in-flight jobs (`--job-id`) to finish instead of firing new exports immediately.
- **`401` / `403` errors**: `401` indicates invalid/revoked API Key Set (`/settings/credentials`); `403` indicates the Demandbase admin key lacks Data Export permission. Report as `access_blocked`, never as zero delivery.
- **`--campaign-id` filter rejection**: Re-run the export without `--campaign-id` and filter the downloaded rows locally.

## Outputs & Example

Return: (1) Report Type, Source & Date Window, (2) Job Status & Row Count, and (3) ABM Campaign / Account Performance Table using verified Demandbase column names.

**Example - Exporting September ABM Account Engagement:**
1. Call `demandbase_get_performance` with `--report-type campaign_account_rollup --start-date 2026-09-01 --end-date 2026-09-23`.
2. First call returns `{"status": "pending", "job_id": "exp_9921"}` -> poll once with `["--job-id", "exp_9921"]` -> returns `status: "ok"` with `rows`.
3. Inspect column headers on `rows[0]` and summarize top engaged target accounts and impressions/clicks without fabricating missing currency columns.
