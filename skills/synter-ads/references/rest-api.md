# Synter REST API, SDKs & Response Schemas Reference

Use this reference whenever building scripts, cron jobs, CI pipelines, or backend integrations against Synter without an interactive MCP host.

## 1. Hosts, Auth Headers & Workspace Scoping

| Surface | Base URL | Accepted Auth Headers | Recommended Header | Workspace Scoping |
| :--- | :--- | :--- | :--- | :--- |
| **REST Resource API** | `https://api.synterai.com/v1` | `Authorization: Bearer syn_...`, `X-Synter-Key: syn_...` (use `Authorization: Bearer` everywhere; `X-API-Key` is accepted on `synterai.com/api/v1/tools/run`) | `Authorization: Bearer $SYNTER_API_KEY` | Bound to API key's workspace (or mint workspace-pinned keys via `POST /api/v1/keys`) |
| **REST Tools Endpoint & SDKs** | `POST https://synterai.com/api/v1/tools/run` | `Authorization: Bearer syn_...`, `X-Synter-Key: syn_...`, `X-API-Key: syn_...` | `Authorization: Bearer $SYNTER_API_KEY` | `X-Synter-Workspace: <workspace_id>` (or SDK `workspaceId` / `SYNTER_WORKSPACE_ID`) |
| **Hosted MCP** | `https://mcp.synterai.com` | Browser OAuth 2.1, or `X-Synter-Key: syn_...` for headless clients | OAuth 2.1 (or `X-Synter-Key` headless; never send API key in `Authorization`) | Workspace-pinned key or `update_active_workspace` |

## 2. REST Endpoints (`https://api.synterai.com/v1`)

| Method & Path | Query / Body Parameters | Response Shape & Key Fields |
| :--- | :--- | :--- |
| `GET /v1/me` | None | `{ success, user_id, organization_id, api_key_id, api_key_name, scopes[], rate_limit_rpm, workspace_name }` |
| `GET /v1/connections` | None | `{ success, accounts: [{ platform, account_id, account_name, status, is_primary }], total }` |
| `GET /v1/scripts` | None | `{ success, scripts: [{ name, ... }], total }` — authoritative list of whitelisted `script_name`s for `POST /api/v1/tools/run` |
| `GET /v1/tools/{script_name}/schema` | Path: `script_name` | `{ success, script_name, filename, description, args: [{ name, required, type, help }], usage_hint }` |
| `GET /v1/campaigns` | Query: `platform` (default `GOOGLE`), `status` (`ENABLED`/`PAUSED`/`REMOVED`), `limit` (`1`-`500`, default `50`), `account_id`, `cursor` | `{ success: true, campaigns: [{ id, campaign_id, platform, name, status, daily_budget: { amount, currency }, budget_explicitly_shared? }], cursor, next_cursor, has_more, usage_cost_usd: 0.0 }` |
| `GET /v1/campaigns/{id}/metrics` | Path: `id`; Query: `platform` (default `GOOGLE`), `start_date` (`YYYY-MM-DD`), `end_date` (`YYYY-MM-DD`), `granularity` (`daily`/`weekly`/`monthly`), `account_id` | `{ success: true, campaign_id, platform, currency, summary: { impressions, clicks, cost, conversions, revenue, ctr, cpc, cpa, roas }, rows?: [...], usage_cost_usd: 0.0 }` |
| `POST /v1/campaigns/{id}/pause` | Path: `id`; Body: `{ platform?, account_id?, reason?, confirmation? }` | `200`: `{ success: true, usage_cost_usd: 0.0, ... }`; `202`: `{ success: false, error: "APPROVAL_REQUIRED", safety_gate_action: "pending", audit_id, approval_phrase }` |
| `PATCH /v1/campaigns/{id}/budget` | Path: `id`; Body: `{ daily_budget (number > 0, major currency units), platform?, account_id?, flight_id?, reason?, confirmation? }` | `200`: `{ success: true, usage_cost_usd: 0.0, ... }`; `202`: `{ success: false, error: "APPROVAL_REQUIRED", safety_gate_action: "pending", audit_id, approval_phrase }` |
| `GET /v1/tools/pending` | None | `{ success: true, pending: [{ audit_id, ... }] }` |
| `POST /v1/tools/approve/{audit_id}` | Path: `audit_id` | Approves and executes a held write (requires write-capable workspace member; API keys cannot self-approve outside granted policy). |

