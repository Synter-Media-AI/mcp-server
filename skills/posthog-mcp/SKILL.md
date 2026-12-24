---
name: posthog-mcp
description: "Queries connected customer PostHog projects in read-only mode to list projects, inspect custom or PostHog event definitions, and run trends. Use when the user asks to list PostHog projects, search tracked event definitions, or pull daily, weekly, or UTM-broken-down event trends via Synter MCP; do not use to create PostHog insights, edit events, or toggle feature flags."
---

# PostHog MCP (Read-Only)

Query the workspace's connected customer `POSTHOG` project through `run_ppc_script` (`platform: "POSTHOG"`). All PostHog MCP operations are strictly read-only: nothing creates insights, modifies event definitions, or mutates feature flags.

## Inputs & Prerequisites

1. **Connected Customer Credential**: Uses the workspace's connected `POSTHOG` Personal API Key (`phx_...`) - never Synter's internal PostHog telemetry project.
   - Required read scopes on the Personal API Key: `organization:read`, `event_definition:read`, and `query:read`.
   - If no `POSTHOG` connection exists, direct the user to `/settings/credentials` to connect their key. Never ask the user to paste an API key in chat.
2. **Host & Region Resolution**:
   - Defaults to US Cloud (`us.posthog.com`), overridden automatically when the connection stores an instance URL (`eu.posthog.com` or a self-hosted `https://` instance).
   - `--region us|eu` switches PostHog Cloud regions only; it is refused for self-hosted connections.
3. **Target Window & Breakdown Scope**: Confirm date range (`--date-from`, `--date-to`), aggregation interval (`hour`, `day`, `week`, `month`), and any breakdown property (`utm_source`, `$current_url`, etc.).

## Workflow

1. **Resolve Project ID**
   If the connection does not store a default project or the workspace spans multiple environments, list available projects first:
   ```json
   {"script_name":"posthog_list_projects","platform":"POSTHOG","args":[]}
   ```
   *Checkpoint*: Confirm the returned `project_id`, organization name, and environment match the customer product before querying events. Pass `--project-id <ID>` on subsequent calls when no default project is stored.

2. **Verify Exact Event Names Before Running Trends**
   Never guess custom event casing (`signed_up` vs `user_signed_up`). Inspect tracked definitions first:
   ```json
   {"script_name":"posthog_list_event_definitions","platform":"POSTHOG","args":["--event-type","event_custom","--ordering","-last_seen_at"]}
   ```
   - `--event-type`: `event` (all), `event_custom` (no `$` prefix), `event_posthog` (`$`-prefixed autocapture/system events).
   - `--search`: Case-insensitive substring filter on event name.
   - Pagination flags: `--page-size`, `--max-pages`, `--max-results` (pages via `next` until exhausted or bounded).
   *Checkpoint*: Verify the target event has recent `last_seen_at` activity and note whether `partial` is true (widen using the flag indicated in `completeness.widen` if needed).

3. **Execute Read-Only Trends Query**
   Run `posthog_get_trends` using verified event names, explicit ISO dates, and aggregation math:
   ```json
   {"script_name":"posthog_get_trends","platform":"POSTHOG","args":["--event","$pageview","--date-from","2026-09-01","--date-to","2026-09-30","--interval","day"]}
   ```
   ```json
   {"script_name":"posthog_get_trends","platform":"POSTHOG","args":["--event","signed_up","--date-from","2026-09-01","--date-to","2026-09-30","--breakdown","utm_source","--breakdown-limit","50"]}
   ```
   - `--math`: `total` (event count, default), `dau` (unique users), `weekly_active`, `monthly_active`, `unique_session`, `first_time_for_user`.
   - `--interval`: `hour`, `day`, `week`, `month`.
   - `--breakdown-type`: `event` (default), `person`, `session`, `group`.
   - Repeat `--event` (up to 10) in a single call to compare multiple funnel steps on the same axis.

4. **Check Completeness & Deliver Grounded Summary**
   When `--breakdown` is used, PostHog returns up to `--breakdown-limit` top values. If PostHog reports additional values exist, the response flags `partial` - raise `--breakdown-limit` or explicitly disclose truncation in the summary. Note that wire formats derive from PostHog's OpenAPI schema; report exact returned series without fabricating zero counts for omitted breakdown buckets.

## Safety & Read-Only Guardrails

- **Read-Only Boundary**: These scripts never mutate customer PostHog state. If the user asks to create saved PostHog dashboards, cohorts, or feature flags, explain the read-only scope and provide HogQL or configuration specs via `posthog-analyst`.
- **Secret Hygiene**: Never request, echo, or log raw `phx_...` Personal API Keys in conversation output; route credential updates strictly through `/settings/credentials`.

## Error Recovery & Fallback

| Error / Condition | Cause | Recovery Action |
|---|---|---|
| `PLATFORM_AUTH` (HTTP 401 / 403) | Invalid/expired key or missing `organization:read`, `event_definition:read`, or `query:read` scope | Stop retrying. Direct the user to `/settings/credentials` to update the key with all three read scopes. |
| `PLATFORM_RATE_LIMIT` (HTTP 429) | PostHog hourly query budget exhausted | Stop immediately - do not retry in a loop. Report the rate-limit window and narrow `--event` series or date range on the next run. |
| `--region` rejected | Connection uses a self-hosted PostHog URL | Omit `--region` so the stored self-hosted instance URL is used directly. |
| `partial: true` in response | Result hit `--max-results` or `--breakdown-limit` | Re-run once with the widened flag suggested in `completeness.widen` or `--breakdown-limit`, or label output as top-N bounded. |

## Output Format & Example

Run Synter Ångström verification (`angstrom_verify_output` with same-run `posthog_*` tool outputs) as the final step. Report live connection/query status, the queried `project_id` (and event/entity IDs where applicable), exact date window, `--math` aggregation, completeness status, and provider readback series table; if verification is blocked (`401`/`403`/`429`), report that condition explicitly instead of claiming verified completion:

```markdown
### PostHog Trends - Project `12345` (2026-09-01 to 2026-09-30)
- **Live Status & Verification**: `OK` (`angstrom_verify_output` passed against `posthog_get_trends` readback)
- **Event**: `signed_up` (`--math first_time_for_user`, `--interval week`, `--breakdown utm_source`)
- **Completeness**: Complete (`partial: false`, 4 breakdown values)

| utm_source | 2026-09-01 | 2026-09-08 | 2026-09-15 | 2026-09-22 | Total |
|---|---:|---:|---:|---:|---:|
| google | 42 | 51 | 48 | 59 | 200 |
| linkedin | 18 | 24 | 29 | 31 | 102 |
| reddit | 9 | 14 | 12 | 17 | 52 |
| (none) | 64 | 61 | 70 | 68 | 263 |
```
