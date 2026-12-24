---
name: mixpanel-mcp
description: "Run read-only Mixpanel product analytics queries via Synter MCP to list projects, inspect event taxonomies, and segment event counts by property. Use when the user asks to list Mixpanel projects or events, analyze daily or monthly product event trends, or break down Mixpanel signups by UTM properties; do not use for tracking new events or mutating user profiles."
---

# Mixpanel MCP (Read-Only)

Query product event taxonomies and property-segmented event counts from a workspace's connected `MIXPANEL` Service Account (`username` + `secret`).

## Inputs & Prerequisites

1. **Connected `MIXPANEL` Service Account:** Never ask for Service Account secrets in chat - direct disconnected users to `/settings/credentials` (the Service Account must be a member of the target Mixpanel project).
2. **Data residency (`--region`):** Defaults to US (`mixpanel.com`). Pass `--region eu` or `--region in` for EU/India residency projects when not stored on the connection - wrong-region calls fail with auth/project errors.
3. **Query API quotas:** Mixpanel caps the Query API at **60 queries/hour** and **5 concurrent queries** per project - plan targeted queries and never poll in a loop.

## Execution Workflow

### Step 1 - Resolve `--project-id` (When Not Stored on Connection)

```json
{"script_name":"mixpanel_list_projects","platform":"MIXPANEL","args":[]}
```
*(Note: `mixpanel_list_projects` reads `/api/app/me`; if restricted on a Service Account, ask the user for the numeric `--project-id`.)*

### Step 2 - Discover Exact Event Names

Never guess event capitalization or naming - list real project events first:

```json
{"script_name":"mixpanel_list_events","platform":"MIXPANEL","args":["--limit","1000"]}
```
- `--type`: `general` (default), `unique`, or `average`.
- No cursor pagination exists; if exactly `--limit` names return, the response marks `partial` - increase `--limit` before claiming exhaustive coverage.

### Step 3 - Run Event Segmentation Queries

Query one exact `--event` over inclusive `YYYY-MM-DD` dates (`--from-date`, `--to-date`):

```json
{"script_name":"mixpanel_get_segmentation","platform":"MIXPANEL","args":["--event","Sign Up","--from-date","2026-09-01","--to-date","2026-09-30","--unit","day"]}
{"script_name":"mixpanel_get_segmentation","platform":"MIXPANEL","args":["--event","Sign Up","--from-date","2026-09-01","--to-date","2026-09-30","--on","properties[\"utm_source\"]","--limit","100"]}
```

- `--unit`: `minute`, `hour`, `day` (default), or `month`.
- `--type`: `general` (total events), `unique` (unique users), or `average`.
- `--on`: Property breakdown expression (default top `60` values, max `10,000`; hitting `--limit` flags `partial` - raise `--limit` if full tail is needed).
- `--where`: Optional Mixpanel filter expression.

## Safety Gates & Error Recovery

- **Strictly read-only:** These scripts never ingest events or edit Mixpanel user profiles. Do not invent write scripts.
- **`PLATFORM_AUTH` (`401` / `403`):** Indicates invalid credentials, missing Service Account project membership, or mismatched `--region` (`us` vs. `eu` / `in`). Check `--region` once; if still failing, ask the user to verify the service account's project membership. Do not ask them to reconnect; report the exact error instead.
- **`PLATFORM_RATE_LIMIT` (`429`):** Stop immediately and wait for the hourly quota window - never retry in a loop or fabricate `0` event counts on failed queries.

## Output Deliverable

Run Synter Ångström verification (`angstrom_verify_output` with same-run `mixpanel_*` tool outputs) as the final step. Return a concise analytics table reporting verified live connection/query status, the Mixpanel `project_id` + region, exact `--event` and date window, `--type` / `--unit`, provider readback segmented counts (e.g., by `utm_source`), any `partial` truncation notice, and concrete Ångström verification proof. If verification or query readback is blocked (`401`/`403`/`429`), report the blocked condition explicitly instead of claiming verified completion.
