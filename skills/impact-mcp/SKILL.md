---
name: impact-mcp
description: "Query read-only affiliate marketing data from impact.com including active programs, conversion actions by state or date, and async report exports. Use when the user asks to list impact.com campaigns, pull pending or approved affiliate conversions, or export partner performance reports; do not use for reversing actions, editing affiliate contracts, or modifying payouts."
---

# impact.com MCP (Read-Only)

Query affiliate programs, conversion actions, and asynchronous performance exports from a workspace's connected `IMPACT` Brand account (Account SID + Auth Token).

## Inputs & Prerequisites

1. **Connected `IMPACT` credentials:** Synter injects the workspace's connected Brand credentials automatically. Never ask the user to paste an Auth Token in chat; if `IMPACT` is disconnected, direct them to `/settings/credentials` (read-only token access is sufficient).
2. **Program (`--campaign-id`) & Date Window:** Required on action and report pulls whenever the account has multiple programs; dates use `YYYY-MM-DD`.

## Execution Workflow

### Step 1 - Discover Programs ("Campaigns")

impact.com names affiliate programs "Campaigns" in its API. List active programs first to resolve `--campaign-id`:

```json
{"script_name":"impact_get_campaigns","platform":"IMPACT","args":["--state","ACTIVE"]}
```

- Automatically paginates `@nextpageuri` (`--page-size`, `--max-pages`).
- If status returns `partial`, pagination hit a bound - increase `--max-pages` per `completeness.widen` before claiming totals are complete.

### Step 2 - Query Conversion Actions

Pull conversion rows by program, date window, and approval state:

```json
{"script_name":"impact_get_actions","platform":"IMPACT","args":["--campaign-id","1017","--start-date","2026-08-01","--end-date","2026-09-23","--state","APPROVED"]}
```

- `--campaign-id`: Required unless the account contains exactly one program.
- **Window splitting:** impact.com caps single queries at 45 days; the script splits longer ranges automatically and paginates each window to exhaustion.
- `--date-field`: `event` (default: conversion timestamp), `updated` (last record modification; state transitions alone do not count), or `locking` (approval/lock date).
- `--state`: `PENDING`, `APPROVED`, or `REVERSED`.
- Customer PII/identifiers are omitted by default; pass `--full` only when raw action objects are explicitly needed.

### Step 3 - Run Asynchronous Performance Reports

**Quota warning:** impact.com caps `ReportExport` at **100 requests per day**. Always list report handles first, trigger the export once, and poll via `--job-id`:

```json
{"script_name":"impact_get_performance","platform":"IMPACT","args":["--list-reports"]}
{"script_name":"impact_get_performance","platform":"IMPACT","args":["--report-id","<Id>","--campaign-id","1017","--start-date","2026-09-01","--end-date","2026-09-23"]}
{"script_name":"impact_get_performance","platform":"IMPACT","args":["--job-id","<job_id>"]}
```

- Most reports require `--campaign-id` (mapped to `PUB_CAMPAIGN`).
- Read column definitions dynamically from the returned `columns` array rather than assuming fixed headers.

## Safety & Read-Only Guardrails

- **Strictly read-only:** Nothing in `impact-mcp` reverses conversions, modifies partner contracts, or alters payouts. Refuse mutation requests plainly rather than inventing write scripts.
- **Protect the 100/day export quota:** When `impact_get_performance` returns `pending`, **zero rows have been read yet**. Resume exclusively with `--job-id` (which does not consume another `ReportExport` slot) - never re-submit `--report-id` to "refresh" a running job.

## Error Recovery & Rate Limits

- **HTTP 429 (`status: failed`):** Default hourly quota is 1,000 requests/hour. Read `rate_limit.reset_seconds` and wait before retrying - never loop retries back-to-back.
- **`partial` responses:** Report the bounded count as partial and re-run with wider `--max-pages` when exact totals are required.
- **Empty vs. failed:** An empty completed array means zero conversions matched the `--date-field` and `--state` filter; a `failed` or `pending` status means data was not retrieved - never report `0` conversions from a pending/failed job.

## Output Format

Present a concise summary naming the `IMPACT` program ID/name, exact date window + `--date-field`, action counts/payouts split by `--state`, and any `partial` completeness caveats.
