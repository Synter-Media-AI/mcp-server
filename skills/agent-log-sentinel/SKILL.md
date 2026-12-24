---
name: agent-log-sentinel
description: "Audits hourly agent tool execution logs, heals stalled or deprecated skill schedules, and resets recovered circuit breakers. Use when diagnosing failed autonomous runs, inspecting schedule run_count stalls, or clearing transient breaker trips; do not use for ad creative edits."
---

# Agent Log & Schedule Sentinel

Runs hourly (`0 * * * *`) or on-demand to audit autonomous agent tool execution failures, heal stalled or deprecated skill schedules, and clear transient circuit-breaker trips without touching live ad creative or media budgets.

## Inputs & Scope

- **Target Tables / Surfaces**: `agent_tool_executions`, `agent_tool_audit`, workspace `skill_schedules`, and platform circuit-breaker state via authorized `synter.query`, `synter.jobs`, `synter.execute`, and `synter.memory` capabilities.
- **Lookback Window**: Default trailing 60 minutes for routine hourly runs, or custom lookback (`24h` / `7d`) when diagnosing missed schedule ticks.

## Execution Workflow

### Step 1: Audit Tool Execution Logs & Classify Failures
Query `agent_tool_executions` and `agent_tool_audit` across active workspaces for non-zero exit codes, exceptions, or empty outputs:
1. Group failures by `skill_slug`, `tool_name`, `workspace_id`, and error signature.
2. Classify each signature into one of five buckets:
   - **Schema / Constraint**: Check constraint violation or missing required parameter.
   - **Deprecated / Unknown Skill**: Deleted or renamed skill slug.
   - **Auth / Scope Expiry**: Expired OAuth token (`401`/`403`) or revoked account access.
   - **Transient Provider Fault**: Upstream `429` rate limit or `502`/`503`/`504` timeout.
   - **Logic / Verification Trap**: Readback mismatch or fail-closed guard.
- **Checkpoint**: Separate customer-actionable auth expiries from transient provider faults before taking automated recovery actions.

### Step 2: Quarantine Unrecoverable Schedules
Identify active schedules pointing to deleted skills, missing target accounts, or permanently revoked OAuth connections:
- Disable/stop the unrecoverable schedule so it stops generating hourly error noise, and log an operator notification stating the exact workspace, schedule ID, and required remediation.

### Step 3: Heal Deprecated Slugs & Re-Arm Stalled Schedules
Inspect `skill_schedules` where `enabled = true`:
1. **Slug Remapping**: Remap deprecated or aliased skill slugs to their current canonical skill slug.
2. **Stall Recovery**: Flag schedules stuck in `status = "running"` with `next_run_at` more than **2 hours in the past** (and no active worker heartbeat). Reset status to idle and compute the next valid future `next_run_at` from the cron expression.
- **Checkpoint**: Read back updated schedule rows immediately to confirm `status`, canonical `skill_slug`, and future `next_run_at` persisted cleanly.

### Step 4: Reset Recovered Circuit Breakers
Inspect circuit breakers tripped more than **1 hour ago** by transient upstream rate limits or `5xx` errors:
- Verify trailing 60-minute probe/execution logs show zero recurring upstream `429`/`5xx` faults for that provider/workspace before resetting the breaker to closed.

## Safety Guardrails & Error Recovery

- **Never mask auth or billing blocks**: Never reset a breaker or re-arm a schedule failing on `AUTH_FAILED`, `PERMISSION_DENIED`, or `HTTP 402`; surface those for workspace re-authentication or billing action.
- **Zero campaign media mutations**: Although `synter.jobs` governs campaign schedules, this sentinel never alters ad budgets, bids, targeting, or campaign pause/enable states.
- **Database / query timeout fallback**: If `agent_tool_executions` times out on wide windows, narrow lookback to 15-minute slices indexed by `created_at` rather than running unbounded scans, and report partial windows explicitly.

## Output Format Example

```markdown
### Hourly Sentinel Audit - 2026-10-14T14:00Z (Lookback: 60m)
- **Tool Errors Audited**: 9 failures across 3 workspaces (6 transient Reddit `503`, 2 expired Meta OAuth, 1 deprecated slug).
- **Schedules Healed**: Schedule `<SCHEDULE_ID>` remapped to `budget-pacing` and re-armed (`next_run_at`: `2026-10-14T15:00Z`, verified via readback).
- **Schedules Quarantined**: 2 schedules paused pending Meta OAuth re-connection in Workspace `<WORKSPACE_ID>`.
- **Circuit Breakers Reset**: 1 provider breaker cleared after >60m clean health window.
```