### Units, Pagination & Edge-Case Rules

- **Currency units**: Normalized REST fields (`daily_budget.amount`, `summary.cost`, `summary.cpc`, `summary.cpa`, `summary.revenue`) are ALWAYS in account currency **major units** (`50.00` = `$50.00`, never micros or cents). Only raw Google GAQL queries via `run_gaql_query` return `metrics.cost_micros` (divide by `1,000,000`).
- **Zero-conversion safety**: When `conversions <= 0`, treat CPA as `null`/undefined — never divide by zero or invent a placeholder CPA.
- **Pagination**: Always check `has_more` and loop with `?cursor=<next_cursor>&limit=500` until `has_more` is `false` or `next_cursor` is `null` instead of truncating at one page.
- **Shared budgets**: Check `budget_explicitly_shared` (or shared `campaign_budget` resource ID) before mutating an individual campaign's budget; changing a shared budget affects all campaigns attached to it.
- **Multi-account selection**: Call `GET /v1/connections` first to discover active `account_id`s, then pass `account_id` explicitly on list, metrics, pause, and budget calls when multiple accounts exist for the same platform.

## 3. REST `script_name` vs Hosted MCP Tool Names

`POST https://synterai.com/api/v1/tools/run` dispatches whitelisted backend `script_name`s (discoverable via `GET https://api.synterai.com/v1/scripts`), which differ from hosted MCP tool names on some reads:

| Capability | Hosted MCP Tool Name | REST `POST /api/v1/tools/run` `script_name` |
| :--- | :--- | :--- |
| List Google campaigns | `list_campaigns(platform="google")` | `google_ads_get_campaigns` |
| Pull Google metrics | `pull_google_ads_performance` | `pull_google_ads` |
| Pull Meta metrics | `pull_meta_ads_performance` | `pull_meta_ads` |
| Pull LinkedIn metrics | `pull_linkedin_ads_performance` | `pull_linkedin_ads` |
| Pause campaign | `pause_campaign` | `pause_campaign` (universal) or `<platform>_ads_update_campaign` / `google_ads_pause_campaign` |
| Update daily budget | `update_campaign_budget` | `update_campaign_budget` (Google) / `<platform>_ads_update_campaign` |

## 4. Official SDKs (`@synterai/sdk-js` `0.3.1` / `synter` `0.3.0`) & Closed-Loop Readback Verification

- **TypeScript (`@synterai/sdk-js` `0.3.1`)** & **Python (`synter` `0.3.0`)**:
  - `campaigns.pause()` and `campaigns.updateBudget()` / `update_budget()` route across all 7 core platforms (`google`, `meta`, `linkedin`, `microsoft`, `reddit`, `tiktok`, `x`).
  - **Write-safe retry default**: `retryWrites: false` (TS) / `retry_writes=False` (Python) — reads retry transient network/429 errors up to `maxRetries` (default `3`, set `0` to disable), while mutating writes are never auto-retried after ambiguous timeouts.
  - **Error handling**: Non-2xx responses AND HTTP 200 `{ success: false }` failure envelopes throw `SynterError` (`status`, `code`, `message`, `details`, `retryAfterSeconds`, `actionUrl`, `nextStep`, `docsUrl`).
  - **Approval-hold detection**: Both endpoints can hold writes with HTTP `202`:
    - `POST https://synterai.com/api/v1/tools/run`: `{ status: "pending_review", audit_id, reviewed_args }` (SDK attaches `http_status: 202, pending_review: true`).
    - `https://api.synterai.com/v1/campaigns/{id}/*`: `{ success: false, error: "APPROVAL_REQUIRED", safety_gate_action: "pending", audit_id, approval_phrase }`.
    - Canonical guard: `httpStatus === 202 || res.status === "pending_review" || res.safety_gate_action === "pending" || res.error === "APPROVAL_REQUIRED"`.
  - **Mandatory post-write readback**: HTTP `200` confirms API acknowledgement, not provider persistence. Use `campaigns.pauseAndVerify()` / `campaigns.updateBudgetAndVerify()` (TS returns `{ mutation, verified, readback, pendingApproval }`; Python returns `{"mutation", "verified", "readback", "pending_approval"}`) or explicitly re-read `GET /v1/campaigns?platform=...&account_id=...` and assert effective `status` / `daily_budget`.
