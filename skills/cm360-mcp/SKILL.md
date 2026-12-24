---
name: cm360-mcp
description: "Pulls Campaign Manager 360 ad-serving, Active View viewability, invalid traffic, and Floodlight attribution reports via Synter MCP. Use when inspecting CM360 delivery metrics, auditing competitor placement tag isolation, or optionally ingesting CM360 rows; do not use for DV360 media buying."
---

# Campaign Manager 360 (CM360) MCP

Reads authoritative ad-serving delivery, Active View viewability, Invalid Traffic (IVT), and Floodlight attribution metrics from a workspace's connected `CM360` Google OAuth account.

> **Platform Boundary**: CM360 is strictly the **ad-serving, verification, and Floodlight measurement layer** (read-only in Synter MCP). Never invent CM360 campaign, placement, creative, or tag mutation script names; use `dv360-mcp` for Display & Video 360 programmatic buying mutations.

## Execution Workflow

### Step 1: Inspect Contract & Resolve Profile Scope
Confirm connected `CM360` credentials via `list_platform_accounts` (Synter injects Google OAuth automatically) and inspect the live script contract via `inspect_script`:

```json
{"script_name": "pull_cm360"}
```

### Step 2: Pull CM360 Ad-Serving & Floodlight Reports
Execute `pull_cm360` via `run_ppc_script`:

```json
{
  "script_name": "pull_cm360",
  "platform": "CM360",
  "args": ["--profile-id", "<PROFILE_ID>", "--days", "30", "--output", "json"]
}
```

| Flag | Required | Description |
|---|---|---|
| `--profile-id ID` | Recommended | Explicit CM360 user profile ID (required when OAuth user has multiple profiles) |
| `--days N` | No | Trailing complete-day reporting window (e.g. `7`, `30`) |
| `--output json` | No | Emit structured JSON rows for downstream verification |
| `--ingest` | No | Opt-in only: persist returned rows into Synter's `ad_metrics` store |
| `--user-id ID` | No | Workspace user context required only when `--ingest` is passed |

- **Ingestion Gate**: Pass `--ingest` **only** when the user explicitly asks to persist CM360 metrics into `ad_metrics`.

### Step 3: Audit Verification Quality & Competitor Tag Isolation
Evaluate returned placement and Floodlight rows against mandatory ad-serving hygiene standards:
1. **Verification Health**: Inspect **Active View Viewability** (`% measurable` and `% viewable`), **Invalid Traffic (`IVT` / `GIVT` / `SIVT`)**, and **Floodlight attribution latency** across direct publisher and programmatic placements.
2. **Competitor Placement Isolation**: Verify competitor conquesting placements and ad tags use isolated naming conventions (e.g., `PL_Competitor_Conquest_[Brand]_[Format]`) and are never blended into Brand or Retargeting placement groups - preventing skewed multi-touch Floodlight attribution.
3. **Grounded Check**: Verify reported totals match raw `pull_cm360` output via `angstrom_verify_output` before presenting numbers.

## Error Recovery & Fallbacks

- **Multiple CM360 User Profiles (`400`/`403` profile ambiguity)**: Prompt user or list profiles to pass an explicit `--profile-id ID` rather than guessing.
- **Warehouse write warning on `--ingest`**: Return the native `pull_cm360` report rows to the user immediately with a non-fatal sync note - never drop fetched reporting data due to downstream persistence issues.
- **Missing Floodlight conversions on recent 24h**: Account for Floodlight processing latency (`24-48h`) before diagnosing tag failure; cross-check live beacon firing with `conversion-tracking-verifier`.

## Readout Example

```markdown
### CM360 Ad-Serving Audit - Profile `<PROFILE_ID>` (Trailing 30d)
- **Served Impressions**: 4,210,500 | **Active View Viewable**: 68.4% | **SIVT Rate**: 0.4% (Healthy)
- **Floodlight Conversions**: 312 (`PL_Competitor_Conquest_Acme_300x250` cleanly isolated from Brand tags)
```
